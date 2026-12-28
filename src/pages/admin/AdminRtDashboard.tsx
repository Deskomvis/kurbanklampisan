import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  LayoutDashboard,
  Wallet,
  Users,
  Newspaper,
  Megaphone,
  Building2,
  Home,
  Pin,
  ArrowLeft,
  Calendar,
  UserCheck,
  FileText,
  Receipt,
  ShieldAlert,
  RefreshCw,
  FolderOpen,
  Shield,
  Package,
  MessageSquareText,
} from 'lucide-react';
import { useRwPortal } from '@/contexts/RwPortalContext';
import { computeFinanceSummary, formatRupiah, formatTanggalPendek } from '@/lib/rwFormat';
import { AdminShell, AdminNavItem } from '@/components/admin/AdminShell';
import { FinanceManagerPanel } from '@/components/admin/FinanceManagerPanel';
import { OfficersManagerPanel } from '@/components/admin/OfficersManagerPanel';
import { ActivitiesManagerPanel } from '@/components/admin/ActivitiesManagerPanel';
import { AnnouncementsManagerPanel } from '@/components/admin/AnnouncementsManagerPanel';
import { RtUnitsManagerPanel } from '@/components/admin/RtUnitsManagerPanel';
import { ResidentsManagerPanel } from '@/components/admin/ResidentsManagerPanel';
import { DuesManagerPanel } from '@/components/admin/DuesManagerPanel';
import { LettersManagerPanel } from '@/components/admin/LettersManagerPanel';
import { SosManagerPanel } from '@/components/admin/SosManagerPanel';
import { DocumentsManagerPanel } from '@/components/admin/DocumentsManagerPanel';
import { PatrolManagerPanel } from '@/components/admin/PatrolManagerPanel';
import { InventoryManagerPanel } from '@/components/admin/InventoryManagerPanel';
import { ReportsManagerPanel } from '@/components/admin/ReportsManagerPanel';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

