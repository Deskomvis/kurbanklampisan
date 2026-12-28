import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Eye, EyeOff, Loader2, LogOut } from 'lucide-react';
import { useRwPortal } from '@/contexts/RwPortalContext';
import klampisanLogo from '@/assets/Logo-klampisan-warna.png';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

const emailFor = (id: string) =>
  id === 'rw' ? 'adminrw10@klampisan.com' : `admin${id.replace('-', '')}@klampisan.com`;

const AdminEntry = () => {
  const { data, session, loginWithSupabase, logout } = useRwPortal();
  const navigate = useNavigate();
  const { toast } = useToast();

  // 'rw' atau id unit RT
  const [target, setTarget] = useState('rw');
  const [email, setEmail] = useState(emailFor('rw'));
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const isLoggedIn = session?.authProvider === 'supabase';
  const targets = [
    { id: 'rw', label: 'RW 10' },
    ...data.rtUnits.map((rt) => ({ id: rt.id, label: rt.code })),
  ];
  const allowedTargets = targets.filter(
    (t) => session?.role === 'rw_admin' || t.id === session?.rtId,
  );

  const pathFor = (id: string) => (id === 'rw' ? '/admin/rw' : `/admin/rt/${id}`);

  const selectTarget = (id: string) => {
    setTarget(id);
    setEmail(emailFor(id));
    setPassword('');
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) return;
    setSubmitting(true);
    const res = await loginWithSupabase(email.trim(), password);
    setSubmitting(false);

    if (!res.ok || !res.session) {
      toast({
        title: 'Login gagal',
        description: res.message || 'Periksa email dan password Anda.',
        variant: 'destructive',
      });
      return;
    }

    const logged = res.session;
    toast({ title: 'Login berhasil', description: `Selamat datang, ${logged.displayName}` });
    // Admin RT selalu diarahkan ke wilayahnya sendiri
    navigate(pathFor(logged.role === 'rw_admin' ? target : logged.rtId || 'rt-01'));
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-950 via-emerald-900 to-stone-900 flex flex-col items-center justify-center px-4 py-10">
      <main className="w-full max-w-sm bg-white text-stone-900 rounded-3xl shadow-2xl p-6 sm:p-8">
        <img src={klampisanLogo} alt="Logo Klampisan" className="h-12 w-auto mx-auto" />
        <h1 className="text-2xl font-extrabold text-center mt-4 mb-6">Login Pengurus</h1>

        {isLoggedIn && session ? (
          <div className="space-y-3">
            <p className="text-sm text-stone-600 text-center">
              Masuk sebagai <strong className="text-stone-900">{session.displayName}</strong>
            </p>
            {allowedTargets.map((t) => (
              <Button
                key={t.id}
                onClick={() => navigate(pathFor(t.id))}
                className="w-full h-11 justify-between bg-emerald-900 hover:bg-emerald-950 text-white rounded-xl font-bold"
              >
                Dashboard {t.label}
                <ArrowRight className="w-4 h-4" />
              </Button>
            ))}
            <Button variant="outline" onClick={logout} className="w-full h-11 rounded-xl gap-2">
              <LogOut className="w-4 h-4" />
              Keluar
            </Button>
          </div>
        ) : (
          <form onSubmit={handleLoginSubmit} className="space-y-4">
            <div role="group" aria-label="Pilih dashboard" className="grid grid-cols-3 gap-1 bg-stone-100 rounded-xl p-1">
              {targets.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  aria-pressed={target === t.id}
                  onClick={() => selectTarget(t.id)}
                  className={cn(
                    'rounded-lg py-2 text-sm font-bold transition-colors min-h-[40px]',
                    target === t.id ? 'bg-emerald-900 text-white shadow-sm' : 'text-stone-600 hover:text-stone-900',
                  )}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="login-email">Email</Label>
              <Input
                id="login-email"
                type="email"
                required
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="h-11 rounded-xl"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="login-password">Password</Label>
              <div className="relative">
                <Input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="h-11 rounded-xl pr-11"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                  className="absolute right-0 top-0 h-11 w-11 flex items-center justify-center text-stone-400 hover:text-stone-700"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <Button
              type="submit"
              disabled={submitting}
              className="w-full h-11 bg-emerald-900 hover:bg-emerald-950 text-white rounded-xl font-bold gap-2"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              Masuk
            </Button>
          </form>
        )}
      </main>

      <Link
        to="/"
        className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-100 hover:text-white transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        Kembali ke Beranda
      </Link>
    </div>
  );
};

export default AdminEntry;
