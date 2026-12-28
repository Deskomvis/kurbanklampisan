import React, { useMemo, useState } from 'react';
import {
  Plus,
  Pencil,
  Trash2,
  Eye,
  EyeOff,
  Wallet,
  ArrowUpCircle,
  ArrowDownCircle,
  Search,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { useRwPortal } from '@/contexts/RwPortalContext';
import {
  FinanceEntry,
  FinanceType,
  PublishStatus,
  ScopeId,
} from '@/types/rwPortal';
import {
  computeFinanceSummary,
  formatRupiah,
  formatTanggalPendek,
  getScopeLabel,
  todayIso,
} from '@/lib/rwFormat';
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

const CATEGORY_PRESETS = [
  'Saldo Awal',
  'Iuran Warga',
  'Iuran Makam & Sosial',
  'Donasi / Swadaya',
  'Fasilitas Umum',
  'Keamanan / Ronda',
  'Kerja Bakti',
  'Pembangunan',
  'Rapat & Sosial',
  'Sosial & Kematian',
  'Lainnya',
];

interface FinanceManagerPanelProps {
  /** 'all' for RW Dashboard (can filter & manage all), or specific RT id for RT Dashboard */
  mode: 'rw' | 'rt';
  fixedScope?: ScopeId;
}

export const FinanceManagerPanel: React.FC<FinanceManagerPanelProps> = ({
  mode,
  fixedScope,
}) => {
  const { data, addFinance, updateFinance, deleteFinance, toggleFinanceStatus, session } =
    useRwPortal();
  const { toast } = useToast();

  const [scopeFilter, setScopeFilter] = useState<string>(mode === 'rt' && fixedScope ? fixedScope : 'all');
  const [statusFilter, setStatusFilter] = useState<'all' | PublishStatus>('all');
  const [typeFilter, setTypeFilter] = useState<'all' | FinanceType>('all');
  const [search, setSearch] = useState('');

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<FinanceEntry | null>(null);
  const [form, setForm] = useState({
    scope: (mode === 'rt' && fixedScope ? fixedScope : 'rw') as ScopeId,
    date: todayIso(),
    type: 'pemasukan' as FinanceType,
    category: 'Iuran Warga',
    description: '',
    amount: '',
    recordedBy: session?.displayName || 'Bendahara',
    status: 'published' as PublishStatus,
  });

  const baseEntries = useMemo(() => {
    if (mode === 'rt' && fixedScope) {
      return data.finances.filter((f) => f.scope === fixedScope);
    }
    return data.finances;
  }, [data.finances, mode, fixedScope]);

  const filteredEntries = useMemo(() => {
    return baseEntries
      .filter((f) => (scopeFilter === 'all' ? true : f.scope === scopeFilter))
      .filter((f) => (statusFilter === 'all' ? true : f.status === statusFilter))
      .filter((f) => (typeFilter === 'all' ? true : f.type === typeFilter))
      .filter((f) => {
        if (!search.trim()) return true;
        const q = search.toLowerCase();
        return (
          f.description.toLowerCase().includes(q) ||
          f.category.toLowerCase().includes(q) ||
          f.recordedBy.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [baseEntries, scopeFilter, statusFilter, typeFilter, search]);

  const summary = useMemo(() => computeFinanceSummary(filteredEntries), [filteredEntries]);
  const publishedSummary = useMemo(
    () => computeFinanceSummary(baseEntries.filter((f) => f.status === 'published')),
    [baseEntries],
  );

  const chartData = useMemo(() => {
    if (mode === 'rw') {
      const scopes = ['rw', ...data.rtUnits.map((rt) => rt.id)];
      return scopes.map((sc) => {
        const scEntries = data.finances.filter((f) => f.scope === sc && f.status === 'published');
        const sum = computeFinanceSummary(scEntries);
        return {
          name: getScopeLabel(sc, data.rtUnits),
          Pemasukan: sum.pemasukan,
          Pengeluaran: sum.pengeluaran,
          Saldo: sum.saldo,
        };
      });
    }
    // RT mode: group by month (YYYY-MM)
    const months = new Map<string, { pemasukan: number; pengeluaran: number }>();
    for (const f of baseEntries.filter((e) => e.status === 'published')) {
      const key = f.date.slice(0, 7);
      const current = months.get(key) || { pemasukan: 0, pengeluaran: 0 };
      if (f.type === 'pemasukan') current.pemasukan += f.amount;
      else current.pengeluaran += f.amount;
      months.set(key, current);
    }
    return Array.from(months.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([month, val]) => ({
        name: month,
        Pemasukan: val.pemasukan,
        Pengeluaran: val.pengeluaran,
      }));
  }, [mode, data.rtUnits, data.finances, baseEntries]);

  const openCreate = () => {
    setEditing(null);
    setForm({
      scope: mode === 'rt' && fixedScope ? fixedScope : scopeFilter !== 'all' ? scopeFilter : 'rw',
      date: todayIso(),
      type: 'pemasukan',
      category: 'Iuran Warga',
      description: '',
      amount: '',
      recordedBy: session?.displayName || 'Bendahara',
      status: 'published',
    });
    setDialogOpen(true);
  };

  const openEdit = (entry: FinanceEntry) => {
    setEditing(entry);
    setForm({
      scope: entry.scope,
      date: entry.date,
      type: entry.type,
      category: entry.category,
      description: entry.description,
      amount: String(entry.amount),
      recordedBy: entry.recordedBy,
      status: entry.status,
    });
    setDialogOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numericAmount = Number(form.amount.replace(/[^0-9]/g, ''));
    if (!form.description.trim() || !numericAmount || numericAmount <= 0) {
      toast({
        title: 'Data belum lengkap',
        description: 'Isi uraian transaksi dan nominal lebih dari 0.',
        variant: 'destructive',
      });
      return;
    }

    const payload = {
      scope: mode === 'rt' && fixedScope ? fixedScope : form.scope,
      date: form.date,
      type: form.type,
      category: form.category.trim() || 'Lainnya',
      description: form.description.trim(),
      amount: numericAmount,
      recordedBy: form.recordedBy.trim() || 'Bendahara',
      status: form.status,
    };

    if (editing) {
      updateFinance(editing.id, payload);
      toast({ title: 'Transaksi diperbarui', description: 'Data kas berhasil diubah.' });
    } else {
      addFinance(payload);
      toast({
        title: 'Transaksi ditambahkan',
        description:
          payload.status === 'published'
            ? 'Langsung tampil di halaman Transparansi.'
            : 'Disimpan sebagai draft.',
      });
    }
    setDialogOpen(false);
  };

  const handleDelete = (entry: FinanceEntry) => {
    if (!window.confirm(`Hapus transaksi "${entry.description}"?`)) return;
    deleteFinance(entry.id);
    toast({ title: 'Transaksi dihapus' });
  };

  return (
    <div className="space-y-6">
      {/* Header row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-stone-900">
            {mode === 'rw' ? 'Transparansi Keuangan Gabungan RW & RT' : 'Transparansi Kas RT'}
          </h2>
          <p className="text-sm text-stone-600 mt-0.5">
            Catat pemasukan dan pengeluaran. Hanya data berstatus <strong>Terbit</strong> yang tampil ke warga.
          </p>
        </div>
        <Button
          onClick={openCreate}
          className="bg-emerald-800 hover:bg-emerald-900 text-white rounded-xl gap-2 shrink-0"
        >
          <Plus className="w-4 h-4" />
          Tambah Transaksi
        </Button>
      </div>

      {/* KPI cards */}
      <div className="grid sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-stone-500">
            <span>Saldo Tercatat</span>
            <Wallet className="w-4 h-4 text-emerald-700" />
          </div>
          <p className="text-2xl font-extrabold text-stone-900 mt-2">{formatRupiah(summary.saldo)}</p>
          <p className="text-xs text-stone-500 mt-1">
            Terbit publik: {formatRupiah(publishedSummary.saldo)}
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-stone-500">
            <span>Total Pemasukan</span>
            <ArrowUpCircle className="w-4 h-4 text-emerald-700" />
          </div>
          <p className="text-2xl font-extrabold text-emerald-800 mt-2">
            {formatRupiah(summary.pemasukan)}
          </p>
          <p className="text-xs text-stone-500 mt-1">{filteredEntries.filter((f) => f.type === 'pemasukan').length} transaksi</p>
        </div>
        <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-stone-500">
            <span>Total Pengeluaran</span>
            <ArrowDownCircle className="w-4 h-4 text-rose-600" />
          </div>
          <p className="text-2xl font-extrabold text-rose-700 mt-2">
            {formatRupiah(summary.pengeluaran)}
          </p>
          <p className="text-xs text-stone-500 mt-1">{filteredEntries.filter((f) => f.type === 'pengeluaran').length} transaksi</p>
        </div>
      </div>

      {/* Chart */}
      {chartData.length > 0 && (
        <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-xs">
          <h3 className="text-base font-extrabold text-stone-900 mb-1">
            {mode === 'rw' ? 'Perbandingan Keuangan Terbit per Unit' : 'Arus Kas Bulanan Terbit'}
          </h3>
          <p className="text-xs text-stone-500 mb-4">
            Menampilkan data yang sudah diterbitkan untuk warga.
          </p>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 8, right: 16, left: 8, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" />
                <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#44403c' }} />
                <YAxis
                  tick={{ fontSize: 11, fill: '#57534e' }}
                  tickFormatter={(v) => `${Math.round(v / 1000)}k`}
                />
                <Tooltip
                  formatter={(value: number) => formatRupiah(value)}
                  contentStyle={{ borderRadius: 12, borderColor: '#e7e5e4' }}
                />
                <Bar dataKey="Pemasukan" fill="#067a4d" radius={[6, 6, 0, 0]} />
                <Bar dataKey="Pengeluaran" fill="#e11d48" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-stone-200 p-4 flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari uraian, kategori, atau pencatat..."
            className="pl-9 rounded-xl"
          />
        </div>
        {mode === 'rw' && (
          <Select value={scopeFilter} onValueChange={setScopeFilter}>
            <SelectTrigger className="w-full md:w-40 rounded-xl">
              <SelectValue placeholder="Semua Unit" />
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
        <Select value={typeFilter} onValueChange={(v) => setTypeFilter(v as 'all' | FinanceType)}>
          <SelectTrigger className="w-full md:w-40 rounded-xl">
            <SelectValue placeholder="Semua Jenis" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Semua Jenis</SelectItem>
            <SelectItem value="pemasukan">Pemasukan</SelectItem>
            <SelectItem value="pengeluaran">Pengeluaran</SelectItem>
          </SelectContent>
        </Select>
        <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v as 'all' | PublishStatus)}>
          <SelectTrigger className="w-full md:w-36 rounded-xl">
            <SelectValue placeholder="Semua Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Semua Status</SelectItem>
            <SelectItem value="published">Terbit</SelectItem>
            <SelectItem value="draft">Draft</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-stone-200 overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-stone-50 border-b border-stone-200 text-xs uppercase text-stone-500">
              <tr>
                <th className="px-4 py-3 font-bold">Tanggal</th>
                {mode === 'rw' && <th className="px-4 py-3 font-bold">Unit</th>}
                <th className="px-4 py-3 font-bold">Uraian & Kategori</th>
                <th className="px-4 py-3 font-bold text-right">Nominal</th>
                <th className="px-4 py-3 font-bold">Status</th>
                <th className="px-4 py-3 font-bold text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {filteredEntries.length === 0 ? (
                <tr>
                  <td colSpan={mode === 'rw' ? 6 : 5} className="px-4 py-10 text-center text-stone-500">
                    Belum ada transaksi yang sesuai filter.
                  </td>
                </tr>
              ) : (
                filteredEntries.map((entry) => (
                  <tr key={entry.id} className="hover:bg-stone-50/80 transition-colors">
                    <td className="px-4 py-3 whitespace-nowrap text-stone-600">
                      {formatTanggalPendek(entry.date)}
                    </td>
                    {mode === 'rw' && (
                      <td className="px-4 py-3 whitespace-nowrap">
                        <Badge variant="outline" className="font-semibold">
                          {getScopeLabel(entry.scope, data.rtUnits)}
                        </Badge>
                      </td>
                    )}
                    <td className="px-4 py-3 min-w-[220px]">
                      <p className="font-semibold text-stone-900">{entry.description}</p>
                      <p className="text-xs text-stone-500">
                        {entry.category} &middot; Dicatat oleh {entry.recordedBy}
                      </p>
                    </td>
                    <td
                      className={`px-4 py-3 text-right font-bold whitespace-nowrap ${
                        entry.type === 'pemasukan' ? 'text-emerald-800' : 'text-rose-700'
                      }`}
                    >
                      {entry.type === 'pemasukan' ? '+' : '-'} {formatRupiah(entry.amount)}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <Badge
                        className={
                          entry.status === 'published'
                            ? 'bg-emerald-100 text-emerald-900 hover:bg-emerald-100 border border-emerald-200'
                            : 'bg-amber-100 text-amber-900 hover:bg-amber-100 border border-amber-200'
                        }
                      >
                        {entry.status === 'published' ? 'Terbit' : 'Draft'}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          title={entry.status === 'published' ? 'Jadikan Draft' : 'Terbitkan ke Publik'}
                          onClick={() =>
                            toggleFinanceStatus(
                              entry.id,
                              entry.status === 'published' ? 'draft' : 'published',
                            )
                          }
                          className="p-2 rounded-lg text-stone-600 hover:bg-stone-100 hover:text-emerald-800"
                        >
                          {entry.status === 'published' ? (
                            <EyeOff className="w-4 h-4" />
                          ) : (
                            <Eye className="w-4 h-4" />
                          )}
                        </button>
                        <button
                          type="button"
                          title="Edit"
                          onClick={() => openEdit(entry)}
                          className="p-2 rounded-lg text-stone-600 hover:bg-stone-100 hover:text-stone-900"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          title="Hapus"
                          onClick={() => handleDelete(entry)}
                          className="p-2 rounded-lg text-stone-600 hover:bg-rose-50 hover:text-rose-700"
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

      {/* Add / Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg rounded-2xl">
          <DialogHeader>
            <DialogTitle>{editing ? 'Edit Transaksi Kas' : 'Tambah Transaksi Kas'}</DialogTitle>
            <DialogDescription>
              Pilih status <strong>Terbit</strong> agar warga dapat langsung melihat di halaman Transparansi.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {mode === 'rw' && (
                <div>
                  <Label htmlFor="fin-scope">Unit</Label>
                  <Select
                    value={form.scope}
                    onValueChange={(v) => setForm((prev) => ({ ...prev, scope: v }))}
                  >
                    <SelectTrigger id="fin-scope" className="mt-1 rounded-xl">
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
                <Label htmlFor="fin-date">Tanggal</Label>
                <Input
                  id="fin-date"
                  type="date"
                  value={form.date}
                  onChange={(e) => setForm((prev) => ({ ...prev, date: e.target.value }))}
                  className="mt-1 rounded-xl"
                  required
                />
              </div>
              <div>
                <Label htmlFor="fin-type">Jenis</Label>
                <Select
                  value={form.type}
                  onValueChange={(v) => setForm((prev) => ({ ...prev, type: v as FinanceType }))}
                >
                  <SelectTrigger id="fin-type" className="mt-1 rounded-xl">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="pemasukan">Pemasukan</SelectItem>
                    <SelectItem value="pengeluaran">Pengeluaran</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="fin-category">Kategori</Label>
                <Select
                  value={form.category}
                  onValueChange={(v) => setForm((prev) => ({ ...prev, category: v }))}
                >
                  <SelectTrigger id="fin-category" className="mt-1 rounded-xl">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {CATEGORY_PRESETS.map((c) => (
                      <SelectItem key={c} value={c}>
                        {c}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div>
              <Label htmlFor="fin-amount">Nominal (Rp)</Label>
              <Input
                id="fin-amount"
                type="number"
                min={1}
                placeholder="Contoh: 500000"
                value={form.amount}
                onChange={(e) => setForm((prev) => ({ ...prev, amount: e.target.value }))}
                className="mt-1 rounded-xl"
                required
              />
            </div>

            <div>
              <Label htmlFor="fin-desc">Uraian Transaksi</Label>
              <Textarea
                id="fin-desc"
                rows={2}
                placeholder="Contoh: Iuran kas warga bulan Desember 2026..."
                value={form.description}
                onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))}
                className="mt-1 rounded-xl"
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <Label htmlFor="fin-by">Dicatat Oleh</Label>
                <Input
                  id="fin-by"
                  value={form.recordedBy}
                  onChange={(e) => setForm((prev) => ({ ...prev, recordedBy: e.target.value }))}
                  className="mt-1 rounded-xl"
                />
              </div>
              <div>
                <Label htmlFor="fin-status">Status Publikasi</Label>
                <Select
                  value={form.status}
                  onValueChange={(v) => setForm((prev) => ({ ...prev, status: v as PublishStatus }))}
                >
                  <SelectTrigger id="fin-status" className="mt-1 rounded-xl">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="published">Terbit (tampil publik)</SelectItem>
                    <SelectItem value="draft">Draft (internal)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)} className="rounded-xl">
                Batal
              </Button>
              <Button type="submit" className="bg-emerald-800 hover:bg-emerald-900 text-white rounded-xl">
                {editing ? 'Simpan Perubahan' : 'Simpan Transaksi'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};