const AdminRtDashboard = () => {
  const { rtId } = useParams<{ rtId: string }>();
  const { data, session, isAuthReady, dataSource, isSyncing, refreshFromSupabase, logout } = useRwPortal();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('ringkasan');

  useEffect(() => {
    if (!isAuthReady) return;
    if (!session || session.authProvider !== 'supabase') {
      navigate('/admin', { replace: true });
      return;
    }
    if (session.role === 'rt_admin' && session.rtId && rtId !== session.rtId) {
      navigate(`/admin/rt/${session.rtId}`, { replace: true });
    }
  }, [isAuthReady, session, rtId, navigate]);

  const rtUnit = data.rtUnits.find((rt) => rt.id === rtId);

  const rtFinances = useMemo(
    () => (rtUnit ? data.finances.filter((f) => f.scope === rtUnit.id) : []),
    [data.finances, rtUnit],
  );
  const rtOfficers = useMemo(
    () => (rtUnit ? data.officers.filter((o) => o.scope === rtUnit.id) : []),
    [data.officers, rtUnit],
  );
  const rtActivities = useMemo(
    () => (rtUnit ? data.activities.filter((a) => a.scope === rtUnit.id) : []),
    [data.activities, rtUnit],
  );
  const rtAnnouncements = useMemo(
    () => (rtUnit ? data.announcements.filter((a) => a.scope === rtUnit.id) : []),
    [data.announcements, rtUnit],
  );

  // Pengumuman resmi dari RW 10 yang ditujukan ke semua RT atau RT ini
  const rwBroadcasts = useMemo(() => {
    if (!rtUnit) return [];
    return data.announcements
      .filter(
        (a) =>
          a.scope === 'rw' &&
          a.status === 'published' &&
          (a.targetScope === 'all' || a.targetScope === rtUnit.id),
      )
      .sort((a, b) => {
        if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
        return b.date.localeCompare(a.date);
      })
      .slice(0, 4);
  }, [data.announcements, rtUnit]);

  const financeSummary = useMemo(
    () => computeFinanceSummary(rtFinances.filter((f) => f.status === 'published')),
    [rtFinances],
  );

  if (!rtUnit) {
    return (
      <div className="min-h-screen bg-stone-50 flex items-center justify-center p-6">
        <div className="bg-white rounded-3xl border border-stone-200 p-8 max-w-md text-center shadow-sm space-y-4">
          <h1 className="text-2xl font-extrabold text-stone-900">Unit RT Tidak Ditemukan</h1>
          <p className="text-sm text-stone-600">
            Data unit RT dengan kode <code className="bg-stone-100 px-1.5 py-0.5 rounded">{rtId}</code> belum terdaftar.
          </p>
          <Button asChild className="bg-emerald-800 hover:bg-emerald-900 text-white rounded-xl">
            <Link to="/admin">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Kembali ke Pilih Dashboard
            </Link>
          </Button>
        </div>
      </div>
    );
  }

  const navItems: AdminNavItem[] = [
    { id: 'ringkasan', label: `Ringkasan ${rtUnit.code}`, icon: LayoutDashboard },
    {
      id: 'warga',
      label: `Data Warga ${rtUnit.code}`,
      icon: UserCheck,
      badge: data.residents.filter((r) => r.rtId === rtUnit.id && r.status === 'pending').length,
    },
    {
      id: 'surat',
      label: 'Surat Digital',
      icon: FileText,
      badge: data.letters.filter((l) => l.rtId === rtUnit.id && l.status === 'menunggu_rt').length,
    },
    {
      id: 'iuran',
      label: 'Iuran & Tunggakan',
      icon: Receipt,
      badge: data.duesBills.filter((d) => d.rtId === rtUnit.id && d.status === 'menunggu_verifikasi').length,
    },
    {
      id: 'sos',
      label: 'Darurat (SOS)',
      icon: ShieldAlert,
      badge: data.sosAlerts.filter((s) => s.rtId === rtUnit.id && s.status === 'aktif').length,
    },
    {
      id: 'keuangan',
      label: `Keuangan ${rtUnit.code}`,
      icon: Wallet,
      badge: rtFinances.filter((f) => f.status === 'draft').length,
    },
    {
      id: 'pengurus',
      label: `Pengurus ${rtUnit.code}`,
      icon: Users,
      badge: rtOfficers.filter((o) => o.status === 'draft').length,
    },
    {
      id: 'aktivitas',
      label: 'Aktivitas Warga',
      icon: Newspaper,
      badge: rtActivities.filter((a) => a.status === 'draft').length,
    },
    {
      id: 'pengumuman',
      label: `Pengumuman ${rtUnit.code}`,
      icon: Megaphone,
      badge: rtAnnouncements.filter((a) => a.status === 'draft').length,
    },
    { id: 'arsip', label: 'Arsip Dokumen', icon: FolderOpen },
    { id: 'ronda', label: 'Jadwal Ronda', icon: Shield },
    {
      id: 'inventaris',
      label: 'Inventaris Aset',
      icon: Package,
      badge: data.assetLoans.filter((l) => l.rtId === rtUnit.id && l.status === 'menunggu').length,
    },
    {
      id: 'pengaduan',
      label: 'Forum & Pengaduan',
      icon: MessageSquareText,
      badge: data.citizenReports.filter((r) => r.rtId === rtUnit.id && r.status === 'baru').length,
    },
    { id: 'profil', label: `Profil ${rtUnit.code}`, icon: Building2 },
  ];

  const handleLogout = () => {
    logout();
    navigate('/admin');
  };

  if (!isAuthReady || !session || session.authProvider !== 'supabase') {
    return (
      <div className="min-h-screen bg-stone-50 flex items-center justify-center p-6 text-sm text-stone-600">
        Memeriksa sesi pengurus...
      </div>
    );
  }

  return (
    <AdminShell
      roleLabel={`Admin ${rtUnit.code}`}
      subtitle={`Ketua: ${rtUnit.leaderName || '-'} · ${rtUnit.householdsCount} KK`}
      displayName={session?.displayName || `Pengurus ${rtUnit.code}`}
      accentVariant="rt"
      dataSource={dataSource}
      navItems={navItems}
      activeTab={activeTab}
      onTabChange={setActiveTab}
      onLogout={handleLogout}
      headerActions={
        dataSource === 'supabase' ? (
          <Button
            variant="outline"
            size="sm"
            onClick={() => void refreshFromSupabase()}
            disabled={isSyncing}
            className="rounded-xl gap-1.5 text-xs"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">Sinkron</span>
          </Button>
        ) : undefined
      }
    >
      {activeTab === 'ringkasan' && (
        <div className="space-y-6">
          {/* Welcome banner */}
          <div className="bg-gradient-to-br from-stone-900 via-stone-800 to-emerald-950 rounded-3xl p-6 md:p-8 text-white shadow-sm">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <p className="text-emerald-300 text-xs font-bold uppercase tracking-wider">
                  Kontribusi Data {rtUnit.code} &rarr; RW 10 Klampisan
                </p>
                <h2 className="text-2xl md:text-3xl font-extrabold mt-1">{rtUnit.name}</h2>
                <p className="text-stone-300 text-sm mt-1 max-w-2xl">
                  {rtUnit.description || 'Kelola transparansi kas, struktur kepengurusan, aktivitas warga, dan pengumuman khusus wilayah Anda.'}
                </p>
              </div>
              <div className="flex flex-wrap gap-2 shrink-0">
                <Button
                  onClick={() => setActiveTab('keuangan')}
                  className="bg-emerald-700 hover:bg-emerald-600 text-white rounded-xl font-bold"
                >
                  Input Kas RT
                </Button>
                <Button
                  variant="outline"
                  onClick={() => setActiveTab('aktivitas')}
                  className="border-white/25 bg-white/10 text-white hover:bg-white/20 hover:text-white rounded-xl"
                >
                  Terbitkan Kegiatan
                </Button>
              </div>
            </div>
          </div>

          {/* KPI Grid */}
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-xs">
              <div className="flex items-center justify-between text-xs font-bold uppercase text-stone-500">
                <span>Saldo Kas Terbit</span>
                <Wallet className="w-4 h-4 text-emerald-700" />
              </div>
              <p className="text-2xl font-extrabold text-emerald-800 mt-2">
                {formatRupiah(financeSummary.saldo)}
              </p>
              <p className="text-xs text-stone-500 mt-1">
                {rtFinances.filter((f) => f.status === 'published').length} transaksi terbit
              </p>
            </div>
            <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-xs">
              <div className="flex items-center justify-between text-xs font-bold uppercase text-stone-500">
                <span>KK &amp; Warga</span>
                <Home className="w-4 h-4 text-emerald-700" />
              </div>
              <p className="text-2xl font-extrabold text-stone-900 mt-2">
                {rtUnit.householdsCount} KK
              </p>
              <p className="text-xs text-stone-500 mt-1">{rtUnit.residentsCount} jiwa terdaftar</p>
            </div>
            <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-xs">
              <div className="flex items-center justify-between text-xs font-bold uppercase text-stone-500">
                <span>Pengurus Aktif</span>
                <Users className="w-4 h-4 text-emerald-700" />
              </div>
              <p className="text-2xl font-extrabold text-stone-900 mt-2">
                {rtOfficers.filter((o) => o.status === 'published').length}
              </p>
              <p className="text-xs text-stone-500 mt-1">Tampil di struktur publik</p>
            </div>
            <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-xs">
              <div className="flex items-center justify-between text-xs font-bold uppercase text-stone-500">
                <span>Aktivitas &amp; Info</span>
                <Newspaper className="w-4 h-4 text-emerald-700" />
              </div>
              <p className="text-2xl font-extrabold text-stone-900 mt-2">
                {rtActivities.filter((a) => a.status === 'published').length} /{' '}
                {rtAnnouncements.filter((a) => a.status === 'published').length}
              </p>
              <p className="text-xs text-stone-500 mt-1">Aktivitas / Pengumuman terbit</p>
            </div>
          </div>

          {/* Two columns: Quick Publish Checklist & Broadcast from RW */}
          <div className="grid lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-6 bg-white rounded-2xl border border-stone-200 p-6 shadow-xs space-y-4">
              <div>
                <h3 className="text-lg font-extrabold text-stone-900">
                  Kontribusi Data {rtUnit.code}
                </h3>
                <p className="text-xs text-stone-500 mt-0.5">
                  Semua data berstatus <strong>Terbit</strong> otomatis masuk ke rekap gabungan RW 10 dan halaman publik portal.
                </p>
              </div>
              <div className="space-y-2.5">
                {[
                  {
                    id: 'keuangan',
                    title: 'Transparansi Keuangan RT',
                    desc: `${rtFinances.length} transaksi tercatat (${rtFinances.filter((f) => f.status === 'draft').length} draft)`,
                    icon: Wallet,
                  },
                  {
                    id: 'pengurus',
                    title: 'Struktur Kepengurusan RT',
                    desc: `${rtOfficers.length} pengurus terdaftar`,
                    icon: Users,
                  },
                  {
                    id: 'aktivitas',
                    title: 'Dokumentasi Aktivitas Warga',
                    desc: `${rtActivities.length} kegiatan tercatat`,
                    icon: Newspaper,
                  },
                  {
                    id: 'pengumuman',
                    title: `Pengumuman Khusus ${rtUnit.code}`,
                    desc: `${rtAnnouncements.length} pengumuman dibuat`,
                    icon: Megaphone,
                  },
                ].map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setActiveTab(item.id)}
                      className="w-full flex items-center justify-between gap-3 p-3.5 rounded-xl border border-stone-200 hover:border-emerald-700 hover:bg-emerald-50/40 transition-all text-left"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="p-2 rounded-lg bg-emerald-50 text-emerald-800 shrink-0">
                          <Icon className="w-4 h-4" />
                        </span>
                        <div className="min-w-0">
                          <p className="font-bold text-sm text-stone-900 truncate">{item.title}</p>
                          <p className="text-xs text-stone-500 truncate">{item.desc}</p>
                        </div>
                      </div>
                      <span className="text-xs font-bold text-emerald-800 shrink-0">Kelola &rarr;</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="lg:col-span-6 bg-white rounded-2xl border border-stone-200 p-6 shadow-xs space-y-4">
              <div>
                <h3 className="text-lg font-extrabold text-stone-900">
                  Instruksi &amp; Pengumuman dari RW 10
                </h3>
                <p className="text-xs text-stone-500 mt-0.5">
                  Siaran resmi Pengurus RW 10 untuk semua RT atau khusus {rtUnit.code}.
                </p>
              </div>
              {rwBroadcasts.length === 0 ? (
                <p className="text-sm text-stone-500 py-4">Belum ada pengumuman dari RW 10.</p>
              ) : (
                <div className="space-y-3">
                  {rwBroadcasts.map((ann) => (
                    <div
                      key={ann.id}
                      className={`rounded-xl border p-4 space-y-1.5 ${
                        ann.pinned ? 'border-red-200 bg-red-50/40' : 'border-stone-200 bg-stone-50/60'
                      }`}
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        {ann.pinned && (
                          <Badge className="bg-red-600 text-white hover:bg-red-600 text-[10px] gap-1">
                            <Pin className="w-3 h-3" /> Penting
                          </Badge>
                        )}
                        <Badge variant="outline" className="text-[10px]">
                          {ann.priority}
                        </Badge>
                        <span className="text-[11px] text-stone-500 inline-flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          {formatTanggalPendek(ann.date)}
                        </span>
                      </div>
                      <h4 className="font-bold text-stone-900 text-sm">{ann.title}</h4>
                      <p className="text-xs text-stone-600 leading-relaxed line-clamp-2">
                        {ann.excerpt}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'warga' && <ResidentsManagerPanel mode="rt" fixedRtId={rtUnit.id} />}
      {activeTab === 'surat' && <LettersManagerPanel mode="rt" fixedRtId={rtUnit.id} />}
      {activeTab === 'iuran' && <DuesManagerPanel mode="rt" fixedRtId={rtUnit.id} />}
      {activeTab === 'sos' && <SosManagerPanel mode="rt" fixedRtId={rtUnit.id} />}
      {activeTab === 'keuangan' && <FinanceManagerPanel mode="rt" fixedScope={rtUnit.id} />}
      {activeTab === 'pengurus' && <OfficersManagerPanel mode="rt" fixedScope={rtUnit.id} />}
      {activeTab === 'aktivitas' && <ActivitiesManagerPanel mode="rt" fixedScope={rtUnit.id} />}
      {activeTab === 'pengumuman' && <AnnouncementsManagerPanel mode="rt" fixedScope={rtUnit.id} />}
      {activeTab === 'arsip' && <DocumentsManagerPanel mode="rt" fixedScope={rtUnit.id} />}
      {activeTab === 'ronda' && <PatrolManagerPanel mode="rt" fixedRtId={rtUnit.id} />}
      {activeTab === 'inventaris' && <InventoryManagerPanel mode="rt" fixedScope={rtUnit.id} />}
      {activeTab === 'pengaduan' && <ReportsManagerPanel mode="rt" fixedRtId={rtUnit.id} />}
      {activeTab === 'profil' && <RtUnitsManagerPanel mode="rt" fixedRtId={rtUnit.id} />}
    </AdminShell>
  );
};

export default AdminRtDashboard;
