import React, { useMemo, useState } from 'react';
import {
  FileText,
  CheckCircle2,
  XCircle,
  Download,
  Clock,
  Trash2,
} from 'lucide-react';
import { useRwPortal } from '@/contexts/RwPortalContext';
import { DigitalLetter, LetterStatus } from '@/types/rwPortal';
import { formatTanggalPendek, getScopeLabel } from '@/lib/rwFormat';
import { downloadOfficialLetterPdf } from '@/lib/letterPdf';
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

const STATUS_META: Record<LetterStatus, { label: string; cls: string }> = {
  menunggu_rt: { label: 'Menunggu RT', cls: 'bg-amber-100 text-amber-900 border-amber-200' },
  menunggu_rw: { label: 'Menunggu RW', cls: 'bg-blue-100 text-blue-900 border-blue-200' },
  selesai: { label: 'Selesai & Sah', cls: 'bg-emerald-100 text-emerald-900 border-emerald-200' },
  ditolak: { label: 'Ditolak', cls: 'bg-rose-100 text-rose-800 border-rose-200' },
};

interface LettersManagerPanelProps {
  mode: 'rw' | 'rt';
  fixedRtId?: string;
}

export const LettersManagerPanel: React.FC<LettersManagerPanelProps> = ({ mode, fixedRtId }) => {
  const { data, session, approveLetterByRt, approveLetterByRw, rejectLetter, deleteLetter } =
    useRwPortal();
  const { toast } = useToast();

  const [statusFilter, setStatusFilter] = useState<'all' | LetterStatus>('all');
  const [rejectTarget, setRejectTarget] = useState<DigitalLetter | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  const filtered = useMemo(() => {
    const base =
      mode === 'rt' && fixedRtId
        ? data.letters.filter((l) => l.rtId === fixedRtId)
        : data.letters;
    return base
      .filter((l) => (statusFilter === 'all' ? true : l.status === statusFilter))
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }, [data.letters, mode, fixedRtId, statusFilter]);

  const counts = useMemo(() => {
    const base =
      mode === 'rt' && fixedRtId ? data.letters.filter((l) => l.rtId === fixedRtId) : data.letters;
    return {
      menungguRt: base.filter((l) => l.status === 'menunggu_rt').length,
      menungguRw: base.filter((l) => l.status === 'menunggu_rw').length,
      selesai: base.filter((l) => l.status === 'selesai').length,
    };
  }, [data.letters, mode, fixedRtId]);

  const handleApproveRt = (letter: DigitalLetter) => {
    const rt = data.rtUnits.find((r) => r.id === letter.rtId);
    const approver = session?.displayName || rt?.leaderName || `Ketua ${rt?.code || 'RT'}`;
    approveLetterByRt(letter.id, approver);
    toast({
      title: 'Disetujui tingkat RT',
      description: 'Surat diteruskan ke Ketua RW 10 untuk pengesahan & penomoran akhir.',
    });
  };

  const handleApproveRw = (letter: DigitalLetter) => {
    const approver = session?.displayName || 'Bp. Fatkurohman Tri Hadi, S.M (Ketua RW 10)';
    approveLetterByRw(letter.id, approver);
    toast({
      title: 'Surat disahkan oleh RW 10',
      description: 'Nomor surat resmi & tanda tangan digital sudah terbit. PDF siap diunduh.',
    });
  };

  const handleRejectSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectTarget || !rejectReason.trim()) return;
    rejectLetter(rejectTarget.id, rejectReason.trim());
    setRejectTarget(null);
    setRejectReason('');
    toast({ title: 'Permohonan surat ditolak' });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-stone-900">
            Surat Digital Berjenjang (RT &rarr; RW)
          </h2>
          <p className="text-sm text-stone-600 mt-0.5">
            Warga mengajukan dari web &rarr; disetujui RT &rarr; disahkan RW &amp; terbit nomor surat resmi + PDF bertanda tangan digital.
          </p>
        </div>
        <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v as 'all' | LetterStatus)}>
          <SelectTrigger className="w-44 rounded-xl bg-white"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Semua Status</SelectItem>
            <SelectItem value="menunggu_rt">Menunggu RT</SelectItem>
            <SelectItem value="menunggu_rw">Menunggu RW</SelectItem>
            <SelectItem value="selesai">Selesai &amp; Sah</SelectItem>
            <SelectItem value="ditolak">Ditolak</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* KPIs */}
      <div className="grid sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-xs">
          <p className="text-xs font-bold uppercase text-stone-500">Menunggu Persetujuan RT</p>
          <p className="text-3xl font-extrabold text-amber-700 mt-2">{counts.menungguRt}</p>
        </div>
        <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-xs">
          <p className="text-xs font-bold uppercase text-stone-500">Menunggu Pengesahan RW</p>
          <p className="text-3xl font-extrabold text-blue-700 mt-2">{counts.menungguRw}</p>
        </div>
        <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-xs">
          <p className="text-xs font-bold uppercase text-stone-500">Selesai &amp; Terbit PDF</p>
          <p className="text-3xl font-extrabold text-emerald-800 mt-2">{counts.selesai}</p>
        </div>
      </div>

      {/* List */}
      {filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-stone-200 p-12 text-center">
          <FileText className="w-10 h-10 text-stone-300 mx-auto mb-3" />
          <p className="font-bold text-stone-700">Belum ada permohonan surat pada status ini.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((letter) => {
            const st = STATUS_META[letter.status];
            const rtUnit = data.rtUnits.find((r) => r.id === letter.rtId);
            return (
              <div
                key={letter.id}
                className="bg-white rounded-2xl border border-stone-200 p-5 shadow-xs space-y-3"
              >
                <div className="flex flex-col md:flex-row md:items-start justify-between gap-3">
                  <div className="space-y-1.5 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="outline" className="font-bold">
                        {getScopeLabel(letter.rtId, data.rtUnits)}
                      </Badge>
                      <Badge className={`${st.cls} border hover:opacity-100`}>{st.label}</Badge>
                      <code className="text-[11px] bg-stone-100 text-stone-700 px-2 py-0.5 rounded font-mono">
                        {letter.verificationCode}
                      </code>
                      {letter.letterNumber && (
                        <code className="text-[11px] bg-emerald-50 text-emerald-900 border border-emerald-200 px-2 py-0.5 rounded font-mono">
                          No: {letter.letterNumber}
                        </code>
                      )}
                    </div>
                    <h3 className="font-extrabold text-stone-900 text-lg">
                      {letter.letterType} — {letter.applicantName}
                    </h3>
                    <p className="text-sm text-stone-700">{letter.purpose}</p>
                    <p className="text-xs text-stone-500">
                      Alamat: {letter.address || '-'} &middot; HP: {letter.phone || '-'} &middot; Diajukan{' '}
                      {formatTanggalPendek(letter.createdAt.slice(0, 10))}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {letter.status === 'menunggu_rt' && (
                      <Button
                        size="sm"
                        onClick={() => handleApproveRt(letter)}
                        className="bg-emerald-800 hover:bg-emerald-900 text-white rounded-xl gap-1.5"
                      >
                        <CheckCircle2 className="w-4 h-4" /> Setujui RT
                      </Button>
                    )}

                    {letter.status === 'menunggu_rw' && mode === 'rw' && (
                      <Button
                        size="sm"
                        onClick={() => handleApproveRw(letter)}
                        className="bg-emerald-900 hover:bg-emerald-950 text-white rounded-xl gap-1.5"
                      >
                        <CheckCircle2 className="w-4 h-4" /> Sahkan RW &amp; Terbitkan No.
                      </Button>
                    )}

                    {letter.status === 'menunggu_rw' && mode === 'rt' && (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-blue-800 bg-blue-50 px-3 py-1.5 rounded-xl border border-blue-200">
                        <Clock className="w-3.5 h-3.5" /> Menunggu Pengesahan RW
                      </span>
                    )}

                    {letter.status === 'selesai' && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => downloadOfficialLetterPdf(letter, rtUnit)}
                        className="border-emerald-800 text-emerald-900 hover:bg-emerald-50 rounded-xl gap-1.5"
                      >
                        <Download className="w-4 h-4" /> Unduh PDF
                      </Button>
                    )}

                    {(letter.status === 'menunggu_rt' || (letter.status === 'menunggu_rw' && mode === 'rw')) && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setRejectTarget(letter);
                          setRejectReason('');
                        }}
                        className="border-rose-200 text-rose-700 hover:bg-rose-50 rounded-xl gap-1"
                      >
                        <XCircle className="w-4 h-4" /> Tolak
                      </Button>
                    )}

                    <button
                      type="button"
                      title="Hapus"
                      onClick={() => {
                        if (window.confirm(`Hapus permohonan surat "${letter.applicantName}"?`)) {
                          deleteLetter(letter.id);
                        }
                      }}
                      className="p-2 rounded-lg text-stone-400 hover:bg-rose-50 hover:text-rose-700"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Approval trail */}
                {(letter.rtApprovedBy || letter.rwApprovedBy || letter.rejectionReason) && (
                  <div className="pt-3 border-t border-stone-100 flex flex-wrap gap-x-6 gap-y-1 text-xs text-stone-600">
                    {letter.rtApprovedBy && (
                      <span>
                        <strong className="text-emerald-800">Disetujui RT:</strong> {letter.rtApprovedBy} (
                        {formatTanggalPendek((letter.rtApprovedAt || '').slice(0, 10))})
                      </span>
                    )}
                    {letter.rwApprovedBy && (
                      <span>
                        <strong className="text-emerald-900">Disahkan RW:</strong> {letter.rwApprovedBy} (
                        {formatTanggalPendek((letter.rwApprovedAt || '').slice(0, 10))})
                      </span>
                    )}
                    {letter.rejectionReason && (
                      <span className="text-rose-700">
                        <strong>Alasan ditolak:</strong> {letter.rejectionReason}
                      </span>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Reject dialog */}
      <Dialog open={!!rejectTarget} onOpenChange={(open) => !open && setRejectTarget(null)}>
        <DialogContent className="max-w-md rounded-2xl">
          <DialogHeader>
            <DialogTitle>Tolak Permohonan Surat</DialogTitle>
            <DialogDescription>Berikan alasan singkat agar warga dapat memperbaiki pengajuan.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleRejectSubmit} className="space-y-4">
            <div>
              <Label htmlFor="rej-reason">Alasan Penolakan</Label>
              <Input
                id="rej-reason"
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder="Contoh: Data alamat belum lengkap..."
                className="mt-1 rounded-xl"
                required
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setRejectTarget(null)} className="rounded-xl">Batal</Button>
              <Button type="submit" className="bg-rose-700 hover:bg-rose-800 text-white rounded-xl">Tolak Surat</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};
