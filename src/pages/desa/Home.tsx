import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import heroKlampisan from '@/assets/hero-klampisan.webp';
import terminalLama from '@/assets/Terminal Lama.webp';
import agustusanImg from '@/assets/Merdeka-Klampisan-hero.webp';
import kurbanImg from '@/assets/kurban-pembagian.jpg';
import goDigitalImg from '@/assets/Klampisan-selogiri-wonogiri.webp';
import {
  Flag,
  Beef,
  ArrowRight,
  MapPin,
  Calendar,
  ChevronRight,
  Hospital,
  GraduationCap,
  Car,
  Store,
  Users,
  Heart,
  Building2,
  TreePine,
  Navigation,
  Landmark,
  Grid,
  Newspaper,
  TrendingUp,
  Megaphone,
  Globe,
  Smartphone,
  FileText,
  Wallet,
  Shield,
  Pin,
  Home as HomeIcon,
} from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { useRwPortal } from '@/contexts/RwPortalContext';
import { FACILITY_CATEGORIES, useFacilities } from '@/lib/facilities';
import { useDawis } from '@/lib/dawis';
import { computeFinanceSummary, formatRupiah, formatTanggalPendek, getScopeLabel } from '@/lib/rwFormat';
import { ActivityCategory, AnnouncementPriority } from '@/types/rwPortal';

/* ─── Static Village Profile Data ──────────────────────── */

const identitas = [
  { label: 'Nama Dusun', value: 'Klampisan' },
  { label: 'Wilayah RW', value: 'RW 10 (RT 01 & RT 02)' },
  { label: 'Kelurahan', value: 'Kaliancar' },
  { label: 'Kecamatan', value: 'Selogiri' },
  { label: 'Kabupaten', value: 'Wonogiri, Jawa Tengah' },
  { label: 'Kode Pos', value: '57652' },
];

const FACILITY_STYLE: Record<string, { ikon: typeof Hospital; bg: string }> = {
  Kesehatan: { ikon: Hospital, bg: 'bg-rose-50 text-rose-700' },
  Pendidikan: { ikon: GraduationCap, bg: 'bg-blue-50 text-blue-700' },
  Transportasi: { ikon: Car, bg: 'bg-amber-50 text-amber-700' },
  'Rumah Ibadah': { ikon: Landmark, bg: 'bg-green-50 text-green-700' },
  Lainnya: { ikon: Building2, bg: 'bg-stone-100 text-stone-700' },
};

const kegiatanSosial = [
  'Kerja bakti kebersihan lingkungan',
  'Siskamling & ronda malam warga',
  'Kegiatan PKK, Dawis & Posyandu',
  'Pertemuan rutin RT / RW 10',
  'Kegiatan keagamaan & Karang Taruna',
  'Gotong royong pembangunan wilayah',
];

const kegiatanCards = [
  {
    path: '/agustusan',
    title: 'Agustusan',
    tag: 'Tahunan',
    tagColor: 'bg-red-100 text-red-800',
    icon: Flag,
    iconBg: 'bg-red-50 text-red-700',
    desc: 'Rangkaian lomba, jalan santai, malam tirakatan, dan LPJ peringatan HUT Kemerdekaan RI.',
    img: agustusanImg,
    imgCls: 'object-contain p-2 bg-gradient-to-br from-red-100 to-red-50',
    imgAlt: 'Maskot Klampisan mengibarkan bendera Merah Putih',
  },
  {
    path: '/kurban',
    title: 'Kurban',
    tag: 'Idul Adha',
    tagColor: 'bg-green-100 text-green-800',
    icon: Beef,
    iconBg: 'bg-green-50 text-green-700',
    desc: 'Pengelolaan panitia, kelompok hewan kurban, transparansi kas, dan pembagian daging berbasis QR.',
    img: kurbanImg,
    imgCls: 'object-cover object-bottom',
    imgAlt: 'Warga Klampisan menyiapkan kantong daging kurban untuk dibagikan',
  },
];

const PRIORITY_BADGE: Record<AnnouncementPriority, string> = {
  'Sangat Penting': 'bg-red-100 text-red-800 border-red-200',
  Penting: 'bg-amber-100 text-amber-800 border-amber-200',
  Himbauan: 'bg-blue-100 text-blue-800 border-blue-200',
};

const ACTIVITY_BADGE: Record<ActivityCategory, string> = {
  Kegiatan: 'bg-red-100 text-red-800',
  Agenda: 'bg-emerald-100 text-emerald-800',
  Sosial: 'bg-blue-100 text-blue-800',
  Pembangunan: 'bg-amber-100 text-amber-800',
};

const WaIcon = ({ className }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
  </svg>
);

