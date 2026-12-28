import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Newspaper,
  Calendar,
  User,
  Search,
  Filter,
  ArrowRight,
  TrendingUp,
  Heart,
  MapPin,
} from 'lucide-react';
import { useRwPortal } from '@/contexts/RwPortalContext';
import { ActivityCategory } from '@/types/rwPortal';
import { formatTanggalIndo, getScopeLabel, todayIso } from '@/lib/rwFormat';
import { useToast } from '@/hooks/use-toast';

const CATEGORY_COLORS: Record<ActivityCategory, string> = {
  Kegiatan: 'bg-red-100 text-red-700 border-red-200',
  Agenda: 'bg-green-100 text-green-700 border-green-200',
  Sosial: 'bg-blue-100 text-blue-700 border-blue-200',
  Pembangunan: 'bg-amber-100 text-amber-700 border-amber-200',
};

const KabarWarga = () => {
  const { data, addActivity, likeActivity } = useRwPortal();
  const { toast } = useToast();
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('Semua');
  const [scopeFilter, setScopeFilter] = useState('all');

  const [submitForm, setSubmitForm] = useState({
    title: '',
    summary: '',
    scope: 'rw',
    author: '',
  });

  const filteredArticles = useMemo(() => {
    return data.activities
      .filter((art) => art.status === 'published')
      .filter((art) => (scopeFilter === 'all' ? true : art.scope === scopeFilter))
      .filter((art) => {
        const matchesSearch =
          art.title.toLowerCase().includes(search.toLowerCase()) ||
          art.summary.toLowerCase().includes(search.toLowerCase());
        const matchesCategory = categoryFilter === 'Semua' || art.category === categoryFilter;
        return matchesSearch && matchesCategory;
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [data.activities, scopeFilter, search, categoryFilter]);

  const handleSubmitStory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!submitForm.title.trim() || !submitForm.summary.trim()) return;
    addActivity({
      scope: submitForm.scope,
      title: submitForm.title.trim(),
      category: 'Kegiatan',
      date: todayIso(),
      location:
        submitForm.scope === 'rw'
          ? 'Lingkungan RW 10'
          : `Lingkungan ${getScopeLabel(submitForm.scope, data.rtUnits)}`,
      author: submitForm.author.trim() || 'Warga Klampisan',
      summary: submitForm.summary.trim(),
      status: 'draft',
    });
    setSubmitForm({ title: '', summary: '', scope: 'rw', author: '' });
    toast({
      title: 'Kabar terkirim sebagai draft',
      description: 'Pengurus RW/RT dapat meninjau & menerbitkannya dari Dashboard Admin.',
    });
  };

  return (
    <div>
      {/* Hero Banner */}
      <section className="relative overflow-hidden bg-gradient-to-br from-emerald-950 via-emerald-900 to-green-800 text-white">
        {/* Geometric Background */}
        <svg
          aria-hidden="true"
          focusable="false"
          className="absolute inset-0 w-full h-full opacity-[0.06]"
          xmlns="http://www.w3.org/2000/svg"
          preserveAspectRatio="xMidYMid slice"
        >
          <defs>
            <pattern id="kabar-geo" x="0" y="0" width="80" height="80" patternUnits="userSpaceOnUse">
              <circle cx="40" cy="40" r="35" fill="none" stroke="white" strokeWidth="0.8" />
              <line x1="5" y1="40" x2="75" y2="40" stroke="white" strokeWidth="0.5" />
              <line x1="40" y1="5" x2="40" y2="75" stroke="white" strokeWidth="0.5" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#kabar-geo)" />
        </svg>

        <div className="relative max-w-7xl mx-auto px-4 md:px-8 py-16 md:py-20 text-center md:text-left">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/20 text-white text-xs font-semibold mb-6">
              <Newspaper className="w-3.5 h-3.5 text-lime-300" aria-hidden="true" />
              Media Informasi Resmi Klampisan
            </div>
            <h1 className="text-4xl md:text-5xl font-extrabold text-white leading-tight mb-4">
              Kabar & Kegiatan Warga
            </h1>
            <p className="text-emerald-100 text-base md:text-lg max-w-2xl">
              Ikuti kabar terbaru mengenai pembangunan lingkungan, dokumentasi kegiatan sosial, pengumuman rapat, dan catatan sejarah gotong royong warga Dusun Klampisan.
            </p>
          </div>
        </div>
      </section>

      {/* Main Content */}
      <section className="max-w-7xl mx-auto px-4 md:px-8 py-10 md:py-16">
        <div className="grid lg:grid-cols-12 gap-8 items-start">
          
          {/* Left Column: Articles List */}
          <div className="lg:col-span-8 space-y-6">
            
            {/* Search and Filters */}
            <div className="bg-white border border-stone-200 rounded-2xl p-4 md:p-6 shadow-sm flex flex-col md:flex-row md:items-center gap-4">
              <div className="relative flex-1">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400" aria-hidden="true" />
                <label htmlFor="kabar-search" className="sr-only">Cari kabar atau kegiatan</label>
                <input
                  id="kabar-search"
                  type="text"
                  placeholder="Cari kabar atau kegiatan..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 rounded-xl border border-stone-200 bg-stone-50 text-base focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white transition-all text-stone-800"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-bold text-stone-600 flex items-center gap-1.5 mr-1">
                  <Filter className="w-3.5 h-3.5" aria-hidden="true" /> Unit:
                </span>
                {[
                  { id: 'all', label: 'Semua' },
                  { id: 'rw', label: 'RW 10' },
                  ...data.rtUnits.map((rt) => ({ id: rt.id, label: rt.code })),
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setScopeFilter(opt.id)}
                    aria-pressed={scopeFilter === opt.id}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all min-h-[38px] ${
                      scopeFilter === opt.id
                        ? 'bg-stone-800 text-white border-stone-800'
                        : 'bg-white hover:bg-stone-50 border-stone-200 text-stone-700'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-bold text-stone-600 flex items-center gap-1.5 mr-1">
                  Kategori:
                </span>
                {['Semua', 'Kegiatan', 'Sosial', 'Pembangunan', 'Agenda'].map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setCategoryFilter(cat)}
                    aria-pressed={categoryFilter === cat}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all min-h-[38px] ${
                      categoryFilter === cat
                        ? 'bg-emerald-800 text-white border-emerald-800 shadow-sm'
                        : 'bg-white hover:bg-stone-50 border-stone-200 text-stone-700'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            {/* Articles Grid */}
            {filteredArticles.length > 0 ? (
              <div className="grid gap-6">
                {filteredArticles.map((art) => (
                  <article
                    key={art.id}
                    className={`bg-white rounded-2xl border border-stone-100 shadow-sm hover:shadow-md transition-shadow overflow-hidden ${
                      art.imageUrl ? 'grid md:grid-cols-12' : ''
                    }`}
                  >
                    {art.imageUrl && (
                      <div className="md:col-span-5 relative h-48 md:h-full min-h-[180px]">
                        <img
                          src={art.imageUrl}
                          alt={art.title}
                          className="w-full h-full object-cover"
                          loading="lazy"
                        />
                      </div>
                    )}
                    <div className={`${art.imageUrl ? 'md:col-span-7' : ''} p-6 flex flex-col justify-between`}>
                      <div>
                        <div className="flex flex-wrap items-center gap-2 mb-2.5">
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-stone-100 text-stone-700 border border-stone-200 uppercase">
                            {getScopeLabel(art.scope, data.rtUnits)}
                          </span>
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border uppercase ${CATEGORY_COLORS[art.category]}`}>
                            {art.category}
                          </span>
                          <span className="text-xs text-stone-500 flex items-center gap-1">
                            <Calendar className="w-3 h-3" />
                            {formatTanggalIndo(art.date)}
                          </span>
                        </div>
                        <h2 className="font-extrabold text-stone-900 text-lg md:text-xl leading-snug mb-2 hover:text-emerald-800 transition-colors">
                          {art.link ? (
                            <Link to={art.link}>{art.title}</Link>
                          ) : (
                            art.title
                          )}
                        </h2>
                        <p className="text-base text-stone-600 leading-relaxed line-clamp-3">
                          {art.summary}
                        </p>
                        {art.location && (
                          <p className="text-xs text-stone-500 flex items-center gap-1 mt-2">
                            <MapPin className="w-3 h-3" />
                            {art.location}
                          </p>
                        )}
                      </div>

                      <div className="mt-4 pt-4 border-t border-stone-100 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <div className="w-6 h-6 rounded-full bg-stone-100 flex items-center justify-center text-[10px] font-bold text-stone-600">
                            <User className="w-3 h-3" />
                          </div>
                          <span className="text-xs font-semibold text-stone-700">{art.author}</span>
                        </div>

                        <div className="flex items-center gap-3">
                          <button
                            onClick={() => likeActivity(art.id)}
                            aria-label={`Suka artikel: ${art.title}`}
                            className="flex items-center gap-1.5 text-sm text-stone-600 hover:text-emerald-700 transition-colors font-semibold py-2 px-3 rounded-lg hover:bg-stone-50 min-h-[44px]"
                          >
                            <Heart className="w-4 h-4 fill-current text-rose-500" aria-hidden="true" />
                            <span>{art.likes}</span>
                          </button>
                          {art.link && (
                            <Link
                              to={art.link}
                              className="inline-flex items-center gap-1 text-sm font-bold text-emerald-800 hover:gap-2 transition-all min-h-[44px] py-2 px-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 rounded"
                            >
                              Selengkapnya <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                            </Link>
                          )}
                        </div>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <div className="bg-white border border-stone-200 rounded-2xl p-12 text-center">
                <Newspaper className="w-12 h-12 text-stone-350 mx-auto mb-4" />
                <h3 className="font-bold text-stone-800 text-lg mb-1">Kabar tidak ditemukan</h3>
                <p className="text-base text-stone-500">
                  Tidak ada kabar atau kegiatan dengan kata kunci dan kategori tersebut.
                </p>
              </div>
            )}
          </div>

          {/* Right Column: Sidebar */}
          <div className="lg:col-span-4 space-y-6">
            
            {/* Quick stats / Highlights */}
            <div className="bg-gradient-to-br from-emerald-900 to-green-800 text-white rounded-2xl p-6 shadow-md relative overflow-hidden">
              <div className="absolute -right-10 -bottom-10 w-32 h-32 bg-emerald-500/10 rounded-full blur-xl pointer-events-none" />
              <h3 className="font-bold text-base mb-4 flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-lime-300" /> Info Utama & Agenda
              </h3>
              <div className="space-y-4">
                <div className="flex gap-3 border-b border-white/10 pb-3">
                  <span className="text-lg py-1 px-2.5 rounded-lg bg-white/10 font-bold h-fit shrink-0">1</span>
                  <div>
                    <h4 className="text-xs font-bold text-lime-300">Agenda Terdekat</h4>
                    <p className="text-sm font-semibold text-white leading-snug mt-0.5">
                      Perayaan HUT RI Ke-81 RW 10
                    </p>
                    <Link to="/agustusan" className="text-[11px] text-emerald-200 font-bold hover:underline inline-flex items-center gap-1 mt-1">
                      Lihat Notulen Rapat & Panitia <ArrowRight className="w-2.5 h-2.5" />
                    </Link>
                  </div>
                </div>
                <div className="flex gap-3 border-b border-white/10 pb-3">
                  <span className="text-lg py-1 px-2.5 rounded-lg bg-white/10 font-bold h-fit shrink-0">2</span>
                  <div>
                    <h4 className="text-xs font-bold text-lime-300">Laporan Selesai</h4>
                    <p className="text-sm font-semibold text-white leading-snug mt-0.5">
                      Dashboard Administrasi & Transparansi Kurban
                    </p>
                    <Link to="/kurban" className="text-[11px] text-emerald-200 font-bold hover:underline inline-flex items-center gap-1 mt-1">
                      Buka Data Kurban <ArrowRight className="w-2.5 h-2.5" />
                    </Link>
                  </div>
                </div>
              </div>
            </div>

            {/* Submit News Card */}
            <div className="bg-white border border-stone-200 rounded-2xl p-6 shadow-sm">
              <h3 className="font-extrabold text-stone-900 text-base mb-3">
                Kirim Kabar/Cerita
              </h3>
              <p className="text-base text-stone-600 leading-relaxed mb-4">
                Punya dokumentasi kegiatan atau kabar lingkungan yang ingin ditampilkan di portal ini? Kirimkan kepada kami.
              </p>
              <form onSubmit={handleSubmitStory} className="space-y-3">
                <div>
                  <label htmlFor="news-scope" className="block text-sm font-bold text-stone-600 uppercase mb-1">Unit RT / RW</label>
                  <select
                    id="news-scope"
                    value={submitForm.scope}
                    onChange={(e) => setSubmitForm((f) => ({ ...f, scope: e.target.value }))}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-base focus:outline-none focus:ring-2 focus:ring-emerald-600 bg-stone-50 text-stone-800"
                  >
                    <option value="rw">RW 10</option>
                    {data.rtUnits.map((rt) => (
                      <option key={rt.id} value={rt.id}>{rt.code}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="news-author" className="block text-sm font-bold text-stone-600 uppercase mb-1">Nama Pengirim</label>
                  <input
                    type="text"
                    id="news-author"
                    value={submitForm.author}
                    onChange={(e) => setSubmitForm((f) => ({ ...f, author: e.target.value }))}
                    placeholder="Contoh: Warga RT 01"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-base focus:outline-none focus:ring-2 focus:ring-emerald-600 bg-stone-50 text-stone-800"
                  />
                </div>
                <div>
                  <label htmlFor="news-title" className="block text-sm font-bold text-stone-600 uppercase mb-1">Judul Kabar</label>
                  <input
                    type="text"
                    id="news-title"
                    required
                    value={submitForm.title}
                    onChange={(e) => setSubmitForm((f) => ({ ...f, title: e.target.value }))}
                    placeholder="Contoh: Kerja bakti RT 01..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-base focus:outline-none focus:ring-2 focus:ring-emerald-600 bg-stone-50 text-stone-800"
                  />
                </div>
                <div>
                  <label htmlFor="news-desc" className="block text-sm font-bold text-stone-600 uppercase mb-1">Keterangan Singkat</label>
                  <textarea
                    id="news-desc"
                    required
                    rows={3}
                    value={submitForm.summary}
                    onChange={(e) => setSubmitForm((f) => ({ ...f, summary: e.target.value }))}
                    placeholder="Jelaskan isi kegiatan dan tanggal pelaksanaannya..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-base focus:outline-none focus:ring-2 focus:ring-emerald-600 bg-stone-50 text-stone-800"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full py-3 bg-emerald-800 text-white text-base font-bold rounded-xl hover:bg-emerald-900 transition-colors shadow-sm focus:outline-none focus:ring-2 focus:ring-emerald-700 min-h-[44px]"
                >
                  Kirim ke Admin
                </button>
              </form>
            </div>

          </div>

        </div>
      </section>
    </div>
  );
};

export default KabarWarga;
