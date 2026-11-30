import { AnimatePresence, MotionConfig, motion, type Variants } from 'motion/react';

export type LandingSubMenuTab = 'katalog' | 'fitur' | 'spesifikasi';

interface LandingPageProps {
  onStartSizing: () => void;
  activeSubMenu: LandingSubMenuTab;
  onChangeSubMenu: (tab: LandingSubMenuTab) => void;
}

const HERO_PANEL_IMAGE = '/assets/aistudio/steptodown.com586699_eb3ee732.jpg';

const EASE_INDUSTRIAL: [number, number, number, number] = [0.22, 1, 0.36, 1];

const SCROLL_VIEWPORT = {
  once: false,
  amount: 0.08,
} as const;

const fadeUpVariants: Variants = {
  hidden: { opacity: 0, y: 20 },
  visible: (delay = 0) => ({
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.5,
      delay,
      ease: EASE_INDUSTRIAL,
    },
  }),
};

const cardFadeVariants: Variants = {
  hidden: { opacity: 0, y: 18, scale: 0.985 },
  visible: (index = 0) => ({
    opacity: 1,
    y: 0,
    scale: 1,
    transition: {
      duration: 0.45,
      delay: Math.min(index * 0.05, 0.3),
      ease: EASE_INDUSTRIAL,
    },
  }),
};

const SUB_MENU_TABS: Array<{
  id: LandingSubMenuTab;
  code: string;
  label: string;
  meta: string;
}> = [
  { id: 'katalog', code: '01', label: 'Katalog Panel', meta: '7 Kategori Produk' },
  { id: 'fitur', code: '02', label: 'Rincian Fitur', meta: '8 Proteksi & Fitur' },
  { id: 'spesifikasi', code: '03', label: 'Tabel Spesifikasi', meta: 'Rating 50Hz' },
];

const PANEL_CATALOG = [
  {
    code: '01',
    title: 'Panel Starter DOL',
    desc: 'Panel kontrol sederhana untuk menghidupkan dan mematikan motor listrik secara langsung pada tegangan penuh dengan proteksi kelebihan beban (overload).',
    meta: 'Direct On-Line · 0.37–15 kW',
    featured: true,
  },
  {
    code: '02',
    title: 'Panel Star-Delta',
    desc: 'Panel starter dua tahap yang memindahkan sambungan motor dari Star ke Delta secara otomatis guna meredam lonjakan arus start (inrush current) pada motor berdaya menengah hingga besar.',
    meta: 'Two-Stage Start · 7.5–37 kW',
    featured: false,
  },
  {
    code: '03',
    title: 'Panel Variable Speed Drive',
    desc: 'Panel pengatur kecepatan dan torsi motor secara presisi dengan mengontrol frekuensi listrik untuk mengoptimalkan efisiensi energi.',
    meta: 'VFD / Frequency Control · 0.75–250 kW',
    featured: false,
  },
  {
    code: '04',
    title: 'Panel Multi-motor',
    desc: 'Panel kontrol otomatis yang mengatur pengoperasian pompa transfer untuk menjaga tekanan air tetap stabil dan konsisten di seluruh jaringan pipa.',
    meta: 'Multi-Pump & Booster · Up to 5 Pumps',
    featured: false,
  },
  {
    code: '05',
    title: 'Panel Kontrol & Logic System',
    desc: 'Panel otomasi berbasis pemrograman logika dan layar sentuh interaktif untuk memantau serta mengendalikan seluruh proses industri secara real-time.',
    meta: 'Logic & HMI Real-Time',
    featured: false,
  },
  {
    code: '06',
    title: 'Panel Cos Generator Set',
    desc: 'Panel sakelar manual yang berfungsi memindahkan pasokan daya utama dari PLN ke Genset secara aman saat terjadi pemadaman listrik.',
    meta: 'PLN – Genset Changeover',
    featured: false,
  },
  {
    code: '07',
    title: 'Panel Distribution',
    desc: 'Panel pembagi daya tahap kedua yang mendistribusikan energi listrik dari panel utama (LDP/MDP) ke beberapa grup beban yang lebih kecil.',
    meta: 'Sub-Distribution · LDP / MDP',
    featured: false,
  },
];

