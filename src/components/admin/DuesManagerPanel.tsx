import React, { useMemo, useState } from 'react';
import {
  Plus,
  CheckCircle2,
  AlertCircle,
  Clock,
  Sparkles,
  Trash2,
  Search,
} from 'lucide-react';
import { useRwPortal } from '@/contexts/RwPortalContext';
import { DuesBill, DuesStatus } from '@/types/rwPortal';
import { formatRupiah, formatTanggalPendek, getScopeLabel, todayIso } from '@/lib/rwFormat';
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

const STATUS_BADGE: Record<DuesStatus, { label: string; cls: string }> = {
  lunas: { label: 'Lunas', cls: 'bg-emerald-100 text-emerald-900 border-emerald-200' },
  menunggu_verifikasi: { label: 'Cek Bukti', cls: 'bg-blue-100 text-blue-900 border-blue-200' },
  belum_bayar: { label: 'Tunggakan', cls: 'bg-rose-100 text-rose-800 border-rose-200' },
};

interface DuesManagerPanelProps {
  mode: 'rw' | 'rt';
  fixedRtId?: string;
}

export const DuesManagerPanel: React.FC<DuesManagerPanelProps> = ({ mode, fixedRtId }) => {
  const { data, addDuesBill, generateDuesForRt, markDuesStatus, deleteDuesBill } = useRwPortal();
  const { toast } = useToast();

  const [rtFilter, setRtFilter] = useState<string>(mode === 'rt' && fixedRtId ? fixedRtId : 'all');
  const [statusFilter, setStatusFilter] = useState<'all' | DuesStatus>('all');
  const [search, setSearch] = useState('');

  const [addOpen, setAddOpen] = useState(false);
  const [genOpen, setGenOpen] = useState(false);
  const [form, setForm] = useState({
    rtId: mode === 'rt' && fixedRtId ? fixedRtId : data.rtUnits[0]?.id || 'rt-01',
    familyName: '',
    title: 'Iuran Tarikan Sampah',
    period: 'Januari 2027',
    amount: '20000',
    dueDate: todayIso(),
  });
  const [genForm, setGenForm] = useState({
    rtId: mode === 'rt' && fixedRtId ? fixedRtId : data.rtUnits[0]?.id || 'rt-01',
    title: 'Iuran Tarikan Sampah',
    period: 'Januari 2027',
    amount: '20000',
    dueDate: '2027-01-25',
  });

  const baseBills = useMemo(() => {
    if (mode === 'rt' && fixedRtId) return data.duesBills.filter((d) => d.rtId === fixedRtId);
    return data.duesBills;
  }, [data.duesBills, mode, fixedRtId]);

  const filtered = useMemo(() => {
    return baseBills
      .filter((d) => (rtFilter === 'all' ? true : d.rtId === rtFilter))
      .filter((d) => (statusFilter === 'all' ? true : d.status === statusFilter))
      .filter((d) => {
        if (!search.trim()) return true;
        const q = search.toLowerCase();
        return (
          d.familyName.toLowerCase().includes(q) ||
          d.title.toLowerCase().includes(q) ||
          d.period.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => b.dueDate.localeCompare(a.dueDate));
  }, [baseBills, rtFilter, statusFilter, search]);

  const stats = useMemo(() => {
    const collected = filtered.filter((d) => d.status === 'lunas').reduce((s, d) => s + d.amount, 0);
    const pendingVerify = filtered.filter((d) => d.status === 'menunggu_verifikasi').length;
    const unpaid = filtered.filter((d) => d.status === 'belum_bayar').reduce((s, d) => s + d.amount, 0);
    return { collected, pendingVerify, unpaid };
  }, [filtered]);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const amount = Math.max(0, Number(form.amount) || 0);
    if (!form.familyName.trim() || amount <= 0) {
      toast({ title: 'Data belum lengkap', description: 'Nama KK dan nominal wajib diisi.', variant: 'destructive' });
      return;
    }
    addDuesBill({
      rtId: mode === 'rt' && fixedRtId ? fixedRtId : form.rtId,
      familyName: form.familyName.trim(),
      title: form.title.trim() || 'Iuran Warga',
      period: form.period.trim() || '-',
      amount,
      dueDate: form.dueDate,
      status: 'belum_bayar',
    });
    setAddOpen(false);
    setForm({ ...form, familyName: '' });
    toast({ title: 'Tagihan iuran ditambahkan' });
  };

  const handleGenerate = (e: React.FormEvent) => {
    e.preventDefault();
    const targetRt = mode === 'rt' && fixedRtId ? fixedRtId : genForm.rtId;
    const amount = Math.max(0, Number(genForm.amount) || 0);
    if (amount <= 0) return;
    const count = generateDuesForRt(targetRt, genForm.title.trim(), genForm.period.trim(), amount, genForm.dueDate);
    setGenOpen(false);
    toast({
      title: count > 0 ? `${count} tagihan massal dibuat` : 'Semua KK sudah punya tagihan periode ini',
      description: `Target: ${getScopeLabel(targetRt, data.rtUnits)} — ${genForm.period}`,
    });
  };

  const handleConfirmPaid = (bill: DuesBill, method: DuesBill['paymentMethod'] = 'Tunai') => {
    markDuesStatus(bill.id, 'lunas', method, bill.referenceNote || `Dikonfirmasi via ${method}`);
    toast({ title: 'Pembayaran ditandai LUNAS', description: `${bill.familyName} — ${formatRupiah(bill.amount)}` });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-stone-900">Iuran Warga &amp; Pantau Tunggakan</h2>
          <p className="text-sm text-stone-600 mt-0.5">
            Buat tagihan per KK atau massal untuk 1 RT, verifikasi pembayaran QRIS/transfer, dan pantau tunggakan otomatis.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            onClick={() => setGenOpen(true)}
            className="rounded-xl gap-1.5 border-emerald-800 text-emerald-900 hover:bg-emerald-50"
          >
            <Sparkles className="w-4 h-4" />
            Generate Tagihan RT
          </Button>
          <Button onClick={() => setAddOpen(true)} className="bg-emerald-800 hover:bg-emerald-900 text-white rounded-xl gap-1.5">
            <Plus className="w-4 h-4" />
            Tambah Tagihan
          </Button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold uppercase text-stone-500">
            <span>Iuran Terkumpul (Lunas)</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-700" />
          </div>
          <p className="text-2xl font-extrabold text-emerald-800 mt-2">{formatRupiah(stats.collected)}</p>
        </div>
        <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold uppercase text-stone-500">
            <span>Total Tunggakan</span>
            <AlertCircle className="w-4 h-4 text-rose-600" />
          </div>
          <p className="text-2xl font-extrabold text-rose-700 mt-2">{formatRupiah(stats.unpaid)}</p>
        </div>
        <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold uppercase text-stone-500">
            <span>Menunggu Verifikasi</span>
            <Clock className="w-4 h-4 text-blue-600" />
          </div>
          <p className="text-2xl font-extrabold text-blue-700 mt-2">{stats.pendingVerify}</p>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-stone-200 p-4 flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama KK, jenis iuran, atau periode..."
            className="pl-9 rounded-xl"
          />
        </div>
        {mode === 'rw' && (
          <Select value={rtFilter} onValueChange={setRtFilter}>
            <SelectTrigger className="w-full md:w-36 rounded-xl"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Semua RT</SelectItem>
              {data.rtUnits.map((rt) => (
                <SelectItem key={rt.id} value={rt.id}>{rt.code}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
        <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v as 'all' | DuesStatus)}>
          <SelectTrigger className="w-full md:w-44 rounded-xl"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Semua Status</SelectItem>
            <SelectItem value="belum_bayar">Tunggakan</SelectItem>
            <SelectItem value="menunggu_verifikasi">Cek Bukti</SelectItem>
            <SelectItem value="lunas">Lunas</SelectItem>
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
                <th className="px-4 py-3 font-bold">Keluarga &amp; Iuran</th>
                <th className="px-4 py-3 font-bold">Jatuh Tempo</th>
                <th className="px-4 py-3 font-bold text-right">Nominal</th>
                <th className="px-4 py-3 font-bold">Status</th>
                <th className="px-4 py-3 font-bold text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={mode === 'rw' ? 6 : 5} className="px-4 py-10 text-center text-stone-500">
                    Belum ada tagihan iuran yang sesuai.
                  </td>
                </tr>
              ) : (
                filtered.map((bill) => {
                  const st = STATUS_BADGE[bill.status];
                  return (
                    <tr key={bill.id} className="hover:bg-stone-50/70">
                      {mode === 'rw' && (
                        <td className="px-4 py-3 whitespace-nowrap">
                          <Badge variant="outline" className="font-bold">
                            {getScopeLabel(bill.rtId, data.rtUnits)}
                          </Badge>
                        </td>
                      )}
                      <td className="px-4 py-3 min-w-[210px]">
                        <p className="font-bold text-stone-900">{bill.familyName}</p>
                        <p className="text-xs text-stone-500">
                          {bill.title} &middot; {bill.period}
                          {bill.paymentMethod ? ` · ${bill.paymentMethod}` : ''}
                        </p>
                        {bill.referenceNote && (
                          <p className="text-[11px] text-blue-700 mt-0.5">{bill.referenceNote}</p>
                        )}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-stone-600">
                        {formatTanggalPendek(bill.dueDate)}
                      </td>
                      <td className="px-4 py-3 text-right font-bold whitespace-nowrap text-stone-900">
                        {formatRupiah(bill.amount)}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <Badge className={`${st.cls} border hover:opacity-100`}>{st.label}</Badge>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          {bill.status !== 'lunas' && (
                            <Button
                              size="sm"
                              onClick={() => handleConfirmPaid(bill, bill.paymentMethod || 'Transfer')}
                              className="h-8 rounded-lg bg-emerald-800 hover:bg-emerald-900 text-white text-xs gap-1"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              {bill.status === 'menunggu_verifikasi' ? 'Setujui Lunas' : 'Tandai Lunas'}
                            </Button>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              if (window.confirm(`Hapus tagihan "${bill.familyName}"?`)) {
                                deleteDuesBill(bill.id);
                              }
                            }}
                            className="p-2 rounded-lg text-stone-500 hover:bg-rose-50 hover:text-rose-700"
                            title="Hapus"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add single bill */}
      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="max-w-md rounded-2xl">
          <DialogHeader>
            <DialogTitle>Tambah Tagihan Iuran</DialogTitle>
            <DialogDescription>Tambahkan tagihan iuran manual untuk satu keluarga.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleAdd} className="space-y-4">
            {mode === 'rw' && (
              <div>
                <Label htmlFor="due-rt">Unit RT</Label>
                <Select value={form.rtId} onValueChange={(v) => setForm((p) => ({ ...p, rtId: v }))}>
                  <SelectTrigger id="due-rt" className="mt-1 rounded-xl"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {data.rtUnits.map((rt) => <SelectItem key={rt.id} value={rt.id}>{rt.code}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            )}
            <div>
              <Label htmlFor="due-fam">Nama Keluarga / KK</Label>
              <Input id="due-fam" placeholder="Keluarga Bp. ..." value={form.familyName} onChange={(e) => setForm((p) => ({ ...p, familyName: e.target.value }))} className="mt-1 rounded-xl" required />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="due-title">Jenis Iuran</Label>
                <Input id="due-title" value={form.title} onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))} className="mt-1 rounded-xl" required />
              </div>
              <div>
                <Label htmlFor="due-period">Periode</Label>
                <Input id="due-period" value={form.period} onChange={(e) => setForm((p) => ({ ...p, period: e.target.value }))} className="mt-1 rounded-xl" required />
              </div>
              <div>
                <Label htmlFor="due-amount">Nominal (Rp)</Label>
                <Input id="due-amount" type="number" min={1} value={form.amount} onChange={(e) => setForm((p) => ({ ...p, amount: e.target.value }))} className="mt-1 rounded-xl" required />
              </div>
              <div>
                <Label htmlFor="due-date">Jatuh Tempo</Label>
                <Input id="due-date" type="date" value={form.dueDate} onChange={(e) => setForm((p) => ({ ...p, dueDate: e.target.value }))} className="mt-1 rounded-xl" required />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setAddOpen(false)} className="rounded-xl">Batal</Button>
              <Button type="submit" className="bg-emerald-800 hover:bg-emerald-900 text-white rounded-xl">Simpan Tagihan</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Generate mass bills */}
      <Dialog open={genOpen} onOpenChange={setGenOpen}>
        <DialogContent className="max-w-md rounded-2xl">
          <DialogHeader>
            <DialogTitle>Generate Tagihan Massal</DialogTitle>
            <DialogDescription>
              Otomatis membuat tagihan untuk seluruh KK terverifikasi di RT yang dipilih (tanpa duplikat).
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleGenerate} className="space-y-4">
            {mode === 'rw' && (
              <div>
                <Label htmlFor="gen-rt">Pilih RT</Label>
                <Select value={genForm.rtId} onValueChange={(v) => setGenForm((p) => ({ ...p, rtId: v }))}>
                  <SelectTrigger id="gen-rt" className="mt-1 rounded-xl"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {data.rtUnits.map((rt) => <SelectItem key={rt.id} value={rt.id}>{rt.code}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            )}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="gen-title">Jenis Iuran</Label>
                <Input id="gen-title" value={genForm.title} onChange={(e) => setGenForm((p) => ({ ...p, title: e.target.value }))} className="mt-1 rounded-xl" required />
              </div>
              <div>
                <Label htmlFor="gen-period">Periode</Label>
                <Input id="gen-period" value={genForm.period} onChange={(e) => setGenForm((p) => ({ ...p, period: e.target.value }))} className="mt-1 rounded-xl" required />
              </div>
              <div>
                <Label htmlFor="gen-amount">Nominal / KK</Label>
                <Input id="gen-amount" type="number" min={1} value={genForm.amount} onChange={(e) => setGenForm((p) => ({ ...p, amount: e.target.value }))} className="mt-1 rounded-xl" required />
              </div>
              <div>
                <Label htmlFor="gen-date">Jatuh Tempo</Label>
                <Input id="gen-date" type="date" value={genForm.dueDate} onChange={(e) => setGenForm((p) => ({ ...p, dueDate: e.target.value }))} className="mt-1 rounded-xl" required />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setGenOpen(false)} className="rounded-xl">Batal</Button>
              <Button type="submit" className="bg-emerald-800 hover:bg-emerald-900 text-white rounded-xl gap-1.5">
                <Sparkles className="w-4 h-4" /> Generate Sekarang
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};
