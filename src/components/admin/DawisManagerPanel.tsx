import React, { useState } from 'react';
import { Pencil, Plus, Store, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { makeId } from '@/lib/rwFormat';
import { uploadUsahaPhoto } from '@/lib/usahaPhoto';
import {
  BUSINESS_CATEGORIES,
  DawisBusiness,
  DawisGroup,
  DawisInput,
  DawisMember,
  useDawis,
  useDawisMutations,
} from '@/lib/dawis';

const MIN_MEMBERS = 10;
const MAX_MEMBERS = 25;

type BusinessForm = DawisBusiness & {
  groupId: string;
  memberId: string;
  file?: File;
  preview?: string;
};

export const DawisManagerPanel: React.FC<{ rtId: string }> = ({ rtId }) => {
  const { data = [], isLoading, error } = useDawis();
  const { save, remove } = useDawisMutations();
  const { toast } = useToast();
  const groups = data.filter((g) => g.rtId === rtId);

  const [groupForm, setGroupForm] = useState<DawisInput | null>(null);
  const [memberNames, setMemberNames] = useState<Record<string, string>>({});
  const [business, setBusiness] = useState<BusinessForm | null>(null);
  const [uploading, setUploading] = useState(false);

  const persist = async (group: DawisInput) => {
    try {
      await save.mutateAsync(group);
      return true;
    } catch (e) {
      toast({ title: 'Gagal menyimpan', description: (e as Error).message, variant: 'destructive' });
      return false;
    }
  };

  const updateMembers = (group: DawisGroup, members: DawisMember[]) => persist({ ...group, members });

  const submitGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!groupForm?.name.trim()) return;
    if (await persist({ ...groupForm, name: groupForm.name.trim() })) setGroupForm(null);
  };

  const addMember = async (e: React.FormEvent, group: DawisGroup) => {
    e.preventDefault();
    const name = memberNames[group.id]?.trim();
    if (!name) return;
    const member = { id: makeId('mbr'), name, businesses: [] };
    if (await updateMembers(group, [...group.members, member])) {
      setMemberNames((p) => ({ ...p, [group.id]: '' }));
    }
  };

  const submitBusiness = async (e: React.FormEvent) => {
    e.preventDefault();
    const group = groups.find((g) => g.id === business?.groupId);
    if (!business?.name.trim() || !group) return;
    const { groupId, memberId, file, preview, ...item } = business;
    let image = item.image;
    if (file) {
      setUploading(true);
      try {
        image = await uploadUsahaPhoto(rtId, file);
      } catch (err) {
        toast({ title: 'Gagal mengunggah foto', description: (err as Error).message, variant: 'destructive' });
        return;
      } finally {
        setUploading(false);
      }
    }
    const entry = {
      ...item,
      image,
      id: item.id || makeId('biz'),
      name: item.name.trim(),
      whatsapp: item.whatsapp.replace(/\D/g, '').replace(/^0/, '62'),
    };
    const members = group.members.map((m) =>
      m.id !== memberId
        ? m
        : {
            ...m,
            businesses: item.id
              ? m.businesses.map((b) => (b.id === item.id ? entry : b))
              : [...m.businesses, entry],
          },
    );
    if (await updateMembers(group, members)) setBusiness(null);
  };

  if (isLoading) return <p className="text-sm text-stone-500">Memuat...</p>;
  if (error) {
    return (
      <div className="bg-amber-50 border border-amber-200 rounded-2xl p-5 text-sm text-amber-900">
        Tabel Dasa Wisma belum siap: {(error as Error).message}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-xl font-extrabold text-stone-900">Anggota Dawis</h2>
        <Button
          onClick={() => setGroupForm({ rtId, name: '', leaderName: '', members: [] })}
          className="bg-emerald-800 hover:bg-emerald-900 text-white rounded-xl gap-1.5"
        >
          <Plus className="w-4 h-4" /> Tambah Dawis
        </Button>
      </div>

      {groups.length === 0 && (
        <div className="bg-white rounded-2xl border border-stone-200 p-8 text-center text-sm text-stone-500">
          Belum ada kelompok Dawis.
        </div>
      )}

      <div className="grid lg:grid-cols-2 gap-4 items-start">
        {groups.map((group) => {
          const count = group.members.length;
          return (
            <div key={group.id} className="bg-white rounded-2xl border border-stone-200 p-5 space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-extrabold text-stone-900 text-lg">{group.name}</h3>
                  <p className="text-sm text-stone-600">Ketua: {group.leaderName || '-'}</p>
                </div>
                <div className="flex items-center gap-1">
                  <span
                    title={`Ideal ${MIN_MEMBERS}–${MAX_MEMBERS} anggota`}
                    className={`text-xs font-bold px-2.5 py-1 rounded-full ${
                      count >= MIN_MEMBERS && count <= MAX_MEMBERS
                        ? 'bg-emerald-100 text-emerald-900'
                        : 'bg-amber-100 text-amber-900'
                    }`}
                  >
                    {count} anggota
                  </span>
                  <button type="button" aria-label="Edit kelompok" onClick={() => setGroupForm(group)} className="p-2 rounded-lg text-stone-500 hover:bg-stone-100">
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    aria-label="Hapus kelompok"
                    onClick={() => {
                      if (window.confirm(`Hapus kelompok "${group.name}" beserta anggotanya?`)) {
                        remove.mutate(group.id, {
                          onError: (e) => toast({ title: 'Gagal menghapus', description: e.message, variant: 'destructive' }),
                        });
                      }
                    }}
                    className="p-2 rounded-lg text-stone-500 hover:bg-rose-50 hover:text-rose-700"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <ol className="divide-y divide-stone-100">
                {group.members.map((member, i) => (
                  <li key={member.id} className="py-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-stone-900">
                        {i + 1}. {member.name}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() =>
                            setBusiness({ groupId: group.id, memberId: member.id, id: '', name: '', category: 'Kuliner', description: '', whatsapp: '' })
                          }
                          className="inline-flex items-center gap-1 text-xs font-bold text-emerald-800 px-2 py-1.5 rounded-lg hover:bg-emerald-50"
                        >
                          <Store className="w-3.5 h-3.5" /> + Usaha
                        </button>
                        <button
                          type="button"
                          aria-label={`Hapus ${member.name}`}
                          disabled={save.isPending}
                          onClick={() => {
                            if (window.confirm(`Hapus anggota "${member.name}"?`)) {
                              void updateMembers(group, group.members.filter((m) => m.id !== member.id));
                            }
                          }}
                          className="p-1.5 rounded-lg text-stone-400 hover:bg-rose-50 hover:text-rose-700"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    {member.businesses.map((b) => (
                      <div key={b.id} className="ml-5 mt-1 flex items-center justify-between gap-2 bg-stone-50 rounded-lg px-3 py-1.5">
                        <span className="text-xs text-stone-700">
                          <strong>{b.name}</strong> &middot; {b.category}
                        </span>
                        <div className="flex items-center">
                          <button type="button" aria-label={`Edit ${b.name}`} onClick={() => setBusiness({ ...b, groupId: group.id, memberId: member.id })} className="p-1.5 text-stone-500 hover:text-stone-900">
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            aria-label={`Hapus ${b.name}`}
                            disabled={save.isPending}
                            onClick={() => {
                              if (window.confirm(`Hapus usaha "${b.name}"?`)) {
                                void updateMembers(
                                  group,
                                  group.members.map((m) =>
                                    m.id === member.id ? { ...m, businesses: m.businesses.filter((x) => x.id !== b.id) } : m,
                                  ),
                                );
                              }
                            }}
                            className="p-1.5 text-stone-400 hover:text-rose-700"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </li>
                ))}
              </ol>

              {count < MAX_MEMBERS && (
                <form onSubmit={(e) => addMember(e, group)} className="flex gap-2">
                  <Input
                    aria-label="Nama anggota keluarga"
                    placeholder="Nama anggota keluarga"
                    value={memberNames[group.id] || ''}
                    onChange={(e) => setMemberNames((p) => ({ ...p, [group.id]: e.target.value }))}
                    className="rounded-xl"
                  />
                  <Button type="submit" variant="outline" disabled={save.isPending} className="rounded-xl">
                    Tambah
                  </Button>
                </form>
              )}
            </div>
          );
        })}
      </div>

      <Dialog open={!!groupForm} onOpenChange={(o) => !o && setGroupForm(null)}>
        <DialogContent className="max-w-md rounded-2xl">
          <DialogHeader>
            <DialogTitle>{groupForm?.id ? 'Edit Dawis' : 'Tambah Dawis'}</DialogTitle>
            <DialogDescription className="sr-only">Nama kelompok dan ketua</DialogDescription>
          </DialogHeader>
          {groupForm && (
            <form onSubmit={submitGroup} className="space-y-3">
              <div>
                <Label htmlFor="dw-name">Nama Kelompok</Label>
                <Input id="dw-name" required value={groupForm.name} onChange={(e) => setGroupForm({ ...groupForm, name: e.target.value })} className="mt-1 rounded-xl" />
              </div>
              <div>
                <Label htmlFor="dw-leader">Ketua Dawis</Label>
                <Input id="dw-leader" value={groupForm.leaderName} onChange={(e) => setGroupForm({ ...groupForm, leaderName: e.target.value })} className="mt-1 rounded-xl" />
              </div>
              <Button type="submit" disabled={save.isPending} className="w-full bg-emerald-800 hover:bg-emerald-900 text-white rounded-xl">
                Simpan
              </Button>
            </form>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={!!business} onOpenChange={(o) => !o && setBusiness(null)}>
        <DialogContent className="max-w-md rounded-2xl max-h-[90dvh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{business?.id ? 'Edit Usaha' : 'Tambah Usaha'}</DialogTitle>
            <DialogDescription className="sr-only">Data usaha anggota keluarga</DialogDescription>
          </DialogHeader>
          {business && (
            <form onSubmit={submitBusiness} className="space-y-3">
              <div>
                <Label htmlFor="bz-name">Nama Usaha</Label>
                <Input id="bz-name" required value={business.name} onChange={(e) => setBusiness({ ...business, name: e.target.value })} className="mt-1 rounded-xl" />
              </div>
              <div>
                <Label htmlFor="bz-cat">Kategori</Label>
                <select id="bz-cat" value={business.category} onChange={(e) => setBusiness({ ...business, category: e.target.value })} className="mt-1 w-full h-10 rounded-xl border border-input bg-background px-3 text-sm">
                  {BUSINESS_CATEGORIES.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div>
                <Label htmlFor="bz-desc">Produk / Jasa</Label>
                <Textarea id="bz-desc" rows={2} value={business.description} onChange={(e) => setBusiness({ ...business, description: e.target.value })} className="mt-1 rounded-xl" />
              </div>
              <div>
                <Label htmlFor="bz-photo">Foto Usaha (opsional)</Label>
                {(business.preview || business.image) && (
                  <img src={business.preview || business.image} alt="Pratinjau foto usaha" className="mt-1 w-full h-40 object-cover rounded-xl border border-stone-200" />
                )}
                <Input
                  id="bz-photo"
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) setBusiness({ ...business, file, preview: URL.createObjectURL(file) });
                  }}
                  className="mt-1 rounded-xl"
                />
              </div>
              <div>
                <Label htmlFor="bz-wa">No. WhatsApp (opsional, tampil publik)</Label>
                <Input id="bz-wa" type="tel" value={business.whatsapp} onChange={(e) => setBusiness({ ...business, whatsapp: e.target.value })} className="mt-1 rounded-xl" />
              </div>
              <Button type="submit" disabled={uploading || save.isPending} className="w-full bg-emerald-800 hover:bg-emerald-900 text-white rounded-xl">
                {uploading ? 'Mengunggah foto...' : 'Simpan'}
              </Button>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};
