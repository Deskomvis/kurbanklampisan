import React, { useMemo, useState } from 'react';
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  Eye,
  EyeOff,
  FolderOpen,
  ExternalLink,
  Calendar,
} from 'lucide-react';
import { useRwPortal } from '@/contexts/RwPortalContext';
import {
  DocumentArchive,
  DocumentCategory,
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

const DOC_CATEGORIES: DocumentCategory[] = [
  'Surat Masuk',
  'Surat Keluar',
  'Notulen Rapat',
  'SK / Peraturan',
  'Laporan',
];

const CAT_STYLE: Record<DocumentCategory, string> = {
  'Surat Masuk': 'bg-blue-50 text-blue-800 border-blue-200',
  'Surat Keluar': 'bg-emerald-50 text-emerald-800 border-emerald-200',
  'Notulen Rapat': 'bg-amber-50 text-amber-800 border-amber-200',
  'SK / Peraturan': 'bg-purple-50 text-purple-800 border-purple-200',
  Laporan: 'bg-stone-100 text-stone-800 border-stone-200',
};

interface DocumentsManagerPanelProps {
  mode: 'rw' | 'rt';
  fixedScope?: ScopeId;
}

export const DocumentsManagerPanel: React.FC<DocumentsManagerPanelProps> = ({
  mode,
  fixedScope,
}) => {
  const { data, addDocument, updateDocument, deleteDocument } = useRwPortal();
  const { toast } = useToast();

  const [scopeFilter, setScopeFilter] = useState<string>(mode === 'rt' && fixedScope ? fixedScope : 'all');
  const [catFilter, setCatFilter] = useState<'all' | DocumentCategory>('all');
  const [search, setSearch] = useState('');

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<DocumentArchive | null>(null);
  const [form, setForm] = useState({
    scope: (mode === 'rt' && fixedScope ? fixedScope : 'rw') as ScopeId,
    category: 'Notulen Rapat' as DocumentCategory,
    docNumber: '',
    title: '',
    docDate: todayIso(),
    senderOrTarget: '',
    summary: '',
    fileUrl: '',
    status: 'published' as PublishStatus,
  });

  const filtered = useMemo(() => {
    const base =
      mode === 'rt' && fixedScope
        ? data.documents.filter((d) => d.scope === fixedScope)
        : data.documents.filter((d) => (scopeFilter === 'all' ? true : d.scope === scopeFilter));
    return base
      .filter((d) => (catFilter === 'all' ? true : d.category === catFilter))
      .filter((d) => {
        if (!search.trim()) return true;
        const q = search.toLowerCase();
        return (
          d.title.toLowerCase().includes(q) ||
          d.docNumber.toLowerCase().includes(q) ||
          d.senderOrTarget.toLowerCase().includes(q) ||
          d.summary.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => b.docDate.localeCompare(a.docDate));
  }, [data.documents, mode, fixedScope, scopeFilter, catFilter, search]);

  const openCreate = () => {
    setEditing(null);
    setForm({
      scope: mode === 'rt' && fixedScope ? fixedScope : 'rw',
      category: 'Notulen Rapat',
      docNumber: '',
      title: '',
      docDate: todayIso(),
      senderOrTarget: '',
      summary: '',
      fileUrl: '',
      status: 'published',
    });
    setDialogOpen(true);
  };

  const openEdit = (doc: DocumentArchive) => {
    setEditing(doc);
    setForm({
      scope: doc.scope,
      category: doc.category,
      docNumber: doc.docNumber,
      title: doc.title,
      docDate: doc.docDate,
      senderOrTarget: doc.senderOrTarget,
      summary: doc.summary,
      fileUrl: doc.fileUrl || '',
      status: doc.status,
    });
    setDialogOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    const payload = {
      scope: mode === 'rt' && fixedScope ? fixedScope : form.scope,
      category: form.category,
      docNumber: form.docNumber.trim() || '-',
      title: form.title.trim(),
      docDate: form.docDate,
      senderOrTarget: form.senderOrTarget.trim() || '-',
      summary: form.summary.trim(),
      fileUrl: form.fileUrl.trim() || undefined,
      status: form.status,
    };
    if (editing) {
      updateDocument(editing.id, payload);
      toast({ title: 'Dokumen arsip diperbarui' });
    } else {
      addDocument(payload);
      toast({ title: 'Dokumen ditambahkan ke arsip' });
    }
    setDialogOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-stone-900">Arsip Dokumen &amp; Notulen</h2>
          <p className="text-sm text-stone-600 mt-0.5">
            Simpan surat masuk/keluar, notulen rapat, SK, dan laporan dengan pencarian cepat.
          </p>
        </div>
        <Button onClick={openCreate} className="bg-emerald-800 hover:bg-emerald-900 text-white rounded-xl gap-1.5 shrink-0">
          <Plus className="w-4 h-4" />
          Tambah Arsip
        </Button>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-stone-200 p-4 flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari judul, nomor surat, pengirim, atau isi ringkas..."
            className="pl-9 rounded-xl"
          />
        </div>
        {mode === 'rw' && (
          <Select value={scopeFilter} onValueChange={setScopeFilter}>
            <SelectTrigger className="w-full md:w-36 rounded-xl"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Semua Unit</SelectItem>
              <SelectItem value="rw">RW 10</SelectItem>
              {data.rtUnits.map((rt) => <SelectItem key={rt.id} value={rt.id}>{rt.code}</SelectItem>)}
            </SelectContent>
          </Select>
        )}
        <Select value={catFilter} onValueChange={(v) => setCatFilter(v as 'all' | DocumentCategory)}>
          <SelectTrigger className="w-full md:w-44 rounded-xl"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Semua Kategori</SelectItem>
            {DOC_CATEGORIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      {/* List */}
      {filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-stone-200 p-12 text-center">
          <FolderOpen className="w-10 h-10 text-stone-300 mx-auto mb-3" />
          <p className="font-bold text-stone-700">Belum ada dokumen arsip yang sesuai filter.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((doc) => (
            <div key={doc.id} className="bg-white rounded-2xl border border-stone-200 p-5 shadow-xs flex flex-col md:flex-row md:items-start justify-between gap-4">
              <div className="space-y-1.5 flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="outline" className="font-bold">{getScopeLabel(doc.scope, data.rtUnits)}</Badge>
                  <Badge className={`${CAT_STYLE[doc.category]} border hover:opacity-100`}>{doc.category}</Badge>
                  <code className="text-[11px] font-mono bg-stone-100 px-2 py-0.5 rounded text-stone-700">{doc.docNumber}</code>
                  <Badge
                    className={
                      doc.status === 'published'
                        ? 'bg-emerald-100 text-emerald-900 border border-emerald-200 text-[10px]'
                        : 'bg-amber-100 text-amber-900 border border-amber-200 text-[10px]'
                    }
                  >
                    {doc.status === 'published' ? 'Publik' : 'Internal'}
                  </Badge>
                </div>
                <h3 className="font-extrabold text-stone-900 text-lg leading-snug">{doc.title}</h3>
                <p className="text-sm text-stone-600 leading-relaxed">{doc.summary}</p>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-stone-500 pt-1">
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5" /> {formatTanggalPendek(doc.docDate)}
                  </span>
                  <span>Pihak terkait: <strong>{doc.senderOrTarget}</strong></span>
                  {doc.fileUrl && (
                    <a
                      href={doc.fileUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-bold text-emerald-800 hover:underline"
                    >
                      Buka Lampiran <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  title={doc.status === 'published' ? 'Jadikan Internal' : 'Terbitkan'}
                  onClick={() => updateDocument(doc.id, { status: doc.status === 'published' ? 'draft' : 'published' })}
                  className="p-2 rounded-lg text-stone-600 hover:bg-stone-100 hover:text-emerald-800"
                >
                  {doc.status === 'published' ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
                <button type="button" title="Edit" onClick={() => openEdit(doc)} className="p-2 rounded-lg text-stone-600 hover:bg-stone-100">
                  <Pencil className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  title="Hapus"
                  onClick={() => {
                    if (window.confirm(`Hapus arsip "${doc.title}"?`)) deleteDocument(doc.id);
                  }}
                  className="p-2 rounded-lg text-stone-500 hover:bg-rose-50 hover:text-rose-700"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg rounded-2xl">
          <DialogHeader>
            <DialogTitle>{editing ? 'Edit Arsip Dokumen' : 'Tambah Dokumen Arsip'}</DialogTitle>
            <DialogDescription>Catat nomor surat, tanggal, ringkasan isi, dan tautan PDF bila ada.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid sm:grid-cols-2 gap-3">
              {mode === 'rw' && (
                <div>
                  <Label htmlFor="doc-scope">Unit</Label>
                  <Select value={form.scope} onValueChange={(v) => setForm((p) => ({ ...p, scope: v }))}>
                    <SelectTrigger id="doc-scope" className="mt-1 rounded-xl"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="rw">RW 10</SelectItem>
                      {data.rtUnits.map((rt) => <SelectItem key={rt.id} value={rt.id}>{rt.code}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              )}
              <div>
                <Label htmlFor="doc-cat">Kategori</Label>
                <Select value={form.category} onValueChange={(v) => setForm((p) => ({ ...p, category: v as DocumentCategory }))}>
                  <SelectTrigger id="doc-cat" className="mt-1 rounded-xl"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {DOC_CATEGORIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="doc-num">Nomor Dokumen</Label>
                <Input id="doc-num" value={form.docNumber} onChange={(e) => setForm((p) => ({ ...p, docNumber: e.target.value }))} placeholder="01/NOT/RW10/XII/2026" className="mt-1 rounded-xl font-mono" />
              </div>
              <div>
                <Label htmlFor="doc-date">Tanggal</Label>
                <Input id="doc-date" type="date" value={form.docDate} onChange={(e) => setForm((p) => ({ ...p, docDate: e.target.value }))} className="mt-1 rounded-xl" required />
              </div>
            </div>
            <div>
              <Label htmlFor="doc-title">Judul Dokumen</Label>
              <Input id="doc-title" value={form.title} onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))} className="mt-1 rounded-xl" required />
            </div>
            <div>
              <Label htmlFor="doc-party">Pengirim / Penerima / Peserta</Label>
              <Input id="doc-party" value={form.senderOrTarget} onChange={(e) => setForm((p) => ({ ...p, senderOrTarget: e.target.value }))} className="mt-1 rounded-xl" />
            </div>
            <div>
              <Label htmlFor="doc-sum">Ringkasan Isi</Label>
              <Textarea id="doc-sum" rows={3} value={form.summary} onChange={(e) => setForm((p) => ({ ...p, summary: e.target.value }))} className="mt-1 rounded-xl" />
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <Label htmlFor="doc-url">Link File / PDF (opsional)</Label>
                <Input id="doc-url" type="url" placeholder="https://..." value={form.fileUrl} onChange={(e) => setForm((p) => ({ ...p, fileUrl: e.target.value }))} className="mt-1 rounded-xl" />
              </div>
              <div>
                <Label htmlFor="doc-status">Visibilitas</Label>
                <Select value={form.status} onValueChange={(v) => setForm((p) => ({ ...p, status: v as PublishStatus }))}>
                  <SelectTrigger id="doc-status" className="mt-1 rounded-xl"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="published">Publik (tampil di Layanan)</SelectItem>
                    <SelectItem value="draft">Internal Pengurus</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)} className="rounded-xl">Batal</Button>
              <Button type="submit" className="bg-emerald-800 hover:bg-emerald-900 text-white rounded-xl">Simpan</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};
