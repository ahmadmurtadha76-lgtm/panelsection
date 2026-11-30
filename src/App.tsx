import { useEffect, useState } from 'react';
import { LandingPage, type LandingSubMenuTab } from './components/LandingPage';
import { initPanelCalculator } from './legacyCalculator';

function isCalculatorLocation(): boolean {
  const params = new URLSearchParams(window.location.search);
  if (params.get('appParams') === 'harga') return true;
  const h = window.location.hash;
  return h === '#harga' || h === '#admin' || h === '#panduan';
}

export default function App() {
  const [showCalculator, setShowCalculator] = useState<boolean>(isCalculatorLocation);
  const [activeSubMenu, setActiveSubMenu] = useState<LandingSubMenuTab>('katalog');
  const [isScrolled, setIsScrolled] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.scrollY > 32 : false,
  );

  useEffect(() => {
    return initPanelCalculator();
  }, []);

  useEffect(() => {
    const onScroll = () => {
      setIsScrolled(window.scrollY > 32);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const onHash = () => {
      const h = window.location.hash;
      if (h === '#harga' || h === '#admin' || h === '#panduan') {
        setShowCalculator(true);
      }
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const openCalculator = () => {
    setShowCalculator(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const backToLanding = () => {
    setShowCalculator(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const jumpToSubMenu = (tab: LandingSubMenuTab) => {
    setActiveSubMenu(tab);
    const el = document.getElementById('sub-menu-panel');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const isOverlayTop = !showCalculator && !isScrolled;

  return (
    <div className="min-h-screen bg-white text-ink-900 antialiased selection:bg-emerald-600 selection:text-white">
      {/* TOP NAVIGATION BAR */}
      <header
        className={
          showCalculator
            ? 'sticky top-0 z-40 border-b border-steel-200/80 bg-white/95 backdrop-blur-md'
            : isOverlayTop
              ? 'fixed top-0 right-0 left-0 z-40 border-b border-transparent bg-transparent transition-all duration-300'
              : 'fixed top-0 right-0 left-0 z-40 border-b border-slate-300/85 bg-slate-200/92 shadow-xs backdrop-blur-md transition-all duration-300'
        }
      >
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3.5 sm:gap-4 sm:px-6 lg:gap-8 lg:px-8">
          {/* Zone 1: Brand Emblem + Single-line Wordmark */}
          <a
            href="#top"
            id="nav-brand-btn"
            onClick={(e) => {
              if (showCalculator) {
                e.preventDefault();
                backToLanding();
              }
            }}
            className="group flex shrink-0 items-center gap-2.5 whitespace-nowrap focus:outline-none"
          >
            <div className="flex h-8 w-10 shrink-0 items-center justify-center transition-transform group-hover:scale-105">
              <svg
                className="h-7 w-9"
                viewBox="0 0 120 96"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                aria-label="Logo CV. Famili"
              >
                <defs>
                  <clipPath id="famili-dome-clip">
                    <path d="M16 86 C 6 66, 12 12, 60 10 C 108 12, 114 66, 104 86 Z" />
                  </clipPath>
                </defs>

                <g clipPath="url(#famili-dome-clip)">
                  <rect x="0" y="0" width="120" height="96" fill="#FFFFFF" />
                  <rect x="0" y="0" width="60" height="48" fill="#0D1F2D" />
                  <rect x="60" y="48" width="60" height="48" fill="#0D1F2D" />
                  <line x1="60" y1="8" x2="60" y2="88" stroke="#0D1F2D" strokeWidth="2.5" />
                  <line x1="8" y1="48" x2="112" y2="48" stroke="#0D1F2D" strokeWidth="2.5" />
                </g>

                <path
                  d="M16 86 C 6 66, 12 12, 60 10 C 108 12, 114 66, 104 86 Z"
                  stroke={isOverlayTop ? '#FFFFFF' : '#0D1F2D'}
                  strokeWidth="3"
                  strokeLinejoin="round"
                />

                <path
                  d="M49 32 H88 L83 44 H62 L58 55 H74 L70 66 H54 L47 86 H32 L49 32 Z"
                  fill="#FFFFFF"
                  stroke="#0D1F2D"
                  strokeWidth="3"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
            <span
              className={`font-display whitespace-nowrap text-sm font-semibold tracking-tight transition-colors sm:text-base ${
                isOverlayTop ? 'text-white' : 'text-ink-900'
              }`}
            >
              <span className="hidden lg:inline">Electrical Panel · </span>CV. Famili
            </span>
          </a>

          {/* Zone 2: Horizontal Navigation Links (Landing View) */}
          {!showCalculator && (
            <nav
              id="landing-nav-links"
              aria-label="Navigasi Utama"
              className="hidden items-center gap-3.5 md:flex lg:gap-6"
            >
              <a
                href="#tentang-panel"
                className={`shrink-0 whitespace-nowrap text-[11px] font-medium transition lg:text-xs ${
                  isOverlayTop
                    ? 'text-white/85 hover:text-mint-300'
                    : 'text-ink-800 hover:text-emerald-700'
                }`}
              >
                Tentang &amp; QC
              </a>
              <button
                type="button"
                onClick={() => jumpToSubMenu('katalog')}
                className={`shrink-0 cursor-pointer whitespace-nowrap text-[11px] transition lg:text-xs ${
                  activeSubMenu === 'katalog'
                    ? isOverlayTop
                      ? 'font-semibold text-mint-400 underline decoration-mint-400 decoration-2 underline-offset-6'
                      : 'font-semibold text-emerald-700 underline decoration-2 underline-offset-6'
                    : isOverlayTop
                      ? 'font-medium text-white/85 hover:text-mint-300'
                      : 'font-medium text-ink-800 hover:text-emerald-700'
                }`}
              >
                Katalog Panel
              </button>
              <button
                type="button"
                onClick={() => jumpToSubMenu('fitur')}
                className={`shrink-0 cursor-pointer whitespace-nowrap text-[11px] transition lg:text-xs ${
                  activeSubMenu === 'fitur'
                    ? isOverlayTop
                      ? 'font-semibold text-mint-400 underline decoration-mint-400 decoration-2 underline-offset-6'
                      : 'font-semibold text-emerald-700 underline decoration-2 underline-offset-6'
                    : isOverlayTop
                      ? 'font-medium text-white/85 hover:text-mint-300'
                      : 'font-medium text-ink-800 hover:text-emerald-700'
                }`}
              >
                Rincian Fitur
              </button>
              <button
                type="button"
                onClick={() => jumpToSubMenu('spesifikasi')}
                className={`shrink-0 cursor-pointer whitespace-nowrap text-[11px] transition lg:text-xs ${
                  activeSubMenu === 'spesifikasi'
                    ? isOverlayTop
                      ? 'font-semibold text-mint-400 underline decoration-mint-400 decoration-2 underline-offset-6'
                      : 'font-semibold text-emerald-700 underline decoration-2 underline-offset-6'
                    : isOverlayTop
                      ? 'font-medium text-white/85 hover:text-mint-300'
                      : 'font-medium text-ink-800 hover:text-emerald-700'
                }`}
              >
                Tabel Spesifikasi
              </button>
              <a
                href="#sektor-aplikasi"
                className={`shrink-0 whitespace-nowrap text-[11px] font-medium transition lg:text-xs ${
                  isOverlayTop
                    ? 'text-white/85 hover:text-mint-300'
                    : 'text-ink-800 hover:text-emerald-700'
                }`}
              >
                Sektor Aplikasi
              </a>
            </nav>
          )}

          {/* Zone 3: Single Primary Action */}
          <div className="flex shrink-0 items-center gap-2">
            {showCalculator ? (
              <button
                id="nav-back-landing-btn"
                type="button"
                onClick={backToLanding}
                className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full border border-steel-200 bg-white px-4 py-2 text-xs font-semibold text-ink-900 shadow-2xs transition hover:border-emerald-300 hover:bg-emerald-50"
              >
                <span>← Kembali ke Beranda</span>
              </button>
            ) : (
              <button
                id="nav-open-sizing-btn"
                type="button"
                onClick={openCalculator}
                className={`inline-flex shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-2 text-[11px] font-bold shadow-2xs transition active:scale-[0.99] lg:gap-2 lg:px-5 lg:text-xs ${
                  isOverlayTop
                    ? 'border border-white/80 bg-white/95 text-ink-900 hover:border-mint-400 hover:bg-mint-400'
                    : 'border border-slate-300 bg-white text-ink-900 hover:border-emerald-400 hover:bg-emerald-50'
                }`}
              >
                <span>Start Sizing Panel</span>
                <span aria-hidden="true">→</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* VIEW 1: LANDING PAGE */}
      {!showCalculator && (
        <LandingPage
          onStartSizing={openCalculator}
          activeSubMenu={activeSubMenu}
          onChangeSubMenu={setActiveSubMenu}
        />
      )}

      {/* VIEW 2: EXISTING PANEL SIZING CALCULATOR (kept mounted to preserve BOM & session/cart state) */}
      <div className={showCalculator ? 'calc-shell' : 'hidden'}>
        <main id="m"></main>
      </div>
    </div>
  );
}
