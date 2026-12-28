import React, { useMemo, useState } from 'react';
import {
  Plus,
  Pencil,
  Trash2,
  Eye,
  EyeOff,
  Calendar,
  MapPin,
  Search,
  Newspaper,
} from 'lucide-react';
import { useRwPortal } from '@/contexts/RwPortalContext';
import {
  ActivityCategory,
  CitizenActivity,
  PublishStatus,
  ScopeId,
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

const CATEGORY_OPTIONS: ActivityCategory[] = ['Kegiatan', 'Sosial', 'Pembangunan', 'Agenda'];

const CATEGORY_STYLES: Record<ActivityCategory, string> = {
  Kegiatan: 'bg-red-50 text-red-700 border-red-200',
  Sosial: 'bg-blue-50 text-blue-700 border-blue-200',
  Pembangunan: 'bg-amber-50 text-amber-800 border-amber-200',
  Agenda: 'bg-emerald-50 text-emerald-800 border-emerald-200',
};

interface ActivitiesManagerPanelProps {
  mode: 'rw' | 'rt';
  fixedScope?: ScopeId;
}

export const ActivitiesManagerPanel: React.FC<ActivitiesManagerPanelProps> = ({
  mode,
  fixedScope,
}) => {
  const { data, session, addActivity, updateActivity, deleteActivity, toggleActivityStatus } =
    useRwPortal();
  const { toast } = useToast();

  const [scopeFilter, setScopeFilter] = useState<string>(
    mode === 'rt' && fixedScope ? fixedScope : 'all',
  );
  const [categoryFilter, setCategoryFilter] = useState<'all' | ActivityCategory>('all');
  const [search, setSearch] = useState('');

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<CitizenActivity | null>(null);
  const [form, setForm] = useState({
    scope: (mode === 'rt' && fixedScope ? fixedScope : 'rw') as ScopeId,
    title: '',
    category: 'Kegiatan' as ActivityCategory,
    date: todayIso(),
    location: '',
    author: session?.displayName || 'Pengurus',
    summary: '',
    imageUrl: '',
    status: 'published' as PublishStatus,
  });

  const filtered = useMemo(() => {
    const base =
      mode === 'rt' && fixedScope
        ? data.activities.filter((a) => a.scope === fixedScope)
        : data.activities.filter((a) => (scopeFilter === 'all' ? true : a.scope === scopeFilter));
    return base
      .filter((a) => (categoryFilter === 'all' ? true : a.category === categoryFilter))
      .filter((a) => {
        if (!search.trim()) return true;
        const q = search.toLowerCase();
        return (
          a.title.toLowerCase().includes(q) ||
          a.summary.toLowerCase().includes(q) ||
          a.location.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [data.activities, mode, fixedScope, scopeFilter, categoryFilter, search]);

  const openCreate = () => {
    setEditing(null);
    setForm({
      scope: mode === 'rt' && fixedScope ? fixedScope : scopeFilter !== 'all' ? scopeFilter : 'rw',
      title: '',
      category: 'Kegiatan',
      date: todayIso(),
      location:
        mode === 'rt' && fixedScope
          ? `Lingkungan ${getScopeLabel(fixedScope, data.rtUnits)}`
          : 'Lingkungan RW 10 Klampisan',
      author: session?.displayName || 'Pengurus',
      summary: '',
      imageUrl: '',
      status: 'published',
    });
    setDialogOpen(true);
  };

  const openEdit = (item: CitizenActivity) => {
    setEditing(item);
    setForm({
      scope: item.scope,
      title: item.title,
      category: item.category,
      date: item.date,
      location: item.location,
      author: item.author,
      summary: item.summary,
      imageUrl: item.imageUrl || '',
      status: item.status,
    });
    setDialogOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim() || !form.summary.trim()) {
      toast({
        title: 'Data belum lengkap',
        description: 'Judul dan ringkasan aktivitas wajib diisi.',
        variant: 'destructive',
      });
      return;
    }

    const payload = {
      scope: mode === 'rt' && fixedScope ? fixedScope : form.scope,
      title: form.title.trim(),
      category: form.category,
      date: form.date,
      location: form.location.trim() || 'Dusun Klampisan',
      author: form.author.trim() || 'Pengurus',
      summary: form.summary.trim(),
      imageUrl: form.imageUrl.trim() || undefined,
      status: form.status,
    };

    if (editing) {
      updateActivity(editing.id, payload);
      toast({ title: 'Aktivitas diperbarui' });
    } else {
      addActivity(payload);
      toast({
        title: 'Aktivitas ditambahkan',
        description:
          payload.status === 'published'
            ? 'Langsung tampil di halaman Kabar Warga.'
            : 'Disimpan sebagai draft.',
      });
    }
    setDialogOpen(false);
  };

  const handleDelete = (item: CitizenActivity) => {
    if (!window.confirm(`Hapus aktivitas "${item.title}"?`)) return;
    deleteActivity(item.id);
    toast({ title: 'Aktivitas dihapus' });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-stone-900">
            {mode === 'rw' ? 'Aktivitas & Kabar Warga (RW & RT)' : 'Aktivitas Warga RT'}
          </h2>
          <p className="text-sm text-stone-600 mt-0.5">
            Terbitkan berita kegiatan, kerja bakti, pembangunan, atau agenda. Data terbit langsung muncul di halaman <strong>Kabar Warga</strong>.
          </p>
        </div>
        <Button
          onClick={openCreate}
          className="bg-emerald-800 hover:bg-emerald-900 text-white rounded-xl gap-2 shrink-0"
        >
          <Plus className="w-4 h-4" />
          Tambah Aktivitas
        </Button>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-stone-200 p-4 flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari judul, ringkasan, atau lokasi..."
            className="pl-9 rounded-xl"
          />
        </div>
        {mode === 'rw' && (
          <Select value={scopeFilter} onValueChange={setScopeFilter}>
            <SelectTrigger className="w-full md:w-40 rounded-xl">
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
        <Select
          value={categoryFilter}
          onValueChange={(v) => setCategoryFilter(v as 'all' | ActivityCategory)}
        >
          <SelectTrigger className="w-full md:w-40 rounded-xl">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Semua Kategori</SelectItem>
            {CATEGORY_OPTIONS.map((c) => (
              <SelectItem key={c} value={c}>
                {c}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Grid */}
      {filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-stone-200 p-12 text-center">
          <Newspaper className="w-10 h-10 text-stone-300 mx-auto mb-3" />
          <p className="font-bold text-stone-700">Belum ada aktivitas warga yang sesuai filter.</p>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {filtered.map((item) => (
            <article
              key={item.id}
              className="bg-white rounded-2xl border border-stone-200 overflow-hidden shadow-xs flex flex-col"
            >
              {item.imageUrl && (
                <div className="h-40 w-full bg-stone-100 overflow-hidden">
                  <img
                    src={item.imageUrl}
                    alt={item.title}
                    className="w-full h-full object-cover"
                    loading="lazy"
                  />
                </div>
              )}
              <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2 mb-2.5">
                    <Badge variant="outline" className="font-bold text-[11px]">
                      {getScopeLabel(item.scope, data.rtUnits)}
                    </Badge>
                    <span
                      className={`text-[11px] font-bold px-2 py-0.5 rounded-full border ${
                        CATEGORY_STYLES[item.category]
                      }`}
                    >
                      {item.category}
                    </span>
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
                  <p className="text-sm text-stone-600 mt-1.5 line-clamp-3 leading-relaxed">
                    {item.summary}
                  </p>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-stone-500 mt-3">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5" />
                      {formatTanggalPendek(item.date)}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5" />
                      {item.location}
                    </span>
                  </div>
                </div>

                <div className="pt-3 border-t border-stone-100 flex items-center justify-between">
                  <span className="text-xs text-stone-500">Oleh {item.author}</span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      title={item.status === 'published' ? 'Jadikan Draft' : 'Terbitkan'}
                      onClick={() =>
                        toggleActivityStatus(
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
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg rounded-2xl">
          <DialogHeader>
            <DialogTitle>{editing ? 'Edit Aktivitas Warga' : 'Tambah Aktivitas Warga'}</DialogTitle>
            <DialogDescription>
              Dokumentasi kegiatan yang diterbitkan akan langsung tampil di halaman Kabar Warga.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid sm:grid-cols-2 gap-3">
              {mode === 'rw' && (
                <div>
                  <Label htmlFor="act-scope">Unit Penyelenggara</Label>
                  <Select
                    value={form.scope}
                    onValueChange={(v) => setForm((prev) => ({ ...prev, scope: v }))}
                  >
                    <SelectTrigger id="act-scope" className="mt-1 rounded-xl">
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
                <Label htmlFor="act-cat">Kategori</Label>
                <Select
                  value={form.category}
                  onValueChange={(v) =>
                    setForm((prev) => ({ ...prev, category: v as ActivityCategory }))
                  }
                >
                  <SelectTrigger id="act-cat" className="mt-1 rounded-xl">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {CATEGORY_OPTIONS.map((c) => (
                      <SelectItem key={c} value={c}>
                        {c}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div>
              <Label htmlFor="act-title">Judul Kegiatan</Label>
              <Input
                id="act-title"
                placeholder="Contoh: Kerja Bakti Bersih Saluran Air..."
                value={form.title}
                onChange={(e) => setForm((prev) => ({ ...prev, title: e.target.value }))}
                className="mt-1 rounded-xl"
                required
              />
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <Label htmlFor="act-date">Tanggal</Label>
                <Input
                  id="act-date"
                  type="date"
                  value={form.date}
                  onChange={(e) => setForm((prev) => ({ ...prev, date: e.target.value }))}
                  className="mt-1 rounded-xl"
                  required
                />
              </div>
              <div>
                <Label htmlFor="act-loc">Lokasi</Label>
                <Input
                  id="act-loc"
                  placeholder="Contoh: Lapangan Voli RT 01"
                  value={form.location}
                  onChange={(e) => setForm((prev) => ({ ...prev, location: e.target.value }))}
                  className="mt-1 rounded-xl"
                />
              </div>
            </div>

            <div>
              <Label htmlFor="act-summary">Ringkasan / Berita Kegiatan</Label>
              <Textarea
                id="act-summary"
                rows={3}
                placeholder="Tuliskan deskripsi singkat jalannya kegiatan dan hasilnya..."
                value={form.summary}
                onChange={(e) => setForm((prev) => ({ ...prev, summary: e.target.value }))}
                className="mt-1 rounded-xl"
                required
              />
            </div>

            <div>
              <Label htmlFor="act-img">URL Foto Dokumentasi (opsional)</Label>
              <Input
                id="act-img"
                type="url"
                placeholder="https://..."
                value={form.imageUrl}
                onChange={(e) => setForm((prev) => ({ ...prev, imageUrl: e.target.value }))}
                className="mt-1 rounded-xl"
              />
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <Label htmlFor="act-author">Penulis / Pengirim</Label>
                <Input
                  id="act-author"
                  value={form.author}
                  onChange={(e) => setForm((prev) => ({ ...prev, author: e.target.value }))}
                  className="mt-1 rounded-xl"
                />
              </div>
              <div>
                <Label htmlFor="act-status">Status Publikasi</Label>
                <Select
                  value={form.status}
                  onValueChange={(v) => setForm((prev) => ({ ...prev, status: v as PublishStatus }))}
                >
                  <SelectTrigger id="act-status" className="mt-1 rounded-xl">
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
                {editing ? 'Simpan Perubahan' : 'Simpan Aktivitas'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};
