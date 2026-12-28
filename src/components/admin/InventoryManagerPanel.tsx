import React, { useMemo, useState } from 'react';
import {
  Plus,
  Package,
  Pencil,
  Trash2,
  CheckCircle2,
  XCircle,
  RotateCcw,
} from 'lucide-react';
import { useRwPortal } from '@/contexts/RwPortalContext';
import {
  AssetCategory,
  AssetCondition,
  InventoryItem,
  LoanStatus,
  ScopeId,
} from '@/types/rwPortal';
import { formatTanggalPendek, getScopeLabel } from '@/lib/rwFormat';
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

const ASSET_CATEGORIES: AssetCategory[] = [
  'Tenda & Terpal',
  'Kursi & Meja',
  'Sound System',
  'Peralatan Masak',
  'Lainnya',
];

const ASSET_CONDITIONS: AssetCondition[] = ['Baik', 'Perlu Perbaikan', 'Rusak'];

const LOAN_BADGE: Record<LoanStatus, { label: string; cls: string }> = {
  menunggu: { label: 'Menunggu', cls: 'bg-amber-100 text-amber-900 border-amber-200' },
  dipinjam: { label: 'Sedang Dipinjam', cls: 'bg-blue-100 text-blue-900 border-blue-200' },
  dikembalikan: { label: 'Dikembalikan', cls: 'bg-emerald-100 text-emerald-900 border-emerald-200' },
  ditolak: { label: 'Ditolak', cls: 'bg-rose-100 text-rose-800 border-rose-200' },
};

interface InventoryManagerPanelProps {
  mode: 'rw' | 'rt';
  fixedScope?: ScopeId;
}

