import React, { useMemo } from 'react';
import {
  ShieldAlert,
  Phone,
  MapPin,
  CheckCircle2,
  Clock,
  Trash2,
} from 'lucide-react';
import { useRwPortal } from '@/contexts/RwPortalContext';
import { SosStatus } from '@/types/rwPortal';
import { formatTanggalPendek, getScopeLabel } from '@/lib/rwFormat';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';

const STATUS_BADGE: Record<SosStatus, { label: string; cls: string }> = {
  aktif: { label: 'DARURAT AKTIF', cls: 'bg-red-600 text-white border-red-700' },
  ditangani: { label: 'Sedang Ditangani', cls: 'bg-amber-100 text-amber-900 border-amber-300' },
  selesai: { label: 'Selesai', cls: 'bg-emerald-100 text-emerald-900 border-emerald-200' },
};

interface SosManagerPanelProps {
  mode: 'rw' | 'rt';
  fixedRtId?: string;
}

export const SosManagerPanel: React.FC<SosManagerPanelProps> = ({ mode, fixedRtId }) => {
  const { data, session, updateSosStatus, deleteSos } = useRwPortal();
  const { toast } = useToast();

  const alerts = useMemo(() => {
    const base =
      mode === 'rt' && fixedRtId
        ? data.sosAlerts.filter((s) => s.rtId === fixedRtId)
        : data.sosAlerts;
    const rank: Record<SosStatus, number> = { aktif: 0, ditangani: 1, selesai: 2 };
    return [...base].sort((a, b) => {
      if (rank[a.status] !== rank[b.status]) return rank[a.status] - rank[b.status];
      return b.createdAt.localeCompare(a.createdAt);
    });
  }, [data.sosAlerts, mode, fixedRtId]);

  const activeCount = alerts.filter((a) => a.status === 'aktif').length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-stone-900 flex items-center gap-2">
            <ShieldAlert className="w-6 h-6 text-red-600" />
            Monitor Sinyal Darurat (SOS)
          </h2>
          <p className="text-sm text-stone-600 mt-0.5">
            Daftar laporan darurat yang dikirim warga melalui tombol SOS di halaman Layanan Warga.
          </p>
        </div>
        {activeCount > 0 && (
          <Badge className="bg-red-600 text-white hover:bg-red-600 text-sm px-3.5 py-1.5 w-fit">
            {activeCount} Laporan Aktif!
          </Badge>
        )}
      </div>

      {alerts.length === 0 ? (
        <div className="bg-white rounded-2xl border border-stone-200 p-12 text-center">
          <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto mb-3" />
          <p className="font-bold text-stone-800">Lingkungan Aman — Tidak ada laporan darurat aktif.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {alerts.map((s) => {
            const st = STATUS_BADGE[s.status];
            return (
              <div
                key={s.id}
                className={`rounded-2xl border p-5 shadow-xs space-y-3 ${
                  s.status === 'aktif'
                    ? 'bg-red-50 border-red-300'
                    : 'bg-white border-stone-200'
                }`}
              >
                <div className="flex flex-col md:flex-row md:items-start justify-between gap-3">
                  <div className="space-y-1.5 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge className={`${st.cls} border hover:opacity-100`}>{st.label}</Badge>
                      <Badge variant="outline" className="font-bold">
                        {getScopeLabel(s.rtId, data.rtUnits)}
                      </Badge>
                      <Badge variant="secondary">{s.category}</Badge>
                      <span className="text-xs text-stone-500">
                        {formatTanggalPendek(s.createdAt.slice(0, 10))}
                      </span>
                    </div>
                    <h3 className="text-lg font-extrabold text-stone-900">
                      {s.reporterName}
                    </h3>
                    <p className="text-sm text-stone-800 flex items-center gap-1.5 font-medium">
                      <MapPin className="w-4 h-4 text-red-600 shrink-0" />
                      {s.location}
                    </p>
                    {s.notes && <p className="text-sm text-stone-700 leading-relaxed">{s.notes}</p>}
                    {s.reporterPhone && (
                      <a
                        href={`tel:${s.reporterPhone}`}
                        className="inline-flex items-center gap-1.5 text-sm font-bold text-emerald-800 hover:underline pt-1"
                      >
                        <Phone className="w-3.5 h-3.5" /> Hubungi {s.reporterPhone}
                      </a>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {s.status === 'aktif' && (
                      <Button
                        size="sm"
                        onClick={() => {
                          updateSosStatus(s.id, 'ditangani', session?.displayName || 'Pengurus');
                          toast({ title: 'Status diubah: Sedang Ditangani' });
                        }}
                        className="bg-amber-600 hover:bg-amber-700 text-white rounded-xl gap-1"
                      >
                        <Clock className="w-4 h-4" /> Tangani
                      </Button>
                    )}
                    {s.status !== 'selesai' && (
                      <Button
                        size="sm"
                        onClick={() => {
                          updateSosStatus(s.id, 'selesai', session?.displayName || 'Pengurus');
                          toast({ title: 'Laporan SOS ditandai selesai' });
                        }}
                        className="bg-emerald-800 hover:bg-emerald-900 text-white rounded-xl gap-1"
                      >
                        <CheckCircle2 className="w-4 h-4" /> Selesai
                      </Button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        if (window.confirm('Hapus riwayat laporan SOS ini?')) deleteSos(s.id);
                      }}
                      className="p-2 rounded-lg text-stone-400 hover:bg-rose-50 hover:text-rose-700"
                      title="Hapus"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {s.handledBy && (
                  <p className="text-xs text-stone-500 pt-2 border-t border-stone-200/70">
                    Ditangani oleh <strong>{s.handledBy}</strong>
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
