import React, { useMemo, useState } from 'react';
import {
  MessageSquareText,
  MapPin,
  ThumbsUp,
  Trash2,
  Send,
} from 'lucide-react';
import { useRwPortal } from '@/contexts/RwPortalContext';
import { CitizenReport, ReportStatus } from '@/types/rwPortal';
import { formatTanggalPendek, getScopeLabel } from '@/lib/rwFormat';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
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

const STATUS_META: Record<ReportStatus, { label: string; cls: string }> = {
  baru: { label: 'Baru', cls: 'bg-amber-100 text-amber-900 border-amber-200' },
  diproses: { label: 'Diproses', cls: 'bg-blue-100 text-blue-900 border-blue-200' },
  selesai: { label: 'Selesai', cls: 'bg-emerald-100 text-emerald-900 border-emerald-200' },
};

interface ReportsManagerPanelProps {
  mode: 'rw' | 'rt';
  fixedRtId?: string;
}

export const ReportsManagerPanel: React.FC<ReportsManagerPanelProps> = ({ mode, fixedRtId }) => {
  const { data, session, respondCitizenReport, deleteCitizenReport } = useRwPortal();
  const { toast } = useToast();

  const [statusFilter, setStatusFilter] = useState<'all' | ReportStatus>('all');
  const [target, setTarget] = useState<CitizenReport | null>(null);
  const [replyStatus, setReplyStatus] = useState<ReportStatus>('diproses');
  const [replyText, setReplyText] = useState('');

  const reports = useMemo(() => {
    const base =
      mode === 'rt' && fixedRtId
        ? data.citizenReports.filter((r) => r.rtId === fixedRtId)
        : data.citizenReports;
    return base
      .filter((r) => (statusFilter === 'all' ? true : r.status === statusFilter))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [data.citizenReports, mode, fixedRtId, statusFilter]);

  const openReply = (rep: CitizenReport) => {
    setTarget(rep);
    setReplyStatus(rep.status === 'baru' ? 'diproses' : rep.status);
    setReplyText(rep.response || '');
  };

  const handleSubmitReply = (e: React.FormEvent) => {
    e.preventDefault();
    if (!target) return;
    respondCitizenReport(
      target.id,
      replyStatus,
      replyText.trim(),
      session?.displayName || (mode === 'rw' ? 'Pengurus RW 10' : 'Pengurus RT'),
    );
    setTarget(null);
    toast({ title: 'Tanggapan pengurus disimpan' });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-stone-900">Forum &amp; Pengaduan Warga</h2>
          <p className="text-sm text-stone-600 mt-0.5">
            Tindak lanjuti laporan lingkungan, usulan program, dan diskusi warga.
          </p>
        </div>
        <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v as 'all' | ReportStatus)}>
          <SelectTrigger className="w-40 rounded-xl bg-white"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Semua Status</SelectItem>
            <SelectItem value="baru">Baru</SelectItem>
            <SelectItem value="diproses">Diproses</SelectItem>
            <SelectItem value="selesai">Selesai</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {reports.length === 0 ? (
        <div className="bg-white rounded-2xl border border-stone-200 p-12 text-center">
          <MessageSquareText className="w-10 h-10 text-stone-300 mx-auto mb-3" />
          <p className="font-bold text-stone-700">Belum ada pengaduan atau topik forum pada filter ini.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {reports.map((rep) => {
            const st = STATUS_META[rep.status];
            return (
              <div key={rep.id} className="bg-white rounded-2xl border border-stone-200 p-5 shadow-xs space-y-3">
                <div className="flex flex-col md:flex-row md:items-start justify-between gap-3">
                  <div className="space-y-1.5 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge className={`${st.cls} border hover:opacity-100`}>{st.label}</Badge>
                      <Badge variant="outline" className="font-bold">{getScopeLabel(rep.rtId, data.rtUnits)}</Badge>
                      <Badge variant="secondary">{rep.type} &middot; {rep.category}</Badge>
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-stone-600">
                        <ThumbsUp className="w-3.5 h-3.5" /> {rep.votes}
                      </span>
                    </div>
                    <h3 className="font-extrabold text-stone-900 text-lg">{rep.title}</h3>
                    <p className="text-sm text-stone-700 leading-relaxed">{rep.description}</p>
                    <p className="text-xs text-stone-500 flex flex-wrap items-center gap-x-3 gap-y-1">
                      <span>Oleh <strong>{rep.reporterName}</strong> &middot; {formatTanggalPendek(rep.createdAt.slice(0, 10))}</span>
                      {rep.location && (
                        <span className="inline-flex items-center gap-1"><MapPin className="w-3 h-3" /> {rep.location}</span>
                      )}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <Button size="sm" onClick={() => openReply(rep)} className="bg-emerald-800 hover:bg-emerald-900 text-white rounded-xl gap-1.5">
                      <Send className="w-3.5 h-3.5" /> Tanggapi
                    </Button>
                    <button
                      type="button"
                      onClick={() => {
                        if (window.confirm(`Hapus laporan "${rep.title}"?`)) deleteCitizenReport(rep.id);
                      }}
                      className="p-2 rounded-lg text-stone-400 hover:bg-rose-50 hover:text-rose-700"
                      title="Hapus"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {rep.response && (
                  <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3.5 text-sm text-emerald-950">
                    <p className="text-xs font-bold text-emerald-800 mb-1">
                      Tanggapan Resmi ({rep.respondedBy || 'Pengurus'}):
                    </p>
                    <p>{rep.response}</p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <Dialog open={!!target} onOpenChange={(o) => !o && setTarget(null)}>
        <DialogContent className="max-w-md rounded-2xl">
          <DialogHeader>
            <DialogTitle>Tanggapi Laporan Warga</DialogTitle>
            <DialogDescription>{target?.title}</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmitReply} className="space-y-4">
            <div>
              <Label htmlFor="rep-status">Status Tindak Lanjut</Label>
              <Select value={replyStatus} onValueChange={(v) => setReplyStatus(v as ReportStatus)}>
                <SelectTrigger id="rep-status" className="mt-1 rounded-xl"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="baru">Baru</SelectItem>
                  <SelectItem value="diproses">Diproses</SelectItem>
                  <SelectItem value="selesai">Selesai</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="rep-text">Tanggapan Resmi Pengurus</Label>
              <Textarea id="rep-text" rows={3} value={replyText} onChange={(e) => setReplyText(e.target.value)} placeholder="Tuliskan langkah tindak lanjut atau hasil penanganan..." className="mt-1 rounded-xl" required />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setTarget(null)} className="rounded-xl">Batal</Button>
              <Button type="submit" className="bg-emerald-800 hover:bg-emerald-900 text-white rounded-xl">Simpan Tanggapan</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};