export const InventoryManagerPanel: React.FC<InventoryManagerPanelProps> = ({
  mode,
  fixedScope,
}) => {
  const {
    data,
    addInventoryItem,
    updateInventoryItem,
    deleteInventoryItem,
    updateAssetLoanStatus,
    deleteAssetLoan,
  } = useRwPortal();
  const { toast } = useToast();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<InventoryItem | null>(null);
  const [form, setForm] = useState({
    scope: (mode === 'rt' && fixedScope ? fixedScope : 'rw') as ScopeId,
    name: '',
    category: 'Kursi & Meja' as AssetCategory,
    totalQty: '10',
    availableQty: '10',
    condition: 'Baik' as AssetCondition,
    location: 'Gudang Balai RW 10',
    notes: '',
  });

  const assets = useMemo(
    () =>
      mode === 'rt' && fixedScope
        ? data.inventoryItems.filter((i) => i.scope === fixedScope || i.scope === 'rw')
        : data.inventoryItems,
    [data.inventoryItems, mode, fixedScope],
  );

  const loans = useMemo(
    () =>
      (mode === 'rt' && fixedScope
        ? data.assetLoans.filter((l) => l.rtId === fixedScope)
        : data.assetLoans
      ).slice().sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
    [data.assetLoans, mode, fixedScope],
  );

  const openCreate = () => {
    setEditing(null);
    setForm({
      scope: mode === 'rt' && fixedScope ? fixedScope : 'rw',
      name: '',
      category: 'Kursi & Meja',
      totalQty: '10',
      availableQty: '10',
      condition: 'Baik',
      location: mode === 'rt' && fixedScope ? `Gudang ${getScopeLabel(fixedScope, data.rtUnits)}` : 'Gudang Balai RW 10',
      notes: '',
    });
    setDialogOpen(true);
  };

  const openEdit = (item: InventoryItem) => {
    setEditing(item);
    setForm({
      scope: item.scope,
      name: item.name,
      category: item.category,
      totalQty: String(item.totalQty),
      availableQty: String(item.availableQty),
      condition: item.condition,
      location: item.location,
      notes: item.notes || '',
    });
    setDialogOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    const total = Math.max(0, Number(form.totalQty) || 0);
    const avail = Math.min(total, Math.max(0, Number(form.availableQty) || 0));
    const payload = {
      scope: mode === 'rt' && fixedScope ? fixedScope : form.scope,
      name: form.name.trim(),
      category: form.category,
      totalQty: total,
      availableQty: avail,
      condition: form.condition,
      location: form.location.trim() || '-',
      notes: form.notes.trim() || undefined,
    };
    if (editing) {
      updateInventoryItem(editing.id, payload);
      toast({ title: 'Data inventaris diperbarui' });
    } else {
      addInventoryItem(payload);
      toast({ title: 'Aset inventaris ditambahkan' });
    }
    setDialogOpen(false);
  };

  return (
    <div className="space-y-8">
      {/* Assets */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-extrabold text-stone-900">Inventaris Aset RW &amp; RT</h2>
            <p className="text-sm text-stone-600 mt-0.5">
              Pantau stok kursi, tenda, terpal, dan sound system beserta status peminjaman warga.
            </p>
          </div>
          <Button onClick={openCreate} className="bg-emerald-800 hover:bg-emerald-900 text-white rounded-xl gap-1.5 shrink-0">
            <Plus className="w-4 h-4" />
            Tambah Aset
          </Button>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {assets.map((item) => (
            <div key={item.id} className="bg-white rounded-2xl border border-stone-200 p-5 shadow-xs flex flex-col justify-between gap-3">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge variant="outline" className="font-bold text-[11px]">{getScopeLabel(item.scope, data.rtUnits)}</Badge>
                    <Badge
                      className={
                        item.condition === 'Baik'
                          ? 'bg-emerald-100 text-emerald-900 border border-emerald-200 text-[10px]'
                          : item.condition === 'Perlu Perbaikan'
                            ? 'bg-amber-100 text-amber-900 border border-amber-200 text-[10px]'
                            : 'bg-rose-100 text-rose-800 border border-rose-200 text-[10px]'
                      }
                    >
                      {item.condition}
                    </Badge>
                  </div>
                  {(mode === 'rw' || item.scope === fixedScope) && (
                    <div className="flex items-center gap-0.5">
                      <button type="button" onClick={() => openEdit(item)} className="p-1.5 rounded-lg text-stone-500 hover:bg-stone-100" title="Edit">
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (window.confirm(`Hapus aset "${item.name}"?`)) deleteInventoryItem(item.id);
                        }}
                        className="p-1.5 rounded-lg text-stone-500 hover:bg-rose-50 hover:text-rose-700"
                        title="Hapus"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
                <h3 className="font-extrabold text-stone-900 text-lg mt-2">{item.name}</h3>
                <p className="text-xs text-stone-500">{item.category} &middot; {item.location}</p>
              </div>
              <div className="pt-3 border-t border-stone-100 flex items-center justify-between text-sm">
                <span className="text-stone-600">Tersedia</span>
                <span className="font-extrabold text-emerald-800">{item.availableQty} / {item.totalQty} unit</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Loans */}
      <div className="space-y-4">
        <h3 className="text-lg font-extrabold text-stone-900 flex items-center gap-2">
          <Package className="w-5 h-5 text-emerald-800" />
          Daftar Peminjaman Aset
        </h3>
        {loans.length === 0 ? (
          <div className="bg-white rounded-2xl border border-stone-200 p-8 text-center text-sm text-stone-500">
            Belum ada pengajuan peminjaman aset.
          </div>
        ) : (
          <div className="space-y-3">
            {loans.map((loan) => {
              const st = LOAN_BADGE[loan.status];
              return (
                <div key={loan.id} className="bg-white rounded-2xl border border-stone-200 p-5 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge className={`${st.cls} border hover:opacity-100`}>{st.label}</Badge>
                      <Badge variant="outline">{getScopeLabel(loan.rtId, data.rtUnits)}</Badge>
                    </div>
                    <p className="font-extrabold text-stone-900">
                      {loan.assetName} ({loan.quantity} unit) — {loan.borrowerName}
                    </p>
                    <p className="text-xs text-stone-600">
                      {formatTanggalPendek(loan.borrowDate)} s.d. {formatTanggalPendek(loan.returnDate)} &middot; {loan.purpose}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    {loan.status === 'menunggu' && (
                      <>
                        <Button
                          size="sm"
                          onClick={() => {
                            updateAssetLoanStatus(loan.id, 'dipinjam');
                            toast({ title: 'Peminjaman disetujui', description: 'Stok tersedia otomatis dikurangi.' });
                          }}
                          className="h-8 rounded-lg bg-emerald-800 hover:bg-emerald-900 text-white text-xs gap-1"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" /> Setujui
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => updateAssetLoanStatus(loan.id, 'ditolak')}
                          className="h-8 rounded-lg border-rose-200 text-rose-700 hover:bg-rose-50 text-xs gap-1"
                        >
                          <XCircle className="w-3.5 h-3.5" /> Tolak
                        </Button>
                      </>
                    )}
                    {loan.status === 'dipinjam' && (
                      <Button
                        size="sm"
                        onClick={() => {
                          updateAssetLoanStatus(loan.id, 'dikembalikan');
                          toast({ title: 'Aset dikembalikan', description: 'Stok tersedia otomatis ditambahkan kembali.' });
                        }}
                        className="h-8 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs gap-1"
                      >
                        <RotateCcw className="w-3.5 h-3.5" /> Sudah Kembali
                      </Button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        if (window.confirm('Hapus catatan peminjaman ini?')) deleteAssetLoan(loan.id);
                      }}
                      className="p-2 rounded-lg text-stone-400 hover:bg-rose-50 hover:text-rose-700"
                      title="Hapus"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-md rounded-2xl">
          <DialogHeader>
            <DialogTitle>{editing ? 'Edit Aset' : 'Tambah Aset Inventaris'}</DialogTitle>
            <DialogDescription>Masukkan jumlah total dan kondisi fisik aset.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              {mode === 'rw' && (
                <div>
                  <Label htmlFor="ast-scope">Pemilik</Label>
                  <Select value={form.scope} onValueChange={(v) => setForm((p) => ({ ...p, scope: v }))}>
                    <SelectTrigger id="ast-scope" className="mt-1 rounded-xl"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="rw">RW 10</SelectItem>
                      {data.rtUnits.map((rt) => <SelectItem key={rt.id} value={rt.id}>{rt.code}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              )}
              <div>
                <Label htmlFor="ast-cat">Kategori</Label>
                <Select value={form.category} onValueChange={(v) => setForm((p) => ({ ...p, category: v as AssetCategory }))}>
                  <SelectTrigger id="ast-cat" className="mt-1 rounded-xl"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {ASSET_CATEGORIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div>
              <Label htmlFor="ast-name">Nama Aset</Label>
              <Input id="ast-name" value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} className="mt-1 rounded-xl" required />
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <Label htmlFor="ast-total">Total</Label>
                <Input id="ast-total" type="number" min={0} value={form.totalQty} onChange={(e) => setForm((p) => ({ ...p, totalQty: e.target.value }))} className="mt-1 rounded-xl" required />
              </div>
              <div>
                <Label htmlFor="ast-avail">Tersedia</Label>
                <Input id="ast-avail" type="number" min={0} value={form.availableQty} onChange={(e) => setForm((p) => ({ ...p, availableQty: e.target.value }))} className="mt-1 rounded-xl" required />
              </div>
              <div>
                <Label htmlFor="ast-cond">Kondisi</Label>
                <Select value={form.condition} onValueChange={(v) => setForm((p) => ({ ...p, condition: v as AssetCondition }))}>
                  <SelectTrigger id="ast-cond" className="mt-1 rounded-xl"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {ASSET_CONDITIONS.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div>
              <Label htmlFor="ast-loc">Lokasi Penyimpanan</Label>
              <Input id="ast-loc" value={form.location} onChange={(e) => setForm((p) => ({ ...p, location: e.target.value }))} className="mt-1 rounded-xl" />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)} className="rounded-xl">Batal</Button>
              <Button type="submit" className="bg-emerald-800 hover:bg-emerald-900 text-white rounded-xl">Simpan Aset</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};
