import React, { useMemo, useState } from 'react';
import {
  Plus,
  Pencil,
  Trash2,
  Eye,
  EyeOff,
  Phone,
  Users,
} from 'lucide-react';
import { useRwPortal } from '@/contexts/RwPortalContext';
import { OfficerMember, PublishStatus, ScopeId } from '@/types/rwPortal';
import { getScopeLabel } from '@/lib/rwFormat';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';

interface OfficersManagerPanelProps {
  mode: 'rw' | 'rt';
  fixedScope?: ScopeId;
}

export const OfficersManagerPanel: React.FC<OfficersManagerPanelProps> = ({
  mode,
  fixedScope,
}) => {
  const { data, addOfficer, updateOfficer, deleteOfficer, toggleOfficerStatus } = useRwPortal();
  const { toast } = useToast();

  const [scopeFilter, setScopeFilter] = useState<string>(
    mode === 'rt' && fixedScope ? fixedScope : 'all',
  );
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<OfficerMember | null>(null);
  const [form, setForm] = useState({
    scope: (mode === 'rt' && fixedScope ? fixedScope : 'rw') as ScopeId,
    roleTitle: '',
    name: '',
    phone: '',
    period: data.rwPeriod || '2027–2031',
    order: 1,
    notes: '',
    status: 'published' as PublishStatus,
  });

  const filtered = useMemo(() => {
    const base =
      mode === 'rt' && fixedScope
        ? data.officers.filter((o) => o.scope === fixedScope)
        : data.officers.filter((o) => (scopeFilter === 'all' ? true : o.scope === scopeFilter));
    return [...base].sort((a, b) => a.order - b.order);
  }, [data.officers, mode, fixedScope, scopeFilter]);

  const grouped = useMemo(() => {
    const map = new Map<string, OfficerMember[]>();
    for (const o of filtered) {
      const list = map.get(o.scope) || [];
      list.push(o);
      map.set(o.scope, list);
    }
    const order = ['rw', ...data.rtUnits.map((r) => r.id)];
    return Array.from(map.entries()).sort(([a], [b]) => {
      const ia = order.indexOf(a);
      const ib = order.indexOf(b);
      return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
    });
  }, [filtered, data.rtUnits]);

  const openCreate = (presetScope?: ScopeId) => {
    const targetScope = mode === 'rt' && fixedScope ? fixedScope : presetScope || (scopeFilter !== 'all' ? scopeFilter : 'rw');
    const existingCount = data.officers.filter((o) => o.scope === targetScope).length;
    setEditing(null);
    setForm({
      scope: targetScope,
      roleTitle: '',
      name: '',
      phone: '',
      period: data.rwPeriod || '2027–2031',
      order: existingCount + 1,
      notes: '',
      status: 'published',
    });
    setDialogOpen(true);
  };

  const openEdit = (item: OfficerMember) => {
    setEditing(item);
    setForm({
      scope: item.scope,
      roleTitle: item.roleTitle,
      name: item.name,
      phone: item.phone,
      period: item.period,
      order: item.order,
      notes: item.notes || '',
      status: item.status,
    });
    setDialogOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.roleTitle.trim() || !form.name.trim()) {
      toast({
        title: 'Data belum lengkap',
        description: 'Jabatan dan nama pengurus wajib diisi.',
        variant: 'destructive',
      });
      return;
    }

    const payload = {
      scope: mode === 'rt' && fixedScope ? fixedScope : form.scope,
      roleTitle: form.roleTitle.trim(),
      name: form.name.trim(),
      phone: form.phone.trim(),
      period: form.period.trim() || '2027–2031',
      order: Number(form.order) || 1,
      notes: form.notes.trim() || undefined,
      status: form.status,
    };

    if (editing) {
      updateOfficer(editing.id, payload);
      toast({ title: 'Data pengurus diperbarui' });
    } else {
      addOfficer(payload);
      toast({ title: 'Pengurus berhasil ditambahkan' });
    }
    setDialogOpen(false);
  };

  const handleDelete = (item: OfficerMember) => {
    if (!window.confirm(`Hapus "${item.name} (${item.roleTitle})"?`)) return;
    deleteOfficer(item.id);
    toast({ title: 'Data pengurus dihapus' });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-stone-900">
            {mode === 'rw' ? 'Struktur Kepengurusan RW & RT' : 'Struktur Kepengurusan RT'}
          </h2>
          <p className="text-sm text-stone-600 mt-0.5">
            Kelola susunan jabatan, kontak pengurus, dan masa bakti. Data terbit tampil di halaman Transparansi.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {mode === 'rw' && (
            <Select value={scopeFilter} onValueChange={setScopeFilter}>
              <SelectTrigger className="w-40 rounded-xl bg-white">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Semua Unit</SelectItem>
                <SelectItem value="rw">RW 10</SelectItem>
                {data.rtUnits.map((rt) => (
                  <SelectItem key={rt.id} value={rt.id}>
                    {rt.code}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
          <Button
            onClick={() => openCreate()}
            className="bg-emerald-800 hover:bg-emerald-900 text-white rounded-xl gap-2 shrink-0"
          >
            <Plus className="w-4 h-4" />
            Tambah Pengurus
          </Button>
        </div>
      </div>

      {grouped.length === 0 ? (
        <div className="bg-white rounded-2xl border border-stone-200 p-12 text-center">
          <Users className="w-10 h-10 text-stone-300 mx-auto mb-3" />
          <p className="font-bold text-stone-700">Belum ada data kepengurusan.</p>
          <Button onClick={() => openCreate()} variant="outline" className="mt-4 rounded-xl">
            Tambah Pengurus Pertama
          </Button>
        </div>
      ) : (
        <div className="space-y-6">
          {grouped.map(([scope, members]) => (
            <section key={scope} className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-extrabold text-stone-900 flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-bold">
                    {getScopeLabel(scope, data.rtUnits)}
                  </span>
                  <span>
                    {scope === 'rw' ? data.rwName : data.rtUnits.find((r) => r.id === scope)?.name || scope}
                  </span>
                </h3>
                <button
                  type="button"
                  onClick={() => openCreate(scope)}
                  className="text-xs font-bold text-emerald-800 hover:underline inline-flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" /> Tambah di unit ini
                </button>
              </div>

              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {members.map((m) => (
                  <div
                    key={m.id}
                    className="bg-white rounded-2xl border border-stone-200 p-5 shadow-xs flex flex-col justify-between gap-4"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-800 bg-emerald-50 border border-emerald-100 px-2 py-0.5 rounded-md">
                          #{m.order} &middot; {m.roleTitle}
                        </span>
                        <Badge
                          className={
                            m.status === 'published'
                              ? 'bg-emerald-100 text-emerald-900 hover:bg-emerald-100 border border-emerald-200 text-[10px]'
                              : 'bg-amber-100 text-amber-900 hover:bg-amber-100 border border-amber-200 text-[10px]'
                          }
                        >
                          {m.status === 'published' ? 'Terbit' : 'Draft'}
                        </Badge>
                      </div>
                      <h4 className="font-extrabold text-stone-900 text-lg leading-snug">{m.name}</h4>
                      <p className="text-xs text-stone-500 mt-0.5">Periode {m.period}</p>
                      {m.phone && (
                        <p className="text-sm text-stone-700 flex items-center gap-1.5 mt-2">
                          <Phone className="w-3.5 h-3.5 text-emerald-700" />
                          {m.phone}
                        </p>
                      )}
                      {m.notes && (
                        <p className="text-xs text-stone-500 mt-2 leading-relaxed">{m.notes}</p>
                      )}
                    </div>

                    <div className="pt-3 border-t border-stone-100 flex items-center justify-end gap-1">
                      <button
                        type="button"
                        title={m.status === 'published' ? 'Jadikan Draft' : 'Terbitkan'}
                        onClick={() =>
                          toggleOfficerStatus(m.id, m.status === 'published' ? 'draft' : 'published')
                        }
                        className="p-2 rounded-lg text-stone-600 hover:bg-stone-100 hover:text-emerald-800"
                      >
                        {m.status === 'published' ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                      <button
                        type="button"
                        title="Edit"
                        onClick={() => openEdit(m)}
                        className="p-2 rounded-lg text-stone-600 hover:bg-stone-100 hover:text-stone-900"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        title="Hapus"
                        onClick={() => handleDelete(m)}
                        className="p-2 rounded-lg text-stone-600 hover:bg-rose-50 hover:text-rose-700"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}

      {/* Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg rounded-2xl">
          <DialogHeader>
            <DialogTitle>{editing ? 'Edit Pengurus' : 'Tambah Pengurus'}</DialogTitle>
            <DialogDescription>
              Lengkapi jabatan dan kontak pengurus yang akan ditampilkan.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid sm:grid-cols-2 gap-3">
              {mode === 'rw' && (
                <div>
                  <Label htmlFor="off-scope">Unit</Label>
                  <Select
                    value={form.scope}
                    onValueChange={(v) => setForm((prev) => ({ ...prev, scope: v }))}
                  >
                    <SelectTrigger id="off-scope" className="mt-1 rounded-xl">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="rw">RW 10</SelectItem>
                      {data.rtUnits.map((rt) => (
                        <SelectItem key={rt.id} value={rt.id}>
                          {rt.code}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
              <div>
                <Label htmlFor="off-order">Urutan Tampil</Label>
                <Input
                  id="off-order"
                  type="number"
                  min={1}
                  value={form.order}
                  onChange={(e) => setForm((prev) => ({ ...prev, order: Number(e.target.value) }))}
                  className="mt-1 rounded-xl"
                />
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <Label htmlFor="off-role">Jabatan</Label>
                <Input
                  id="off-role"
                  placeholder="Contoh: Ketua RT 01 / Sekretaris"
                  value={form.roleTitle}
                  onChange={(e) => setForm((prev) => ({ ...prev, roleTitle: e.target.value }))}
                  className="mt-1 rounded-xl"
                  required
                />
              </div>
              <div>
                <Label htmlFor="off-name">Nama Lengkap</Label>
                <Input
                  id="off-name"
                  placeholder="Contoh: Bp. Andy Baroto"
                  value={form.name}
                  onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
                  className="mt-1 rounded-xl"
                  required
                />
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <Label htmlFor="off-phone">No. HP / WhatsApp</Label>
                <Input
                  id="off-phone"
                  placeholder="+628..."
                  value={form.phone}
                  onChange={(e) => setForm((prev) => ({ ...prev, phone: e.target.value }))}
                  className="mt-1 rounded-xl"
                />
              </div>
              <div>
                <Label htmlFor="off-period">Masa Bakti</Label>
                <Input
                  id="off-period"
                  placeholder="2027–2031"
                  value={form.period}
                  onChange={(e) => setForm((prev) => ({ ...prev, period: e.target.value }))}
                  className="mt-1 rounded-xl"
                />
              </div>
            </div>

            <div>
              <Label htmlFor="off-notes">Tugas / Catatan Singkat</Label>
              <Textarea
                id="off-notes"
                rows={2}
                placeholder="Opsional..."
                value={form.notes}
                onChange={(e) => setForm((prev) => ({ ...prev, notes: e.target.value }))}
                className="mt-1 rounded-xl"
              />
            </div>

            <div>
              <Label htmlFor="off-status">Status Publikasi</Label>
              <Select
                value={form.status}
                onValueChange={(v) => setForm((prev) => ({ ...prev, status: v as PublishStatus }))}
              >
                <SelectTrigger id="off-status" className="mt-1 rounded-xl">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="published">Terbit (tampil publik)</SelectItem>
                  <SelectItem value="draft">Draft (internal)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)} className="rounded-xl">
                Batal
              </Button>
              <Button type="submit" className="bg-emerald-800 hover:bg-emerald-900 text-white rounded-xl">
                {editing ? 'Simpan Perubahan' : 'Tambah Pengurus'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};
