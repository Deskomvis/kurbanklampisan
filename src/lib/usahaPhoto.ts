import { supabase } from '@/integrations/supabase/client';
import { makeId } from '@/lib/rwFormat';

const BUCKET = 'usaha-photos';
const MAX_SIDE = 1200;

/** Perkecil foto dari HP sebelum diunggah. */
async function compress(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Foto tidak bisa diproses.');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('Foto tidak bisa diproses.'))),
      'image/jpeg',
      0.82,
    ),
  );
}

export async function uploadUsahaPhoto(rtId: string, file: File): Promise<string> {
  const path = `${rtId}/${makeId('foto')}.jpg`;
  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(path, await compress(file), { contentType: 'image/jpeg' });
  if (error) throw new Error(error.message);
  return supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
}
