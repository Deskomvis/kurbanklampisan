import React, { useMemo, useState } from 'react';
import {
  Plus,
  Pencil,
  Trash2,
  Eye,
  EyeOff,
  Pin,
  Calendar,
  Megaphone,
  Search,
} from 'lucide-react';
import { useRwPortal } from '@/contexts/RwPortalContext';
import {
  AnnouncementPriority,
  PublishStatus,
  RwAnnouncement,
  ScopeId,
} from '@/types/rwPortal';
import { formatTanggalPendek, getScopeLabel, todayIso } from '@/lib/rwFormat';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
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

const PRIORITY_STYLES: Record<AnnouncementPriority, string> = {
  'Sangat Penting': 'bg-red-50 text-red-700 border-red-200',
  Penting: 'bg-amber-50 text-amber-800 border-amber-200',
  Himbauan: 'bg-blue-50 text-blue-700 border-blue-200',
};

interface AnnouncementsManagerPanelProps {
  mode: 'rw' | 'rt';
  fixedScope?: ScopeId;
}

export const AnnouncementsManagerPanel: React.FC<AnnouncementsManagerPanelProps> = ({
  mode,
  fixedScope,
}) => {
  const {
    data,
    addAnnouncement,
    updateAnnouncement,
    deleteAnnouncement,
    toggleAnnouncementStatus,
    toggleAnnouncementPin,
  } = useRwPortal();
  const { toast } = useToast();

  const [scopeFilter, setScopeFilter] = useState<string>(
    mode === 'rt' && fixedScope ? fixedScope : 'all',
  );
  const [search, setSearch] = useState('');

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<RwAnnouncement | null>(null);
  const [form, setForm] = useState({
    scope: (mode === 'rt' && fixedScope ? fixedScope : 'rw') as ScopeId,
    targetScope: mode === 'rt' && fixedScope ? fixedScope : 'all',
    number: '',
    title: '',
    date: todayIso(),
    priority: 'Penting' as AnnouncementPriority,
    excerpt: '',
    pinned: false,
    status: 'published' as PublishStatus,
  });

  const filtered = useMemo(() => {
    const base =
      mode === 'rt' && fixedScope
        ? data.announcements.filter((a) => a.scope === fixedScope)
        : data.announcements.filter((a) => (scopeFilter === 'all' ? true : a.scope === scopeFilter));
    return base
      .filter((a) => {
        if (!search.trim()) return true;
        const q = search.toLowerCase();
        return (
          a.title.toLowerCase().includes(q) ||
          a.excerpt.toLowerCase().includes(q) ||
          a.number.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
        return b.date.localeCompare(a.date);
      });
  }, [data.announcements, mode, fixedScope, scopeFilter, search]);

  const openCreate = () => {
    const defaultScope = mode === 'rt' && fixedScope ? fixedScope : 'rw';
    const nextNum = String(data.announcements.length + 1).padStart(2, '0');
    const unitTag = defaultScope === 'rw' ? 'RW10' : getScopeLabel(defaultScope, data.rtUnits).replace(/\s+/g, '');
    setEditing(null);
    setForm({
      scope: defaultScope,
      targetScope: mode === 'rt' && fixedScope ? fixedScope : 'all',
      number: `${nextNum}/SE/${unitTag}/XII/2026`,
      title: '',
      date: todayIso(),
      priority: 'Penting',
      excerpt: '',
      pinned: false,
      status: 'published',
    });
    setDialogOpen(true);
  };

  const openEdit = (item: RwAnnouncement) => {
    setEditing(item);
    setForm({
      scope: item.scope,
      targetScope: item.targetScope,
      number: item.number,
      title: item.title,
      date: item.date,
      priority: item.priority,
      excerpt: item.excerpt,
      pinned: item.pinned,
      status: item.status,
    });
    setDialogOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim() || !form.excerpt.trim()) {
      toast({
        title: 'Data belum lengkap',
        description: 'Judul dan isi pengumuman wajib diisi.',
        variant: 'destructive',
      });
      return;
    }

    const payload = {
      scope: mode === 'rt' && fixedScope ? fixedScope : form.scope,
      targetScope: mode === 'rt' && fixedScope ? fixedScope : form.targetScope,
      number: form.number.trim() || '-',
      title: form.title.trim(),
      date: form.date,
      priority: form.priority,
      excerpt: form.excerpt.trim(),
      pinned: form.pinned,
      status: form.status,
    };

    if (editing) {
      updateAnnouncement(editing.id, payload);
      toast({ title: 'Pengumuman diperbarui' });
    } else {
      addAnnouncement(payload);
      toast({
        title: 'Pengumuman ditambahkan',
        description:
          payload.status === 'published'
            ? 'Langsung tampil di halaman Pengumuman.'
            : 'Disimpan sebagai draft.',
      });
    }
    setDialogOpen(false);
  };

  const handleDelete = (item: RwAnnouncement) => {
    if (!window.confirm(`Hapus pengumuman "${item.title}"?`)) return;
    deleteAnnouncement(item.id);
    toast({ title: 'Pengumuman dihapus' });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-stone-900">
            {mode === 'rw' ? 'Pengumuman & Surat Edaran RW / RT' : 'Pengumuman RT'}
          </h2>
          <p className="text-sm text-stone-600 mt-0.5">
            {mode === 'rw'
              ? 'Kirim pengumuman ke semua RT sekaligus atau ke RT tertentu saja. Sematkan (pin) pengumuman paling penting.'
              : 'Buat pengumuman khusus untuk warga RT ini. Data terbit langsung muncul di halaman Pengumuman.'}
          </p>
        </div>
        <Button
          onClick={openCreate}
          className="bg-emerald-800 hover:bg-emerald-900 text-white rounded-xl gap-2 shrink-0"
        >
          <Plus className="w-4 h-4" />
          Buat Pengumuman
        </Button>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-stone-200 p-4 flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari judul, nomor surat, atau isi pengumuman..."
            className="pl-9 rounded-xl"
          />
        </div>
        {mode === 'rw' && (
          <Select value={scopeFilter} onValueChange={setScopeFilter}>
            <SelectTrigger className="w-full md:w-44 rounded-xl">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Semua Pengirim</SelectItem>
              <SelectItem value="rw">RW 10</SelectItem>
              {data.rtUnits.map((rt) => (
                <SelectItem key={rt.id} value={rt.id}>
                  {rt.code}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      </div>

      {/* List */}
      {filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-stone-200 p-12 text-center">
          <Megaphone className="w-10 h-10 text-stone-300 mx-auto mb-3" />
          <p className="font-bold text-stone-700">Belum ada pengumuman yang sesuai.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((item) => (
            <article
              key={item.id}
              className={`bg-white rounded-2xl border p-5 shadow-xs transition-colors ${
                item.pinned ? 'border-red-200 bg-red-50/20' : 'border-stone-200'
              }`}
            >
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div className="space-y-2 flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    {item.pinned && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold bg-red-600 text-white px-2 py-0.5 rounded-full">
                        <Pin className="w-3 h-3" /> Disematkan
                      </span>
                    )}
                    <Badge variant="outline" className="font-mono text-[11px]">
                      {item.number}
                    </Badge>
                    <span
                      className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${
                        PRIORITY_STYLES[item.priority]
                      }`}
                    >
                      {item.priority}
                    </span>
                    <Badge variant="secondary" className="text-[11px]">
                      Dari {getScopeLabel(item.scope, data.rtUnits)} &rarr;{' '}
                      {getScopeLabel(item.targetScope, data.rtUnits)}
                    </Badge>
                    <Badge
                      className={
                        item.status === 'published'
                          ? 'bg-emerald-100 text-emerald-900 hover:bg-emerald-100 border border-emerald-200 text-[10px]'
                          : 'bg-amber-100 text-amber-900 hover:bg-amber-100 border border-amber-200 text-[10px]'
                      }
                    >
                      {item.status === 'published' ? 'Terbit' : 'Draft'}
                    </Badge>
                  </div>

                  <h3 className="font-extrabold text-stone-900 text-lg leading-snug">
                    {item.title}
                  </h3>
                  <p className="text-sm text-stone-700 leading-relaxed">{item.excerpt}</p>
                  <p className="text-xs text-stone-500 flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5" />
                    {formatTanggalPendek(item.date)}
                  </p>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    title={item.pinned ? 'Lepas Sematan' : 'Sematkan di Atas'}
                    onClick={() => toggleAnnouncementPin(item.id)}
                    className={`p-2 rounded-lg transition-colors ${
                      item.pinned
                        ? 'text-red-700 bg-red-100 hover:bg-red-200'
                        : 'text-stone-500 hover:bg-stone-100 hover:text-stone-900'
                    }`}
                  >
                    <Pin className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    title={item.status === 'published' ? 'Jadikan Draft' : 'Terbitkan'}
                    onClick={() =>
                      toggleAnnouncementStatus(
                        item.id,
                        item.status === 'published' ? 'draft' : 'published',
                      )
                    }
                    className="p-2 rounded-lg text-stone-600 hover:bg-stone-100 hover:text-emerald-800"
                  >
                    {item.status === 'published' ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                  <button
                    type="button"
                    title="Edit"
                    onClick={() => openEdit(item)}
                    className="p-2 rounded-lg text-stone-600 hover:bg-stone-100 hover:text-stone-900"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    title="Hapus"
                    onClick={() => handleDelete(item)}
                    className="p-2 rounded-lg text-stone-600 hover:bg-rose-50 hover:text-rose-700"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg rounded-2xl">
          <DialogHeader>
            <DialogTitle>{editing ? 'Edit Pengumuman' : 'Buat Pengumuman Baru'}</DialogTitle>
            <DialogDescription>
              Pengumuman berstatus Terbit akan langsung muncul di papan Pengumuman warga.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid sm:grid-cols-2 gap-3">
              {mode === 'rw' && (
                <>
                  <div>
                    <Label htmlFor="ann-scope">Pengirim</Label>
                    <Select
                      value={form.scope}
                      onValueChange={(v) => setForm((prev) => ({ ...prev, scope: v }))}
                    >
                      <SelectTrigger id="ann-scope" className="mt-1 rounded-xl">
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
                  <div>
                    <Label htmlFor="ann-target">Tujuan Pengumuman</Label>
                    <Select
                      value={form.targetScope}
                      onValueChange={(v) => setForm((prev) => ({ ...prev, targetScope: v }))}
                    >
                      <SelectTrigger id="ann-target" className="mt-1 rounded-xl">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">Semua RT</SelectItem>
                        {data.rtUnits.map((rt) => (
                          <SelectItem key={rt.id} value={rt.id}>
                            Khusus {rt.code}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </>
              )}
              <div>
                <Label htmlFor="ann-num">Nomor Surat / Referensi</Label>
                <Input
                  id="ann-num"
                  placeholder="04/SE/RW10/XII/2026"
                  value={form.number}
                  onChange={(e) => setForm((prev) => ({ ...prev, number: e.target.value }))}
                  className="mt-1 rounded-xl font-mono"
                />
              </div>
              <div>
                <Label htmlFor="ann-date">Tanggal</Label>
                <Input
                  id="ann-date"
                  type="date"
                  value={form.date}
                  onChange={(e) => setForm((prev) => ({ ...prev, date: e.target.value }))}
                  className="mt-1 rounded-xl"
                  required
                />
              </div>
            </div>

            <div>
              <Label htmlFor="ann-title">Judul Pengumuman</Label>
              <Input
                id="ann-title"
                placeholder="Contoh: Jadwal Kerja Bakti Lingkungan..."
                value={form.title}
                onChange={(e) => setForm((prev) => ({ ...prev, title: e.target.value }))}
                className="mt-1 rounded-xl"
                required
              />
            </div>

            <div>
              <Label htmlFor="ann-excerpt">Isi / Ringkasan Pengumuman</Label>
              <Textarea
                id="ann-excerpt"
                rows={4}
                placeholder="Tuliskan isi pengumuman yang jelas dan mudah dipahami warga..."
                value={form.excerpt}
                onChange={(e) => setForm((prev) => ({ ...prev, excerpt: e.target.value }))}
                className="mt-1 rounded-xl"
                required
              />
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <Label htmlFor="ann-priority">Prioritas</Label>
                <Select
                  value={form.priority}
                  onValueChange={(v) =>
                    setForm((prev) => ({ ...prev, priority: v as AnnouncementPriority }))
                  }
                >
                  <SelectTrigger id="ann-priority" className="mt-1 rounded-xl">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Sangat Penting">Sangat Penting</SelectItem>
                    <SelectItem value="Penting">Penting</SelectItem>
                    <SelectItem value="Himbauan">Himbauan</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="ann-status">Status Publikasi</Label>
                <Select
                  value={form.status}
                  onValueChange={(v) => setForm((prev) => ({ ...prev, status: v as PublishStatus }))}
                >
                  <SelectTrigger id="ann-status" className="mt-1 rounded-xl">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="published">Terbit (tampil publik)</SelectItem>
                    <SelectItem value="draft">Draft (internal)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="flex items-center justify-between rounded-xl border border-stone-200 p-3 bg-stone-50">
              <div>
                <p className="text-sm font-bold text-stone-800">Sematkan di paling atas</p>
                <p className="text-xs text-stone-500">
                  Pengumuman yang disematkan muncul sebagai peringatan utama di halaman Pengumuman.
                </p>
              </div>
              <Switch
                checked={form.pinned}
                onCheckedChange={(checked) => setForm((prev) => ({ ...prev, pinned: checked }))}
              />
            </div>

            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)} className="rounded-xl">
                Batal
              </Button>
              <Button type="submit" className="bg-emerald-800 hover:bg-emerald-900 text-white rounded-xl">
                {editing ? 'Simpan Perubahan' : 'Terbitkan Pengumuman'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};
