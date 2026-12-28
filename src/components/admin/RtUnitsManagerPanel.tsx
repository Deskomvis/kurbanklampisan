import React, { useState } from 'react';
import {
  Plus,
  Pencil,
  Trash2,
  Building2,
  Users,
  Phone,
  Home,
} from 'lucide-react';
import { useRwPortal } from '@/contexts/RwPortalContext';
import { RtUnit } from '@/types/rwPortal';
import { computeFinanceSummary, formatRupiah } from '@/lib/rwFormat';
import { Button } from '@/components/ui/button';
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
import { useToast } from '@/hooks/use-toast';

interface RtUnitsManagerPanelProps {
  mode: 'rw' | 'rt';
  fixedRtId?: string;
}

export const RtUnitsManagerPanel: React.FC<RtUnitsManagerPanelProps> = ({
  mode,
  fixedRtId,
}) => {
  const { data, addRtUnit, updateRtUnit, deleteRtUnit, updateRwProfile } = useRwPortal();
  const { toast } = useToast();

  const [rwForm, setRwForm] = useState({
    rwName: data.rwName,
    rwPeriod: data.rwPeriod,
    rwDescription: data.rwDescription,
  });

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<RtUnit | null>(null);
  const [form, setForm] = useState({
    code: '',
    name: '',
    leaderName: '',
    contactPhone: '',
    householdsCount: '0',
    residentsCount: '0',
    description: '',
  });

  const visibleUnits =
    mode === 'rt' && fixedRtId
      ? data.rtUnits.filter((r) => r.id === fixedRtId)
      : data.rtUnits;

  const openCreate = () => {
    const nextIdx = String(data.rtUnits.length + 1).padStart(2, '0');
    setEditing(null);
    setForm({
      code: `RT ${nextIdx}`,
      name: `RT ${nextIdx} / RW 10 Klampisan`,
      leaderName: '',
      contactPhone: '',
      householdsCount: '0',
      residentsCount: '0',
      description: '',
    });
    setDialogOpen(true);
  };

  const openEdit = (unit: RtUnit) => {
    setEditing(unit);
    setForm({
      code: unit.code,
      name: unit.name,
      leaderName: unit.leaderName,
      contactPhone: unit.contactPhone,
      householdsCount: String(unit.householdsCount),
      residentsCount: String(unit.residentsCount),
      description: unit.description,
    });
    setDialogOpen(true);
  };

  const handleSaveRw = (e: React.FormEvent) => {
    e.preventDefault();
    updateRwProfile({
      rwName: rwForm.rwName.trim() || data.rwName,
      rwPeriod: rwForm.rwPeriod.trim() || data.rwPeriod,
      rwDescription: rwForm.rwDescription.trim(),
    });
    toast({ title: 'Profil RW 10 diperbarui' });
  };

  const handleSubmitRt = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.code.trim() || !form.name.trim()) {
      toast({
        title: 'Data belum lengkap',
        description: 'Kode dan nama RT wajib diisi.',
        variant: 'destructive',
      });
      return;
    }

    const payload = {
      code: form.code.trim().toUpperCase(),
      name: form.name.trim(),
      leaderName: form.leaderName.trim(),
      contactPhone: form.contactPhone.trim(),
      householdsCount: Math.max(0, Number(form.householdsCount) || 0),
      residentsCount: Math.max(0, Number(form.residentsCount) || 0),
      description: form.description.trim(),
    };

    if (editing) {
      updateRtUnit(editing.id, payload);
      toast({ title: `Profil ${payload.code} diperbarui` });
    } else {
      addRtUnit(payload);
      toast({ title: `${payload.code} berhasil ditambahkan` });
    }
    setDialogOpen(false);
  };

  const handleDelete = (unit: RtUnit) => {
    if (!window.confirm(`Hapus unit ${unit.code}? Data transaksi/pengumuman lama tidak ikut terhapus.`)) {
      return;
    }
    deleteRtUnit(unit.id);
    toast({ title: `${unit.code} dihapus dari daftar unit` });
  };

  return (
    <div className="space-y-6">
      {mode === 'rw' && (
        <form
          onSubmit={handleSaveRw}
          className="bg-white rounded-2xl border border-stone-200 p-6 shadow-xs space-y-4"
        >
          <div>
            <h2 className="text-lg font-extrabold text-stone-900">Profil Induk RW 10</h2>
            <p className="text-sm text-stone-500">
              Informasi umum yang ditampilkan pada portal transparansi RW.
            </p>
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="rw-name">Nama RW</Label>
              <Input
                id="rw-name"
                value={rwForm.rwName}
                onChange={(e) => setRwForm((p) => ({ ...p, rwName: e.target.value }))}
                className="mt-1 rounded-xl"
              />
            </div>
            <div>
              <Label htmlFor="rw-period">Periode Kepengurusan</Label>
              <Input
                id="rw-period"
                value={rwForm.rwPeriod}
                onChange={(e) => setRwForm((p) => ({ ...p, rwPeriod: e.target.value }))}
                className="mt-1 rounded-xl"
              />
            </div>
          </div>
          <div>
            <Label htmlFor="rw-desc">Deskripsi Wilayah</Label>
            <Textarea
              id="rw-desc"
              rows={2}
              value={rwForm.rwDescription}
              onChange={(e) => setRwForm((p) => ({ ...p, rwDescription: e.target.value }))}
              className="mt-1 rounded-xl"
            />
          </div>
          <div className="flex justify-end">
            <Button type="submit" className="bg-emerald-800 hover:bg-emerald-900 text-white rounded-xl">
              Simpan Profil RW
            </Button>
          </div>
        </form>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-stone-900">
            {mode === 'rw' ? 'Daftar Unit RT di Bawah RW 10' : 'Profil & Rekap Warga RT'}
          </h2>
          <p className="text-sm text-stone-600 mt-0.5">
            {mode === 'rw'
              ? 'Kelola data dasar setiap RT (Ketua RT, jumlah KK, jumlah warga). Anda bisa menambah RT baru kapan saja.'
              : 'Perbarui informasi dasar RT, kontak Ketua RT, serta jumlah KK dan warga terkini.'}
          </p>
        </div>
        {mode === 'rw' && (
          <Button
            onClick={openCreate}
            className="bg-emerald-800 hover:bg-emerald-900 text-white rounded-xl gap-2 shrink-0"
          >
            <Plus className="w-4 h-4" />
            Tambah RT Baru
          </Button>
        )}
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        {visibleUnits.map((unit) => {
          const finSum = computeFinanceSummary(
            data.finances.filter((f) => f.scope === unit.id && f.status === 'published'),
          );
          const offCount = data.officers.filter(
            (o) => o.scope === unit.id && o.status === 'published',
          ).length;

          return (
            <div
              key={unit.id}
              className="bg-white rounded-2xl border border-stone-200 p-6 shadow-xs flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold bg-emerald-50 text-emerald-800 border border-emerald-200 px-2.5 py-0.5 rounded-full">
                      <Building2 className="w-3.5 h-3.5" />
                      {unit.code}
                    </span>
                    <h3 className="text-lg font-extrabold text-stone-900 mt-2">{unit.name}</h3>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      title="Edit profil RT"
                      onClick={() => openEdit(unit)}
                      className="p-2 rounded-lg text-stone-600 hover:bg-stone-100 hover:text-stone-900"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    {mode === 'rw' && data.rtUnits.length > 1 && (
                      <button
                        type="button"
                        title="Hapus RT"
                        onClick={() => handleDelete(unit)}
                        className="p-2 rounded-lg text-stone-600 hover:bg-rose-50 hover:text-rose-700"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                <p className="text-sm text-stone-600 mt-2 leading-relaxed">
                  {unit.description || 'Belum ada keterangan wilayah.'}
                </p>

                <div className="mt-4 space-y-1.5 text-sm text-stone-700">
                  <p className="flex items-center gap-2">
                    <Users className="w-4 h-4 text-emerald-700" />
                    <span>Ketua: <strong>{unit.leaderName || '-'}</strong></span>
                  </p>
                  {unit.contactPhone && (
                    <p className="flex items-center gap-2">
                      <Phone className="w-4 h-4 text-emerald-700" />
                      <span>{unit.contactPhone}</span>
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-3 gap-2 mt-4 pt-4 border-t border-stone-100 text-center">
                  <div className="rounded-xl bg-stone-50 p-2.5">
                    <p className="text-[11px] font-bold uppercase text-stone-500">KK</p>
                    <p className="text-lg font-extrabold text-stone-900">{unit.householdsCount}</p>
                  </div>
                  <div className="rounded-xl bg-stone-50 p-2.5">
                    <p className="text-[11px] font-bold uppercase text-stone-500">Warga</p>
                    <p className="text-lg font-extrabold text-stone-900">{unit.residentsCount}</p>
                  </div>
                  <div className="rounded-xl bg-stone-50 p-2.5">
                    <p className="text-[11px] font-bold uppercase text-stone-500">Pengurus</p>
                    <p className="text-lg font-extrabold text-stone-900">{offCount}</p>
                  </div>
                </div>

                <div className="mt-3 flex items-center justify-between text-xs text-stone-500 bg-emerald-50/60 border border-emerald-100 rounded-xl px-3 py-2">
                  <span className="inline-flex items-center gap-1 font-medium text-emerald-900">
                    <Home className="w-3.5 h-3.5" /> Saldo Kas Terbit
                  </span>
                  <strong className="text-emerald-900">{formatRupiah(finSum.saldo)}</strong>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg rounded-2xl">
          <DialogHeader>
            <DialogTitle>{editing ? `Edit ${editing.code}` : 'Tambah Unit RT Baru'}</DialogTitle>
            <DialogDescription>
              Data KK dan warga digunakan untuk statistik gabungan lintas RT pada panel RW.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmitRt} className="space-y-4">
            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <Label htmlFor="rt-code">Kode RT</Label>
                <Input
                  id="rt-code"
                  placeholder="RT 03"
                  value={form.code}
                  onChange={(e) => setForm((p) => ({ ...p, code: e.target.value }))}
                  className="mt-1 rounded-xl"
                  required
                />
              </div>
              <div>
                <Label htmlFor="rt-name">Nama Lengkap</Label>
                <Input
                  id="rt-name"
                  placeholder="RT 03 / RW 10 Klampisan"
                  value={form.name}
                  onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                  className="mt-1 rounded-xl"
                  required
                />
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <Label htmlFor="rt-leader">Nama Ketua RT</Label>
                <Input
                  id="rt-leader"
                  placeholder="Bp. ..."
                  value={form.leaderName}
                  onChange={(e) => setForm((p) => ({ ...p, leaderName: e.target.value }))}
                  className="mt-1 rounded-xl"
                />
              </div>
              <div>
                <Label htmlFor="rt-phone">No. HP / WhatsApp</Label>
                <Input
                  id="rt-phone"
                  placeholder="+628..."
                  value={form.contactPhone}
                  onChange={(e) => setForm((p) => ({ ...p, contactPhone: e.target.value }))}
                  className="mt-1 rounded-xl"
                />
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <Label htmlFor="rt-kk">Jumlah KK</Label>
                <Input
                  id="rt-kk"
                  type="number"
                  min={0}
                  value={form.householdsCount}
                  onChange={(e) => setForm((p) => ({ ...p, householdsCount: e.target.value }))}
                  className="mt-1 rounded-xl"
                />
              </div>
              <div>
                <Label htmlFor="rt-res">Jumlah Jiwa / Warga</Label>
                <Input
                  id="rt-res"
                  type="number"
                  min={0}
                  value={form.residentsCount}
                  onChange={(e) => setForm((p) => ({ ...p, residentsCount: e.target.value }))}
                  className="mt-1 rounded-xl"
                />
              </div>
            </div>

            <div>
              <Label htmlFor="rt-desc">Keterangan Wilayah</Label>
              <Textarea
                id="rt-desc"
                rows={2}
                placeholder="Batas wilayah, fasilitas umum utama..."
                value={form.description}
                onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                className="mt-1 rounded-xl"
              />
            </div>

            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)} className="rounded-xl">
                Batal
              </Button>
              <Button type="submit" className="bg-emerald-800 hover:bg-emerald-900 text-white rounded-xl">
                {editing ? 'Simpan Perubahan' : 'Tambah RT'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};
