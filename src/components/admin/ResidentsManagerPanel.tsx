import React, { useMemo, useState } from 'react';
import {
  Plus,
  CheckCircle2,
  Clock,
  Pencil,
  Trash2,
  Search,
  Link2,
  Copy,
  Users,
  Home,
} from 'lucide-react';
import { useRwPortal } from '@/contexts/RwPortalContext';
import { ResidentRecord, ResidentVerificationStatus } from '@/types/rwPortal';
import { getScopeLabel } from '@/lib/rwFormat';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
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

interface ResidentsManagerPanelProps {
  mode: 'rw' | 'rt';
  fixedRtId?: string;
}

export const ResidentsManagerPanel: React.FC<ResidentsManagerPanelProps> = ({
  mode,
  fixedRtId,
}) => {
  const {
    data,
    addResident,
    updateResident,
    deleteResident,
    setResidentStatus,
    addInviteLink,
    toggleInviteLink,
    deleteInviteLink,
  } = useRwPortal();
  const { toast } = useToast();

  const [rtFilter, setRtFilter] = useState<string>(mode === 'rt' && fixedRtId ? fixedRtId : 'all');
  const [statusFilter, setStatusFilter] = useState<'all' | ResidentVerificationStatus>('all');
  const [search, setSearch] = useState('');

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<ResidentRecord | null>(null);
  const [form, setForm] = useState({
    rtId: mode === 'rt' && fixedRtId ? fixedRtId : data.rtUnits[0]?.id || 'rt-01',
    familyCardNo: '',
    headOfFamily: '',
    fullName: '',
    nikLast4: '',
    address: '',
    phone: '',
    memberCount: '1',
    status: 'verified' as ResidentVerificationStatus,
    notes: '',
  });

  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteForm, setInviteForm] = useState({
    rtId: mode === 'rt' && fixedRtId ? fixedRtId : data.rtUnits[0]?.id || 'rt-01',
    code: '',
    label: '',
  });

  const baseResidents = useMemo(() => {
    if (mode === 'rt' && fixedRtId) return data.residents.filter((r) => r.rtId === fixedRtId);
    return data.residents;
  }, [data.residents, mode, fixedRtId]);

  const filtered = useMemo(() => {
    return baseResidents
      .filter((r) => (rtFilter === 'all' ? true : r.rtId === rtFilter))
      .filter((r) => (statusFilter === 'all' ? true : r.status === statusFilter))
      .filter((r) => {
        if (!search.trim()) return true;
        const q = search.toLowerCase();
        return (
          r.headOfFamily.toLowerCase().includes(q) ||
          r.fullName.toLowerCase().includes(q) ||
          r.address.toLowerCase().includes(q) ||
          r.familyCardNo.toLowerCase().includes(q)
        );
      });
  }, [baseResidents, rtFilter, statusFilter, search]);

  const visibleInvites = useMemo(() => {
    if (mode === 'rt' && fixedRtId) return data.inviteLinks.filter((i) => i.rtId === fixedRtId);
    return data.inviteLinks;
  }, [data.inviteLinks, mode, fixedRtId]);

  const totalMembers = useMemo(
    () => filtered.filter((r) => r.status === 'verified').reduce((s, r) => s + r.memberCount, 0),
    [filtered],
  );
  const pendingCount = useMemo(
    () => baseResidents.filter((r) => r.status === 'pending').length,
    [baseResidents],
  );

  const openCreate = () => {
    setEditing(null);
    setForm({
      rtId: mode === 'rt' && fixedRtId ? fixedRtId : rtFilter !== 'all' ? rtFilter : data.rtUnits[0]?.id || 'rt-01',
      familyCardNo: '331201****',
      headOfFamily: '',
      fullName: '',
      nikLast4: '',
      address: '',
      phone: '',
      memberCount: '3',
      status: 'verified',
      notes: '',
    });
    setDialogOpen(true);
  };

  const openEdit = (r: ResidentRecord) => {
    setEditing(r);
    setForm({
      rtId: r.rtId,
      familyCardNo: r.familyCardNo,
      headOfFamily: r.headOfFamily,
      fullName: r.fullName,
      nikLast4: r.nikLast4,
      address: r.address,
      phone: r.phone,
      memberCount: String(r.memberCount),
      status: r.status,
      notes: r.notes || '',
    });
    setDialogOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.headOfFamily.trim() || !form.familyCardNo.trim()) {
      toast({
        title: 'Data belum lengkap',
        description: 'Kepala keluarga dan No. KK wajib diisi.',
        variant: 'destructive',
      });
      return;
    }

    const payload = {
      rtId: mode === 'rt' && fixedRtId ? fixedRtId : form.rtId,
      familyCardNo: form.familyCardNo.trim(),
      headOfFamily: form.headOfFamily.trim(),
      fullName: form.fullName.trim() || form.headOfFamily.trim(),
      nikLast4: form.nikLast4.trim().slice(-4),
      address: form.address.trim(),
      phone: form.phone.trim(),
      memberCount: Math.max(1, Number(form.memberCount) || 1),
      status: form.status,
      notes: form.notes.trim() || undefined,
    };

    if (editing) {
      updateResident(editing.id, payload);
      toast({ title: 'Data warga diperbarui' });
    } else {
      addResident(payload);
      toast({ title: 'Data warga ditambahkan' });
    }
    setDialogOpen(false);
  };

  const handleCopyInvite = (code: string) => {
    const url = `${window.location.origin}/layanan?tab=daftar&invite=${encodeURIComponent(code)}`;
    void navigator.clipboard?.writeText(url);
    toast({ title: 'Link undangan disalin', description: url });
  };

  const handleCreateInvite = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = inviteForm.code.trim().toUpperCase().replace(/[^A-Z0-9-]/g, '');
    if (!cleanCode) return;
    addInviteLink({
      rtId: mode === 'rt' && fixedRtId ? fixedRtId : inviteForm.rtId,
      code: cleanCode,
      label: inviteForm.label.trim() || `Undangan ${getScopeLabel(inviteForm.rtId, data.rtUnits)}`,
      active: true,
    });
    setInviteOpen(false);
    setInviteForm({ ...inviteForm, code: '', label: '' });
    toast({ title: 'Link undangan dibuat', description: `Kode: ${cleanCode}` });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-stone-900">
            {mode === 'rw' ? 'Data Warga & KK Lintas RT' : 'Data Warga & KK RT'}
          </h2>
          <p className="text-sm text-stone-600 mt-0.5">
            Data pribadi warga terpisah per RT dan tidak ditampilkan di halaman publik. Verifikasi pendaftaran baru dari link undangan.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            onClick={() => {
              const targetRt = mode === 'rt' && fixedRtId ? fixedRtId : data.rtUnits[0]?.id || 'rt-01';
              setInviteForm({
                rtId: targetRt,
                code: `KLP-${targetRt.toUpperCase()}-${Math.random().toString(36).slice(2, 5).toUpperCase()}`,
                label: `Undangan ${getScopeLabel(targetRt, data.rtUnits)}`,
              });
              setInviteOpen(true);
            }}
            className="rounded-xl gap-1.5 border-emerald-800 text-emerald-900 hover:bg-emerald-50"
          >
            <Link2 className="w-4 h-4" />
            Link Undangan
          </Button>
          <Button onClick={openCreate} className="bg-emerald-800 hover:bg-emerald-900 text-white rounded-xl gap-1.5">
            <Plus className="w-4 h-4" />
            Tambah KK / Warga
          </Button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold uppercase text-stone-500">
            <span>KK Tercatat</span>
            <Home className="w-4 h-4 text-emerald-700" />
          </div>
          <p className="text-2xl font-extrabold text-stone-900 mt-2">{filtered.length} KK</p>
        </div>
        <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold uppercase text-stone-500">
            <span>Jiwa Terverifikasi</span>
            <Users className="w-4 h-4 text-emerald-700" />
          </div>
          <p className="text-2xl font-extrabold text-emerald-800 mt-2">{totalMembers} jiwa</p>
        </div>
        <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold uppercase text-stone-500">
            <span>Menunggu Verifikasi</span>
            <Clock className="w-4 h-4 text-amber-600" />
          </div>
          <p className="text-2xl font-extrabold text-amber-700 mt-2">{pendingCount}</p>
        </div>
      </div>

      {/* Invite Links Strip */}
      <div className="bg-emerald-50/70 border border-emerald-200/80 rounded-2xl p-4 space-y-3">
        <div className="flex items-center justify-between">
          <p className="text-xs font-bold uppercase tracking-wider text-emerald-900 flex items-center gap-1.5">
            <Link2 className="w-3.5 h-3.5" /> Link Undangan Pendaftaran Warga Aktif
          </p>
        </div>
        {visibleInvites.length === 0 ? (
          <p className="text-xs text-stone-600">Belum ada link undangan. Buat link baru agar warga bisa mendaftar mandiri.</p>
        ) : (
          <div className="grid sm:grid-cols-2 gap-3">
            {visibleInvites.map((inv) => (
              <div key={inv.id} className="bg-white rounded-xl border border-emerald-200 p-3 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <code className="text-xs font-bold text-emerald-900 bg-emerald-50 px-2 py-0.5 rounded font-mono">
                      {inv.code}
                    </code>
                    <Badge variant="outline" className="text-[10px]">
                      {getScopeLabel(inv.rtId, data.rtUnits)}
                    </Badge>
                    {!inv.active && (
                      <Badge className="bg-stone-200 text-stone-700 hover:bg-stone-200 text-[10px]">Nonaktif</Badge>
                    )}
                  </div>
                  <p className="text-[11px] text-stone-500 mt-1 truncate">
                    {inv.label} &middot; {inv.usedCount} pendaftaran
                  </p>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    title="Salin link undangan"
                    onClick={() => handleCopyInvite(inv.code)}
                    className="p-2 rounded-lg text-emerald-800 hover:bg-emerald-50"
                  >
                    <Copy className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    title={inv.active ? 'Nonaktifkan' : 'Aktifkan'}
                    onClick={() => toggleInviteLink(inv.id, !inv.active)}
                    className="text-[11px] font-bold px-2 py-1 rounded-lg border border-stone-200 hover:bg-stone-50"
                  >
                    {inv.active ? 'Off' : 'On'}
                  </button>
                  <button
                    type="button"
                    title="Hapus"
                    onClick={() => deleteInviteLink(inv.id)}
                    className="p-1.5 rounded-lg text-stone-500 hover:bg-rose-50 hover:text-rose-700"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-stone-200 p-4 flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama kepala keluarga, alamat, atau No. KK..."
            className="pl-9 rounded-xl"
          />
        </div>
        {mode === 'rw' && (
          <Select value={rtFilter} onValueChange={setRtFilter}>
            <SelectTrigger className="w-full md:w-36 rounded-xl">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Semua RT</SelectItem>
              {data.rtUnits.map((rt) => (
                <SelectItem key={rt.id} value={rt.id}>{rt.code}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
        <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v as 'all' | ResidentVerificationStatus)}>
          <SelectTrigger className="w-full md:w-44 rounded-xl">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Semua Status</SelectItem>
            <SelectItem value="verified">Terverifikasi</SelectItem>
            <SelectItem value="pending">Menunggu Verifikasi</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-stone-200 overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-stone-50 border-b border-stone-200 text-xs uppercase text-stone-500">
              <tr>
                {mode === 'rw' && <th className="px-4 py-3 font-bold">RT</th>}
                <th className="px-4 py-3 font-bold">Kepala Keluarga &amp; KK</th>
                <th className="px-4 py-3 font-bold">Alamat &amp; Kontak</th>
                <th className="px-4 py-3 font-bold text-center">Anggota</th>
                <th className="px-4 py-3 font-bold">Status</th>
                <th className="px-4 py-3 font-bold text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={mode === 'rw' ? 6 : 5} className="px-4 py-10 text-center text-stone-500">
                    Belum ada data warga yang sesuai filter.
                  </td>
                </tr>
              ) : (
                filtered.map((r) => (
                  <tr key={r.id} className="hover:bg-stone-50/70">
                    {mode === 'rw' && (
                      <td className="px-4 py-3 whitespace-nowrap">
                        <Badge variant="outline" className="font-bold">
                          {getScopeLabel(r.rtId, data.rtUnits)}
                        </Badge>
                      </td>
                    )}
                    <td className="px-4 py-3 min-w-[200px]">
                      <p className="font-bold text-stone-900">{r.headOfFamily}</p>
                      <p className="text-xs text-stone-500 font-mono">
                        KK: {r.familyCardNo} &middot; NIK: ****{r.nikLast4 || '----'}
                      </p>
                    </td>
                    <td className="px-4 py-3 min-w-[200px]">
                      <p className="text-stone-800">{r.address || '-'}</p>
                      <p className="text-xs text-stone-500">{r.phone || '-'}</p>
                    </td>
                    <td className="px-4 py-3 text-center font-bold text-stone-800">{r.memberCount}</td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <Badge
                        className={
                          r.status === 'verified'
                            ? 'bg-emerald-100 text-emerald-900 hover:bg-emerald-100 border border-emerald-200'
                            : 'bg-amber-100 text-amber-900 hover:bg-amber-100 border border-amber-200'
                        }
                      >
                        {r.status === 'verified' ? 'Terverifikasi' : 'Menunggu'}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1">
                        {r.status === 'pending' && (
                          <Button
                            size="sm"
                            onClick={() => {
                              setResidentStatus(r.id, 'verified');
                              toast({ title: `${r.headOfFamily} terverifikasi` });
                            }}
                            className="h-8 rounded-lg bg-emerald-800 hover:bg-emerald-900 text-white text-xs gap-1"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" /> Verifikasi
                          </Button>
                        )}
                        <button
                          type="button"
                          onClick={() => openEdit(r)}
                          className="p-2 rounded-lg text-stone-600 hover:bg-stone-100"
                          title="Edit"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (window.confirm(`Hapus data "${r.headOfFamily}"?`)) {
                              deleteResident(r.id);
                              toast({ title: 'Data warga dihapus' });
                            }
                          }}
                          className="p-2 rounded-lg text-stone-600 hover:bg-rose-50 hover:text-rose-700"
                          title="Hapus"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Resident Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg rounded-2xl">
          <DialogHeader>
            <DialogTitle>{editing ? 'Edit Data Warga' : 'Tambah KK / Warga'}</DialogTitle>
            <DialogDescription>
              Simpan data dasar keluarga dengan masking NIK/KK untuk keamanan privasi.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid sm:grid-cols-2 gap-3">
              {mode === 'rw' && (
                <div>
                  <Label htmlFor="res-rt">Unit RT</Label>
                  <Select value={form.rtId} onValueChange={(v) => setForm((p) => ({ ...p, rtId: v }))}>
                    <SelectTrigger id="res-rt" className="mt-1 rounded-xl"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {data.rtUnits.map((rt) => (
                        <SelectItem key={rt.id} value={rt.id}>{rt.code}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
              <div>
                <Label htmlFor="res-kk">No. KK (boleh dimasking)</Label>
                <Input
                  id="res-kk"
                  value={form.familyCardNo}
                  onChange={(e) => setForm((p) => ({ ...p, familyCardNo: e.target.value }))}
                  className="mt-1 rounded-xl font-mono"
                  required
                />
              </div>
              <div>
                <Label htmlFor="res-head">Nama Kepala Keluarga</Label>
                <Input
                  id="res-head"
                  value={form.headOfFamily}
                  onChange={(e) => setForm((p) => ({ ...p, headOfFamily: e.target.value }))}
                  className="mt-1 rounded-xl"
                  required
                />
              </div>
              <div>
                <Label htmlFor="res-nik">4 Digit Akhir NIK</Label>
                <Input
                  id="res-nik"
                  maxLength={4}
                  placeholder="1234"
                  value={form.nikLast4}
                  onChange={(e) => setForm((p) => ({ ...p, nikLast4: e.target.value.replace(/\D/g, '') }))}
                  className="mt-1 rounded-xl font-mono"
                />
              </div>
              <div>
                <Label htmlFor="res-phone">No. HP / WhatsApp</Label>
                <Input
                  id="res-phone"
                  value={form.phone}
                  onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
                  className="mt-1 rounded-xl"
                />
              </div>
              <div>
                <Label htmlFor="res-members">Jumlah Anggota KK</Label>
                <Input
                  id="res-members"
                  type="number"
                  min={1}
                  value={form.memberCount}
                  onChange={(e) => setForm((p) => ({ ...p, memberCount: e.target.value }))}
                  className="mt-1 rounded-xl"
                />
              </div>
            </div>
            <div>
              <Label htmlFor="res-addr">Alamat / Gang</Label>
              <Input
                id="res-addr"
                value={form.address}
                onChange={(e) => setForm((p) => ({ ...p, address: e.target.value }))}
                className="mt-1 rounded-xl"
              />
            </div>
            <div>
              <Label htmlFor="res-status">Status Verifikasi</Label>
              <Select value={form.status} onValueChange={(v) => setForm((p) => ({ ...p, status: v as ResidentVerificationStatus }))}>
                <SelectTrigger id="res-status" className="mt-1 rounded-xl"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="verified">Terverifikasi</SelectItem>
                  <SelectItem value="pending">Menunggu Verifikasi</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)} className="rounded-xl">Batal</Button>
              <Button type="submit" className="bg-emerald-800 hover:bg-emerald-900 text-white rounded-xl">Simpan</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Invite Dialog */}
      <Dialog open={inviteOpen} onOpenChange={setInviteOpen}>
        <DialogContent className="max-w-md rounded-2xl">
          <DialogHeader>
            <DialogTitle>Buat Link Undangan Warga</DialogTitle>
            <DialogDescription>
              Warga yang membuka link undangan dapat mendaftar mandiri dan menunggu verifikasi pengurus.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreateInvite} className="space-y-4">
            {mode === 'rw' && (
              <div>
                <Label htmlFor="inv-rt">Untuk Unit RT</Label>
                <Select value={inviteForm.rtId} onValueChange={(v) => setInviteForm((p) => ({ ...p, rtId: v }))}>
                  <SelectTrigger id="inv-rt" className="mt-1 rounded-xl"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {data.rtUnits.map((rt) => (
                      <SelectItem key={rt.id} value={rt.id}>{rt.code}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
            <div>
              <Label htmlFor="inv-code">Kode Undangan</Label>
              <Input
                id="inv-code"
                value={inviteForm.code}
                onChange={(e) => setInviteForm((p) => ({ ...p, code: e.target.value }))}
                className="mt-1 rounded-xl font-mono uppercase"
                required
              />
            </div>
            <div>
              <Label htmlFor="inv-label">Label / Keterangan</Label>
              <Input
                id="inv-label"
                value={inviteForm.label}
                onChange={(e) => setInviteForm((p) => ({ ...p, label: e.target.value }))}
                className="mt-1 rounded-xl"
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setInviteOpen(false)} className="rounded-xl">Batal</Button>
              <Button type="submit" className="bg-emerald-800 hover:bg-emerald-900 text-white rounded-xl">Buat Link</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};
