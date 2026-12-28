import React, { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  FileText,
  Receipt,
  ShieldAlert,
  UserPlus,
  Download,
  CheckCircle2,
  Phone,
  Search,
  Send,
  AlertTriangle,
  FolderOpen,
  Shield,
  Package,
  MessageSquareText,
} from 'lucide-react';
import {
  PublicDocumentsTab,
  PublicPatrolTab,
  PublicInventoryTab,
  PublicForumTab,
} from '@/components/desa/LayananPhase2Tabs';
import { useRwPortal } from '@/contexts/RwPortalContext';
import { DuesBill, LetterType, SosCategory } from '@/types/rwPortal';
import { formatRupiah, formatTanggalPendek, getScopeLabel } from '@/lib/rwFormat';
import { downloadOfficialLetterPdf } from '@/lib/letterPdf';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';

const LETTER_TYPES: LetterType[] = [
  'Surat Pengantar KTP / KK',
  'Surat Keterangan Domisili',
  'Surat Keterangan Usaha (SKU)',
  'Surat Keterangan Tidak Mampu',
  'Surat Pengantar Nikah',
  'Surat Pengantar Lainnya',
];

const SOS_CATEGORIES: SosCategory[] = [
  'Keamanan',
  'Medis / Kesehatan',
  'Kebakaran',
  'Bencana Alam',
  'Lainnya',
];

const EMERGENCY_PHONES = [
  { label: 'Ketua RW 10 (Bp. Fatkurohman Tri Hadi, S.M)', num: '+6281329000100' },
  { label: 'Ketua RT 01 (Bp. Andy Baroto)', num: '+6285712345678' },
  { label: 'Ketua RT 02 (Bp. Sukiyat)', num: '+6281298765432' },
  { label: 'Polsek Selogiri', num: '(0273) 321301' },
  { label: 'Puskesmas Selogiri', num: '(0273) 321151' },
  { label: 'Damkar Wonogiri', num: '(0273) 321113' },
];

type TabKey = 'surat' | 'iuran' | 'sos' | 'daftar' | 'arsip' | 'ronda' | 'inventaris' | 'forum';

const VALID_TABS: TabKey[] = ['surat', 'iuran', 'sos', 'daftar', 'arsip', 'ronda', 'inventaris', 'forum'];