const GeoPattern = ({ id }: { id: string }) => (
  <svg
    aria-hidden="true"
    focusable="false"
    className="absolute inset-0 w-full h-full opacity-[0.06] pointer-events-none"
    xmlns="http://www.w3.org/2000/svg"
    preserveAspectRatio="xMidYMid slice"
  >
    <defs>
      <pattern id={id} x="0" y="0" width="80" height="80" patternUnits="userSpaceOnUse">
        <circle cx="40" cy="40" r="35" fill="none" stroke="white" strokeWidth="0.8" />
        <circle cx="40" cy="40" r="20" fill="none" stroke="white" strokeWidth="0.8" />
        <circle cx="40" cy="40" r="5" fill="none" stroke="white" strokeWidth="0.8" />
        <line x1="5" y1="40" x2="75" y2="40" stroke="white" strokeWidth="0.5" />
        <line x1="40" y1="5" x2="40" y2="75" stroke="white" strokeWidth="0.5" />
      </pattern>
    </defs>
    <rect width="100%" height="100%" fill={`url(#${id})`} />
  </svg>
);

const Home = () => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const { data } = useRwPortal();
  const { data: facilities = [] } = useFacilities();
  const { data: dawis = [] } = useDawis();

  const rtCode = (id: string) => data.rtUnits.find((rt) => rt.id === id)?.code ?? id;
  const fasilitasData = FACILITY_CATEGORIES.map((kategori) => ({
    kategori,
    ...FACILITY_STYLE[kategori],
    items: facilities.filter((f) => f.category === kategori),
  })).filter((f) => f.items.length > 0);
  const umkm = dawis
    .flatMap((g) => g.members.flatMap((m) => m.businesses))
    .slice(0, 5);

  const totalHouseholds = useMemo(
    () => data.rtUnits.reduce((sum, rt) => sum + rt.householdsCount, 0),
    [data.rtUnits],
  );
  const totalResidents = useMemo(
    () => data.rtUnits.reduce((sum, rt) => sum + rt.residentsCount, 0),
    [data.rtUnits],
  );
  const financeSummary = useMemo(
    () => computeFinanceSummary(data.finances.filter((f) => f.status === 'published')),
    [data.finances],
  );
  const hasPublishedFinance = data.finances.some((f) => f.status === 'published');

  const latestAnnouncements = useMemo(
    () =>
      data.announcements
        .filter((a) => a.status === 'published')
        .sort((a, b) => {
          if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
          return b.date.localeCompare(a.date);
        })
        .slice(0, 3),
    [data.announcements],
  );

  const latestActivities = useMemo(
    () =>
      data.activities
        .filter((a) => a.status === 'published')
        .sort((a, b) => b.date.localeCompare(a.date))
        .slice(0, 3),
    [data.activities],
  );

  const services = [
    {
      path: '/layanan',
      title: 'Layanan Warga Online',
      desc: 'Surat digital, cek iuran, jadwal ronda, pinjam aset, & pengaduan.',
      icon: FileText,
      color: 'bg-emerald-50 text-emerald-700 border-emerald-100 hover:bg-emerald-100/70',
    },
    {
      path: '/transparansi',
      title: 'Transparansi RW 10',
      desc: 'Laporan kas terbit lintas RT dan struktur pengurus 2027–2031.',
      icon: Wallet,
      color: 'bg-teal-50 text-teal-700 border-teal-100 hover:bg-teal-100/70',
    },
    {
      path: '/pengumuman',
      title: 'Pengumuman',
      desc: 'Surat edaran resmi & berkas administrasi.',
      icon: Megaphone,
      color: 'bg-rose-50 text-rose-700 border-rose-100 hover:bg-rose-100/70',
    },
    {
      path: '/kabar-warga',
      title: 'Kabar Warga',
      desc: 'Berita, dokumentasi kerja bakti, & kegiatan sosial dusun.',
      icon: Newspaper,
      color: 'bg-sky-50 text-sky-700 border-sky-100 hover:bg-sky-100/70',
    },
    {
      path: '/usaha-warga',
      title: 'Usaha Warga',
      desc: 'Direktori produk UMKM lokal, kuliner, toko, & jasa terpercaya.',
      icon: Store,
      color: 'bg-amber-50 text-amber-700 border-amber-100 hover:bg-amber-100/70',
    },
    {
      path: '/agustusan',
      title: 'Agustusan 2026',
      desc: 'Info panitia, hasil kegiatan, & LPJ HUT Kemerdekaan RI.',
      icon: Flag,
      color: 'bg-red-50 text-red-700 border-red-100 hover:bg-red-100/70',
    },
    {
      path: '/kurban',
      title: 'Data Kurban',
      desc: 'Laporan kelompok, hewan kurban, transparansi kas, & panitia.',
      icon: Beef,
      color: 'bg-green-50 text-green-700 border-green-100 hover:bg-green-100/70',
    },
    {
      path: '/rencana-warga',
      title: 'Rencana Warga',
      desc: 'Roadmap pembangunan lingkungan & agenda musyawarah.',
      icon: TrendingUp,
      color: 'bg-indigo-50 text-indigo-700 border-indigo-100 hover:bg-indigo-100/70',
    },
  ];

  const quickActions = [
    {
      to: '/layanan?tab=surat',
      title: 'Surat Pengantar Digital',
      desc: 'Ajukan surat pengantar RT/RW online & unduh PDF resmi.',
      icon: FileText,
      accent: 'bg-emerald-50 text-emerald-800 border-emerald-200/80',
    },
    {
      to: '/transparansi',
      title: 'Transparansi Kas & Pengurus',
      desc: 'Pantau kas RW 10, RT 01, RT 02 dan bagan pengurus 2027–2031.',
      icon: Wallet,
      accent: 'bg-teal-50 text-teal-800 border-teal-200/80',
    },
    {
      to: '/layanan?tab=ronda',
      title: 'Ronda, Arsip & Pinjam Aset',
      desc: 'Cek jadwal siskamling, notulen rapat, tenda, kursi & sound.',
      icon: Shield,
      accent: 'bg-sky-50 text-sky-800 border-sky-200/80',
    },
  ];

  return (
    <div className="bg-stone-50">
      {/* ── 1. Hero ──────────────────────────────────────────── */}
      <section
        aria-labelledby="hero-heading"
        className="relative overflow-hidden bg-gradient-to-br from-emerald-950 via-emerald-900 to-green-800 text-white"
      >
        <GeoPattern id="hero-geo" />
        <div
          aria-hidden="true"
          className="absolute -top-40 -right-40 w-[560px] h-[560px] rounded-full bg-emerald-500/10 blur-3xl pointer-events-none animate-pulse-slow"
        />
        <div
          aria-hidden="true"
          className="absolute -bottom-32 -left-32 w-[380px] h-[380px] rounded-full bg-lime-400/5 blur-3xl pointer-events-none animate-pulse-slow [animation-delay:2.5s]"
        />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-20 md:pt-16 md:pb-24">
          <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-6 space-y-6">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/20 text-white text-xs font-semibold">
                <MapPin className="w-3.5 h-3.5 text-lime-300" aria-hidden="true" />
                RW 10 Dusun Klampisan &middot; Selogiri, Wonogiri
              </div>

              <h1
                id="hero-heading"
                className="text-4xl sm:text-5xl lg:text-[3.4rem] font-extrabold text-white leading-[1.08] tracking-tight"
              >
                Portal Resmi Warga{' '}
                <span className="text-lime-300 block">Dusun Klampisan</span>
              </h1>

              <p className="text-emerald-100/95 text-base md:text-lg leading-relaxed max-w-xl">
                Pusat layanan administrasi RW 10 &amp; RT, transparansi keuangan warga, pengumuman resmi, serta direktori kegiatan dan UMKM Kelurahan Kaliancar.
              </p>

              <div className="grid grid-cols-2 sm:flex sm:flex-wrap sm:items-center gap-3 pt-1">
                <Link
                  to="/layanan"
                  className="col-span-2 inline-flex items-center justify-center gap-2 bg-lime-400 hover:bg-lime-300 text-emerald-950 font-bold px-6 py-3.5 rounded-xl transition-all text-sm shadow-lg shadow-emerald-950/30 min-h-[46px]"
                >
                  <FileText className="w-4 h-4" aria-hidden="true" />
                  Buka Layanan Warga
                </Link>
                <Link
                  to="/transparansi"
                  className="inline-flex items-center justify-center gap-2 bg-white/10 hover:bg-white/20 text-white border border-white/25 font-semibold px-3 sm:px-5 py-3.5 rounded-xl transition-all text-sm min-h-[46px]"
                >
                  <Wallet className="w-4 h-4 text-lime-300" aria-hidden="true" />
                  Transparansi
                </Link>
                <button
                  type="button"
                  onClick={() => setIsModalOpen(true)}
                  className="inline-flex items-center justify-center gap-2 border border-white/25 sm:border-transparent text-emerald-100 hover:text-white font-semibold px-3 py-3 rounded-xl hover:bg-white/10 transition-colors text-sm min-h-[46px]"
                >
                  <Grid className="w-4 h-4" aria-hidden="true" />
                  Semua Menu
                </button>
              </div>
            </div>

            <div className="lg:col-span-6 flex flex-col items-center">
              <img
                src={heroKlampisan}
                alt="Lingkungan Dusun Klampisan"
                className="w-full max-w-[300px] sm:max-w-md object-contain animate-float"
                loading="eager"
              />

              {/* Live RW 10 Stats Pill */}
              <div className="mt-4 w-full max-w-xl grid grid-cols-2 sm:grid-cols-4 gap-2.5 bg-black/25 backdrop-blur-md border border-white/15 rounded-2xl p-3.5">
                <div className="text-center px-2 py-1">
                  <p className="text-[11px] uppercase tracking-wider text-emerald-200/80 font-semibold">Wilayah</p>
                  <p className="text-lg font-extrabold text-white">{data.rtUnits.length} RT</p>
                </div>
                <div className="text-center px-2 py-1 sm:border-l border-white/10">
                  <p className="text-[11px] uppercase tracking-wider text-emerald-200/80 font-semibold">Keluarga</p>
                  <p className="text-lg font-extrabold text-white">{totalHouseholds} KK</p>
                </div>
                <div className="text-center px-2 py-1 sm:border-l border-white/10">
                  <p className="text-[11px] uppercase tracking-wider text-emerald-200/80 font-semibold">Warga</p>
                  <p className="text-lg font-extrabold text-white">{totalResidents} Jiwa</p>
                </div>
                <div className="text-center px-2 py-1 sm:border-l border-white/10">
                  <p className="text-[11px] uppercase tracking-wider text-emerald-200/80 font-semibold">Kas Terbit</p>
                  <p className="text-sm sm:text-base font-extrabold text-lime-300 truncate">
                    {hasPublishedFinance ? formatRupiah(financeSummary.saldo) : 'Belum ada'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── 2. Quick Action Strip (Overlapping Card Grid) ───── */}
      <section aria-label="Akses cepat layanan" className="relative z-10 -mt-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {quickActions.map((qa) => {
            const Icon = qa.icon;
            return (
              <Link
                key={qa.to}
                to={qa.to}
                className="group bg-white rounded-2xl border border-stone-200/90 shadow-md hover:shadow-xl hover:-translate-y-0.5 transition-all duration-200 p-5 flex items-start gap-4"
              >
                <span className={`p-3 rounded-xl border shrink-0 ${qa.accent}`}>
                  <Icon className="w-5 h-5" aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <h2 className="font-extrabold text-stone-900 text-base leading-snug group-hover:text-emerald-800 transition-colors flex items-center justify-between gap-1">
                    <span>{qa.title}</span>
                    <ArrowRight className="w-4 h-4 shrink-0 opacity-40 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all" />
                  </h2>
                  <p className="text-xs sm:text-sm text-stone-600 mt-1 leading-relaxed">{qa.desc}</p>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* ── 3. Pengumuman Resmi & Identitas Wilayah ─────────── */}
      <section aria-labelledby="pengumuman-home-heading" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-16">
        <div className="grid lg:grid-cols-12 gap-8 items-start">
          {/* Live Announcements */}
          <div className="lg:col-span-7 space-y-4">
            <div className="flex items-end justify-between gap-4">
              <div>
                <p className="text-emerald-700 font-bold text-xs uppercase tracking-wider mb-1 flex items-center gap-1.5">
                  <Megaphone className="w-3.5 h-3.5" aria-hidden="true" /> Papan Informasi
                </p>
                <h2 id="pengumuman-home-heading" className="text-2xl md:text-3xl font-extrabold text-stone-900">
                  Pengumuman Terbaru
                </h2>
              </div>
              <Link
                to="/pengumuman"
                className="text-sm font-bold text-emerald-800 hover:underline inline-flex items-center gap-1 shrink-0"
              >
                Semua Pengumuman <ChevronRight className="w-4 h-4" />
              </Link>
            </div>

            {latestAnnouncements.length === 0 ? (
              <div className="bg-white rounded-2xl border border-stone-200 p-8 text-center text-stone-500 text-sm">
                Belum ada pengumuman terbaru.
              </div>
            ) : (
              <div className="space-y-3">
                {latestAnnouncements.map((ann) => (
                  <Link
                    key={ann.id}
                    to="/pengumuman"
                    className={`block bg-white rounded-2xl border p-5 shadow-xs hover:shadow-md transition-all ${
                      ann.pinned ? 'border-red-200 bg-red-50/30' : 'border-stone-200'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                      <div className="flex flex-wrap items-center gap-2">
                        {ann.pinned && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold bg-red-600 text-white px-2 py-0.5 rounded-full">
                            <Pin className="w-3 h-3" /> Penting
                          </span>
                        )}
                        <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${PRIORITY_BADGE[ann.priority]}`}>
                          {ann.priority}
                        </span>
                        <span className="text-[11px] font-bold bg-stone-100 text-stone-700 px-2 py-0.5 rounded-md">
                          {getScopeLabel(ann.scope, data.rtUnits)}
                        </span>
                      </div>
                      <span className="text-xs text-stone-500 flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5" />
                        {formatTanggalPendek(ann.date)}
                      </span>
                    </div>
                    <h3 className="font-extrabold text-stone-900 text-base md:text-lg leading-snug">
                      {ann.title}
                    </h3>
                    <p className="text-sm text-stone-600 mt-1 line-clamp-2 leading-relaxed">
                      {ann.excerpt}
                    </p>
                  </Link>
                ))}
              </div>
            )}
          </div>

          {/* Identitas Wilayah */}
          <div className="lg:col-span-5 bg-white rounded-3xl border border-stone-200 p-6 md:p-7 shadow-xs space-y-5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-emerald-700 font-bold text-xs uppercase tracking-wider mb-1 flex items-center gap-1.5">
                  <HomeIcon className="w-3.5 h-3.5" aria-hidden="true" /> Profil Administrasi
                </p>
                <h2 className="text-2xl font-extrabold text-stone-900">Identitas Wilayah</h2>
              </div>
              <span className="shrink-0 whitespace-nowrap px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-bold">
                {data.rwPeriod}
              </span>
            </div>

            <dl className="grid grid-cols-2 gap-3">
              {identitas.map((item) => (
                <div
                  key={item.label}
                  className="bg-stone-50 border border-stone-100 rounded-xl px-3.5 py-3"
                >
                  <dt className="text-[11px] font-bold text-stone-500 uppercase tracking-wider">
                    {item.label}
                  </dt>
                  <dd className="text-sm sm:text-base font-extrabold text-stone-900 mt-0.5">
                    {item.value}
                  </dd>
                </div>
              ))}
            </dl>

            <div className="pt-2 border-t border-stone-100 flex items-center justify-between gap-3 text-sm">
              <span className="text-stone-600">Susunan pengurus RW 10 &amp; RT</span>
              <Link to="/transparansi" className="font-bold text-emerald-800 hover:underline inline-flex items-center gap-1">
                Lihat Struktur <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ── 4. Kabar & Aktivitas Terbaru (Live) ─────────────── */}
      <section
        aria-labelledby="berita-heading"
        className="bg-white border-y border-stone-200/80 py-12 md:py-16"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <p className="text-emerald-700 font-bold text-xs uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                <Newspaper className="w-3.5 h-3.5" aria-hidden="true" /> Dokumentasi Lingkungan
              </p>
              <h2 id="berita-heading" className="text-2xl md:text-3xl font-extrabold text-stone-900">
                Kabar &amp; Kegiatan Terbaru
              </h2>
            </div>
            <Link
              to="/kabar-warga"
              className="text-sm font-bold text-emerald-800 hover:underline inline-flex items-center gap-1 w-fit"
            >
              Semua Kabar Warga <ChevronRight className="w-4 h-4" />
            </Link>
          </div>

          {latestActivities.length === 0 ? (
            <div className="bg-stone-50 rounded-2xl border border-stone-200 p-8 text-center text-stone-500 text-sm">
              Belum ada kabar atau kegiatan yang diterbitkan.
            </div>
          ) : (
          <ul className="grid md:grid-cols-3 gap-6">
            {latestActivities.map((act) => (
              <li key={act.id}>
                <article className="bg-stone-50/70 rounded-2xl overflow-hidden border border-stone-200/80 hover:shadow-lg hover:bg-white transition-all h-full flex flex-col">
                  {act.imageUrl && (
                    <img
                      src={act.imageUrl}
                      alt={act.title}
                      className="w-full h-44 object-cover"
                      loading="lazy"
                      width="600"
                      height="380"
                    />
                  )}
                  <div className="p-5 flex flex-col flex-1">
                    <div className="flex flex-wrap items-center gap-2 mb-3">
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-white border border-stone-200 text-stone-700">
                        {getScopeLabel(act.scope, data.rtUnits)}
                      </span>
                      <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${ACTIVITY_BADGE[act.category]}`}>
                        {act.category}
                      </span>
                      <time dateTime={act.date} className="text-xs text-stone-500 flex items-center gap-1 ml-auto">
                        <Calendar className="w-3 h-3" aria-hidden="true" />
                        {formatTanggalPendek(act.date)}
                      </time>
                    </div>
                    <h3 className="font-extrabold text-stone-900 text-lg leading-snug mb-2">
                      {act.title}
                    </h3>
                    <p className="text-sm text-stone-600 leading-relaxed flex-1 line-clamp-3">
                      {act.summary}
                    </p>
                    <Link
                      to={act.link || '/kabar-warga'}
                      className="mt-4 inline-flex items-center gap-1 text-sm font-bold text-emerald-800 hover:gap-2 transition-all w-fit pt-2"
                    >
                      Selengkapnya <ChevronRight className="w-4 h-4" aria-hidden="true" />
                    </Link>
                  </div>
                </article>
              </li>
            ))}
          </ul>
          )}
        </div>
      </section>

      {/* ── 5. Klampisan Go Digital ─────────────────────────── */}
      <section
        aria-labelledby="go-digital-heading"
        className="bg-emerald-950 py-14 md:py-20 text-white"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid md:grid-cols-2 gap-10 md:gap-14 items-center">
            <div>
              <p className="text-lime-300 font-bold text-xs uppercase tracking-wider mb-2">Inisiatif Digital RW 10</p>
              <h2
                id="go-digital-heading"
                className="text-3xl md:text-4xl font-extrabold text-white leading-tight mb-4"
              >
                Klampisan Go Digital
              </h2>
              <p className="text-emerald-100/90 leading-relaxed mb-7">
                Transformasi layanan administrasi warga, transparansi kas RT/RW, dan promosi UMKM lokal Dusun Klampisan dalam satu portal terpadu.
              </p>
              <ul className="space-y-4">
                {([
                  { ikon: Globe, judul: 'Promosi Potensi Dusun', desc: 'Memperkenalkan Klampisan kepada khalayak luas melalui platform digital.' },
                  { ikon: Store, judul: 'Pembinaan UMKM Digital', desc: 'Mendampingi pelaku usaha warga agar mudah ditemukan secara online.' },
                  { ikon: Smartphone, judul: 'Layanan Warga Online', desc: 'Pengajuan surat pengantar, pantau iuran, dan jadwal ronda dari ponsel.' },
                  { ikon: TrendingUp, judul: 'Transparansi Lintas RT', desc: 'Data keuangan dan kepengurusan RW 10, RT 01, dan RT 02 terbuka dan akurat.' },
                ] as const).map((item) => {
                  const Icon = item.ikon;
                  return (
                    <li key={item.judul} className="flex items-start gap-3.5">
                      <span className="w-9 h-9 rounded-xl bg-emerald-800/90 text-lime-300 flex items-center justify-center shrink-0 mt-0.5" aria-hidden="true">
                        <Icon className="w-4 h-4" />
                      </span>
                      <div>
                        <p className="font-bold text-white text-base">{item.judul}</p>
                        <p className="text-emerald-200/90 text-sm leading-relaxed">{item.desc}</p>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>

            <div className="flex items-center justify-center">
              <div className="relative w-full">
                <div className="relative rounded-2xl overflow-hidden border border-cyan-400/40 shadow-[0_0_0_1px_rgba(34,211,238,0.15),0_0_45px_-8px_rgba(34,211,238,0.45)]">
                  <img
                    src={goDigitalImg}
                    alt="Maskot Klampisan Go Digital di depan gerbang dusun Klampisan"
                    className="w-full block"
                    loading="lazy"
                  />
                  <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-cyan-400/70 to-transparent" aria-hidden="true" />
                  <div className="absolute bottom-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-cyan-400/70 to-transparent" aria-hidden="true" />
                </div>
                <span className="absolute -top-2.5 -left-2.5 w-8 h-8 border-t-[3px] border-l-[3px] border-cyan-400 rounded-tl-lg animate-pulse-glow" aria-hidden="true" />
                <span className="absolute -top-2.5 -right-2.5 w-8 h-8 border-t-[3px] border-r-[3px] border-cyan-400 rounded-tr-lg animate-pulse-glow [animation-delay:0.6s]" aria-hidden="true" />
                <span className="absolute -bottom-2.5 -left-2.5 w-8 h-8 border-b-[3px] border-l-[3px] border-cyan-400 rounded-bl-lg animate-pulse-glow [animation-delay:1.2s]" aria-hidden="true" />
                <span className="absolute -bottom-2.5 -right-2.5 w-8 h-8 border-b-[3px] border-r-[3px] border-cyan-400 rounded-br-lg animate-pulse-glow [animation-delay:1.8s]" aria-hidden="true" />
                <div className="mt-4 flex items-center justify-center gap-2 text-emerald-300 text-xs font-medium">
                  <MapPin className="w-3.5 h-3.5 shrink-0 text-cyan-400" aria-hidden="true" />
                  Dusun Klampisan &middot; RW 10 &middot; Kec. Selogiri &middot; Wonogiri
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── 6. Fasilitas Umum ────────────────────────────────── */}
      {fasilitasData.length > 0 && (
        <section
          aria-labelledby="fasilitas-heading"
          className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-16"
        >
          <div className="mb-8">
            <p className="text-emerald-700 font-bold text-xs uppercase tracking-wider mb-1.5">Infrastruktur Wilayah</p>
            <h2 id="fasilitas-heading" className="text-2xl md:text-3xl font-extrabold text-stone-900">
              Fasilitas Umum Dusun Klampisan
            </h2>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {fasilitasData.map((f) => {
              const Icon = f.ikon;
              return (
                <article key={f.kategori} className="bg-white rounded-2xl border border-stone-200/80 shadow-xs p-5">
                  <div className="flex items-center gap-2.5 mb-4">
                    <span className={`p-2.5 rounded-xl ${f.bg} shrink-0`} aria-hidden="true">
                      <Icon className="w-4 h-4" />
                    </span>
                    <h3 className="font-extrabold text-stone-900 text-base">{f.kategori}</h3>
                  </div>
                  <ul className="space-y-2.5">
                    {f.items.map((item) => (
                      <li key={item.id} className="flex items-start justify-between gap-2">
                        <span className="text-sm text-stone-700 leading-snug">{item.name}</span>
                        <span className="shrink-0 text-[11px] font-bold text-emerald-800 bg-emerald-50 border border-emerald-200/70 px-2 py-0.5 rounded-full">
                          {rtCode(item.rtId)}
                        </span>
                      </li>
                    ))}
                  </ul>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* ── 7. UMKM & Kehidupan Sosial ───────────────────────── */}
      <section
        aria-labelledby="umkm-heading"
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-12 md:pb-16"
      >
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* UMKM */}
          <div className="bg-white rounded-3xl border border-stone-200 p-6 md:p-8 shadow-xs flex flex-col justify-between gap-6">
            <div>
              <div className="flex items-center justify-between gap-3 mb-3">
                <p className="text-emerald-700 font-bold text-xs uppercase tracking-wider">Potensi Ekonomi</p>
                <Link to="/usaha-warga" className="text-xs font-bold text-emerald-800 hover:underline inline-flex items-center gap-1">
                  Direktori Lengkap <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
              <h2 id="umkm-heading" className="text-2xl font-extrabold text-stone-900 mb-2">
                UMKM Lokal Klampisan
              </h2>
              <p className="text-sm text-stone-600 leading-relaxed mb-5">
                Beragam usaha kuliner, perdagangan, bengkel, dan jasa digital warga di sepanjang jalur utama dan permukiman RW 10.
              </p>
              {umkm.length === 0 ? (
                <p className="text-sm text-stone-500 bg-stone-50 border border-stone-100 rounded-xl px-4 py-6 text-center">
                  Belum ada usaha warga yang terdaftar.
                </p>
              ) : (
                <ul className="space-y-2.5">
                  {umkm.map((u) => (
                    <li key={u.id} className="flex items-center justify-between gap-3 bg-stone-50 border border-stone-100 rounded-xl px-4 py-2.5">
                      <div className="flex items-center gap-3 min-w-0">
                        {u.image ? (
                          <img src={u.image} alt="" className="w-9 h-9 rounded-lg object-cover shrink-0" loading="lazy" />
                        ) : (
                          <Store className="w-5 h-5 text-emerald-700 shrink-0" aria-hidden="true" />
                        )}
                        <span className="font-semibold text-stone-900 text-sm leading-snug">{u.name}</span>
                      </div>
                      <span className="text-xs font-semibold text-stone-500 shrink-0">{u.category}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          {/* Kegiatan Sosial */}
          <div className="bg-white rounded-3xl border border-stone-200 p-6 md:p-8 shadow-xs flex flex-col justify-between gap-6">
            <div>
              <p className="text-emerald-700 font-bold text-xs uppercase tracking-wider mb-3">Kehidupan Warga</p>
              <h2 className="text-2xl font-extrabold text-stone-900 mb-2">
                Guyub &amp; Gotong Royong
              </h2>
              <p className="text-sm text-stone-600 leading-relaxed mb-5">
                Kekuatan utama Klampisan adalah kehidupan sosial warga yang rukun, aktif dalam kegiatan keagamaan, posyandu, keamanan, dan pembangunan bersama.
              </p>
              <ul className="grid sm:grid-cols-2 gap-2.5">
                {kegiatanSosial.map((k) => (
                  <li key={k} className="flex items-start gap-2.5 text-sm text-stone-700 bg-stone-50 border border-stone-100 rounded-xl px-3.5 py-3">
                    <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0 mt-0.5" aria-hidden="true">
                      <Heart className="w-3 h-3" />
                    </span>
                    <span>{k}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="p-4 bg-emerald-50 border border-emerald-100 rounded-2xl flex items-center justify-between gap-3">
              <p className="text-xs sm:text-sm text-emerald-900">
                Punya saran atau usulan pembangunan lingkungan?
              </p>
              <Link
                to="/layanan?tab=forum"
                className="shrink-0 px-3.5 py-2 rounded-xl bg-emerald-800 text-white text-xs font-bold hover:bg-emerald-900 transition-colors"
              >
                Kirim Usulan
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ── 8. Agenda Tahunan & Sejarah Singkat ──────────────── */}
      <section
        aria-labelledby="kegiatan-heading"
        className="bg-white border-y border-stone-200/80 py-12 md:py-16"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div>
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-6">
              <div>
                <p className="text-emerald-700 font-bold text-xs uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5" aria-hidden="true" /> Agenda Besar Dusun
                </p>
                <h2 id="kegiatan-heading" className="text-2xl md:text-3xl font-extrabold text-stone-900">
                  Kegiatan Tahunan Warga
                </h2>
              </div>
            </div>

            <ul className="grid lg:grid-cols-2 gap-6">
              {kegiatanCards.map((k) => {
                const Icon = k.icon;
                return (
                  <li key={k.path}>
                    <Link
                      to={k.path}
                      className="group flex flex-col sm:flex-row rounded-2xl overflow-hidden border border-stone-200 shadow-xs hover:shadow-lg transition-all duration-300 bg-stone-50/40 hover:bg-white h-full"
                    >
                      <div className="relative sm:w-52 h-44 sm:h-auto shrink-0 overflow-hidden">
                        <img
                          src={k.img}
                          alt={k.imgAlt}
                          className={`w-full h-full group-hover:scale-105 transition-transform duration-500 ${k.imgCls}`}
                          loading="lazy"
                        />
                        <span className={`absolute top-3 left-3 text-[11px] font-bold px-2.5 py-0.5 rounded-full ${k.tagColor}`}>
                          {k.tag}
                        </span>
                      </div>
                      <div className="p-5 flex flex-col justify-between flex-1">
                        <div>
                          <div className="flex items-center gap-2 mb-2">
                            <span className={`p-1.5 rounded-lg ${k.iconBg}`} aria-hidden="true">
                              <Icon className="w-4 h-4" />
                            </span>
                            <h3 className="text-xl font-extrabold text-stone-900">{k.title}</h3>
                          </div>
                          <p className="text-stone-600 text-sm leading-relaxed">{k.desc}</p>
                        </div>
                        <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-bold text-emerald-800 group-hover:gap-2.5 transition-all">
                          Buka Halaman <ArrowRight className="w-4 h-4" aria-hidden="true" />
                        </span>
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>

          {/* Sejarah & Karakter Wilayah */}
          <div className="grid lg:grid-cols-12 gap-8 items-center pt-4 border-t border-stone-100">
            <div className="lg:col-span-6 space-y-4">
              <p className="text-emerald-700 font-bold text-xs uppercase tracking-wider">Tentang &amp; Sejarah</p>
              <h2 className="text-2xl md:text-3xl font-extrabold text-stone-900 leading-tight">
                Dari Terminal Klampisan hingga Hunian Modern yang Guyub
              </h2>
              <p className="text-sm md:text-base text-stone-600 leading-relaxed">
                Berada di jalur strategis Wonogiri–Sukoharjo/Solo, Klampisan dahulu dikenal sebagai kawasan <em>Terminal Giri Adipura (Terminal Klampisan)</em>. Secara kultural, nama Klampisan lekat dengan riwayat pohon <em>Klampis</em> yang dahulu tumbuh subur di wilayah ini.
              </p>
              <div className="grid sm:grid-cols-2 gap-3 pt-1">
                <div className="flex items-start gap-3 p-3.5 rounded-xl bg-stone-50 border border-stone-200/70">
                  <Navigation className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                  <p className="text-xs text-stone-700 leading-relaxed">
                    <strong>Akses Strategis:</strong> Jalur utama Wonogiri–Solo memudahkan mobilitas warga dan UMKM.
                  </p>
                </div>
                <div className="flex items-start gap-3 p-3.5 rounded-xl bg-stone-50 border border-stone-200/70">
                  <TreePine className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                  <p className="text-xs text-stone-700 leading-relaxed">
                    <strong>Identitas Lokal:</strong> Lingkungan semi-perkotaan yang tetap menjaga nilai gotong royong.
                  </p>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="rounded-2xl overflow-hidden border border-stone-200 shadow-sm bg-stone-100">
                <img
                  src={terminalLama}
                  alt="Suasana Terminal Lama Wonogiri (Terminal Klampisan) tempo dulu"
                  className="w-full object-cover aspect-video"
                  loading="lazy"
                />
                <div className="px-4 py-2.5 bg-stone-50 border-t border-stone-200 flex items-center gap-2 text-xs text-stone-600">
                  <Building2 className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                  Arsip visual kawasan Terminal Lama Wonogiri (Terminal Klampisan)
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── 9. CTA ───────────────────────────────────────────── */}
      <section
        aria-labelledby="cta-heading"
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-16"
      >
        <div className="relative overflow-hidden bg-gradient-to-br from-emerald-900 to-green-800 rounded-3xl p-8 md:p-12 flex flex-col md:flex-row md:items-center justify-between gap-6 shadow-xl shadow-emerald-900/15">
          <GeoPattern id="cta-geo" />
          <div className="relative z-10 max-w-2xl">
            <h2 id="cta-heading" className="text-2xl md:text-3xl font-extrabold text-white leading-tight mb-2">
              Butuh layanan surat, cek iuran, atau kirim informasi warga?
            </h2>
            <p className="text-emerald-100 text-sm md:text-base leading-relaxed">
              Gunakan portal Layanan Warga online atau hubungi admin Dusun Klampisan melalui WhatsApp.
            </p>
          </div>
          <div className="relative z-10 flex flex-wrap gap-3 shrink-0">
            <Link
              to="/layanan"
              className="inline-flex items-center justify-center gap-2 bg-lime-400 hover:bg-lime-300 text-emerald-950 font-bold px-5 py-3 rounded-xl transition-colors text-sm shadow-md"
            >
              <Users className="w-4 h-4" />
              Layanan Warga
            </Link>
            <a
              href="https://wa.me/6285741813147?text=Halo%20Bp.%20Rezha%2C%20saya%20ingin%20mengirimkan%20informasi%20untuk%20warga%20Klampisan"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 bg-white text-emerald-900 font-bold px-5 py-3 rounded-xl hover:bg-emerald-50 transition-colors text-sm shadow-md"
            >
              <WaIcon className="w-4 h-4" /> Hubungi Admin
            </a>
          </div>
        </div>
      </section>

      {/* Services Modal Popup */}
      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="w-[calc(100vw-2rem)] max-w-2xl max-h-[90dvh] flex flex-col bg-white border border-stone-200 shadow-2xl rounded-2xl p-0 gap-0 sm:rounded-3xl">
          <DialogHeader className="shrink-0 px-5 pt-5 pb-4 border-b border-stone-100 sm:px-8 sm:pt-7">
            <DialogTitle className="text-lg sm:text-2xl font-extrabold text-stone-900 flex items-center gap-2 pr-8">
              <Grid className="w-5 h-5 text-emerald-800 shrink-0" aria-hidden="true" />
              Semua Layanan &amp; Halaman Portal
            </DialogTitle>
            <DialogDescription className="text-sm sm:text-base text-stone-600 mt-1">
              Pilih menu layanan administrasi atau informasi warga Dusun Klampisan di bawah ini.
            </DialogDescription>
          </DialogHeader>

          <div className="overflow-y-auto flex-1 px-5 py-5 sm:px-8 sm:pb-7">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
              {services.map((svc) => {
                const Icon = svc.icon;
                return (
                  <Link
                    key={svc.path}
                    to={svc.path}
                    onClick={() => setIsModalOpen(false)}
                    className={`group flex items-center gap-4 p-4 rounded-2xl border transition-all duration-200 min-h-[64px] ${svc.color}`}
                  >
                    <span className="p-2.5 rounded-xl bg-white shrink-0 shadow-sm group-hover:scale-110 transition-transform duration-200" aria-hidden="true">
                      <Icon className="w-5 h-5" />
                    </span>
                    <div>
                      <h4 className="font-bold text-stone-900 text-base leading-tight flex items-center gap-1">
                        {svc.title}
                        <ArrowRight className="w-3.5 h-3.5 opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all shrink-0" />
                      </h4>
                      <p className="text-xs sm:text-sm text-stone-600 leading-snug mt-0.5">
                        {svc.desc}
                      </p>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Home;
