import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ShieldCheck,
  Wallet,
  Users,
  Home,
  ArrowUpCircle,
  ArrowDownCircle,
  Phone,
  Building2,
  ArrowRight,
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
import {
  computeFinanceSummary,
  formatRupiah,
  formatTanggalPendek,
  getScopeLabel,
} from '@/lib/rwFormat';
import { Badge } from '@/components/ui/badge';

const Transparansi = () => {
  const { data } = useRwPortal();
  const [selectedScope, setSelectedScope] = useState<string>('all');

  const publishedFinances = useMemo(
    () =>
      data.finances
        .filter((f) => f.status === 'published')
        .filter((f) => (selectedScope === 'all' ? true : f.scope === selectedScope))
        .sort((a, b) => b.date.localeCompare(a.date)),
    [data.finances, selectedScope],
  );

  const summary = useMemo(() => computeFinanceSummary(publishedFinances), [publishedFinances]);

  const totalHouseholds = useMemo(
    () =>
      selectedScope === 'all' || selectedScope === 'rw'
        ? data.rtUnits.reduce((acc, r) => acc + r.householdsCount, 0)
        : data.rtUnits.find((r) => r.id === selectedScope)?.householdsCount || 0,
    [data.rtUnits, selectedScope],
  );

  const totalResidents = useMemo(
    () =>
      selectedScope === 'all' || selectedScope === 'rw'
        ? data.rtUnits.reduce((acc, r) => acc + r.residentsCount, 0)
        : data.rtUnits.find((r) => r.id === selectedScope)?.residentsCount || 0,
    [data.rtUnits, selectedScope],
  );

  const comparisonData = useMemo(() => {
    const scopes = ['rw', ...data.rtUnits.map((rt) => rt.id)];
    return scopes.map((sc) => {
      const fin = computeFinanceSummary(
        data.finances.filter((f) => f.scope === sc && f.status === 'published'),
      );
      return {
        name: getScopeLabel(sc, data.rtUnits),
        Pemasukan: fin.pemasukan,
        Pengeluaran: fin.pengeluaran,
      };
    });
  }, [data.finances, data.rtUnits]);

  const publishedOfficersGrouped = useMemo(() => {
    const list = data.officers
      .filter((o) => o.status === 'published')
      .filter((o) => (selectedScope === 'all' ? true : o.scope === selectedScope))
      .sort((a, b) => a.order - b.order);

    const map = new Map<string, typeof list>();
    for (const o of list) {
      const arr = map.get(o.scope) || [];
      arr.push(o);
      map.set(o.scope, arr);
    }
    const order = ['rw', ...data.rtUnits.map((r) => r.id)];
    return Array.from(map.entries()).sort(([a], [b]) => {
      const ia = order.indexOf(a);
      const ib = order.indexOf(b);
      return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
    });
  }, [data.officers, data.rtUnits, selectedScope]);

  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-br from-emerald-950 via-emerald-900 to-green-800 text-white">
        <div className="relative max-w-7xl mx-auto px-4 md:px-8 py-14 md:py-20 flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/20 text-white text-xs font-semibold mb-5">
              <ShieldCheck className="w-3.5 h-3.5 text-lime-300" aria-hidden="true" />
              Keterbukaan Informasi {data.rwName}
            </div>
            <h1 className="text-4xl md:text-5xl font-extrabold text-white leading-tight mb-3">
              Transparansi Keuangan &amp; Kepengurusan
            </h1>
            <p className="text-emerald-100 text-base md:text-lg max-w-2xl">
              Pantau laporan kas terpublikasi, jumlah warga, serta susunan pengurus {data.rwName} dan masing-masing RT secara terbuka.
            </p>
          </div>

          <Link
            to="/admin"
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white text-emerald-950 hover:bg-emerald-50 font-bold text-sm shadow-lg transition-colors shrink-0 w-fit"
          >
            Dashboard Admin RW / RT
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 md:px-8 py-10 md:py-14 space-y-10">
        {/* Scope filter pills */}
        <div className="flex flex-wrap items-center gap-2 bg-white border border-stone-200 rounded-2xl p-3 shadow-xs">
          <span className="text-xs font-bold uppercase tracking-wider text-stone-500 px-2">
            Tampilkan:
          </span>
          {[
            { id: 'all', label: 'Gabungan RW & RT' },
            { id: 'rw', label: 'RW 10' },
            ...data.rtUnits.map((rt) => ({ id: rt.id, label: rt.code })),
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setSelectedScope(opt.id)}
              className={`px-4 py-2 rounded-xl text-sm font-bold transition-all min-h-[40px] ${
                selectedScope === opt.id
                  ? 'bg-emerald-800 text-white shadow-sm'
                  : 'bg-stone-50 text-stone-700 hover:bg-stone-100 border border-stone-200'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        {/* KPI Cards */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-xs">
            <div className="flex items-center justify-between text-xs font-bold uppercase text-stone-500">
              <span>Saldo Kas Terbit</span>
              <Wallet className="w-4 h-4 text-emerald-700" />
            </div>
            <p className="text-2xl font-extrabold text-emerald-800 mt-2">
              {formatRupiah(summary.saldo)}
            </p>
            <p className="text-xs text-stone-500 mt-1">{summary.count} transaksi terpublikasi</p>
          </div>
          <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-xs">
            <div className="flex items-center justify-between text-xs font-bold uppercase text-stone-500">
              <span>Total Pemasukan</span>
              <ArrowUpCircle className="w-4 h-4 text-emerald-700" />
            </div>
            <p className="text-2xl font-extrabold text-stone-900 mt-2">
              {formatRupiah(summary.pemasukan)}
            </p>
          </div>
          <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-xs">
            <div className="flex items-center justify-between text-xs font-bold uppercase text-stone-500">
              <span>Total Pengeluaran</span>
              <ArrowDownCircle className="w-4 h-4 text-rose-600" />
            </div>
            <p className="text-2xl font-extrabold text-rose-700 mt-2">
              {formatRupiah(summary.pengeluaran)}
            </p>
          </div>
          <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-xs">
            <div className="flex items-center justify-between text-xs font-bold uppercase text-stone-500">
              <span>Jumlah KK / Warga</span>
              <Home className="w-4 h-4 text-emerald-700" />
            </div>
            <p className="text-2xl font-extrabold text-stone-900 mt-2">
              {totalHouseholds} KK
            </p>
            <p className="text-xs text-stone-500 mt-1">{totalResidents} jiwa tercatat</p>
          </div>
        </div>

        {/* Chart */}
        <div className="bg-white rounded-2xl border border-stone-200 p-6 shadow-xs">
          <h2 className="text-xl font-extrabold text-stone-900">
            Perbandingan Keuangan per Unit (RW &amp; RT)
          </h2>
          <p className="text-sm text-stone-500 mb-4">
            Data otomatis diperbarui saat pengurus RW atau RT menerbitkan laporan transaksi.
          </p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={comparisonData} margin={{ top: 8, right: 16, left: 8, bottom: 4 }}>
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

        {/* Ledger Table */}
        <div className="space-y-4">
          <h2 className="text-2xl font-extrabold text-stone-900">Rincian Transaksi Kas Terbit</h2>
          <div className="bg-white rounded-2xl border border-stone-200 overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-stone-50 border-b border-stone-200 text-xs uppercase text-stone-500">
                  <tr>
                    <th className="px-4 py-3 font-bold">Tanggal</th>
                    <th className="px-4 py-3 font-bold">Unit</th>
                    <th className="px-4 py-3 font-bold">Uraian &amp; Kategori</th>
                    <th className="px-4 py-3 font-bold text-right">Nominal</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {publishedFinances.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="px-4 py-10 text-center text-stone-500">
                        Belum ada transaksi yang diterbitkan untuk pilihan ini.
                      </td>
                    </tr>
                  ) : (
                    publishedFinances.map((entry) => (
                      <tr key={entry.id} className="hover:bg-stone-50/70">
                        <td className="px-4 py-3 whitespace-nowrap text-stone-600">
                          {formatTanggalPendek(entry.date)}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <Badge variant="outline" className="font-semibold">
                            {getScopeLabel(entry.scope, data.rtUnits)}
                          </Badge>
                        </td>
                        <td className="px-4 py-3 min-w-[220px]">
                          <p className="font-semibold text-stone-900">{entry.description}</p>
                          <p className="text-xs text-stone-500">
                            {entry.category} &middot; {entry.recordedBy}
                          </p>
                        </td>
                        <td
                          className={`px-4 py-3 text-right font-bold whitespace-nowrap ${
                            entry.type === 'pemasukan' ? 'text-emerald-800' : 'text-rose-700'
                          }`}
                        >
                          {entry.type === 'pemasukan' ? '+' : '-'} {formatRupiah(entry.amount)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Officers Structure */}
        <div className="space-y-6">
          <div>
            <h2 className="text-2xl font-extrabold text-stone-900 flex items-center gap-2">
              <Users className="w-6 h-6 text-emerald-800" />
              Struktur Kepengurusan {data.rwPeriod}
            </h2>
            <p className="text-sm text-stone-600 mt-1">
              Susunan pengurus resmi RW 10 dan masing-masing RT Dusun Klampisan.
            </p>
          </div>

          {publishedOfficersGrouped.length === 0 ? (
            <div className="bg-white rounded-2xl border border-stone-200 p-10 text-center text-stone-500">
              Belum ada data pengurus yang diterbitkan.
            </div>
          ) : (
            <div className="space-y-8">
              {publishedOfficersGrouped.map(([scope, members]) => {
                if (scope === 'rw') {
                  const ketua = members.find((m) => m.roleTitle.toLowerCase().includes('ketua'));
                  const sekretaris = members.find((m) => m.roleTitle.toLowerCase().includes('sekretaris'));
                  const bendahara = members.find((m) => m.roleTitle.toLowerCase().includes('bendahara'));
                  const coreIds = new Set(
                    [ketua?.id, sekretaris?.id, bendahara?.id].filter(Boolean) as string[],
                  );
                  const bidangMap = new Map<string, typeof members>();
                  for (const m of members) {
                    if (coreIds.has(m.id)) continue;
                    const arr = bidangMap.get(m.roleTitle) || [];
                    arr.push(m);
                    bidangMap.set(m.roleTitle, arr);
                  }
                  const bidangGroups = Array.from(bidangMap.entries());
                  const hasHierarchy = Boolean(ketua || sekretaris || bendahara);

                  if (hasHierarchy && bidangGroups.length > 0) {
                    return (
                      <div key={scope} className="space-y-5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h3 className="text-lg font-extrabold text-stone-900 flex items-center gap-2">
                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-bold">
                              <Building2 className="w-3.5 h-3.5" />
                              RW 10
                            </span>
                            <span>{data.rwName}</span>
                          </h3>
                          <Badge variant="outline" className="text-xs font-semibold text-amber-800 bg-amber-50 border-amber-200">
                            Draft Periode {data.rwPeriod}
                          </Badge>
                        </div>

                        <div className="bg-stone-50/70 border border-stone-200 rounded-3xl p-5 md:p-8 space-y-6">
                          {/* Tier 1: Ketua RW */}
                          {ketua && (
                            <div className="flex justify-center">
                              <div className="bg-white border-2 border-emerald-900 rounded-2xl shadow-sm overflow-hidden w-full max-w-md text-center">
                                <div className="bg-emerald-950 text-white text-xs font-bold uppercase tracking-wider px-4 py-2">
                                  {ketua.roleTitle}
                                </div>
                                <div className="p-4">
                                  <p className="text-lg md:text-xl font-extrabold text-stone-900">
                                    {ketua.name}
                                  </p>
                                  {ketua.phone && (
                                    <a
                                      href={`https://wa.me/${ketua.phone.replace(/[^0-9]/g, '')}`}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-800 hover:underline mt-1"
                                    >
                                      <Phone className="w-3 h-3" /> {ketua.phone}
                                    </a>
                                  )}
                                </div>
                              </div>
                            </div>
                          )}

                          {/* Tier 2: Sekretaris & Bendahara */}
                          {(sekretaris || bendahara) && (
                            <div className="grid sm:grid-cols-2 gap-4 max-w-3xl mx-auto">
                              {[sekretaris, bendahara].filter(Boolean).map((m) => (
                                <div
                                  key={m!.id}
                                  className="bg-white border border-amber-300 rounded-2xl shadow-xs overflow-hidden text-center"
                                >
                                  <div className="bg-amber-600 text-white text-xs font-bold uppercase tracking-wider px-4 py-1.5">
                                    {m!.roleTitle}
                                  </div>
                                  <div className="p-4">
                                    <p className="text-base md:text-lg font-extrabold text-stone-900">
                                      {m!.name}
                                    </p>
                                    {m!.phone && (
                                      <a
                                        href={`https://wa.me/${m!.phone.replace(/[^0-9]/g, '')}`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-800 hover:underline mt-1"
                                      >
                                        <Phone className="w-3 h-3" /> {m!.phone}
                                      </a>
                                    )}
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}

                          {/* Tier 3: Bidang I - IV */}
                          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-2">
                            {bidangGroups.map(([bidangTitle, bidangMembers], idx) => (
                              <div
                                key={bidangTitle}
                                className="bg-white border border-stone-200 rounded-2xl shadow-xs overflow-hidden flex flex-col"
                              >
                                <div
                                  className={`text-white text-[11px] font-bold uppercase tracking-wide px-4 py-2.5 text-center leading-snug ${
                                    idx % 2 === 0 ? 'bg-stone-900' : 'bg-amber-600'
                                  }`}
                                >
                                  {bidangTitle}
                                </div>
                                <ol className="p-4 space-y-2.5 flex-1">
                                  {bidangMembers.map((bm, bmIdx) => (
                                    <li key={bm.id} className="text-sm flex items-start gap-2">
                                      <span className="text-xs font-bold text-stone-400 mt-0.5 shrink-0">
                                        {bmIdx + 1}.
                                      </span>
                                      <div className="min-w-0">
                                        <p className="font-semibold text-stone-900 leading-snug">
                                          {bm.name}
                                        </p>
                                        {bm.phone && (
                                          <a
                                            href={`https://wa.me/${bm.phone.replace(/[^0-9]/g, '')}`}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-800 hover:underline mt-0.5"
                                          >
                                            <Phone className="w-3 h-3" /> {bm.phone}
                                          </a>
                                        )}
                                      </div>
                                    </li>
                                  ))}
                                </ol>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    );
                  }
                }

                return (
                  <div key={scope} className="space-y-3">
                    <h3 className="text-lg font-extrabold text-stone-900 flex items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-bold">
                        <Building2 className="w-3.5 h-3.5" />
                        {getScopeLabel(scope, data.rtUnits)}
                      </span>
                      <span>
                        {scope === 'rw'
                          ? data.rwName
                          : data.rtUnits.find((r) => r.id === scope)?.name || scope}
                      </span>
                    </h3>
                    <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
                      {members.map((m) => (
                        <div
                          key={m.id}
                          className="bg-white rounded-2xl border border-stone-200 p-5 shadow-xs space-y-2"
                        >
                          <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-100">
                            {m.roleTitle}
                          </span>
                          <h4 className="font-extrabold text-stone-900 text-lg leading-snug">
                            {m.name}
                          </h4>
                          <p className="text-xs text-stone-500">Periode {m.period}</p>
                          {m.phone && (
                            <a
                              href={`https://wa.me/${m.phone.replace(/[^0-9]/g, '')}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-800 hover:underline pt-1"
                            >
                              <Phone className="w-3.5 h-3.5" />
                              {m.phone}
                            </a>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </div>
  );
};

export default Transparansi;