const LayananWarga = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = (searchParams.get('tab') as TabKey) || 'surat';
  const inviteParam = searchParams.get('invite') || '';

  const {
    data,
    submitLetterRequest,
    markDuesStatus,
    triggerSos,
    addResident,
  } = useRwPortal();
  const { toast } = useToast();

  const [tab, setTab] = useState<TabKey>(
    VALID_TABS.includes(initialTab) ? initialTab : 'surat',
  );

  const changeTab = (next: TabKey) => {
    setTab(next);
    const params = new URLSearchParams(searchParams);
    params.set('tab', next);
    setSearchParams(params, { replace: true });
  };

  // --- Surat Digital state ---
  const [letterForm, setLetterForm] = useState({
    rtId: data.rtUnits[0]?.id || 'rt-01',
    letterType: LETTER_TYPES[0],
    applicantName: '',
    nikLast4: '',
    address: '',
    phone: '',
    purpose: '',
  });
  const [lastLetterCode, setLastLetterCode] = useState('');
  const [trackQuery, setTrackQuery] = useState('');

  const trackedLetters = useMemo(() => {
    const q = trackQuery.trim().toLowerCase();
    if (!q) return data.letters.slice(0, 3);
    return data.letters.filter(
      (l) =>
        l.verificationCode.toLowerCase().includes(q) ||
        l.applicantName.toLowerCase().includes(q),
    );
  }, [data.letters, trackQuery]);

  const handleSubmitLetter = (e: React.FormEvent) => {
    e.preventDefault();
    if (!letterForm.applicantName.trim() || !letterForm.purpose.trim()) return;
    const created = submitLetterRequest({
      rtId: letterForm.rtId,
      letterType: letterForm.letterType,
      applicantName: letterForm.applicantName.trim(),
      nikLast4: letterForm.nikLast4.trim().slice(-4),
      address: letterForm.address.trim(),
      phone: letterForm.phone.trim(),
      purpose: letterForm.purpose.trim(),
    });
    setLastLetterCode(created.verificationCode);
    setTrackQuery(created.verificationCode);
    setLetterForm({ ...letterForm, applicantName: '', nikLast4: '', purpose: '' });
    toast({
      title: 'Pengajuan surat terkirim',
      description: `Kode pantau Anda: ${created.verificationCode} (Menunggu persetujuan RT).`,
    });
  };

  // --- Iuran state ---
  const [duesQuery, setDuesQuery] = useState('');
  const [payTarget, setPayTarget] = useState<DuesBill | null>(null);
  const [payMethod, setPayMethod] = useState<'QRIS' | 'Transfer'>('QRIS');
  const [payNote, setPayNote] = useState('');

  const matchingDues = useMemo(() => {
    const q = duesQuery.trim().toLowerCase();
    if (!q) return data.duesBills.slice(0, 6);
    return data.duesBills.filter(
      (d) => d.familyName.toLowerCase().includes(q) || d.period.toLowerCase().includes(q),
    );
  }, [data.duesBills, duesQuery]);

  const handleConfirmPayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!payTarget) return;
    markDuesStatus(
      payTarget.id,
      'menunggu_verifikasi',
      payMethod,
      payNote.trim() || `Konfirmasi warga via ${payMethod}`,
    );
    setPayTarget(null);
    setPayNote('');
    toast({
      title: 'Konfirmasi pembayaran dikirim',
      description: 'Bendahara RT/RW akan memverifikasi dan menandai LUNAS.',
    });
  };

  // --- SOS state ---
  const [sosOpen, setSosOpen] = useState(false);
  const [sosForm, setSosForm] = useState({
    rtId: data.rtUnits[0]?.id || 'rt-01',
    reporterName: '',
    reporterPhone: '',
    category: 'Keamanan' as SosCategory,
    location: '',
    notes: '',
  });
  const [sosSent, setSosSent] = useState(false);

  const handleSendSos = (e: React.FormEvent) => {
    e.preventDefault();
    if (!sosForm.reporterName.trim() || !sosForm.location.trim()) return;
    triggerSos({
      rtId: sosForm.rtId,
      reporterName: sosForm.reporterName.trim(),
      reporterPhone: sosForm.reporterPhone.trim(),
      category: sosForm.category,
      location: sosForm.location.trim(),
      notes: sosForm.notes.trim(),
    });
    setSosOpen(false);
    setSosSent(true);
    toast({
      title: 'Sinyal SOS terkirim!',
      description: 'Pengurus RT & RW langsung menerima laporan darurat di dashboard.',
    });
  };

  // --- Daftar Warga via Link Undangan ---
  const [inviteCode, setInviteCode] = useState(inviteParam);
  const matchedInvite = useMemo(
    () =>
      data.inviteLinks.find(
        (i) => i.active && i.code.toUpperCase() === inviteCode.trim().toUpperCase(),
      ),
    [data.inviteLinks, inviteCode],
  );
  const [regForm, setRegForm] = useState({
    headOfFamily: '',
    familyCardNo: '',
    nikLast4: '',
    address: '',
    phone: '',
    memberCount: '3',
  });
  const [regDone, setRegDone] = useState(false);

  const handleRegister = (e: React.FormEvent) => {
    e.preventDefault();
    if (!matchedInvite) {
      toast({
        title: 'Kode undangan tidak valid / nonaktif',
        description: 'Minta link undangan resmi dari pengurus RT Anda.',
        variant: 'destructive',
      });
      return;
    }
    if (!regForm.headOfFamily.trim() || !regForm.familyCardNo.trim()) return;
    addResident(
      {
        rtId: matchedInvite.rtId,
        headOfFamily: regForm.headOfFamily.trim(),
        fullName: regForm.headOfFamily.trim(),
        familyCardNo: regForm.familyCardNo.trim(),
        nikLast4: regForm.nikLast4.trim().slice(-4),
        address: regForm.address.trim(),
        phone: regForm.phone.trim(),
        memberCount: Math.max(1, Number(regForm.memberCount) || 1),
        status: 'pending',
        notes: `Daftar mandiri via undangan ${matchedInvite.code}`,
      },
      matchedInvite.code,
    );
    setRegDone(true);
    setRegForm({ headOfFamily: '', familyCardNo: '', nikLast4: '', address: '', phone: '', memberCount: '3' });
    toast({
      title: 'Pendaftaran berhasil dikirim',
      description: 'Menunggu verifikasi pengurus RT.',
    });
  };

  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-br from-emerald-950 via-emerald-900 to-green-800 text-white">
        <div className="max-w-7xl mx-auto px-4 md:px-8 py-14 md:py-18">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/20 text-xs font-semibold mb-5">
              <FileText className="w-3.5 h-3.5 text-lime-300" />
              Layanan Mandiri Warga RW 10 Klampisan
            </div>
            <h1 className="text-4xl md:text-5xl font-extrabold leading-tight">
              Layanan Warga Online
            </h1>
            <p className="text-emerald-100 text-base md:text-lg mt-3 max-w-2xl">
              Ajukan surat pengantar berjenjang (RT &rarr; RW), cek &amp; konfirmasi iuran, daftar warga lewat link undangan, serta tombol darurat (SOS) ke pengurus.
            </p>
          </div>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 md:px-8 py-8 md:py-12 space-y-8">
        {/* Tabs */}
        <div className="flex flex-wrap gap-2 bg-white border border-stone-200 rounded-2xl p-2 shadow-xs">
          {[
            { id: 'surat' as TabKey, label: 'Surat Digital', icon: FileText },
            { id: 'iuran' as TabKey, label: 'Cek & Bayar Iuran', icon: Receipt },
            { id: 'sos' as TabKey, label: 'Tombol Darurat (SOS)', icon: ShieldAlert },
            { id: 'daftar' as TabKey, label: 'Daftar Warga', icon: UserPlus },
            { id: 'arsip' as TabKey, label: 'Arsip Dokumen', icon: FolderOpen },
            { id: 'ronda' as TabKey, label: 'Jadwal Ronda', icon: Shield },
            { id: 'inventaris' as TabKey, label: 'Pinjam Aset', icon: Package },
            { id: 'forum' as TabKey, label: 'Forum & Pengaduan', icon: MessageSquareText },
          ].map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => changeTab(t.id)}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold transition-all min-h-[44px] ${
                  active
                    ? t.id === 'sos'
                      ? 'bg-red-600 text-white shadow-sm'
                      : 'bg-emerald-800 text-white shadow-sm'
                    : 'text-stone-700 hover:bg-stone-100'
                }`}
              >
                <Icon className="w-4 h-4" />
                {t.label}
              </button>
            );
          })}
        </div>

        {/* TAB: SURAT DIGITAL */}
        {tab === 'surat' && (
          <div className="grid lg:grid-cols-12 gap-6 items-start">
            <form
              onSubmit={handleSubmitLetter}
              className="lg:col-span-6 bg-white rounded-3xl border border-stone-200 p-6 md:p-8 shadow-xs space-y-4"
            >
              <div>
                <h2 className="text-2xl font-extrabold text-stone-900">Ajukan Surat Pengantar</h2>
                <p className="text-sm text-stone-600 mt-1">
                  Pengajuan diproses berjenjang: <strong>Ketua RT</strong> &rarr; <strong>Ketua RW 10</strong> &rarr; unduh PDF resmi.
                </p>
              </div>
              {lastLetterCode && (
                <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4 text-sm text-emerald-950">
                  Pengajuan berhasil dikirim! Simpan kode pantau Anda:{' '}
                  <code className="font-mono font-bold bg-white px-2 py-0.5 rounded border border-emerald-200">
                    {lastLetterCode}
                  </code>
                </div>
              )}
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <Label htmlFor="lw-rt">Unit RT Anda</Label>
                  <Select value={letterForm.rtId} onValueChange={(v) => setLetterForm((p) => ({ ...p, rtId: v }))}>
                    <SelectTrigger id="lw-rt" className="mt-1 rounded-xl"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {data.rtUnits.map((rt) => <SelectItem key={rt.id} value={rt.id}>{rt.code}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="lw-type">Jenis Surat</Label>
                  <Select value={letterForm.letterType} onValueChange={(v) => setLetterForm((p) => ({ ...p, letterType: v as LetterType }))}>
                    <SelectTrigger id="lw-type" className="mt-1 rounded-xl"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {LETTER_TYPES.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <Label htmlFor="lw-name">Nama Lengkap Pemohon</Label>
                  <Input id="lw-name" value={letterForm.applicantName} onChange={(e) => setLetterForm((p) => ({ ...p, applicantName: e.target.value }))} className="mt-1 rounded-xl" required />
                </div>
                <div>
                  <Label htmlFor="lw-nik">4 Digit Akhir NIK</Label>
                  <Input id="lw-nik" maxLength={4} value={letterForm.nikLast4} onChange={(e) => setLetterForm((p) => ({ ...p, nikLast4: e.target.value.replace(/\D/g, '') }))} placeholder="1234" className="mt-1 rounded-xl font-mono" />
                </div>
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <Label htmlFor="lw-addr">Alamat / Gang</Label>
                  <Input id="lw-addr" value={letterForm.address} onChange={(e) => setLetterForm((p) => ({ ...p, address: e.target.value }))} className="mt-1 rounded-xl" />
                </div>
                <div>
                  <Label htmlFor="lw-phone">No. WhatsApp</Label>
                  <Input id="lw-phone" value={letterForm.phone} onChange={(e) => setLetterForm((p) => ({ ...p, phone: e.target.value }))} className="mt-1 rounded-xl" />
                </div>
              </div>
              <div>
                <Label htmlFor="lw-purpose">Keperluan Surat</Label>
                <Textarea id="lw-purpose" rows={3} value={letterForm.purpose} onChange={(e) => setLetterForm((p) => ({ ...p, purpose: e.target.value }))} placeholder="Jelaskan keperluan pengajuan surat..." className="mt-1 rounded-xl" required />
              </div>
              <Button type="submit" className="w-full h-11 bg-emerald-800 hover:bg-emerald-900 text-white rounded-xl font-bold gap-2">
                <Send className="w-4 h-4" /> Kirim Pengajuan Surat
              </Button>
            </form>

            <div className="lg:col-span-6 space-y-4">
              <div className="bg-white rounded-3xl border border-stone-200 p-6 shadow-xs space-y-4">
                <h3 className="text-xl font-extrabold text-stone-900">Lacak Status &amp; Unduh PDF</h3>
                <div className="relative">
                  <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <Input
                    value={trackQuery}
                    onChange={(e) => setTrackQuery(e.target.value)}
                    placeholder="Cari kode verifikasi (mis. KLP-RT01-...) atau nama..."
                    className="pl-9 rounded-xl"
                  />
                </div>
                <div className="space-y-3">
                  {trackedLetters.length === 0 ? (
                    <p className="text-sm text-stone-500 text-center py-6">Tidak ada pengajuan yang cocok.</p>
                  ) : (
                    trackedLetters.map((l) => {
                      const rtUnit = data.rtUnits.find((r) => r.id === l.rtId);
                      return (
                        <div key={l.id} className="rounded-2xl border border-stone-200 p-4 space-y-2">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <code className="text-xs font-mono bg-stone-100 px-2 py-0.5 rounded font-bold">{l.verificationCode}</code>
                            <Badge
                              className={
                                l.status === 'selesai'
                                  ? 'bg-emerald-100 text-emerald-900 border border-emerald-200'
                                  : l.status === 'menunggu_rw'
                                    ? 'bg-blue-100 text-blue-900 border border-blue-200'
                                    : l.status === 'ditolak'
                                      ? 'bg-rose-100 text-rose-800 border border-rose-200'
                                      : 'bg-amber-100 text-amber-900 border border-amber-200'
                              }
                            >
                              {l.status === 'selesai'
                                ? 'Sah & Siap Unduh'
                                : l.status === 'menunggu_rw'
                                  ? 'Disetujui RT · Menunggu RW'
                                  : l.status === 'ditolak'
                                    ? 'Ditolak'
                                    : 'Menunggu Persetujuan RT'}
                            </Badge>
                          </div>
                          <p className="font-bold text-stone-900">{l.letterType} — {l.applicantName}</p>
                          <p className="text-xs text-stone-500">
                            {getScopeLabel(l.rtId, data.rtUnits)} &middot; {formatTanggalPendek(l.createdAt.slice(0, 10))}
                            {l.letterNumber ? ` · No: ${l.letterNumber}` : ''}
                          </p>
                          {l.status === 'selesai' && (
                            <Button
                              size="sm"
                              onClick={() => downloadOfficialLetterPdf(l, rtUnit)}
                              className="bg-emerald-800 hover:bg-emerald-900 text-white rounded-xl gap-1.5 mt-1"
                            >
                              <Download className="w-4 h-4" /> Unduh PDF Resmi
                            </Button>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB: IURAN */}
        {tab === 'iuran' && (
          <div className="bg-white rounded-3xl border border-stone-200 p-6 md:p-8 shadow-xs space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h2 className="text-2xl font-extrabold text-stone-900">Cek Status Iuran &amp; Konfirmasi Bayar</h2>
                <p className="text-sm text-stone-600 mt-1">
                  Cari nama keluarga Anda untuk melihat status iuran dan kirim konfirmasi transfer/QRIS ke bendahara RT.
                </p>
              </div>
              <div className="relative w-full md:w-80">
                <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <Input
                  value={duesQuery}
                  onChange={(e) => setDuesQuery(e.target.value)}
                  placeholder="Cari nama KK atau periode..."
                  className="pl-9 rounded-xl"
                />
              </div>
            </div>

            <div className="grid md:grid-cols-2 gap-4">
              {matchingDues.map((bill) => (
                <div key={bill.id} className="rounded-2xl border border-stone-200 p-5 flex flex-col justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant="outline" className="font-bold">{getScopeLabel(bill.rtId, data.rtUnits)}</Badge>
                      <Badge
                        className={
                          bill.status === 'lunas'
                            ? 'bg-emerald-100 text-emerald-900 border border-emerald-200'
                            : bill.status === 'menunggu_verifikasi'
                              ? 'bg-blue-100 text-blue-900 border border-blue-200'
                              : 'bg-rose-100 text-rose-800 border border-rose-200'
                        }
                      >
                        {bill.status === 'lunas'
                          ? 'Lunas'
                          : bill.status === 'menunggu_verifikasi'
                            ? 'Menunggu Verifikasi'
                            : 'Belum Bayar'}
                      </Badge>
                    </div>
                    <h3 className="font-extrabold text-stone-900 text-lg mt-1">{bill.familyName}</h3>
                    <p className="text-sm text-stone-600">{bill.title} &middot; {bill.period}</p>
                    <p className="text-xl font-extrabold text-emerald-800">{formatRupiah(bill.amount)}</p>
                    <p className="text-xs text-stone-500">Jatuh tempo: {formatTanggalPendek(bill.dueDate)}</p>
                  </div>
                  {bill.status === 'belum_bayar' && (
                    <Button
                      onClick={() => {
                        setPayTarget(bill);
                        setPayMethod('QRIS');
                        setPayNote('');
                      }}
                      className="bg-emerald-800 hover:bg-emerald-900 text-white rounded-xl w-full"
                    >
                      Konfirmasi Bayar QRIS / Transfer
                    </Button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB: SOS */}
        {tab === 'sos' && (
          <div className="grid lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-6 bg-red-50 border-2 border-red-200 rounded-3xl p-8 text-center space-y-5">
              <div className="w-16 h-16 rounded-full bg-red-600 text-white flex items-center justify-center mx-auto shadow-lg">
                <ShieldAlert className="w-9 h-9" />
              </div>
              <div>
                <h2 className="text-3xl font-extrabold text-red-900">Tombol Darurat (SOS)</h2>
                <p className="text-sm text-red-800/90 mt-2 max-w-md mx-auto leading-relaxed">
                  Gunakan untuk kondisi mendesak (keamanan, medis, kebakaran, bencana). Laporan langsung masuk ke panel pengurus RT &amp; RW 10.
                </p>
              </div>
              {sosSent && (
                <div className="bg-white border border-emerald-200 rounded-2xl p-4 text-sm text-emerald-900 font-semibold flex items-center justify-center gap-2">
                  <CheckCircle2 className="w-5 h-5 text-emerald-700" />
                  Sinyal darurat telah terkirim ke pengurus!
                </div>
              )}
              <Button
                onClick={() => setSosOpen(true)}
                className="w-full max-w-xs h-16 rounded-2xl bg-red-600 hover:bg-red-700 text-white text-xl font-extrabold shadow-xl gap-2"
              >
                <AlertTriangle className="w-6 h-6" />
                KIRIM SINYAL SOS
              </Button>
              <p className="text-xs text-red-700/80">
                Akan muncul dialog konfirmasi singkat agar tidak terpencet tidak sengaja.
              </p>
            </div>

            <div className="lg:col-span-6 bg-white rounded-3xl border border-stone-200 p-6 md:p-8 shadow-xs space-y-4">
              <h3 className="text-xl font-extrabold text-stone-900">Kontak Darurat Telepon Langsung</h3>
              <div className="divide-y divide-stone-100">
                {EMERGENCY_PHONES.map((ep) => (
                  <div key={ep.label} className="py-3 flex items-center justify-between gap-3">
                    <span className="font-semibold text-stone-800 text-sm">{ep.label}</span>
                    <a
                      href={ep.num.startsWith('+62') ? `https://wa.me/${ep.num.replace('+', '')}` : `tel:${ep.num}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-sm font-bold text-emerald-800 hover:underline shrink-0"
                    >
                      <Phone className="w-3.5 h-3.5" />
                      {ep.num}
                    </a>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB: DAFTAR WARGA VIA UNDANGAN */}
        {tab === 'daftar' && (
          <div className="max-w-2xl mx-auto bg-white rounded-3xl border border-stone-200 p-6 md:p-8 shadow-xs space-y-5">
            <div>
              <h2 className="text-2xl font-extrabold text-stone-900">Pendaftaran Warga via Link Undangan</h2>
              <p className="text-sm text-stone-600 mt-1">
                Masukkan kode undangan resmi dari pengurus RT Anda. Data akan diverifikasi pengurus sebelum aktif.
              </p>
            </div>

            {regDone && (
              <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4 text-sm text-emerald-900 font-semibold flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0" />
                Pendaftaran terkirim! Silakan tunggu verifikasi dari pengurus RT.
              </div>
            )}

            <form onSubmit={handleRegister} className="space-y-4">
              <div>
                <Label htmlFor="reg-invite">Kode Undangan RT</Label>
                <Input
                  id="reg-invite"
                  value={inviteCode}
                  onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
                  placeholder="Contoh: KLAMPISAN-RT01"
                  className="mt-1 rounded-xl font-mono uppercase"
                  required
                />
                {inviteCode && (
                  <p className={`text-xs mt-1 font-semibold ${matchedInvite ? 'text-emerald-700' : 'text-rose-600'}`}>
                    {matchedInvite
                      ? `Kode valid — ${matchedInvite.label} (${getScopeLabel(matchedInvite.rtId, data.rtUnits)})`
                      : 'Kode undangan tidak ditemukan atau sudah nonaktif.'}
                  </p>
                )}
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <Label htmlFor="reg-head">Nama Kepala Keluarga</Label>
                  <Input id="reg-head" value={regForm.headOfFamily} onChange={(e) => setRegForm((p) => ({ ...p, headOfFamily: e.target.value }))} className="mt-1 rounded-xl" required />
                </div>
                <div>
                  <Label htmlFor="reg-kk">No. KK</Label>
                  <Input id="reg-kk" value={regForm.familyCardNo} onChange={(e) => setRegForm((p) => ({ ...p, familyCardNo: e.target.value }))} className="mt-1 rounded-xl font-mono" required />
                </div>
                <div>
                  <Label htmlFor="reg-nik">4 Digit Akhir NIK</Label>
                  <Input id="reg-nik" maxLength={4} value={regForm.nikLast4} onChange={(e) => setRegForm((p) => ({ ...p, nikLast4: e.target.value.replace(/\D/g, '') }))} className="mt-1 rounded-xl font-mono" />
                </div>
                <div>
                  <Label htmlFor="reg-members">Jumlah Anggota Keluarga</Label>
                  <Input id="reg-members" type="number" min={1} value={regForm.memberCount} onChange={(e) => setRegForm((p) => ({ ...p, memberCount: e.target.value }))} className="mt-1 rounded-xl" />
                </div>
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <Label htmlFor="reg-addr">Alamat / Gang</Label>
                  <Input id="reg-addr" value={regForm.address} onChange={(e) => setRegForm((p) => ({ ...p, address: e.target.value }))} className="mt-1 rounded-xl" />
                </div>
                <div>
                  <Label htmlFor="reg-phone">No. WhatsApp</Label>
                  <Input id="reg-phone" value={regForm.phone} onChange={(e) => setRegForm((p) => ({ ...p, phone: e.target.value }))} className="mt-1 rounded-xl" />
                </div>
              </div>
              <Button type="submit" disabled={!matchedInvite} className="w-full h-11 bg-emerald-800 hover:bg-emerald-900 text-white rounded-xl font-bold">
                Kirim Pendaftaran Warga
              </Button>
            </form>
          </div>
        )}

        {tab === 'arsip' && <PublicDocumentsTab />}
        {tab === 'ronda' && <PublicPatrolTab />}
        {tab === 'inventaris' && <PublicInventoryTab />}
        {tab === 'forum' && <PublicForumTab />}
      </section>

      {/* Dialog: Konfirmasi Bayar */}
      <Dialog open={!!payTarget} onOpenChange={(o) => !o && setPayTarget(null)}>
        <DialogContent className="max-w-md rounded-2xl">
          <DialogHeader>
            <DialogTitle>Konfirmasi Pembayaran Iuran</DialogTitle>
            <DialogDescription>
              {payTarget ? `${payTarget.familyName} — ${formatRupiah(payTarget.amount)}` : ''}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleConfirmPayment} className="space-y-4">
            <div>
              <Label htmlFor="pay-method">Metode Pembayaran</Label>
              <Select value={payMethod} onValueChange={(v) => setPayMethod(v as 'QRIS' | 'Transfer')}>
                <SelectTrigger id="pay-method" className="mt-1 rounded-xl"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="QRIS">QRIS</SelectItem>
                  <SelectItem value="Transfer">Transfer Bank</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="pay-note">Catatan / Nama Pengirim</Label>
              <Input
                id="pay-note"
                value={payNote}
                onChange={(e) => setPayNote(e.target.value)}
                placeholder="Contoh: Transfer BRI a.n. Budi"
                className="mt-1 rounded-xl"
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setPayTarget(null)} className="rounded-xl">Batal</Button>
              <Button type="submit" className="bg-emerald-800 hover:bg-emerald-900 text-white rounded-xl">Kirim Konfirmasi</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Dialog: Konfirmasi SOS */}
      <Dialog open={sosOpen} onOpenChange={setSosOpen}>
        <DialogContent className="max-w-md rounded-2xl">
          <DialogHeader>
            <DialogTitle className="text-red-700 flex items-center gap-2">
              <ShieldAlert className="w-5 h-5" /> Konfirmasi Laporan Darurat
            </DialogTitle>
            <DialogDescription>
              Isi lokasi singkat agar pengurus RT &amp; RW dapat segera merespons.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSendSos} className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="sos-rt">Unit RT</Label>
                <Select value={sosForm.rtId} onValueChange={(v) => setSosForm((p) => ({ ...p, rtId: v }))}>
                  <SelectTrigger id="sos-rt" className="mt-1 rounded-xl"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {data.rtUnits.map((rt) => <SelectItem key={rt.id} value={rt.id}>{rt.code}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="sos-cat">Kategori</Label>
                <Select value={sosForm.category} onValueChange={(v) => setSosForm((p) => ({ ...p, category: v as SosCategory }))}>
                  <SelectTrigger id="sos-cat" className="mt-1 rounded-xl"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {SOS_CATEGORIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div>
              <Label htmlFor="sos-name">Nama Pelapor</Label>
              <Input id="sos-name" value={sosForm.reporterName} onChange={(e) => setSosForm((p) => ({ ...p, reporterName: e.target.value }))} className="mt-1 rounded-xl" required />
            </div>
            <div>
              <Label htmlFor="sos-phone">No. HP Aktif</Label>
              <Input id="sos-phone" value={sosForm.reporterPhone} onChange={(e) => setSosForm((p) => ({ ...p, reporterPhone: e.target.value }))} className="mt-1 rounded-xl" />
            </div>
            <div>
              <Label htmlFor="sos-loc">Lokasi Kejadian</Label>
              <Input id="sos-loc" placeholder="Contoh: Dekat Masjid Istiqomah RT 01" value={sosForm.location} onChange={(e) => setSosForm((p) => ({ ...p, location: e.target.value }))} className="mt-1 rounded-xl" required />
            </div>
            <div>
              <Label htmlFor="sos-notes">Keterangan Singkat</Label>
              <Textarea id="sos-notes" rows={2} value={sosForm.notes} onChange={(e) => setSosForm((p) => ({ ...p, notes: e.target.value }))} className="mt-1 rounded-xl" />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setSosOpen(false)} className="rounded-xl">Batal</Button>
              <Button type="submit" className="bg-red-600 hover:bg-red-700 text-white rounded-xl font-bold">
                Kirim Darurat Sekarang
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default LayananWarga;
