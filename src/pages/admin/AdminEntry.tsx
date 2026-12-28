import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ShieldCheck,
  Building2,
  ArrowRight,
  ArrowLeft,
  Users,
  CheckCircle2,
  Mail,
  Lock,
  Loader2,
  LogOut,
} from 'lucide-react';
import { useRwPortal } from '@/contexts/RwPortalContext';
import klampisanLogoWhite from '@/assets/Logo-klampisan-putih.png';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';

type LoginTarget =
  | { kind: 'rw'; label: string; emailHint: string }
  | { kind: 'rt'; rtId: string; code: string; label: string; emailHint: string };

const AdminEntry = () => {
  const { data, session, supabaseTablesReady, loginWithSupabase, logout } = useRwPortal();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [loginTarget, setLoginTarget] = useState<LoginTarget | null>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const isSupabaseLoggedIn = session?.authProvider === 'supabase';

  const openLoginForRw = () => {
    if (isSupabaseLoggedIn && session?.role === 'rw_admin') {
      navigate('/admin/rw');
      return;
    }
    setEmail('adminrw10@klampisan.com');
    setPassword('');
    setLoginTarget({
      kind: 'rw',
      label: data.rwName,
      emailHint: 'adminrw10@klampisan.com',
    });
  };

  const openLoginForRt = (rtId: string, rtCode: string, rtName: string) => {
    if (
      isSupabaseLoggedIn &&
      (session?.role === 'rw_admin' || (session?.role === 'rt_admin' && session.rtId === rtId))
    ) {
      navigate(`/admin/rt/${rtId}`);
      return;
    }
    const cleanCode = rtCode.toLowerCase().replace(/\s+/g, '');
    setEmail(`admin${cleanCode}@klampisan.com`);
    setPassword('');
    setLoginTarget({
      kind: 'rt',
      rtId,
      code: rtCode,
      label: rtName,
      emailHint: `admin${cleanCode}@klampisan.com`,
    });
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password || !loginTarget) return;
    setSubmitting(true);
    const res = await loginWithSupabase(email.trim(), password);
    setSubmitting(false);

    if (!res.ok || !res.session) {
      toast({
        title: 'Login gagal',
        description: res.message || 'Periksa email dan password pengurus Anda.',
        variant: 'destructive',
      });
      return;
    }

    const logged = res.session;
    setLoginTarget(null);

    if (logged.role === 'rw_admin') {
      toast({ title: 'Login berhasil', description: `Selamat datang, ${logged.displayName}` });
      if (loginTarget.kind === 'rt') {
        navigate(`/admin/rt/${loginTarget.rtId}`);
      } else {
        navigate('/admin/rw');
      }
      return;
    }

    const assignedRt = logged.rtId || 'rt-01';
    if (loginTarget.kind === 'rw' || loginTarget.rtId !== assignedRt) {
      toast({
        title: 'Login berhasil',
        description: `Akun Anda terdaftar sebagai ${logged.displayName} — diarahkan ke dashboard wilayah Anda.`,
      });
    } else {
      toast({ title: 'Login berhasil', description: `Selamat datang, ${logged.displayName}` });
    }
    navigate(`/admin/rt/${assignedRt}`);
  };

  const activeDashboardPath =
    session?.role === 'rw_admin' ? '/admin/rw' : `/admin/rt/${session?.rtId || 'rt-01'}`;

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-950 via-emerald-900 to-stone-900 text-white flex flex-col">
      {/* Top Bar */}
      <header className="max-w-6xl w-full mx-auto px-4 md:px-8 py-6 flex items-center justify-between">
        <Link to="/" className="inline-flex items-center gap-3 group">
          <img
            src={klampisanLogoWhite}
            alt="Logo Klampisan"
            className="h-11 w-auto object-contain group-hover:opacity-90 transition-opacity"
          />
        </Link>
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-100 hover:text-white transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Kembali ke Portal
        </Link>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 md:px-8 py-6 md:py-12 flex flex-col justify-center">
        <div className="max-w-2xl mb-8">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/20 text-xs font-bold text-lime-300 mb-4">
            <ShieldCheck className="w-3.5 h-3.5" />
            Panel Pengurus Multi-Level RW &amp; RT
          </div>
          <h1 className="text-4xl md:text-5xl font-extrabold leading-tight">
            Dashboard Admin RW 10 &amp; RT Klampisan
          </h1>
          <p className="text-emerald-100/90 text-base md:text-lg mt-3 leading-relaxed">
            Pilih kartu dashboard di bawah lalu masuk menggunakan akun pengurus untuk menerbitkan data transparansi keuangan, kepengurusan, aktivitas warga, dan pengumuman resmi.
          </p>
        </div>

        {/* Active Session Banner */}
        {isSupabaseLoggedIn && session && (
          <div className="mb-6 bg-white/10 backdrop-blur-xs border border-emerald-400/30 rounded-2xl px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-sm">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 shrink-0" />
              <span>
                Masuk sebagai <strong>{session.displayName}</strong>
                {session.email ? ` (${session.email})` : ''}
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Button
                size="sm"
                onClick={() => navigate(activeDashboardPath)}
                className="bg-white text-emerald-950 hover:bg-emerald-50 rounded-xl font-bold"
              >
                Buka Dashboard
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={logout}
                className="border-white/25 bg-white/10 text-white hover:bg-white/20 hover:text-white rounded-xl gap-1.5"
              >
                <LogOut className="w-3.5 h-3.5" />
                Keluar
              </Button>
            </div>
          </div>
        )}

        {/* Cards */}
        <div className="grid lg:grid-cols-12 gap-6">
          {/* RW Admin Card */}
          <div className="lg:col-span-5 bg-white text-stone-900 rounded-3xl p-6 md:p-8 shadow-2xl flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-4">
                <div className="w-12 h-12 rounded-2xl bg-emerald-900 text-white flex items-center justify-center">
                  <ShieldCheck className="w-6 h-6" />
                </div>
                {isSupabaseLoggedIn && session?.role === 'rw_admin' && (
                  <span className="text-[11px] font-bold bg-emerald-100 text-emerald-800 px-2.5 py-1 rounded-full">
                    Sesi Aktif
                  </span>
                )}
              </div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-800 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
                Akses Penuh Lintas RT
              </span>
              <h2 className="text-2xl font-extrabold mt-3">{data.rwName}</h2>
              <p className="text-sm text-stone-600 mt-1.5 leading-relaxed">
                Pantau dan kelola laporan gabungan seluruh RT, struktur RW/RT, siarkan pengumuman ke semua RT atau RT tertentu, serta kelola unit RT.
              </p>

              <ul className="mt-5 space-y-2 text-sm text-stone-700">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                  Rekap gabungan keuangan &amp; warga lintas RT
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                  Pengesahan surat digital &amp; publikasi data
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                  Ekspor / impor cadangan &amp; sinkronisasi live
                </li>
              </ul>
            </div>

            <Button
              onClick={openLoginForRw}
              className="mt-6 w-full h-12 bg-emerald-900 hover:bg-emerald-950 text-white rounded-2xl font-bold text-base gap-2"
            >
              {isSupabaseLoggedIn && session?.role === 'rw_admin'
                ? 'Buka Dashboard RW 10'
                : 'Masuk Dashboard RW 10'}
              <ArrowRight className="w-4 h-4" />
            </Button>
          </div>

          {/* RT Admin Cards */}
          <div className="lg:col-span-7 bg-white/10 backdrop-blur-md border border-white/15 rounded-3xl p-6 md:p-8 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2 text-lime-300 text-xs font-bold uppercase tracking-wider mb-2">
                <Building2 className="w-4 h-4" />
                Akses Terpisah Per RT
              </div>
              <h2 className="text-2xl font-extrabold">Dashboard Pengurus RT</h2>
              <p className="text-sm text-emerald-100/85 mt-1 leading-relaxed">
                Setiap pengurus RT mengelola dan menerbitkan data khusus wilayahnya sendiri (kas RT, struktur pengurus RT, aktivitas warga, surat, dan pengumuman RT).
              </p>

              <div className="grid sm:grid-cols-2 gap-4 mt-6">
                {data.rtUnits.map((rt) => {
                  const isActiveRt =
                    isSupabaseLoggedIn &&
                    (session?.role === 'rw_admin' ||
                      (session?.role === 'rt_admin' && session.rtId === rt.id));
                  return (
                    <div
                      key={rt.id}
                      className="bg-white text-stone-900 rounded-2xl p-5 flex flex-col justify-between gap-4 shadow-lg"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold bg-stone-100 text-stone-800 px-2.5 py-0.5 rounded-full">
                            {rt.code}
                          </span>
                          <span className="text-xs text-stone-500 inline-flex items-center gap-1">
                            <Users className="w-3.5 h-3.5" />
                            {rt.householdsCount} KK
                          </span>
                        </div>
                        <h3 className="text-lg font-extrabold mt-2.5">{rt.name}</h3>
                        <p className="text-xs text-stone-600 mt-1">
                          Ketua: <strong>{rt.leaderName || '-'}</strong>
                        </p>
                      </div>
                      <Button
                        onClick={() => openLoginForRt(rt.id, rt.code, rt.name)}
                        variant="outline"
                        className="w-full rounded-xl border-emerald-800 text-emerald-900 hover:bg-emerald-50 font-bold gap-1.5"
                      >
                        {isActiveRt ? `Buka ${rt.code}` : `Masuk ${rt.code}`}
                        <ArrowRight className="w-4 h-4" />
                      </Button>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="mt-6 rounded-2xl bg-black/25 border border-white/10 p-4 flex items-center justify-between gap-3 text-xs text-emerald-100/90">
              <span className="leading-relaxed">
                Autentikasi resmi pengurus via <strong>Supabase Auth</strong> dengan pemisahan hak akses tiap RT.
              </span>
              <span
                className={`shrink-0 px-2.5 py-1 rounded-full font-bold ${
                  supabaseTablesReady
                    ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/30'
                    : 'bg-amber-500/20 text-amber-200 border border-amber-400/30'
                }`}
              >
                {supabaseTablesReady ? 'Server Siap' : 'Memeriksa...'}
              </span>
            </div>
          </div>
        </div>
      </main>

      {/* Single-Mode Login Modal */}
      <Dialog open={!!loginTarget} onOpenChange={(open) => !open && setLoginTarget(null)}>
        <DialogContent className="max-w-md rounded-3xl">
          <DialogHeader>
            <div className="w-11 h-11 rounded-2xl bg-emerald-900 text-white flex items-center justify-center mb-2">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <DialogTitle className="text-2xl font-extrabold text-stone-900">
              {loginTarget?.kind === 'rw'
                ? 'Login Admin RW 10'
                : `Login Admin ${loginTarget?.code || 'RT'}`}
            </DialogTitle>
            <DialogDescription>
              Masuk dengan akun pengurus untuk mengelola <strong>{loginTarget?.label}</strong>.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleLoginSubmit} className="space-y-4 mt-1">
            <div>
              <Label htmlFor="login-email">Email Pengurus</Label>
              <div className="relative mt-1">
                <Mail className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <Input
                  id="login-email"
                  type="email"
                  required
                  autoFocus
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={loginTarget?.emailHint || 'admin@klampisan.com'}
                  className="pl-9 rounded-xl"
                />
              </div>
            </div>

            <div>
              <Label htmlFor="login-password">Password</Label>
              <div className="relative mt-1">
                <Lock className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <Input
                  id="login-password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="pl-9 rounded-xl"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setLoginTarget(null)}
                className="rounded-xl"
              >
                Batal
              </Button>
              <Button
                type="submit"
                disabled={submitting}
                className="bg-emerald-900 hover:bg-emerald-950 text-white rounded-xl font-bold gap-2"
              >
                {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                Masuk Dashboard
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AdminEntry;
