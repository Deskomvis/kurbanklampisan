import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  LogOut,
  Menu,
  X,
  ExternalLink,
  ShieldCheck,
  Database,
  ArrowLeftRight,
  LucideIcon,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import klampisanLogoWhite from '@/assets/Logo-klampisan-putih.png';
import { Badge } from '@/components/ui/badge';

export interface AdminNavItem {
  id: string;
  label: string;
  icon: LucideIcon;
  badge?: number;
}

interface AdminShellProps {
  roleLabel: string;
  subtitle: string;
  displayName: string;
  accentVariant: 'rw' | 'rt';
  dataSource?: 'local' | 'supabase';
  navItems: AdminNavItem[];
  activeTab: string;
  onTabChange: (tabId: string) => void;
  onLogout: () => void;
  headerActions?: React.ReactNode;
  children: React.ReactNode;
}

export const AdminShell: React.FC<AdminShellProps> = ({
  roleLabel,
  subtitle,
  displayName,
  accentVariant,
  dataSource = 'local',
  navItems,
  activeTab,
  onTabChange,
  onLogout,
  headerActions,
  children,
}) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const sidebarBg =
    accentVariant === 'rw'
      ? 'bg-emerald-950 text-emerald-50 border-emerald-900'
      : 'bg-stone-900 text-stone-100 border-stone-800';

  const activeNavCls =
    accentVariant === 'rw'
      ? 'bg-white/15 text-white ring-1 ring-white/20'
      : 'bg-emerald-800 text-white shadow-sm';

  const inactiveNavCls =
    accentVariant === 'rw'
      ? 'text-emerald-100/80 hover:text-white hover:bg-white/10'
      : 'text-stone-300 hover:text-white hover:bg-white/10';

  const badgeAccentCls =
    accentVariant === 'rw'
      ? 'bg-lime-300/20 text-lime-200 border-lime-300/30'
      : 'bg-emerald-800/80 text-emerald-100 border-emerald-600/50';

  const renderSidebarContent = () => (
    <div className="flex flex-col h-full">
      {/* Brand */}
      <div className="px-5 pt-6 pb-5 border-b border-white/10">
        <Link to="/" className="inline-flex items-center gap-2.5 group">
          <img
            src={klampisanLogoWhite}
            alt="Logo Klampisan"
            className="h-10 w-auto object-contain group-hover:opacity-90 transition-opacity"
          />
        </Link>
        <div className="mt-4 flex flex-col gap-1">
          <span
            className={cn(
              'inline-flex w-fit items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider border',
              badgeAccentCls,
            )}
          >
            <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
            {roleLabel}
          </span>
          <p className="text-sm font-semibold text-white mt-1 truncate">{displayName}</p>
          <p className="text-xs text-white/60 truncate">{subtitle}</p>
        </div>
      </div>

      {/* Nav */}
      <nav aria-label="Menu dashboard admin" className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onTabChange(item.id);
                setSidebarOpen(false);
              }}
              aria-current={isActive ? 'page' : undefined}
              className={cn(
                'w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all min-h-[44px] text-left',
                isActive ? activeNavCls : inactiveNavCls,
              )}
            >
              <span className="flex items-center gap-3 min-w-0">
                <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="truncate">{item.label}</span>
              </span>
              {typeof item.badge === 'number' && item.badge > 0 && (
                <Badge
                  variant="secondary"
                  className="bg-amber-400 text-stone-950 hover:bg-amber-400 text-[11px] px-1.5 py-0 h-5 font-bold"
                >
                  {item.badge}
                </Badge>
              )}
            </button>
          );
        })}
      </nav>

      {/* Public links & actions */}
      <div className="px-3 py-4 border-t border-white/10 space-y-1.5">
        <p className="px-3 text-[10px] font-bold uppercase tracking-widest text-white/40 mb-1">
          Halaman Publik
        </p>
        <Link
          to="/layanan"
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium text-white/75 hover:text-white hover:bg-white/10 transition-colors"
        >
          <span>Layanan Warga</span>
          <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
        </Link>
        <Link
          to="/transparansi"
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium text-white/75 hover:text-white hover:bg-white/10 transition-colors"
        >
          <span>Lihat Transparansi</span>
          <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
        </Link>
        <Link
          to="/pengumuman"
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium text-white/75 hover:text-white hover:bg-white/10 transition-colors"
        >
          <span>Lihat Pengumuman</span>
          <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
        </Link>
        <Link
          to="/kabar-warga"
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium text-white/75 hover:text-white hover:bg-white/10 transition-colors"
        >
          <span>Lihat Kabar Warga</span>
          <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
        </Link>

        <div className="pt-2 mt-2 border-t border-white/10 flex flex-col gap-1">
          <Link
            to="/admin"
            onClick={onLogout}
            className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold text-white/80 hover:text-white hover:bg-white/10 transition-colors"
          >
            <ArrowLeftRight className="w-4 h-4" aria-hidden="true" />
            Ganti Peran / Dashboard
          </Link>
          <button
            type="button"
            onClick={onLogout}
            className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold text-rose-200 hover:text-white hover:bg-rose-600/30 transition-colors w-full text-left"
          >
            <LogOut className="w-4 h-4" aria-hidden="true" />
            Keluar
          </button>
        </div>
      </div>
    </div>
  );

  const activeNavLabel = navItems.find((i) => i.id === activeTab)?.label || 'Dashboard';

  return (
    <div className="min-h-screen bg-stone-50 flex">
      {/* Desktop sidebar */}
      <aside
        className={cn('hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 border-r sticky top-0 h-screen', sidebarBg)}
      >
        {renderSidebarContent()}
      </aside>

      {/* Mobile drawer overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex"
          role="dialog"
          aria-modal="true"
          aria-label="Navigasi admin"
        >
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-xs"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className={cn('relative z-10 w-72 max-w-[85vw] h-full shadow-2xl border-r', sidebarBg)}>
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              aria-label="Tutup menu"
              className="absolute top-4 right-4 p-2 rounded-lg text-white/80 hover:text-white hover:bg-white/10"
            >
              <X className="w-5 h-5" />
            </button>
            {renderSidebarContent()}
          </aside>
        </div>
      )}

      {/* Main area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top bar */}
        <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-stone-200 px-4 md:px-8 py-3.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Buka menu navigasi"
              className="lg:hidden p-2 rounded-xl border border-stone-200 text-stone-700 hover:bg-stone-100 min-w-[40px] min-h-[40px] flex items-center justify-center"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-800">
                {roleLabel}
              </p>
              <h1 className="text-xl md:text-2xl font-extrabold text-stone-900 truncate leading-tight">
                {activeNavLabel}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {headerActions}
            <Link
              to="/"
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-stone-200 text-xs font-semibold text-stone-700 hover:bg-stone-50 transition-colors"
            >
              Portal Publik
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            </Link>
          </div>
        </header>

        {/* Storage mode notice */}
        <div
          className={cn(
            'border-b px-4 md:px-8 py-2 flex items-start sm:items-center gap-2 text-xs',
            dataSource === 'supabase'
              ? 'bg-emerald-50 border-emerald-200/80 text-emerald-950'
              : 'bg-amber-50 border-amber-200/80 text-amber-900',
          )}
        >
          <Database
            className={cn(
              'w-4 h-4 shrink-0 mt-0.5 sm:mt-0',
              dataSource === 'supabase' ? 'text-emerald-700' : 'text-amber-700',
            )}
            aria-hidden="true"
          />
          {dataSource === 'supabase' ? (
            <p>
              <strong>Terhubung ke Supabase Auth (Live)</strong> — akses role &amp; isolasi RT dijaga oleh Row Level Security.
            </p>
          ) : (
            <p>
              <strong>Mode penyimpanan lokal (browser)</strong> — perubahan langsung tampil di halaman publik browser ini. Skema Supabase + RLS multi-RT sudah siap di{' '}
              <code className="bg-amber-100 px-1 py-0.5 rounded font-mono text-[11px]">
                supabase/migrations/20261228_rw_portal.sql
              </code>{' '}
              untuk diaktifkan saat produksi.
            </p>
          )}
        </div>

        {/* Content */}
        <main className="flex-1 p-4 md:p-8 max-w-7xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
};
