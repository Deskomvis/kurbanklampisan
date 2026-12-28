import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { sb } from '@/lib/rwSupabaseService';

export const BUSINESS_CATEGORIES = [
  'Kuliner',
  'Toko Kelontong',
  'Bengkel',
  'Jasa & Servis',
  'Perdagangan',
  'Lainnya',
] as const;

export interface DawisBusiness {
  id: string;
  name: string;
  category: string;
  description: string;
  whatsapp: string;
  image?: string;
}

export interface DawisMember {
  id: string;
  name: string;
  businesses: DawisBusiness[];
}

export interface DawisGroup {
  id: string;
  rtId: string;
  name: string;
  leaderName: string;
  members: DawisMember[];
}

export type DawisInput = Omit<DawisGroup, 'id'> & { id?: string };

const KEY = ['rw_dawis'];

export function useDawis() {
  return useQuery({
    queryKey: KEY,
    retry: false,
    queryFn: async (): Promise<DawisGroup[]> => {
      const { data, error } = await sb.from('rw_dawis').select('*').order('name', { ascending: true });
      if (error) throw new Error(error.message);
      return (data ?? []).map((r) => ({
        id: String(r.id),
        rtId: String(r.rt_id),
        name: String(r.name),
        leaderName: String(r.leader_name ?? ''),
        members: Array.isArray(r.members) ? (r.members as DawisMember[]) : [],
      }));
    },
  });
}

export function useDawisMutations() {
  const client = useQueryClient();
  const refresh = () => client.invalidateQueries({ queryKey: KEY });

  const save = useMutation({
    mutationFn: async (group: DawisInput) => {
      const row = {
        rt_id: group.rtId,
        name: group.name,
        leader_name: group.leaderName,
        members: group.members,
        updated_at: new Date().toISOString(),
      };
      // .select() agar penolakan RLS (0 baris) terdeteksi
      const query = group.id
        ? sb.from('rw_dawis').update(row).eq('id', group.id)
        : sb.from('rw_dawis').insert(row);
      const { data, error } = await query.select().single();
      if (error || !data) throw new Error(error?.message || 'Data tidak tersimpan.');
    },
    onSettled: refresh,
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await sb.from('rw_dawis').delete().eq('id', id);
      if (error) throw new Error(error.message);
    },
    onSettled: refresh,
  });

  return { save, remove };
}
