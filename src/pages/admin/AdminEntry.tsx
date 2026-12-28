import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ShieldCheck,
  Building2,
  ArrowRight,
  ArrowLeft,
  Users,
  Database,
  CheckCircle2,
  Mail,
  Lock,
  Loader2,
} from 'lucide-react';
import { useRwPortal } from '@/contexts/RwPortalContext';
import klampisanLogoWhite from '@/assets/Logo-klampisan-putih.png';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';

const AdminEntry = () => {
  const { data, supabaseTablesReady, loginAsRw, loginAsRt, loginWithSupabase } = useRwPortal();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [adminName, setAdminName] = useState('');
  const [authTab, setAuthTab] = useState<'preview' | 'supabase'>('preview');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleEnterRw = () => {
    loginAsRw(adminName.trim() || 'Pengurus RW 10');
    navigate('/admin/rw');
  };

  const handleEnterRt = (rtId: string, rtCode: string) => {
    const ok = loginAsRt(rtId, adminName.trim() || `Pengurus ${rtCode}`);
    if (ok) navigate(`/admin/rt/${rtId}`);
  };

  const handleSupabaseLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) return;
    setSubmitting(true);
    const res = await loginWithSupabase(email.trim(), password);
    setSubmitting(false);
    if (res.ok && res.session) {
      toast({ title: 'Login berhasil', description: `Selamat datang, ${res.session.displayName}` });
      if (res.session.role === 'rw_admin') navigate('/admin/rw');
      else navigate(`/admin/rt/${res.session.rtId || 'rt-01'}`);
    } else {
      toast({
        title: 'Login gagal',
        description: res.message || 'Periksa email, password, dan status migrasi Supabase.',
        variant: 'destructive',
      });
    }
  };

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
            Pilih peran pengurus untuk menerbitkan laporan transparansi keuangan, struktur kepengurusan, aktivitas warga, dan pengumuman resmi ke website Portal Dusun Klampisan.
          </p>
        </div>

        {/* Mode Tabs */}
        <div className="inline-flex w-fit rounded-2xl bg-white/10 p-1 border border-white/15 mb-6">
          <button
            type="button"
            onClick={() => setAuthTab('preview')}
            className={`px-4 py-2 rounded-xl text-sm font-bold transition-all ${
              authTab === 'preview' ? 'bg-white text-emerald-950 shadow' : 'text-emerald-100 hover:text-white'
            }`}
          >
            Mode Pratinjau Lokal
          </button>
          <button
            type="button"
            onClick={() => setAuthTab('supabase')}
            className={`px-4 py-2 rounded-xl text-sm font-bold transition-all flex items-center gap-1.5 ${
              authTab === 'supabase' ? 'bg-white text-emerald-950 shadow' : 'text-emerald-100 hover:text-white'
            }`}
          >
            Login Supabase Auth
            {supabaseTablesReady && (
              <span className="w-2 h-2 rounded-full bg-emerald-500" title="Tabel Supabase siap" />
            )}
          </button>
        </div>

        {authTab === 'supabase' ? (
          <div className="max-w-md bg-white text-stone-900 rounded-3xl p-6 md:p-8 shadow-2xl space-y-5">
            <div>
              <span
                className={`inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full border ${
                  supabaseTablesReady
                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                    : 'bg-amber-50 text-amber-800 border-amber-200'
                }`}
              >
                <Database className="w-3.5 h-3.5" />
                {supabaseTablesReady ? 'Database Supabase Siap' : 'Migrasi SQL Belum Aktif'}
              </span>
              <h2 className="text-2xl font-extrabold mt-3">Login Pengurus Resmi</h2>
              <p className="text-sm text-stone-600 mt-1">
                Masuk menggunakan akun email &amp; password Supabase Auth. Hak akses RW/RT dibaca otomatis dari tabel{' '}
                <code className="bg-stone-100 px-1 rounded text-xs">rw_user_roles</code>.
              </p>
            </div>

            <form onSubmit={handleSupabaseLogin} className="space-y-4">
              <div>
                <Label htmlFor="sb-email">Email Pengurus</Label>
                <div className="relative mt-1">
                  <Mail className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <Input
                    id="sb-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="ketua@klampisan.com"
                    className="pl-9 rounded-xl"
                  />
                </div>
              </div>
              <div>
                <Label htmlFor="sb-pass">Password</Label>
                <div className="relative mt-1">
                  <Lock className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <Input
                    id="sb-pass"
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="pl-9 rounded-xl"
                  />
                </div>
              </div>
              <Button
                type="submit"
                disabled={submitting}
                className="w-full h-12 bg-emerald-900 hover:bg-emerald-950 text-white rounded-2xl font-bold gap-2"
              >
                {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                Masuk dengan Supabase Auth
              </Button>
            </form>

            {!supabaseTablesReady && (
              <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-xl p-3 leading-relaxed">
                Tabel RW Portal belum terdeteksi di project Supabase aktif. Jalankan{' '}
                <code className="font-mono bg-amber-100 px-1 rounded">
                  supabase/migrations/20261228_rw_portal.sql
                </code>{' '}
                terlebih dahulu, atau gunakan tab <strong>Mode Pratinjau Lokal</strong>.
              </p>
            )}
          </div>
        ) : (
        <>
        {/* Optional Display Name */}
        <div className="max-w-md mb-8 bg-white/10 backdrop-blur-xs border border-white/15 rounded-2xl p-4">
          <Label htmlFor="admin-display-name" className="text-xs font-bold uppercase tracking-wider text-emerald-100">
            Nama Pengurus (opsional)
          </Label>
          <Input
            id="admin-display-name"
            placeholder="Contoh: Bp. Fatkurohman Tri Hadi, S.M / Bendahara RT 01"
            value={adminName}
            onChange={(e) => setAdminName(e.target.value)}
            className="mt-1.5 bg-white text-stone-900 border-0 rounded-xl placeholder:text-stone-400"
          />
        </div>

        {/* Cards */}
        <div className="grid lg:grid-cols-12 gap-6">
          {/* RW Admin Card */}
          <div className="lg:col-span-5 bg-white text-stone-900 rounded-3xl p-6 md:p-8 shadow-2xl flex flex-col justify-between">
            <div>
              <div className="w-12 h-12 rounded-2xl bg-emerald-900 text-white flex items-center justify-center mb-4">
                <ShieldCheck className="w-6 h-6" />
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
                  Moderasi &amp; publikasi data dari RT
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                  Ekspor / impor cadangan data JSON
                </li>
              </ul>
            </div>

            <Button
              onClick={handleEnterRw}
              className="mt-6 w-full h-12 bg-emerald-900 hover:bg-emerald-950 text-white rounded-2xl font-bold text-base gap-2"
            >
              Masuk Dashboard RW 10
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
                Setiap pengurus RT mengelola dan menerbitkan data khusus wilayahnya sendiri (kas RT, struktur pengurus RT, aktivitas warga, dan pengumuman RT).
              </p>

              <div className="grid sm:grid-cols-2 gap-4 mt-6">
                {data.rtUnits.map((rt) => (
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
                      onClick={() => handleEnterRt(rt.id, rt.code)}
                      variant="outline"
                      className="w-full rounded-xl border-emerald-800 text-emerald-900 hover:bg-emerald-50 font-bold gap-1.5"
                    >
                      Masuk {rt.code}
                      <ArrowRight className="w-4 h-4" />
                    </Button>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-6 rounded-2xl bg-black/25 border border-white/10 p-4 flex items-start gap-3 text-xs text-emerald-100/90">
              <Database className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
              <p className="leading-relaxed">
                <strong>Catatan Keamanan:</strong> Akses cepat ini berjalan dalam <strong>mode pratinjau lokal (browser)</strong> tanpa autentikasi server agar mudah dicoba pengurus. Untuk penggunaan online antar perangkat, gunakan tab <strong>Login Supabase Auth</strong> setelah menjalankan{' '}
                <code className="bg-white/10 px-1 py-0.5 rounded font-mono">
                  supabase/migrations/20261228_rw_portal.sql
                </code>
                .
              </p>
            </div>
          </div>
        </div>
        </>
        )}
      </main>
    </div>
  );
};

export default AdminEntry;
