import { FinanceEntry, FinanceSummary, RtUnit, ScopeId } from '@/types/rwPortal';

export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatTanggalIndo(dateStr: string): string {
  if (!dateStr) return '-';
  const parsed = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(parsed);
}

export function formatTanggalPendek(dateStr: string): string {
  if (!dateStr) return '-';
  const parsed = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(parsed);
}

export function getScopeLabel(scope: ScopeId, rtUnits: RtUnit[]): string {
  if (scope === 'rw') return 'RW 10';
  if (scope === 'all') return 'Semua RT';
  const unit = rtUnits.find((rt) => rt.id === scope);
  return unit ? unit.code : scope.toUpperCase();
}

export function computeFinanceSummary(entries: FinanceEntry[]): FinanceSummary {
  let pemasukan = 0;
  let pengeluaran = 0;
  for (const item of entries) {
    if (item.type === 'pemasukan') pemasukan += item.amount;
    else pengeluaran += item.amount;
  }
  return {
    pemasukan,
    pengeluaran,
    saldo: pemasukan - pengeluaran,
    count: entries.length,
  };
}

export function todayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function makeId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}
