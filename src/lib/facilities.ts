import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { sb } from '@/lib/rwSupabaseService';

export const FACILITY_CATEGORIES = [
  'Kesehatan',
  'Pendidikan',
  'Transportasi',
  'Rumah Ibadah',
  'Lainnya',
] as const;

export interface Facility {
  id: string;
  rtId: string;
  category: string;
  name: string;
}

export type FacilityInput = Omit<Facility, 'id'> & { id?: string };

const KEY = ['rw_facilities'];

export function useFacilities() {
  return useQuery({
    queryKey: KEY,
    retry: false,
    queryFn: async (): Promise<Facility[]> => {
      const { data, error } = await sb.from('rw_facilities').select('*').order('name', { ascending: true });
      if (error) throw new Error(error.message);
      return (data ?? []).map((r) => ({
        id: String(r.id),
        rtId: String(r.rt_id),
        category: String(r.category),
        name: String(r.name),
      }));
    },
  });
}

export function useFacilityMutations() {
  const client = useQueryClient();
  const refresh = () => client.invalidateQueries({ queryKey: KEY });

  const save = useMutation({
    mutationFn: async (item: FacilityInput) => {
      const row = {
        rt_id: item.rtId,
        category: item.category,
        name: item.name,
        updated_at: new Date().toISOString(),
      };
      // .select() agar penolakan RLS (0 baris) terdeteksi
      const query = item.id
        ? sb.from('rw_facilities').update(row).eq('id', item.id)
        : sb.from('rw_facilities').insert(row);
      const { data, error } = await query.select().single();
      if (error || !data) throw new Error(error?.message || 'Data tidak tersimpan.');
    },
    onSettled: refresh,
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await sb.from('rw_facilities').delete().eq('id', id);
      if (error) throw new Error(error.message);
    },
    onSettled: refresh,
  });

  return { save, remove };
}
