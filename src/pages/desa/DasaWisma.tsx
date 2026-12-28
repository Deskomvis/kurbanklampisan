import { Link } from 'react-router-dom';
import { Store } from 'lucide-react';
import { useRwPortal } from '@/contexts/RwPortalContext';
import { useDawis } from '@/lib/dawis';

const DasaWisma = () => {
  const { data } = useRwPortal();
  const { data: groups = [], isLoading } = useDawis();
  const units = data.rtUnits.filter((rt) => groups.some((g) => g.rtId === rt.id));

  return (
    <div>
      <section className="bg-gradient-to-br from-emerald-950 via-emerald-900 to-green-800 text-white">
        <div className="max-w-7xl mx-auto px-4 md:px-8 py-12 md:py-16">
          <h1 className="text-4xl md:text-5xl font-extrabold">Dasa Wisma</h1>
          <p className="text-emerald-100 mt-2">Kelompok Dawis RW 10 Klampisan</p>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 md:px-8 py-10 space-y-8">
        {units.length === 0 && (
          <div className="bg-white border border-stone-200 rounded-2xl p-10 text-center text-stone-500">
            {isLoading ? 'Memuat...' : 'Data Dawis belum tersedia.'}
          </div>
        )}
        {units.map((rt) => (
          <div key={rt.id} className="space-y-4">
            <h2 className="text-2xl font-extrabold text-stone-900">{rt.code}</h2>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 items-start">
              {groups
                .filter((g) => g.rtId === rt.id)
                .map((g) => (
                  <article key={g.id} className="bg-white border border-stone-200 rounded-2xl p-5">
                    <h3 className="font-extrabold text-stone-900 text-lg">{g.name}</h3>
                    <p className="text-sm text-stone-600">
                      Ketua: {g.leaderName || '-'} &middot; {g.members.length} anggota
                    </p>
                    <ol className="mt-3 pt-3 border-t border-stone-100 space-y-2 text-sm list-decimal list-inside">
                      {g.members.map((m) => (
                        <li key={m.id} className="text-stone-900">
                          <span className="font-semibold">{m.name}</span>
                          {m.businesses.map((b) => (
                            <Link key={b.id} to="/usaha-warga" className="flex items-center gap-1.5 ml-5 text-xs text-emerald-800 hover:underline">
                              <Store className="w-3 h-3 shrink-0" aria-hidden="true" />
                              {b.name}
                            </Link>
                          ))}
                        </li>
                      ))}
                    </ol>
                  </article>
                ))}
            </div>
          </div>
        ))}
      </section>
    </div>
  );
};

export default DasaWisma;
