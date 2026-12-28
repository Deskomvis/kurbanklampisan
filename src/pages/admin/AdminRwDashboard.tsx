import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Wallet,
  Users,
  Newspaper,
  Megaphone,
  Building2,
  DatabaseBackup,
  Home,
  Download,
  Upload,
  RotateCcw,
  ArrowRight,
  CheckCircle2,
  Clock,
  FileText,
  ShieldAlert,
  UserCheck,
  Receipt,
  RefreshCw,
  CloudUpload,
  FolderOpen,
  Shield,
  Package,
  MessageSquareText,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { useRwPortal } from '@/contexts/RwPortalContext';
import { computeFinanceSummary, formatRupiah, getScopeLabel } from '@/lib/rwFormat';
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
import { useToast } from '@/hooks/use-toast';

const AdminRwDashboard = () => {
  const {
    data,
    session,
    isAuthReady,
    dataSource,
    isSyncing,
    loginAsRt,
    logout,
    refreshFromSupabase,
    seedSupabaseFromInitial,
    exportJson,
    importJson,
    resetToSeed,
  } = useRwPortal();
  const navigate = useNavigate();
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [activeTab, setActiveTab] = useState('ringkasan');

  useEffect(() => {
    if (!isAuthReady) return;
    if (!session || session.authProvider !== 'supabase') {
      navigate('/admin', { replace: true });
      return;
    }
    if (session.role !== 'rw_admin') {
      navigate(session.rtId ? `/admin/rt/${session.rtId}` : '/admin', { replace: true });
    }
  }, [isAuthReady, session, navigate]);

  const draftCounts = useMemo(() => {
    const fin = data.finances.filter((f) => f.status === 'draft').length;
    const off = data.officers.filter((o) => o.status === 'draft').length;
    const act = data.activities.filter((a) => a.status === 'draft').length;
    const ann = data.announcements.filter((a) => a.status === 'draft').length;
    return { fin, off, act, ann, total: fin + off + act + ann };
  }, [data]);

  const totalHouseholds = useMemo(
    () => data.rtUnits.reduce((acc, r) => acc + r.householdsCount, 0),
    [data.rtUnits],
  );
  const totalResidents = useMemo(
    () => data.rtUnits.reduce((acc, r) => acc + r.residentsCount, 0),
    [data.rtUnits],
  );

  const combinedFinance = useMemo(
    () => computeFinanceSummary(data.finances.filter((f) => f.status === 'published')),
    [data.finances],
  );

  const unitComparisonData = useMemo(() => {
    const scopes = ['rw', ...data.rtUnits.map((r) => r.id)];
    return scopes.map((sc) => {
      const fin = computeFinanceSummary(
        data.finances.filter((f) => f.scope === sc && f.status === 'published'),
      );
      return {
        name: getScopeLabel(sc, data.rtUnits),
        Pemasukan: fin.pemasukan,
        Pengeluaran: fin.pengeluaran,
        Saldo: fin.saldo,
      };
    });
  }, [data]);

  const navItems: AdminNavItem[] = [
    { id: 'ringkasan', label: 'Ringkasan RW', icon: LayoutDashboard },
    { id: 'warga', label: 'Data Warga & KK', icon: UserCheck, badge: data.residents.filter((r) => r.status === 'pending').length },
    { id: 'surat', label: 'Surat Digital', icon: FileText, badge: data.letters.filter((l) => l.status === 'menunggu_rw').length },
    { id: 'iuran', label: 'Iuran & Tunggakan', icon: Receipt, badge: data.duesBills.filter((d) => d.status === 'menunggu_verifikasi').length },
    { id: 'sos', label: 'Darurat (SOS)', icon: ShieldAlert, badge: data.sosAlerts.filter((s) => s.status === 'aktif').length },
    { id: 'keuangan', label: 'Keuangan Gabungan', icon: Wallet, badge: draftCounts.fin },
    { id: 'pengurus', label: 'Struktur Pengurus', icon: Users, badge: draftCounts.off },
    { id: 'aktivitas', label: 'Aktivitas Warga', icon: Newspaper, badge: draftCounts.act },
    { id: 'pengumuman', label: 'Pengumuman', icon: Megaphone, badge: draftCounts.ann },
    { id: 'arsip', label: 'Arsip Dokumen', icon: FolderOpen },
    { id: 'ronda', label: 'Jadwal Ronda', icon: Shield },
    { id: 'inventaris', label: 'Inventaris Aset', icon: Package, badge: data.assetLoans.filter((l) => l.status === 'menunggu').length },
    { id: 'pengaduan', label: 'Forum & Pengaduan', icon: MessageSquareText, badge: data.citizenReports.filter((r) => r.status === 'baru').length },
    { id: 'rt', label: 'Unit RT & Profil', icon: Building2 },
    { id: 'cadangan', label: 'Cadangan Data', icon: DatabaseBackup },
  ];

  const handleLogout = () => {
    logout();
    navigate('/admin');
  };

  const handleInspectRt = (rtId: string, rtCode: string) => {
    if (session?.authProvider === 'supabase' && session.role === 'rw_admin') {
      navigate(`/admin/rt/${rtId}`);
      return;
    }
    if (loginAsRt(rtId, `Admin RW (Pantau ${rtCode})`)) {
      navigate(`/admin/rt/${rtId}`);
    }
  };

  const handleExport = () => {
    const content = exportJson();
    const blob = new Blob([content], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `portal-rw10-klampisan-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast({ title: 'Cadangan berhasil diunduh' });
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const result = importJson(text);
    toast({
      title: result.ok ? 'Impor Berhasil' : 'Impor Gagal',
      description: result.message,
      variant: result.ok ? 'default' : 'destructive',
    });
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleReset = () => {
    if (!window.confirm('Kembalikan seluruh data Portal RW & RT ke contoh awal Klampisan?')) return;
    resetToSeed();
    toast({ title: 'Data dikembalikan ke bawaan awal' });
  };

  const handleSeedSupabase = async () => {
    if (
      !window.confirm(
        'Kirim data contoh awal Klampisan (pengurus, kas, aktivitas, pengumuman, warga, iuran, surat, SOS) ke database Supabase live?',
      )
    ) {
      return;
    }
    const res = await seedSupabaseFromInitial();
    toast({
      title: res.ok ? 'Seed Supabase berhasil' : 'Seed Supabase gagal',
      description: res.message,
      variant: res.ok ? 'default' : 'destructive',
    });
  };

  const handleRefresh = async () => {
    await refreshFromSupabase();
    toast({ title: 'Data disinkronkan dari Supabase' });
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
      roleLabel="Admin Pengurus RW 10"
      subtitle={`Periode ${data.rwPeriod} · ${data.rtUnits.length} RT`}
      displayName={session?.displayName || 'Pengurus RW 10'}
      accentVariant="rw"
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
            onClick={handleRefresh}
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
          <div className="bg-gradient-to-br from-emerald-950 via-emerald-900 to-green-800 rounded-3xl p-6 md:p-8 text-white shadow-sm">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <p className="text-lime-300 text-xs font-bold uppercase tracking-wider">
                  Panel Induk Lintas RT
                </p>
                <h2 className="text-2xl md:text-3xl font-extrabold mt-1">
                  Ringkasan {data.rwName}
                </h2>
                <p className="text-emerald-100/90 text-sm mt-1 max-w-2xl">
                  Pantau kontribusi publikasi dari seluruh RT, keuangan gabungan, struktur kepengurusan, serta siarkan pengumuman resmi ke warga.
                </p>
              </div>
              <div className="flex flex-wrap gap-2 shrink-0">
                <Button
                  onClick={() => setActiveTab('pengumuman')}
                  className="bg-white text-emerald-950 hover:bg-emerald-50 rounded-xl font-bold"
                >
                  Buat Pengumuman
                </Button>
                <Button
                  variant="outline"
                  onClick={() => setActiveTab('keuangan')}
                  className="border-white/30 bg-white/10 text-white hover:bg-white/20 hover:text-white rounded-xl"
                >
                  Kelola Keuangan
                </Button>
              </div>
            </div>
          </div>

          {/* KPI Grid */}
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-xs">
              <div className="flex items-center justify-between text-xs font-bold uppercase text-stone-500">
                <span>Total Kepala Keluarga</span>
                <Home className="w-4 h-4 text-emerald-700" />
              </div>
              <p className="text-3xl font-extrabold text-stone-900 mt-2">{totalHouseholds}</p>
              <p className="text-xs text-stone-500 mt-1">Dari {data.rtUnits.length} unit RT</p>
            </div>
            <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-xs">
              <div className="flex items-center justify-between text-xs font-bold uppercase text-stone-500">
                <span>Total Warga Tercatat</span>
                <Users className="w-4 h-4 text-emerald-700" />
              </div>
              <p className="text-3xl font-extrabold text-stone-900 mt-2">{totalResidents}</p>
              <p className="text-xs text-stone-500 mt-1">Data rekap lintas RT</p>
            </div>
            <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-xs">
              <div className="flex items-center justify-between text-xs font-bold uppercase text-stone-500">
                <span>Saldo Gabungan Terbit</span>
                <Wallet className="w-4 h-4 text-emerald-700" />
              </div>
              <p className="text-2xl font-extrabold text-emerald-800 mt-2">
                {formatRupiah(combinedFinance.saldo)}
              </p>
              <p className="text-xs text-stone-500 mt-1">Kas RW 10 + seluruh RT</p>
            </div>
            <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-xs">
              <div className="flex items-center justify-between text-xs font-bold uppercase text-stone-500">
                <span>Draft Menunggu Terbit</span>
                <Clock className="w-4 h-4 text-amber-600" />
              </div>
              <p className="text-3xl font-extrabold text-amber-700 mt-2">{draftCounts.total}</p>
              <p className="text-xs text-stone-500 mt-1">
                {draftCounts.total === 0 ? 'Semua data sudah terbit' : 'Perlu dicek & diterbitkan'}
              </p>
            </div>
          </div>

          {/* Chart + RT Contribution Cards */}
          <div className="grid lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-7 bg-white rounded-2xl border border-stone-200 p-5 shadow-xs">
              <h3 className="text-lg font-extrabold text-stone-900">
                Rekap Kas Terbit per Unit (RW &amp; RT)
              </h3>
              <p className="text-xs text-stone-500 mb-4">
                Perbandingan pemasukan dan pengeluaran yang telah dipublikasikan ke warga.
              </p>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={unitComparisonData} margin={{ top: 8, right: 16, left: 8, bottom: 4 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" />
                    <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#44403c' }} />
                    <YAxis
                      tick={{ fontSize: 11, fill: '#57534e' }}
                      tickFormatter={(v) => `${Math.round(v / 1000)}k`}
                    />
                    <Tooltip
                      formatter={(value: number) => formatRupiah(value)}
                      contentStyle={{ borderRadius: 12, borderColor: '#e7e5e4' }}
                    />
                    <Bar dataKey="Pemasukan" fill="#067a4d" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="Pengeluaran" fill="#e11d48" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="lg:col-span-5 bg-white rounded-2xl border border-stone-200 p-5 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-extrabold text-stone-900">Status Kontribusi RT</h3>
                <button
                  type="button"
                  onClick={() => setActiveTab('rt')}
                  className="text-xs font-bold text-emerald-800 hover:underline"
                >
                  Kelola Unit
                </button>
              </div>

              <div className="space-y-3">
                {data.rtUnits.map((rt) => {
                  const finPub = computeFinanceSummary(
                    data.finances.filter((f) => f.scope === rt.id && f.status === 'published'),
                  );
                  const offCount = data.officers.filter(
                    (o) => o.scope === rt.id && o.status === 'published',
                  ).length;
                  const actCount = data.activities.filter(
                    (a) => a.scope === rt.id && a.status === 'published',
                  ).length;
                  const annCount = data.announcements.filter(
                    (a) => a.scope === rt.id && a.status === 'published',
                  ).length;
                  const drafts =
                    data.finances.filter((f) => f.scope === rt.id && f.status === 'draft').length +
                    data.officers.filter((o) => o.scope === rt.id && o.status === 'draft').length +
                    data.activities.filter((a) => a.scope === rt.id && a.status === 'draft').length +
                    data.announcements.filter((a) => a.scope === rt.id && a.status === 'draft').length;

                  return (
                    <div
                      key={rt.id}
                      className="rounded-2xl border border-stone-200 p-4 space-y-3 bg-stone-50/50"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-extrabold text-stone-900">{rt.code}</span>
                            {drafts > 0 ? (
                              <Badge className="bg-amber-100 text-amber-900 hover:bg-amber-100 border border-amber-200 text-[10px]">
                                {drafts} draft
                              </Badge>
                            ) : (
                              <Badge className="bg-emerald-100 text-emerald-900 hover:bg-emerald-100 border border-emerald-200 text-[10px] gap-1">
                                <CheckCircle2 className="w-3 h-3" /> Lengkap
                              </Badge>
                            )}
                          </div>
                          <p className="text-xs text-stone-500">
                            Ketua: {rt.leaderName || '-'} &middot; {rt.householdsCount} KK
                          </p>
                        </div>
                        <p className="text-sm font-extrabold text-emerald-800 whitespace-nowrap">
                          {formatRupiah(finPub.saldo)}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-stone-200/70 text-xs text-stone-600">
                        <span>
                          {offCount} pengurus &middot; {actCount} aktivitas &middot; {annCount} pengumuman
                        </span>
                        <button
                          type="button"
                          onClick={() => handleInspectRt(rt.id, rt.code)}
                          className="inline-flex items-center gap-1 font-bold text-emerald-800 hover:underline"
                        >
                          Buka Panel <ArrowRight className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'warga' && <ResidentsManagerPanel mode="rw" />}
      {activeTab === 'surat' && <LettersManagerPanel mode="rw" />}
      {activeTab === 'iuran' && <DuesManagerPanel mode="rw" />}
      {activeTab === 'sos' && <SosManagerPanel mode="rw" />}
      {activeTab === 'keuangan' && <FinanceManagerPanel mode="rw" />}
      {activeTab === 'pengurus' && <OfficersManagerPanel mode="rw" />}
      {activeTab === 'aktivitas' && <ActivitiesManagerPanel mode="rw" />}
      {activeTab === 'pengumuman' && <AnnouncementsManagerPanel mode="rw" />}
      {activeTab === 'arsip' && <DocumentsManagerPanel mode="rw" />}
      {activeTab === 'ronda' && <PatrolManagerPanel mode="rw" />}
      {activeTab === 'inventaris' && <InventoryManagerPanel mode="rw" />}
      {activeTab === 'pengaduan' && <ReportsManagerPanel mode="rw" />}
      {activeTab === 'rt' && <RtUnitsManagerPanel mode="rw" />}

      {activeTab === 'cadangan' && (
        <div className="max-w-3xl space-y-6">
          <div>
            <h2 className="text-xl font-extrabold text-stone-900">Cadangan &amp; Sinkronisasi Data</h2>
            <p className="text-sm text-stone-600 mt-0.5">
              Ekspor seluruh data RW &amp; RT ke file JSON, atau sinkronkan data awal ke database Supabase live.
            </p>
          </div>

          <div className="bg-emerald-50/70 rounded-2xl border border-emerald-200 p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-emerald-900 font-extrabold text-base">
                <CloudUpload className="w-5 h-5" />
                <span>Sinkronisasi Database Supabase</span>
              </div>
              <p className="text-sm text-emerald-950/80">
                {dataSource === 'supabase'
                  ? 'Anda sedang terhubung ke Supabase live. Gunakan tombol ini hanya sekali untuk mengisi data contoh awal jika tabel masih kosong.'
                  : 'Login di halaman /admin sebagai Admin RW untuk mengaktifkan sinkronisasi & seed data ke Supabase live.'}
              </p>
            </div>
            <div className="flex flex-wrap gap-2 shrink-0">
              {dataSource === 'supabase' && (
                <>
                  <Button
                    variant="outline"
                    onClick={handleRefresh}
                    disabled={isSyncing}
                    className="rounded-xl gap-2 border-emerald-800 text-emerald-900 hover:bg-emerald-100"
                  >
                    <RefreshCw className={`w-4 h-4 ${isSyncing ? 'animate-spin' : ''}`} />
                    Muat Ulang
                  </Button>
                  <Button
                    onClick={handleSeedSupabase}
                    disabled={isSyncing}
                    className="bg-emerald-800 hover:bg-emerald-900 text-white rounded-xl gap-2"
                  >
                    <CloudUpload className="w-4 h-4" />
                    Isi Data Awal
                  </Button>
                </>
              )}
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div className="bg-white rounded-2xl border border-stone-200 p-6 shadow-xs space-y-3">
              <Download className="w-7 h-7 text-emerald-800" />
              <h3 className="font-extrabold text-stone-900 text-lg">Ekspor Data (JSON)</h3>
              <p className="text-sm text-stone-600">
                Unduh seluruh data RT, pengurus, keuangan, aktivitas warga, dan pengumuman.
              </p>
              <Button
                onClick={handleExport}
                className="w-full bg-emerald-800 hover:bg-emerald-900 text-white rounded-xl gap-2"
              >
                <Download className="w-4 h-4" />
                Unduh Cadangan JSON
              </Button>
            </div>

            <div className="bg-white rounded-2xl border border-stone-200 p-6 shadow-xs space-y-3">
              <Upload className="w-7 h-7 text-emerald-800" />
              <h3 className="font-extrabold text-stone-900 text-lg">Impor Data (JSON)</h3>
              <p className="text-sm text-stone-600">
                Pulihkan data dari file cadangan JSON sebelumnya.
              </p>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json"
                onChange={handleImportFile}
                className="hidden"
              />
              <Button
                variant="outline"
                onClick={() => fileInputRef.current?.click()}
                className="w-full rounded-xl gap-2 border-emerald-800 text-emerald-900 hover:bg-emerald-50"
              >
                <Upload className="w-4 h-4" />
                Pilih File JSON
              </Button>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-rose-200 p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="font-extrabold text-rose-900 text-base">Reset ke Data Contoh Awal</h3>
              <p className="text-sm text-stone-600 mt-0.5">
                Mengembalikan seluruh isi portal ke data awal RW 10, RT 01, dan RT 02 Klampisan.
              </p>
            </div>
            <Button
              variant="outline"
              onClick={handleReset}
              className="border-rose-300 text-rose-700 hover:bg-rose-50 rounded-xl gap-2 shrink-0"
            >
              <RotateCcw className="w-4 h-4" />
              Reset Data
            </Button>
          </div>
        </div>
      )}
    </AdminShell>
  );
};

export default AdminRwDashboard;