const FEATURE_POINTS = [
  {
    code: '01',
    title: 'Proteksi Motor & Beban Lebih (Overload & Short Circuit)',
    desc: 'Mendeteksi lonjakan arus berlebih dan hubung singkat secara presisi melalui proteksi motor terintegrasi, sehingga belitan dinamo pompa aman dari panas berlebih maupun kerusakan saat terjadi macet (jammed).',
  },
  {
    code: '02',
    title: 'Kontrol Kecepatan & Soft Start/Stop Pompa',
    desc: 'Mengatur akselerasi dan deselerasi putaran motor secara bertahap agar bebas hentakan torsi, memperpanjang usia komponen mekanis pompa serta mencegah efek water hammer pada pipa.',
  },
  {
    code: '03',
    title: 'Proteksi Rangkaian Kontrol Terpisah',
    desc: 'Memisahkan pengaman jalur kontrol dari jalur tenaga utama menggunakan MCB kontrol khusus dan sekring 2A, sehingga gangguan kecil tidak merembet ke penggerak dan troubleshooting lebih aman.',
  },
  {
    code: '04',
    title: 'Proteksi Dry-Run & Pengaturan Level Otomatis',
    desc: 'Mengendalikan nyala-mati pompa otomatis berdasarkan batas permukaan air melalui Water Level Control dan sensor level (elektroda / floating switch) agar pompa aman dari kondisi kering (dry-running).',
  },
  {
    code: '05',
    title: 'Otomatisasi Logika & Isolasi Sinyal Cerdas',
    desc: 'Mengintegrasikan smart relay, catu daya 24 VDC, dan relay kontrol ber-socket untuk memisahkan tegangan AC/DC serta menjalankan logika interlock secara terprogram dan bebas human error.',
  },
  {
    code: '06',
    title: 'Kontrol & Pemantauan Tekanan Sistem',
    desc: 'Membaca tekanan pipa secara real-time melalui pressure transmitter (4–20mA) atau pressure switch agar kinerja pompa menyesuaikan kebutuhan tekanan dan mencegah overpressure.',
  },
  {
    code: '07',
    title: 'Monitoring Parameter Listrik & Status Operasional',
    desc: 'Menampilkan tegangan, arus, serta status jalan/alarm secara langsung di pintu panel lewat digital power meter, selector Auto-Off-Manual, dan lampu indikator agar anomali terdeteksi dini.',
  },
  {
    code: '08',
    title: 'Konstruksi Box Kokoh, Sirkulasi Udara & Kerapian Wiring',
    desc: 'Menggunakan box panel plat 2 mm lengkap dengan exhaust fan, kabel standar industri, cable duct, skun, dan tagging komponen untuk menjaga suhu stabil serta memudahkan perawatan.',
  },
];

