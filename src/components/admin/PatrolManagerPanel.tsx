import React, { useMemo, useState } from 'react';
import {
  Plus,
  CheckCircle2,
  XCircle,
  Shield,
  Calendar,
  MapPin,
  Trash2,
  Pencil,
} from 'lucide-react';
import { useRwPortal } from '@/contexts/RwPortalContext';
import { PatrolDay, PatrolSchedule } from '@/types/rwPortal';
import { formatTanggalPendek, getScopeLabel, todayIso } from '@/lib/rwFormat';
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

const DAYS: PatrolDay[] = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'];

interface PatrolManagerPanelProps {
  mode: 'rw' | 'rt';
  fixedRtId?: string;
}

export const PatrolManagerPanel: React.FC<PatrolManagerPanelProps> = ({ mode, fixedRtId }) => {
  const { data, addPatrol, updatePatrol, deletePatrol } = useRwPortal();
  const { toast } = useToast();

  const [rtFilter, setRtFilter] = useState<string>(mode === 'rt' && fixedRtId ? fixedRtId : 'all');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<PatrolSchedule | null>(null);
  const [form, setForm] = useState({
    rtId: mode === 'rt' && fixedRtId ? fixedRtId : data.rtUnits[0]?.id || 'rt-01',
    dayOfWeek: 'Senin' as PatrolDay,
    postName: 'Pos Kamling',
    scheduleDate: todayIso(),
    membersText: '',
    notes: '',
  });

  const schedules = useMemo(() => {
    const base =
      mode === 'rt' && fixedRtId
        ? data.patrolSchedules.filter((p) => p.rtId === fixedRtId)
        : data.patrolSchedules.filter((p) => (rtFilter === 'all' ? true : p.rtId === rtFilter));
    return [...base].sort((a, b) => DAYS.indexOf(a.dayOfWeek) - DAYS.indexOf(b.dayOfWeek));
  }, [data.patrolSchedules, mode, fixedRtId, rtFilter]);

  const openCreate = () => {
    const targetRt = mode === 'rt' && fixedRtId ? fixedRtId : data.rtUnits[0]?.id || 'rt-01';
    setEditing(null);
    setForm({
      rtId: targetRt,
      dayOfWeek: 'Rabu',
      postName: `Pos Kamling ${getScopeLabel(targetRt, data.rtUnits)}`,
      scheduleDate: todayIso(),
      membersText: '',
      notes: '',
    });
    setDialogOpen(true);
  };

  const openEdit = (p: PatrolSchedule) => {
    setEditing(p);
    setForm({
      rtId: p.rtId,
      dayOfWeek: p.dayOfWeek,
      postName: p.postName,
      scheduleDate: p.scheduleDate,
      membersText: p.members.map((m) => m.name).join('\n'),
      notes: p.notes || '',
    });
    setDialogOpen(true);
  };

  const handleToggleAttendance = (p: PatrolSchedule, idx: number) => {
    const nextMembers = p.members.map((m, i) => (i === idx ? { ...m, attended: !m.attended } : m));
    updatePatrol(p.id, { members: nextMembers });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const names = form.membersText
      .split(/\r?\n|,/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (names.length === 0) {
      toast({ title: 'Daftar petugas kosong', description: 'Isi minimal 1 nama warga.', variant: 'destructive' });
      return;
    }
    const existingMap = new Map(editing?.members.map((m) => [m.name.toLowerCase(), m]) || []);
    const members = names.map((name) => {
      const prev = existingMap.get(name.toLowerCase());
      return prev ? prev : { name, attended: false };
    });

    const payload = {
      rtId: mode === 'rt' && fixedRtId ? fixedRtId : form.rtId,
      dayOfWeek: form.dayOfWeek,
      postName: form.postName.trim() || 'Pos Kamling',
      scheduleDate: form.scheduleDate,
      members,
      notes: form.notes.trim() || undefined,
    };

    if (editing) {
      updatePatrol(editing.id, payload);
      toast({ title: 'Jadwal ronda diperbarui' });
    } else {
      addPatrol(payload);
      toast({ title: 'Jadwal ronda ditambahkan' });
    }
    setDialogOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-stone-900">Jadwal Ronda &amp; Absensi Kehadiran</h2>
          <p className="text-sm text-stone-600 mt-0.5">
            Klik nama petugas untuk menandai kehadiran piket ronda malam secara cepat.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {mode === 'rw' && (
            <Select value={rtFilter} onValueChange={setRtFilter}>
              <SelectTrigger className="w-36 rounded-xl bg-white"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Semua RT</SelectItem>
                {data.rtUnits.map((rt) => <SelectItem key={rt.id} value={rt.id}>{rt.code}</SelectItem>)}
              </SelectContent>
            </Select>
          )}
          <Button onClick={openCreate} className="bg-emerald-800 hover:bg-emerald-900 text-white rounded-xl gap-1.5 shrink-0">
            <Plus className="w-4 h-4" />
            Tambah Jadwal
          </Button>
        </div>
      </div>

      {schedules.length === 0 ? (
        <div className="bg-white rounded-2xl border border-stone-200 p-12 text-center">
          <Shield className="w-10 h-10 text-stone-300 mx-auto mb-3" />
          <p className="font-bold text-stone-700">Belum ada jadwal ronda.</p>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {schedules.map((p) => {
            const presentCount = p.members.filter((m) => m.attended).length;
            const pct = p.members.length > 0 ? Math.round((presentCount / p.members.length) * 100) : 0;
            return (
              <div key={p.id} className="bg-white rounded-2xl border border-stone-200 p-5 shadow-xs space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge className="bg-emerald-900 text-white hover:bg-emerald-900">Malam {p.dayOfWeek}</Badge>
                      <Badge variant="outline" className="font-bold">{getScopeLabel(p.rtId, data.rtUnits)}</Badge>
                      <span className="text-xs font-bold text-emerald-800">{presentCount}/{p.members.length} Hadir ({pct}%)</span>
                    </div>
                    <h3 className="font-extrabold text-stone-900 text-lg mt-2 flex items-center gap-1.5">
                      <MapPin className="w-4 h-4 text-emerald-700 shrink-0" />
                      {p.postName}
                    </h3>
                    <p className="text-xs text-stone-500 flex items-center gap-1 mt-0.5">
                      <Calendar className="w-3.5 h-3.5" /> Piket terakhir: {formatTanggalPendek(p.scheduleDate)}
                    </p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button type="button" onClick={() => openEdit(p)} className="p-2 rounded-lg text-stone-600 hover:bg-stone-100" title="Edit">
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (window.confirm(`Hapus jadwal ronda ${p.dayOfWeek}?`)) deletePatrol(p.id);
                      }}
                      className="p-2 rounded-lg text-stone-500 hover:bg-rose-50 hover:text-rose-700"
                      title="Hapus"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  {p.members.map((m, idx) => (
                    <button
                      key={`${p.id}-${m.name}-${idx}`}
                      type="button"
                      onClick={() => handleToggleAttendance(p, idx)}
                      className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-sm transition-colors text-left ${
                        m.attended
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                          : 'bg-stone-50 border-stone-200 text-stone-600 hover:bg-stone-100'
                      }`}
                    >
                      <span className="font-semibold">{m.name}</span>
                      <span className="inline-flex items-center gap-1 text-xs font-bold shrink-0">
                        {m.attended ? (
                          <><CheckCircle2 className="w-4 h-4 text-emerald-700" /> Hadir</>
                        ) : (
                          <><XCircle className="w-4 h-4 text-stone-400" /> Absen</>
                        )}
                      </span>
                    </button>
                  ))}
                </div>

                {p.notes && <p className="text-xs text-stone-500 border-t border-stone-100 pt-2.5">{p.notes}</p>}
              </div>
            );
          })}
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-md rounded-2xl">
          <DialogHeader>
            <DialogTitle>{editing ? 'Edit Jadwal Ronda' : 'Tambah Jadwal Ronda'}</DialogTitle>
            <DialogDescription>Masukkan nama petugas ronda satu per baris.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              {mode === 'rw' && (
                <div>
                  <Label htmlFor="pat-rt">Unit RT</Label>
                  <Select value={form.rtId} onValueChange={(v) => setForm((p) => ({ ...p, rtId: v }))}>
                    <SelectTrigger id="pat-rt" className="mt-1 rounded-xl"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {data.rtUnits.map((rt) => <SelectItem key={rt.id} value={rt.id}>{rt.code}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              )}
              <div>
                <Label htmlFor="pat-day">Hari Piket</Label>
                <Select value={form.dayOfWeek} onValueChange={(v) => setForm((p) => ({ ...p, dayOfWeek: v as PatrolDay }))}>
                  <SelectTrigger id="pat-day" className="mt-1 rounded-xl"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {DAYS.map((d) => <SelectItem key={d} value={d}>{d}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="pat-post">Nama Pos</Label>
                <Input id="pat-post" value={form.postName} onChange={(e) => setForm((p) => ({ ...p, postName: e.target.value }))} className="mt-1 rounded-xl" required />
              </div>
              <div>
                <Label htmlFor="pat-date">Tanggal Piket</Label>
                <Input id="pat-date" type="date" value={form.scheduleDate} onChange={(e) => setForm((p) => ({ ...p, scheduleDate: e.target.value }))} className="mt-1 rounded-xl" required />
              </div>
            </div>
            <div>
              <Label htmlFor="pat-members">Daftar Petugas (1 nama per baris)</Label>
              <Textarea id="pat-members" rows={4} value={form.membersText} onChange={(e) => setForm((p) => ({ ...p, membersText: e.target.value }))} placeholder={'Bp. Parjan\nBp. Joko\nBp. Tarmo'} className="mt-1 rounded-xl" required />
            </div>
            <div>
              <Label htmlFor="pat-notes">Catatan (opsional)</Label>
              <Input id="pat-notes" value={form.notes} onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))} className="mt-1 rounded-xl" />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)} className="rounded-xl">Batal</Button>
              <Button type="submit" className="bg-emerald-800 hover:bg-emerald-900 text-white rounded-xl">Simpan Jadwal</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};
