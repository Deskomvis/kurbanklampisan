import React, { useState } from 'react';
import { Pencil, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { FACILITY_CATEGORIES, FacilityInput, useFacilities, useFacilityMutations } from '@/lib/facilities';

export const FacilitiesManagerPanel: React.FC<{ rtId: string }> = ({ rtId }) => {
  const { data = [], isLoading, error } = useFacilities();
  const { save, remove } = useFacilityMutations();
  const { toast } = useToast();
  const empty: FacilityInput = { rtId, category: FACILITY_CATEGORIES[0], name: '' };
  const [form, setForm] = useState<FacilityInput>(empty);
  const items = data.filter((f) => f.rtId === rtId);

  const fail = (title: string) => (e: Error) =>
    toast({ title, description: e.message, variant: 'destructive' });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    save.mutate(
      { ...form, name: form.name.trim() },
      {
        onSuccess: () => setForm({ ...empty, category: form.category }),
        onError: fail('Gagal menyimpan'),
      },
    );
  };

  if (isLoading) return <p className="text-sm text-stone-500">Memuat...</p>;
  if (error) {
    return (
      <div className="bg-amber-50 border border-amber-200 rounded-2xl p-5 text-sm text-amber-900">
        Tabel Fasilitas belum siap: {(error as Error).message}
      </div>
    );
  }

  return (
    <div className="space-y-4 max-w-3xl">
      <h2 className="text-xl font-extrabold text-stone-900">Fasilitas Umum</h2>

      <form onSubmit={submit} className="bg-white rounded-2xl border border-stone-200 p-4 flex flex-col sm:flex-row gap-2">
        <select
          aria-label="Kategori"
          value={form.category}
          onChange={(e) => setForm({ ...form, category: e.target.value })}
          className="h-10 rounded-xl border border-input bg-background px-3 text-sm"
        >
          {FACILITY_CATEGORIES.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
        <Input
          aria-label="Nama fasilitas"
          placeholder="Nama fasilitas"
          required
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          className="rounded-xl"
        />
        <Button type="submit" disabled={save.isPending} className="bg-emerald-800 hover:bg-emerald-900 text-white rounded-xl">
          {form.id ? 'Simpan' : 'Tambah'}
        </Button>
        {form.id && (
          <Button type="button" variant="outline" onClick={() => setForm(empty)} className="rounded-xl">
            Batal
          </Button>
        )}
      </form>

      {items.length === 0 ? (
        <div className="bg-white rounded-2xl border border-stone-200 p-8 text-center text-sm text-stone-500">
          Belum ada fasilitas.
        </div>
      ) : (
        <ul className="bg-white rounded-2xl border border-stone-200 divide-y divide-stone-100">
          {items.map((f) => (
            <li key={f.id} className="flex items-center justify-between gap-3 px-4 py-3">
              <div>
                <p className="text-sm font-semibold text-stone-900">{f.name}</p>
                <p className="text-xs text-stone-500">{f.category}</p>
              </div>
              <div className="flex items-center gap-1">
                <button type="button" aria-label={`Edit ${f.name}`} onClick={() => setForm(f)} className="p-2 rounded-lg text-stone-500 hover:bg-stone-100">
                  <Pencil className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  aria-label={`Hapus ${f.name}`}
                  onClick={() => {
                    if (window.confirm(`Hapus "${f.name}"?`)) {
                      remove.mutate(f.id, { onError: fail('Gagal menghapus') });
                      if (form.id === f.id) setForm(empty);
                    }
                  }}
                  className="p-2 rounded-lg text-stone-400 hover:bg-rose-50 hover:text-rose-700"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};