export function LandingPage({ onStartSizing, activeSubMenu, onChangeSubMenu }: LandingPageProps) {
  return (
    <MotionConfig reducedMotion="user">
      <div id="landing-view" className="view-panel bg-white">
        {/* 1. FULL-BLEED PHOTOGRAPHIC HERO (Matching Veridian Reference + Uploaded Panel Photo) */}
        <section
          id="top"
          aria-labelledby="hero-heading"
          className="relative isolate overflow-hidden bg-ink-900 text-white"
        >
          <img
            src={HERO_PANEL_IMAGE}
            alt="Panel kontrol listrik industri dengan indikator lampu dan selector switch rakitan CV. Famili"
            referrerPolicy="no-referrer"
            className="absolute inset-0 -z-20 h-full w-full object-cover object-[72%_center] sm:object-center"
          />
          <div className="hero-photo-scrim absolute inset-0 -z-10" aria-hidden="true" />

          <div className="mx-auto flex min-h-[580px] max-w-6xl flex-col justify-between px-4 pt-24 pb-14 sm:min-h-[620px] sm:px-6 sm:pt-28 sm:pb-16 lg:px-8 lg:pt-32 lg:pb-20">
            <div className="max-w-2xl">
              <motion.h1
                id="hero-heading"
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, delay: 0.05, ease: EASE_INDUSTRIAL }}
                className="font-display text-4xl leading-[1.08] font-semibold tracking-[-0.03em] text-white text-balance sm:text-5xl lg:text-[52px]"
              >
                Solusi Panel Listrik &amp; Kontrol Terintegrasi{' '}
                <span className="text-mint-400">Standar Kualitas Industri</span>
              </motion.h1>

              <motion.p
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, delay: 0.16, ease: EASE_INDUSTRIAL }}
                className="mt-5 max-w-xl text-sm leading-relaxed text-slate-200 sm:text-base"
              >
                CV. Famili sebagai bagian dari Falentra Group merancang, merakit, dan mentransformasi sistem kelistrikan serta otomasi melalui ragam Panel Listrik &amp; Kontrol Custom berkualitas tinggi sesuai spesifikasi teknis dan standar keselamatan.
              </motion.p>

              <motion.div
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.22, ease: EASE_INDUSTRIAL }}
                className="mt-8 flex flex-wrap items-center gap-4 sm:gap-5"
              >
                <button
                  id="hero-start-sizing-btn"
                  type="button"
                  onClick={onStartSizing}
                  className="inline-flex cursor-pointer items-center justify-center gap-2.5 whitespace-nowrap rounded-full bg-mint-400 px-6 py-3 text-sm font-bold text-ink-900 shadow-lg transition hover:-translate-y-0.5 hover:bg-mint-500 active:translate-y-0 active:scale-[0.99] sm:text-base"
                >
                  <span>Start Sizing Panel</span>
                  <span aria-hidden="true">→</span>
                </button>

                <a
                  href="#sub-menu-panel"
                  className="inline-flex items-center gap-2 whitespace-nowrap rounded-full border border-white/25 bg-ink-900/40 px-5 py-3 text-sm font-semibold text-white backdrop-blur-xs transition hover:border-mint-400/60 hover:text-mint-300"
                >
                  <span>Lihat Katalog &amp; Fitur</span>
                </a>
              </motion.div>
            </div>

            {/* Bottom Row: Subtle Scroll Anchor Left + Architectural Work Preview Card Right */}
            <div className="mt-12 flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-end">
              <a
                href="#sub-menu-panel"
                className="inline-flex items-center gap-2.5 font-mono text-xs text-slate-300 transition hover:text-mint-300"
              >
                <span className="inline-block h-5 w-px bg-white/40" aria-hidden="true" />
                <span>Scroll untuk spesifikasi</span>
              </a>

              <a
                href="#tentang-panel"
                className="group flex items-center gap-3.5 rounded-2xl border border-white/20 bg-ink-900/70 p-2.5 pr-4 backdrop-blur-md transition hover:border-mint-400/60 hover:bg-ink-900/85"
              >
                <img
                  src={HERO_PANEL_IMAGE}
                  alt="Detail perakitan panel kontrol CV. Famili"
                  referrerPolicy="no-referrer"
                  className="h-14 w-16 shrink-0 rounded-xl object-cover object-center"
                />
                <div className="min-w-0">
                  <span className="block font-mono text-[10px] font-bold tracking-wider text-mint-400 uppercase">
                    STANDAR PERAKITAN
                  </span>
                  <span className="block truncate font-display text-sm font-semibold text-white">
                    Custom Panel &amp; Uji QC Ketat
                  </span>
                  <span className="block text-xs text-slate-300">
                    Falentra Engineering Center →
                  </span>
                </div>
              </a>
            </div>
          </div>
        </section>

        {/* 2. CAPABILITIES & STANDARDS STRIP (Clean White Band Below Hero) */}
        <section aria-label="Standar Teknis Utama" className="border-b border-steel-200 bg-white">
          <div className="mx-auto grid max-w-6xl grid-cols-2 items-center gap-x-4 gap-y-4 px-4 py-5 text-center sm:grid-cols-3 sm:px-6 md:grid-cols-5 lg:px-8">
            <div className="text-xs font-semibold tracking-tight text-ink-600 sm:text-sm">Standard &amp; Custom</div>
            <div className="font-mono text-xs font-semibold text-ink-900 tabular-nums sm:text-sm">0.37 – 250 kW</div>
            <div className="font-mono text-xs font-semibold text-ink-600 tabular-nums sm:text-sm">380V / 220V · 50Hz</div>
            <div className="text-xs font-semibold tracking-tight text-ink-900 sm:text-sm">100% QC Tested</div>
            <div className="col-span-2 flex justify-center sm:col-span-2 md:col-span-1">
              <a
                href="https://falentra.com"
                target="_blank"
                rel="noopener noreferrer"
                className="group inline-flex flex-col items-center rounded-xl px-3 py-1 transition hover:bg-emerald-50/80"
              >
                <span className="text-[11px] leading-tight font-medium tracking-wide text-ink-500">
                  member of
                </span>
                <span className="font-display inline-flex items-center gap-1 text-base font-bold tracking-tight text-emerald-700 transition group-hover:text-ink-900 sm:text-[17px]">
                  <span>Falentra Group</span>
                  <span aria-hidden="true" className="text-xs transition-transform group-hover:translate-x-0.5">↗</span>
                </span>
              </a>
            </div>
          </div>
        </section>

        {/* 3. SUB-MENU SHOWCASE: KATALOG PANEL · RINCIAN FITUR · TABEL SPESIFIKASI */}
        <section
          id="sub-menu-panel"
          aria-labelledby="submenu-heading"
          className="scroll-mt-20 bg-white py-14 sm:py-20"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            {/* Asymmetric Split Header (Veridian Featured Solutions Style) */}
            <motion.div
              variants={fadeUpVariants}
              initial="hidden"
              whileInView="visible"
              viewport={SCROLL_VIEWPORT}
              className="mb-8 grid grid-cols-1 items-end gap-5 lg:grid-cols-12"
            >
              <div className="lg:col-span-6">
                <span className="font-mono text-xs font-bold tracking-widest text-emerald-700 uppercase">
                  PRODUK &amp; SPESIFIKASI
                </span>
                <h2
                  id="submenu-heading"
                  className="font-display mt-2 text-3xl font-semibold tracking-[-0.03em] text-ink-900 text-balance sm:text-4xl"
                >
                  Teknologi Panel Presisi. Performa Andal.
                </h2>
              </div>

              <div className="lg:col-span-6 lg:pl-6">
                <p className="text-sm leading-relaxed text-ink-600 sm:text-base">
                  Ragam Panel Listrik &amp; Kontrol produksi CV. Famili &amp; Falentra Group—mulai dari starter motor tunggal hingga sistem multi-pompa, otomasi logika, dan distribusi daya.
                </p>
              </div>
            </motion.div>

            {/* Full-Width 3-Tab Sub-Menu Selector (Clean Alignment, Zero Awkward Wrapping) */}
            <div
              role="tablist"
              aria-label="Sub menu informasi panel"
              className="mb-10 grid grid-cols-1 gap-2 rounded-2xl border border-steel-200 bg-steel-50 p-1.5 sm:grid-cols-3"
            >
              {SUB_MENU_TABS.map((tab) => {
                const isActive = activeSubMenu === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    id={`submenu-tab-${tab.id}`}
                    aria-selected={isActive}
                    aria-controls={`submenu-panel-${tab.id}`}
                    onClick={() => onChangeSubMenu(tab.id)}
                    className={`relative flex cursor-pointer items-center justify-between gap-3 rounded-xl px-4 py-3 text-left transition ${
                      isActive
                        ? 'text-ink-900'
                        : 'text-ink-600 hover:bg-white/75 hover:text-ink-900'
                    }`}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="landing-submenu-active-bg"
                        transition={{ duration: 0.22, ease: EASE_INDUSTRIAL }}
                        className="absolute inset-0 rounded-xl border border-emerald-300 bg-white shadow-xs"
                        aria-hidden="true"
                      />
                    )}
                    <span className="relative z-10 flex min-w-0 items-center gap-3">
                      <span
                        className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg font-mono text-xs font-bold ${
                          isActive
                            ? 'bg-mint-400 text-ink-900'
                            : 'bg-emerald-50 text-emerald-700'
                        }`}
                      >
                        {tab.code}
                      </span>
                      <span className="min-w-0">
                        <span className="font-display block truncate text-sm font-semibold tracking-tight">
                          {tab.label}
                        </span>
                        <span className="font-mono block truncate text-[11px] font-medium text-ink-500">
                          {tab.meta}
                        </span>
                      </span>
                    </span>
                    <span
                      aria-hidden="true"
                      className={`relative z-10 shrink-0 text-xs font-semibold transition ${
                        isActive ? 'text-emerald-700' : 'text-ink-400'
                      }`}
                    >
                      →
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Sub-Menu Tab Content */}
            <AnimatePresence mode="wait">
              {activeSubMenu === 'katalog' && (
                <motion.div
                  key="katalog"
                  id="submenu-panel-katalog"
                  role="tabpanel"
                  aria-labelledby="submenu-tab-katalog"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.22, ease: EASE_INDUSTRIAL }}
                >
                  <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
                    {PANEL_CATALOG.map((item, idx) => (
                      <article
                        key={item.code}
                        className={`group flex flex-col justify-between rounded-2xl border bg-white p-6 transition hover:-translate-y-0.5 hover:shadow-md ${
                          item.featured
                            ? 'border-emerald-300 ring-1 ring-emerald-200/80'
                            : 'border-steel-200 hover:border-emerald-300'
                        } ${idx === 6 ? 'sm:col-span-2 lg:col-span-2' : ''}`}
                      >
                        <div>
                          <div className="mb-4 flex items-center justify-between gap-2">
                            <span
                              className={`flex h-10 w-10 items-center justify-center rounded-xl font-mono text-xs font-bold transition ${
                                item.featured
                                  ? 'bg-mint-400 text-ink-900'
                                  : 'border border-emerald-100 bg-emerald-50 text-emerald-700 group-hover:bg-ink-900 group-hover:text-mint-400'
                              }`}
                            >
                              {item.code}
                            </span>
                            {item.featured && (
                              <span className="font-mono text-[11px] font-semibold text-emerald-700">
                                Paling Populer
                              </span>
                            )}
                          </div>
                          <h3 className="font-display text-base font-semibold tracking-tight text-ink-900">
                            {item.title}
                          </h3>
                          <p className="mt-2 text-sm leading-relaxed text-ink-600">{item.desc}</p>
                        </div>

                        <div className="mt-5 flex items-center justify-between gap-2 border-t border-steel-100 pt-4">
                          <span className="font-mono text-[11px] font-medium text-ink-500">{item.meta}</span>
                          <button
                            type="button"
                            onClick={onStartSizing}
                            className="cursor-pointer whitespace-nowrap text-xs font-semibold text-emerald-700 transition hover:text-ink-900"
                          >
                            Sizing →
                          </button>
                        </div>
                      </article>
                    ))}
                  </div>
                </motion.div>
              )}

              {activeSubMenu === 'fitur' && (
                <motion.div
                  key="fitur"
                  id="submenu-panel-fitur"
                  role="tabpanel"
                  aria-labelledby="submenu-tab-fitur"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.22, ease: EASE_INDUSTRIAL }}
                >
                  <div className="mb-5 flex flex-wrap items-center justify-between gap-2 text-xs text-ink-500">
                    <span>Spesifikasi proteksi kelistrikan, kontrol otomatis, dan konstruksi panel.</span>
                    <span className="font-mono font-semibold text-emerald-700">8 Poin Proteksi &amp; Fitur</span>
                  </div>

                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    {FEATURE_POINTS.map((point) => (
                      <div
                        key={point.code}
                        className="rounded-2xl border border-steel-200 bg-white p-6 transition hover:border-emerald-300 hover:shadow-xs"
                      >
                        <div className="flex items-start gap-3.5">
                          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-emerald-200 bg-emerald-50 font-mono text-xs font-bold text-emerald-700">
                            {point.code}
                          </span>
                          <div>
                            <h3 className="font-display text-base font-semibold tracking-tight text-ink-900">
                              {point.title}
                            </h3>
                            <p className="mt-2 text-sm leading-relaxed text-ink-600">{point.desc}</p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </motion.div>
              )}

              {activeSubMenu === 'spesifikasi' && (
                <motion.div
                  key="spesifikasi"
                  id="submenu-panel-spesifikasi"
                  role="tabpanel"
                  aria-labelledby="submenu-tab-spesifikasi"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.22, ease: EASE_INDUSTRIAL }}
                >
                  <div className="mb-4 flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
                    <div>
                      <h3 className="font-display text-xl font-semibold tracking-tight text-ink-900">
                        Tabel Spesifikasi Kapasitas &amp; Komponen Utama
                      </h3>
                      <p className="mt-1 text-xs text-ink-500">
                        Referensi rating teknis · Standard Rating 50Hz
                      </p>
                    </div>
                  </div>

                  <div className="overflow-x-auto rounded-2xl border border-steel-200 bg-white">
                    <table className="w-full min-w-[640px] border-collapse text-left text-sm">
                      <thead>
                        <tr className="bg-ink-900 text-xs font-semibold tracking-wider text-white uppercase">
                          <th className="px-5 py-3.5">Panel Type</th>
                          <th className="px-5 py-3.5">Kapasitas Daya Motor (kW)</th>
                          <th className="px-5 py-3.5">Voltage &amp; Frequency</th>
                          <th className="px-5 py-3.5">Components &amp; Protection</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-steel-200 text-ink-800">
                        <tr className="transition hover:bg-emerald-50/45">
                          <td className="px-5 py-3.5 font-semibold text-ink-900">Direct On-Line (DOL)</td>
                          <td className="px-5 py-3.5 font-mono text-xs font-semibold text-emerald-700 tabular-nums">
                            0.37–15
                          </td>
                          <td className="px-5 py-3.5 font-mono text-xs tabular-nums">380V / 220V, 3-Phase, 50Hz</td>
                          <td className="px-5 py-3.5 text-xs text-ink-600">
                            MCCB, Contactor, Thermal Overload, Pilot Lamp, etc
                          </td>
                        </tr>
                        <tr className="transition hover:bg-emerald-50/45">
                          <td className="px-5 py-3.5 font-semibold text-ink-900">Star-Delta</td>
                          <td className="px-5 py-3.5 font-mono text-xs font-semibold text-emerald-700 tabular-nums">
                            7.5–37
                          </td>
                          <td className="px-5 py-3.5 font-mono text-xs tabular-nums">380V, 3-Phase, 50Hz</td>
                          <td className="px-5 py-3.5 text-xs text-ink-600">
                            MCCB, Contactor (Main, Star, Delta), Timer, Thermal Overload, etc
                          </td>
                        </tr>
                        <tr className="transition hover:bg-emerald-50/45">
                          <td className="px-5 py-3.5 font-semibold text-ink-900">Variable Speed Drive</td>
                          <td className="px-5 py-3.5 font-mono text-xs font-semibold text-emerald-700 tabular-nums">
                            0,75–250
                          </td>
                          <td className="px-5 py-3.5 font-mono text-xs tabular-nums">380V, 3-Phase, 50Hz</td>
                          <td className="px-5 py-3.5 text-xs text-ink-600">MCCB, VFD Unit, Cooling Fan, etc</td>
                        </tr>
                        <tr className="transition hover:bg-emerald-50/45">
                          <td className="px-5 py-3.5 font-semibold text-ink-900">Booster</td>
                          <td className="px-5 py-3.5 font-mono text-xs font-semibold text-emerald-700 tabular-nums">
                            Up to 5 pumps
                          </td>
                          <td className="px-5 py-3.5 font-mono text-xs tabular-nums">380V / 220V, 3-Phase, 50Hz</td>
                          <td className="px-5 py-3.5 text-xs text-ink-600">
                            Controller PLC/Relay, Pressure Switch/Transmitter, etc
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </section>

        {/* 4. DARK ATMOSPHERIC QUALITY CONTROL & IMPACT BANNER (Matching Veridian "OUR IMPACT" Banner) */}
        <section id="tentang-panel" aria-labelledby="qc-banner-heading" className="scroll-mt-20 bg-white py-6 sm:py-8">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <motion.div
              variants={fadeUpVariants}
              initial="hidden"
              whileInView="visible"
              viewport={SCROLL_VIEWPORT}
              className="relative isolate overflow-hidden rounded-[28px] bg-ink-900 px-6 py-10 text-white shadow-lg sm:px-10 sm:py-12"
            >
              <img
                src={HERO_PANEL_IMAGE}
                alt=""
                aria-hidden="true"
                referrerPolicy="no-referrer"
                className="absolute inset-0 -z-20 h-full w-full object-cover object-center opacity-25"
              />
              <div className="impact-photo-scrim absolute inset-0 -z-10" aria-hidden="true" />

              <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
                <div className="lg:col-span-5">
                  <span className="font-mono text-xs font-bold tracking-widest text-mint-400 uppercase">
                    QUALITY CONTROL &amp; STANDAR
                  </span>
                  <h2
                    id="qc-banner-heading"
                    className="font-display mt-2 text-2xl font-semibold tracking-[-0.025em] text-white text-balance sm:text-3xl"
                  >
                    Keandalan Teruji untuk Setiap Instalasi
                  </h2>
                  <p className="mt-3 text-sm leading-relaxed text-slate-300">
                    Setiap rakitan panel melewati uji fungsi dan Quality Control ketat oleh tim engineering CV. Famili &amp; Falentra Group untuk menjamin <em className="text-mint-300 not-italic">high uptime</em>, efisiensi energi, dan kemudahan maintenance.
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-6 sm:grid-cols-4 lg:col-span-7 lg:pl-4">
                  <div className="border-t border-white/15 pt-4 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-5">
                    <span className="font-display block text-2xl font-semibold tracking-tight text-mint-400 tabular-nums sm:text-3xl">
                      0.37–250
                    </span>
                    <span className="mt-1 block text-xs font-medium text-slate-300">Kapasitas Daya (kW)</span>
                  </div>

                  <div className="border-t border-white/15 pt-4 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-5">
                    <span className="font-display block text-2xl font-semibold tracking-tight text-mint-400 tabular-nums sm:text-3xl">
                      Up to 5P
                    </span>
                    <span className="mt-1 block text-xs font-medium text-slate-300">Sistem Multi-Booster</span>
                  </div>

                  <div className="border-t border-white/15 pt-4 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-5">
                    <span className="font-display block text-2xl font-semibold tracking-tight text-mint-400 tabular-nums sm:text-3xl">
                      380V / 220V
                    </span>
                    <span className="mt-1 block text-xs font-medium text-slate-300">Standar Rating 50Hz</span>
                  </div>

                  <div className="border-t border-white/15 pt-4 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-5">
                    <span className="font-display block text-2xl font-semibold tracking-tight text-mint-400 tabular-nums sm:text-3xl">
                      100% QC
                    </span>
                    <span className="mt-1 block text-xs font-medium text-slate-300">Uji Proteksi &amp; Wiring</span>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </section>

        {/* 5. APPLICATION SECTORS (Matching Veridian Clean Bottom Section + Soft Corner Glow) */}
        <section
          id="sektor-aplikasi"
          aria-labelledby="sectors-spec-heading"
          className="bottom-corner-glow scroll-mt-20 py-16 sm:py-20"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <motion.div
              variants={fadeUpVariants}
              initial="hidden"
              whileInView="visible"
              viewport={SCROLL_VIEWPORT}
              className="mx-auto max-w-3xl text-center"
            >
              <span className="font-mono text-xs font-bold tracking-widest text-emerald-700 uppercase">
                SEKTOR APLIKASI
              </span>
              <h2
                id="sectors-spec-heading"
                className="font-display mt-2 text-2xl font-semibold tracking-[-0.03em] text-ink-900 text-balance sm:text-3xl md:text-4xl"
              >
                Solusi Standard &amp; Custom untuk Segala Sektor Industri, Building, dan Utility
              </h2>
            </motion.div>

            <div className="mt-12 grid grid-cols-2 gap-5 sm:gap-6 lg:grid-cols-4">
              {/* 1. Pumps */}
              <motion.div
                variants={cardFadeVariants}
                custom={0}
                initial="hidden"
                whileInView="visible"
                viewport={SCROLL_VIEWPORT}
                className="group flex flex-col items-center rounded-2xl border border-steel-200/90 bg-white/95 p-6 text-center transition hover:-translate-y-1 hover:border-emerald-300 hover:shadow-md sm:p-7"
              >
                <div className="flex h-24 w-24 items-center justify-center rounded-3xl border border-emerald-200/80 bg-gradient-to-br from-emerald-50 to-mint-300/45 text-emerald-700 shadow-xs transition duration-300 group-hover:scale-105 group-hover:border-ink-900 group-hover:from-ink-900 group-hover:to-ink-800 group-hover:text-mint-400 sm:h-28 sm:w-28">
                  <svg className="h-14 w-14 sm:h-16 sm:w-16" viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <circle cx="21" cy="26" r="12" fill="currentColor" fillOpacity="0.1" />
                    <circle cx="21" cy="26" r="5" />
                    <path d="M21 14v-4h16v8H29" />
                    <path d="M5 22h4v8H5z" />
                    <path d="M13 38h16M11 41h20" />
                    <path d="M21 21v-3M26 26h3M16 26h-3" />
                  </svg>
                </div>
                <span className="font-display mt-5 text-lg font-semibold tracking-tight text-ink-900">Pumps</span>
                <span className="mt-1 text-xs text-ink-500">Transfer, Booster &amp; Dewatering</span>
              </motion.div>

              {/* 2. Fan */}
              <motion.div
                variants={cardFadeVariants}
                custom={1}
                initial="hidden"
                whileInView="visible"
                viewport={SCROLL_VIEWPORT}
                className="group flex flex-col items-center rounded-2xl border border-steel-200/90 bg-white/95 p-6 text-center transition hover:-translate-y-1 hover:border-emerald-300 hover:shadow-md sm:p-7"
              >
                <div className="flex h-24 w-24 items-center justify-center rounded-3xl border border-emerald-200/80 bg-gradient-to-br from-emerald-50 to-mint-300/45 text-emerald-700 shadow-xs transition duration-300 group-hover:scale-105 group-hover:border-ink-900 group-hover:from-ink-900 group-hover:to-ink-800 group-hover:text-mint-400 sm:h-28 sm:w-28">
                  <svg className="h-14 w-14 sm:h-16 sm:w-16" viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <circle cx="24" cy="24" r="17" fill="currentColor" fillOpacity="0.08" />
                    <circle cx="24" cy="24" r="13" strokeDasharray="3 3" strokeWidth="1.6" />
                    <circle cx="24" cy="24" r="3.5" fill="currentColor" />
                    <path d="M24 20.5C21 15 24 10 27.5 11.5C30 12.6 28.5 18 26.5 21" fill="currentColor" fillOpacity="0.16" />
                    <path d="M27.5 24C33 21 38 24 36.5 27.5C35.4 30 30 28.5 27 26.5" fill="currentColor" fillOpacity="0.16" />
                    <path d="M24 27.5C27 33 24 38 20.5 36.5C18 35.4 19.5 30 21.5 27" fill="currentColor" fillOpacity="0.16" />
                    <path d="M20.5 24C15 27 10 24 11.5 20.5C12.6 18 18 19.5 21 21.5" fill="currentColor" fillOpacity="0.16" />
                  </svg>
                </div>
                <span className="font-display mt-5 text-lg font-semibold tracking-tight text-ink-900">Fan</span>
                <span className="mt-1 text-xs text-ink-500">HVAC, Exhaust &amp; Ventilation</span>
              </motion.div>

              {/* 3. Chiller */}
              <motion.div
                variants={cardFadeVariants}
                custom={2}
                initial="hidden"
                whileInView="visible"
                viewport={SCROLL_VIEWPORT}
                className="group flex flex-col items-center rounded-2xl border border-steel-200/90 bg-white/95 p-6 text-center transition hover:-translate-y-1 hover:border-emerald-300 hover:shadow-md sm:p-7"
              >
                <div className="flex h-24 w-24 items-center justify-center rounded-3xl border border-emerald-200/80 bg-gradient-to-br from-emerald-50 to-mint-300/45 text-emerald-700 shadow-xs transition duration-300 group-hover:scale-105 group-hover:border-ink-900 group-hover:from-ink-900 group-hover:to-ink-800 group-hover:text-mint-400 sm:h-28 sm:w-28">
                  <svg className="h-14 w-14 sm:h-16 sm:w-16" viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <rect x="8" y="8" width="32" height="32" rx="4" fill="currentColor" fillOpacity="0.08" />
                    <path d="M24 14v20M14 24h20" />
                    <path d="M17 17l14 14M31 17L17 31" />
                    <path d="M21 15l3 3 3-3M21 33l3-3 3 3M15 21l3 3-3 3M33 21l-3 3 3 3" />
                  </svg>
                </div>
                <span className="font-display mt-5 text-lg font-semibold tracking-tight text-ink-900">Chiller</span>
                <span className="mt-1 text-xs text-ink-500">Building &amp; Process Cooling</span>
              </motion.div>

              {/* 4. Blower */}
              <motion.div
                variants={cardFadeVariants}
                custom={3}
                initial="hidden"
                whileInView="visible"
                viewport={SCROLL_VIEWPORT}
                className="group flex flex-col items-center rounded-2xl border border-steel-200/90 bg-white/95 p-6 text-center transition hover:-translate-y-1 hover:border-emerald-300 hover:shadow-md sm:p-7"
              >
                <div className="flex h-24 w-24 items-center justify-center rounded-3xl border border-emerald-200/80 bg-gradient-to-br from-emerald-50 to-mint-300/45 text-emerald-700 shadow-xs transition duration-300 group-hover:scale-105 group-hover:border-ink-900 group-hover:from-ink-900 group-hover:to-ink-800 group-hover:text-mint-400 sm:h-28 sm:w-28">
                  <svg className="h-14 w-14 sm:h-16 sm:w-16" viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M20 12a13 13 0 1 0 13 13v-13H20z" fill="currentColor" fillOpacity="0.1" />
                    <path d="M33 12h8v9h-8" />
                    <circle cx="20" cy="25" r="5.5" />
                    <path d="M20 19.5v-3M25.5 25h3M14.5 25h-3M20 30.5v3" />
                    <path d="M35 16.5h9M37 20h7" strokeWidth="1.8" />
                  </svg>
                </div>
                <span className="font-display mt-5 text-lg font-semibold tracking-tight text-ink-900">Blower</span>
                <span className="mt-1 text-xs text-ink-500">Aeration &amp; Air Supply Systems</span>
              </motion.div>

              {/* 5. Conveyor */}
              <motion.div
                variants={cardFadeVariants}
                custom={4}
                initial="hidden"
                whileInView="visible"
                viewport={SCROLL_VIEWPORT}
                className="group flex flex-col items-center rounded-2xl border border-steel-200/90 bg-white/95 p-6 text-center transition hover:-translate-y-1 hover:border-emerald-300 hover:shadow-md sm:p-7"
              >
                <div className="flex h-24 w-24 items-center justify-center rounded-3xl border border-emerald-200/80 bg-gradient-to-br from-emerald-50 to-mint-300/45 text-emerald-700 shadow-xs transition duration-300 group-hover:scale-105 group-hover:border-ink-900 group-hover:from-ink-900 group-hover:to-ink-800 group-hover:text-mint-400 sm:h-28 sm:w-28">
                  <svg className="h-14 w-14 sm:h-16 sm:w-16" viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <rect x="6" y="27" width="36" height="9" rx="4.5" fill="currentColor" fillOpacity="0.1" />
                    <circle cx="11.5" cy="31.5" r="2" fill="currentColor" />
                    <circle cx="24" cy="31.5" r="2" fill="currentColor" />
                    <circle cx="36.5" cy="31.5" r="2" fill="currentColor" />
                    <rect x="11" y="16" width="10" height="11" rx="1.5" fill="currentColor" fillOpacity="0.14" />
                    <rect x="26" y="19" width="9" height="8" rx="1.5" fill="currentColor" fillOpacity="0.14" />
                    <path d="M13 36v5M35 36v5" />
                    <path d="M16 11h14m0 0-3-3m3 3-3 3" strokeWidth="1.9" />
                  </svg>
                </div>
                <span className="font-display mt-5 text-lg font-semibold tracking-tight text-ink-900">Conveyor</span>
                <span className="mt-1 text-xs text-ink-500">Material Handling &amp; Production</span>
              </motion.div>

              {/* 6. Mixer */}
              <motion.div
                variants={cardFadeVariants}
                custom={5}
                initial="hidden"
                whileInView="visible"
                viewport={SCROLL_VIEWPORT}
                className="group flex flex-col items-center rounded-2xl border border-steel-200/90 bg-white/95 p-6 text-center transition hover:-translate-y-1 hover:border-emerald-300 hover:shadow-md sm:p-7"
              >
                <div className="flex h-24 w-24 items-center justify-center rounded-3xl border border-emerald-200/80 bg-gradient-to-br from-emerald-50 to-mint-300/45 text-emerald-700 shadow-xs transition duration-300 group-hover:scale-105 group-hover:border-ink-900 group-hover:from-ink-900 group-hover:to-ink-800 group-hover:text-mint-400 sm:h-28 sm:w-28">
                  <svg className="h-14 w-14 sm:h-16 sm:w-16" viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <rect x="19" y="6" width="10" height="7" rx="1.5" fill="currentColor" fillOpacity="0.16" />
                    <path d="M12 16h24v16l-7 8H19l-7-8V16z" fill="currentColor" fillOpacity="0.08" />
                    <path d="M24 13v20" />
                    <path d="M17 25l7-2 7 2M18 32l6-2 6 2" />
                    <path d="M15 20c3 1.5 6-1.5 9 0s6 1.5 9 0" strokeWidth="1.6" />
                  </svg>
                </div>
                <span className="font-display mt-5 text-lg font-semibold tracking-tight text-ink-900">Mixer</span>
                <span className="mt-1 text-xs text-ink-500">Agitator &amp; Blending Tanks</span>
              </motion.div>

              {/* 7. Cooling Tower */}
              <motion.div
                variants={cardFadeVariants}
                custom={6}
                initial="hidden"
                whileInView="visible"
                viewport={SCROLL_VIEWPORT}
                className="group flex flex-col items-center rounded-2xl border border-steel-200/90 bg-white/95 p-6 text-center transition hover:-translate-y-1 hover:border-emerald-300 hover:shadow-md sm:p-7"
              >
                <div className="flex h-24 w-24 items-center justify-center rounded-3xl border border-emerald-200/80 bg-gradient-to-br from-emerald-50 to-mint-300/45 text-emerald-700 shadow-xs transition duration-300 group-hover:scale-105 group-hover:border-ink-900 group-hover:from-ink-900 group-hover:to-ink-800 group-hover:text-mint-400 sm:h-28 sm:w-28">
                  <svg className="h-14 w-14 sm:h-16 sm:w-16" viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M15 16h18c-1.5 7-1 15 3 24H12c4-9 4.5-17 3-24z" fill="currentColor" fillOpacity="0.1" />
                    <path d="M9 40h30M15 31h18M15.5 24h17" strokeWidth="1.8" />
                    <path d="M19 12c0-2.5 2-3.5 2-6M24 12c0-2.5 2-3.5 2-6M29 12c0-2.5 2-3.5 2-6" />
                  </svg>
                </div>
                <span className="font-display mt-5 text-lg font-semibold tracking-tight text-ink-900">
                  Cooling Tower
                </span>
                <span className="mt-1 text-xs text-ink-500">Heat Rejection &amp; Utility</span>
              </motion.div>

              {/* 8. Crushers */}
              <motion.div
                variants={cardFadeVariants}
                custom={7}
                initial="hidden"
                whileInView="visible"
                viewport={SCROLL_VIEWPORT}
                className="group flex flex-col items-center rounded-2xl border border-steel-200/90 bg-white/95 p-6 text-center transition hover:-translate-y-1 hover:border-emerald-300 hover:shadow-md sm:p-7"
              >
                <div className="flex h-24 w-24 items-center justify-center rounded-3xl border border-emerald-200/80 bg-gradient-to-br from-emerald-50 to-mint-100/60 text-emerald-700 shadow-xs transition duration-300 group-hover:scale-105 group-hover:border-ink-900 group-hover:from-ink-900 group-hover:to-ink-800 group-hover:text-mint-400 sm:h-28 sm:w-28">
                  <svg className="h-14 w-14 sm:h-16 sm:w-16" viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M9 12h30l-5 15H14L9 12z" fill="currentColor" fillOpacity="0.1" />
                    <path d="M16 14l4 11M32 14l-4 11" />
                    <circle cx="24" cy="18" r="2.5" fill="currentColor" />
                    <path d="M18 33l3-3 3 3-3 3-3-3zM27 35l3-3 3 3-3 3-3-3z" fill="currentColor" fillOpacity="0.2" />
                    <path d="M11 40h26" />
                  </svg>
                </div>
                <span className="font-display mt-5 text-lg font-semibold tracking-tight text-ink-900">Crushers</span>
                <span className="mt-1 text-xs text-ink-500">Heavy-Duty Mining &amp; Aggregate</span>
              </motion.div>
            </div>
          </div>
        </section>

        {/* 6. QUIET FOOTER */}
        <footer className="border-t border-steel-200 bg-white">
          <div className="mx-auto flex max-w-6xl flex-col justify-between gap-6 px-4 py-8 sm:flex-row sm:items-center sm:px-6 lg:px-8">
            <div>
              <p className="font-display text-base font-semibold tracking-tight text-ink-900">
                Falentra Service &amp; Engineering Center · CV. Famili
              </p>
              <p className="mt-1 text-xs text-ink-500">
                Safe &amp; Reliable · Efficient Power Control · Easy to Maintain · © 2026
              </p>
            </div>

            <button
              type="button"
              onClick={onStartSizing}
              className="inline-flex w-fit cursor-pointer items-center gap-2 whitespace-nowrap rounded-full bg-mint-400 px-5 py-2.5 text-xs font-bold text-ink-900 shadow-xs transition hover:bg-mint-500"
            >
              <span>Start Sizing Panel</span>
              <span aria-hidden="true">→</span>
            </button>
          </div>
        </footer>
      </div>
    </MotionConfig>
  );
}
