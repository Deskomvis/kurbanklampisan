import React, { useMemo, useState } from 'react';
import {
  Search,
  FolderOpen,
  Calendar,
  ExternalLink,
  Shield,
  MapPin,
  Package,
  MessageSquareText,
  ThumbsUp,
  Send,
  CheckCircle2,
} from 'lucide-react';
import { useRwPortal } from '@/contexts/RwPortalContext';
import {
  InventoryItem,
  PatrolDay,
  ReportCategory,
  ReportType,
} from '@/types/rwPortal';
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

export const PublicDocumentsTab: React.FC = () => {
  const { data } = useRwPortal();
  const [search, setSearch] = useState('');
  const docs = useMemo(
    () =>
      data.documents
        .filter((d) => d.status === 'published')
        .filter((d) => {
          if (!search.trim()) return true;
          const q = search.toLowerCase();
          return (
            d.title.toLowerCase().includes(q) ||
            d.docNumber.toLowerCase().includes(q) ||
            d.category.toLowerCase().includes(q) ||
            d.summary.toLowerCase().includes(q)
          );
        })
        .sort((a, b) => b.docDate.localeCompare(a.docDate)),
    [data.documents, search],
  );

  return (
    <div className="bg-white rounded-3xl border border-stone-200 p-6 md:p-8 shadow-xs space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-extrabold text-stone-900">Arsip Dokumen &amp; Notulen</h2>
          <p className="text-sm text-stone-600 mt-1">
            Cari surat edaran, notulen rapat, SK pengurus, dan laporan publik RW 10 &amp; RT.
          </p>
        </div>
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari judul, nomor, atau kategori..."
            className="pl-9 rounded-xl"
          />
        </div>
      </div>

      {docs.length === 0 ? (
        <div className="text-center py-10 text-stone-500">
          <FolderOpen className="w-10 h-10 text-stone-300 mx-auto mb-2" />
          <p>Belum ada arsip publik yang cocok.</p>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {docs.map((doc) => (
            <div key={doc.id} className="rounded-2xl border border-stone-200 p-5 space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="outline" className="font-bold">{getScopeLabel(doc.scope, data.rtUnits)}</Badge>
                <Badge variant="secondary">{doc.category}</Badge>
                <code className="text-[11px] font-mono bg-stone-100 px-2 py-0.5 rounded">{doc.docNumber}</code>
              </div>
              <h3 className="font-extrabold text-stone-900 text-lg leading-snug">{doc.title}</h3>
              <p className="text-sm text-stone-600 leading-relaxed">{doc.summary}</p>
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 text-xs text-stone-500 border-t border-stone-100">
                <span className="inline-flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5" /> {formatTanggalPendek(doc.docDate)}
                </span>
                {doc.fileUrl && (
                  <a href={doc.fileUrl} target="_blank" rel="noopener noreferrer" className="font-bold text-emerald-800 hover:underline inline-flex items-center gap-1">
                    Buka Dokumen <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export const PublicPatrolTab: React.FC = () => {
  const { data } = useRwPortal();
  const [rtFilter, setRtFilter] = useState('all');

  const schedules = useMemo(
    () =>
      data.patrolSchedules
        .filter((p) => (rtFilter === 'all' ? true : p.rtId === rtFilter))
        .sort((a, b) => DAYS.indexOf(a.dayOfWeek) - DAYS.indexOf(b.dayOfWeek)),
    [data.patrolSchedules, rtFilter],
  );

  return (
    <div className="bg-white rounded-3xl border border-stone-200 p-6 md:p-8 shadow-xs space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-extrabold text-stone-900">Jadwal Ronda Siskamling</h2>
          <p className="text-sm text-stone-600 mt-1">
            Jadwal piket keamanan lingkungan malam hari beserta rekap kehadiran terakhir.
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {[{ id: 'all', label: 'Semua RT' }, ...data.rtUnits.map((r) => ({ id: r.id, label: r.code }))].map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setRtFilter(opt.id)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border transition-all ${
                rtFilter === opt.id
                  ? 'bg-emerald-800 text-white border-emerald-800'
                  : 'bg-stone-50 text-stone-700 border-stone-200 hover:bg-stone-100'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {schedules.length === 0 ? (
        <div className="text-center py-10 text-stone-500">
          <Shield className="w-10 h-10 text-stone-300 mx-auto mb-2" />
          <p>Belum ada jadwal ronda.</p>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {schedules.map((p) => (
            <div key={p.id} className="rounded-2xl border border-stone-200 p-5 space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <Badge className="bg-emerald-900 text-white hover:bg-emerald-900">Malam {p.dayOfWeek}</Badge>
                <Badge variant="outline" className="font-bold">{getScopeLabel(p.rtId, data.rtUnits)}</Badge>
              </div>
              <h3 className="font-extrabold text-stone-900 text-lg flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-emerald-700 shrink-0" />
                {p.postName}
              </h3>
              <ul className="space-y-1.5 text-sm">
                {p.members.map((m, i) => (
                  <li key={`${p.id}-${i}`} className="flex items-center justify-between px-3 py-1.5 rounded-lg bg-stone-50">
                    <span className="font-medium text-stone-800">{m.name}</span>
                    <span className={`text-xs font-bold ${m.attended ? 'text-emerald-700' : 'text-stone-400'}`}>
                      {m.attended ? 'Hadir' : 'Terjadwal / Izin'}
                    </span>
                  </li>
                ))}
              </ul>
              {p.notes && <p className="text-xs text-stone-500 pt-1">{p.notes}</p>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export const PublicInventoryTab: React.FC = () => {
  const { data, submitAssetLoan } = useRwPortal();
  const { toast } = useToast();
  const [target, setTarget] = useState<InventoryItem | null>(null);
  const [form, setForm] = useState({
    rtId: data.rtUnits[0]?.id || 'rt-01',
    borrowerName: '',
    borrowerPhone: '',
    quantity: '1',
    borrowDate: todayIso(),
    returnDate: todayIso(),
    purpose: '',
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!target || !form.borrowerName.trim()) return;
    const qty = Math.min(Math.max(1, target.availableQty), Math.max(1, Number(form.quantity) || 1));
    submitAssetLoan({
      assetId: target.id,
      assetName: target.name,
      rtId: form.rtId,
      borrowerName: form.borrowerName.trim(),
      borrowerPhone: form.borrowerPhone.trim(),
      quantity: qty,
      borrowDate: form.borrowDate,
      returnDate: form.returnDate,
      purpose: form.purpose.trim(),
    });
    setTarget(null);
    setForm({ ...form, borrowerName: '', borrowerPhone: '', quantity: '1', purpose: '' });
    toast({
      title: 'Pengajuan pinjaman terkirim',
      description: 'Pengurus RW/RT akan menyetujui dan mengonfirmasi pengambilan aset.',
    });
  };

  return (
    <div className="bg-white rounded-3xl border border-stone-200 p-6 md:p-8 shadow-xs space-y-6">
      <div>
        <h2 className="text-2xl font-extrabold text-stone-900">Inventaris &amp; Peminjaman Aset</h2>
        <p className="text-sm text-stone-600 mt-1">
          Cek ketersediaan kursi, tenda, terpal, atau sound system dan ajukan peminjaman langsung.
        </p>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {data.inventoryItems.map((item) => (
          <div key={item.id} className="rounded-2xl border border-stone-200 p-5 flex flex-col justify-between gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-1.5">
                <Badge variant="outline" className="font-bold">{getScopeLabel(item.scope, data.rtUnits)}</Badge>
                <Badge variant="secondary">{item.category}</Badge>
              </div>
              <h3 className="font-extrabold text-stone-900 text-lg mt-2">{item.name}</h3>
              <p className="text-xs text-stone-500 mt-0.5">Lokasi: {item.location} &middot; Kondisi: {item.condition}</p>
              <p className="text-sm font-bold text-emerald-800 mt-2">
                Tersedia: {item.availableQty} / {item.totalQty} unit
              </p>
            </div>
            <Button
              disabled={item.availableQty <= 0}
              onClick={() => {
                setTarget(item);
                setForm((p) => ({ ...p, quantity: '1' }));
              }}
              className="w-full rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white gap-1.5"
            >
              <Package className="w-4 h-4" />
              {item.availableQty > 0 ? 'Ajukan Pinjam' : 'Stok Sedang Habis'}
            </Button>
          </div>
        ))}
      </div>

      <Dialog open={!!target} onOpenChange={(o) => !o && setTarget(null)}>
        <DialogContent className="max-w-md rounded-2xl">
          <DialogHeader>
            <DialogTitle>Ajukan Pinjam Aset</DialogTitle>
            <DialogDescription>
              {target ? `${target.name} (maks. ${target.availableQty} unit tersedia)` : ''}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="ln-rt">Unit RT Peminjam</Label>
                <Select value={form.rtId} onValueChange={(v) => setForm((p) => ({ ...p, rtId: v }))}>
                  <SelectTrigger id="ln-rt" className="mt-1 rounded-xl"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {data.rtUnits.map((rt) => <SelectItem key={rt.id} value={rt.id}>{rt.code}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="ln-qty">Jumlah Unit</Label>
                <Input id="ln-qty" type="number" min={1} max={target?.availableQty || 1} value={form.quantity} onChange={(e) => setForm((p) => ({ ...p, quantity: e.target.value }))} className="mt-1 rounded-xl" required />
              </div>
            </div>
            <div>
              <Label htmlFor="ln-name">Nama Peminjam</Label>
              <Input id="ln-name" value={form.borrowerName} onChange={(e) => setForm((p) => ({ ...p, borrowerName: e.target.value }))} className="mt-1 rounded-xl" required />
            </div>
            <div>
              <Label htmlFor="ln-phone">No. WhatsApp</Label>
              <Input id="ln-phone" value={form.borrowerPhone} onChange={(e) => setForm((p) => ({ ...p, borrowerPhone: e.target.value }))} className="mt-1 rounded-xl" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="ln-start">Tgl Pinjam</Label>
                <Input id="ln-start" type="date" value={form.borrowDate} onChange={(e) => setForm((p) => ({ ...p, borrowDate: e.target.value }))} className="mt-1 rounded-xl" required />
              </div>
              <div>
                <Label htmlFor="ln-end">Tgl Kembali</Label>
                <Input id="ln-end" type="date" value={form.returnDate} onChange={(e) => setForm((p) => ({ ...p, returnDate: e.target.value }))} className="mt-1 rounded-xl" required />
              </div>
            </div>
            <div>
              <Label htmlFor="ln-purpose">Keperluan</Label>
              <Textarea id="ln-purpose" rows={2} value={form.purpose} onChange={(e) => setForm((p) => ({ ...p, purpose: e.target.value }))} className="mt-1 rounded-xl" required />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setTarget(null)} className="rounded-xl">Batal</Button>
              <Button type="submit" className="bg-emerald-800 hover:bg-emerald-900 text-white rounded-xl">Kirim Pengajuan</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export const PublicForumTab: React.FC = () => {
  const { data, submitCitizenReport, voteCitizenReport } = useRwPortal();
  const { toast } = useToast();
  const [form, setForm] = useState({
    rtId: data.rtUnits[0]?.id || 'rt-01',
    type: 'Pengaduan' as ReportType,
    category: 'Infrastruktur' as ReportCategory,
    title: '',
    description: '',
    reporterName: '',
    location: '',
  });
  const [sent, setSent] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim() || !form.description.trim() || !form.reporterName.trim()) return;
    submitCitizenReport({
      rtId: form.rtId,
      type: form.type,
      category: form.category,
      title: form.title.trim(),
      description: form.description.trim(),
      reporterName: form.reporterName.trim(),
      location: form.location.trim() || undefined,
    });
    setForm({ ...form, title: '', description: '', location: '' });
    setSent(true);
    toast({ title: 'Laporan / usulan terkirim', description: 'Pengurus RT & RW dapat menindaklanjuti dari dashboard.' });
  };

  return (
    <div className="grid lg:grid-cols-12 gap-6 items-start">
      <form onSubmit={handleSubmit} className="lg:col-span-5 bg-white rounded-3xl border border-stone-200 p-6 md:p-7 shadow-xs space-y-4">
        <div>
          <h2 className="text-2xl font-extrabold text-stone-900">Forum &amp; Pengaduan</h2>
          <p className="text-sm text-stone-600 mt-1">Laporkan masalah lingkungan atau kirim usulan kegiatan.</p>
        </div>
        {sent && (
          <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3 text-xs font-semibold text-emerald-900 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
            Masukan Anda sudah masuk ke daftar forum warga.
          </div>
        )}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label htmlFor="fm-rt">Unit RT</Label>
            <Select value={form.rtId} onValueChange={(v) => setForm((p) => ({ ...p, rtId: v }))}>
              <SelectTrigger id="fm-rt" className="mt-1 rounded-xl"><SelectValue /></SelectTrigger>
              <SelectContent>
                {data.rtUnits.map((rt) => <SelectItem key={rt.id} value={rt.id}>{rt.code}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label htmlFor="fm-type">Jenis</Label>
            <Select value={form.type} onValueChange={(v) => setForm((p) => ({ ...p, type: v as ReportType }))}>
              <SelectTrigger id="fm-type" className="mt-1 rounded-xl"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="Pengaduan">Pengaduan</SelectItem>
                <SelectItem value="Usulan">Usulan</SelectItem>
                <SelectItem value="Diskusi">Diskusi</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label htmlFor="fm-cat">Kategori</Label>
            <Select value={form.category} onValueChange={(v) => setForm((p) => ({ ...p, category: v as ReportCategory }))}>
              <SelectTrigger id="fm-cat" className="mt-1 rounded-xl"><SelectValue /></SelectTrigger>
              <SelectContent>
                {['Infrastruktur', 'Kebersihan', 'Keamanan', 'Sosial', 'Umum'].map((c) => (
                  <SelectItem key={c} value={c}>{c}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label htmlFor="fm-name">Nama Pelapor</Label>
            <Input id="fm-name" value={form.reporterName} onChange={(e) => setForm((p) => ({ ...p, reporterName: e.target.value }))} className="mt-1 rounded-xl" required />
          </div>
        </div>
        <div>
          <Label htmlFor="fm-title">Judul Singkat</Label>
          <Input id="fm-title" value={form.title} onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))} className="mt-1 rounded-xl" required />
        </div>
        <div>
          <Label htmlFor="fm-loc">Lokasi (opsional)</Label>
          <Input id="fm-loc" value={form.location} onChange={(e) => setForm((p) => ({ ...p, location: e.target.value }))} className="mt-1 rounded-xl" />
        </div>
        <div>
          <Label htmlFor="fm-desc">Uraian / Detail</Label>
          <Textarea id="fm-desc" rows={3} value={form.description} onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))} className="mt-1 rounded-xl" required />
        </div>
        <Button type="submit" className="w-full h-11 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white font-bold gap-2">
          <Send className="w-4 h-4" /> Kirim ke Forum
        </Button>
      </form>

      <div className="lg:col-span-7 space-y-4">
        {data.citizenReports.length === 0 ? (
          <div className="bg-white rounded-3xl border border-stone-200 p-10 text-center text-stone-500">
            <MessageSquareText className="w-10 h-10 text-stone-300 mx-auto mb-2" />
            <p>Belum ada laporan atau topik diskusi.</p>
          </div>
        ) : (
          data.citizenReports
            .slice()
            .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
            .map((rep) => (
              <div key={rep.id} className="bg-white rounded-2xl border border-stone-200 p-5 shadow-xs space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge variant="outline" className="font-bold">{getScopeLabel(rep.rtId, data.rtUnits)}</Badge>
                    <Badge variant="secondary">{rep.type}</Badge>
                    <Badge
                      className={
                        rep.status === 'selesai'
                          ? 'bg-emerald-100 text-emerald-900 border border-emerald-200'
                          : rep.status === 'diproses'
                            ? 'bg-blue-100 text-blue-900 border border-blue-200'
                            : 'bg-amber-100 text-amber-900 border border-amber-200'
                      }
                    >
                      {rep.status === 'selesai' ? 'Selesai' : rep.status === 'diproses' ? 'Diproses' : 'Baru'}
                    </Badge>
                  </div>
                  <button
                    type="button"
                    onClick={() => voteCitizenReport(rep.id)}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-stone-200 text-xs font-bold text-stone-700 hover:bg-emerald-50 hover:border-emerald-300 hover:text-emerald-800 transition-colors"
                  >
                    <ThumbsUp className="w-3.5 h-3.5" /> {rep.votes}
                  </button>
                </div>
                <h3 className="font-extrabold text-stone-900 text-lg">{rep.title}</h3>
                <p className="text-sm text-stone-700 leading-relaxed">{rep.description}</p>
                <p className="text-xs text-stone-500">
                  {rep.reporterName} &middot; {formatTanggalPendek(rep.createdAt.slice(0, 10))}
                  {rep.location ? ` · ${rep.location}` : ''}
                </p>
                {rep.response && (
                  <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3 text-sm text-emerald-950">
                    <p className="text-xs font-bold text-emerald-800 mb-0.5">
                      Tanggapan {rep.respondedBy || 'Pengurus'}:
                    </p>
                    <p>{rep.response}</p>
                  </div>
                )}
              </div>
            ))
        )}
      </div>
    </div>
  );
};
