import { useEffect, useState } from 'react';
import { ChevronDown, Menu, Phone, X } from 'lucide-react';
import { useSite } from '../context/SiteContext';
import { GHHF_INFO } from '../lib/siteData';
import { GhhfLogo } from './BrandMark';

export interface SiteHeaderProps {
  currentPage: string;
  transparentOnTop?: boolean;
}

const PAGES_DROPDOWN = [
  { label: 'Transparency', href: '/transparency.html', key: 'transparency' },
  { label: 'Volunteer', href: '/volunteer.html', key: 'volunteer' },
  { label: 'Donor Dashboard', href: '/donor-dashboard.html', key: 'donor-dashboard' },
];

export function SiteHeader({ currentPage, transparentOnTop = false }: SiteHeaderProps) {
  const { logoDataUrl } = useSite();
  const [scrolled, setScrolled] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [mobilePagesOpen, setMobilePagesOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setDropdownOpen(false);
        setDrawerOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const isStickyStyle = !transparentOnTop || scrolled;
  const isPagesActive = ['transparency', 'volunteer', 'donor-dashboard'].includes(currentPage);

  const navLinkClass = (active: boolean) =>
    `uppercase text-[13px] font-medium tracking-[0.02em] whitespace-nowrap shrink-0 transition-colors ${
      active ? 'text-[#16a34a]' : 'text-white hover:text-[#16a34a]'
    }`;

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-200 ${
        isStickyStyle
          ? 'bg-[rgba(0,0,0,0.85)] backdrop-blur-sm h-[90px] py-0 shadow-sm'
          : 'bg-gradient-to-b from-black/65 to-transparent min-h-[120px] pt-[24px] pb-3'
      }`}
    >
      <div className="ghhf-container h-full flex items-center justify-between gap-4">
        {/* Left: Full uncropped circular logo + GHHF / full name + tagline */}
        <a
          href="/index.html"
          className="flex items-center gap-3 shrink-0 focus-visible:outline-2 focus-visible:outline-[#16a34a] rounded-[4px]"
        >
          <GhhfLogo logoDataUrl={logoDataUrl} size={isStickyStyle ? 48 : 56} />
          <div className="flex flex-col leading-tight">
            <span className="text-white font-bold uppercase text-[14px] lg:text-[15px] tracking-[-0.02em] whitespace-nowrap">
              {GHHF_INFO.shortName}{' '}
              <span className="hidden xl:inline font-semibold text-white/95">
                / {GHHF_INFO.name}
              </span>
            </span>
            <span className="text-white/80 text-[11px] font-normal whitespace-nowrap mt-0.5">
              {GHHF_INFO.tagline}
            </span>
            <span className="hidden lg:inline-flex items-center gap-1 text-[#22c55e] text-[11px] font-medium tabular-nums mt-0.5 whitespace-nowrap">
              <Phone className="w-3 h-3" aria-hidden="true" />
              {GHHF_INFO.primaryPhone}
            </span>
          </div>
        </a>

        {/* Desktop Nav (>= 900px) */}
        <nav
          aria-label="Primary Navigation"
          className="hidden min-[900px]:flex items-center gap-5 lg:gap-6 shrink-0"
        >
          <a href="/index.html" className={navLinkClass(currentPage === 'home')}>
            Home
          </a>
          <a href="/about.html" className={navLinkClass(currentPage === 'about')}>
            About Hope
          </a>
          <a href="/gallery.html" className={navLinkClass(currentPage === 'gallery')}>
            Gallery
          </a>

          {/* PAGES Dropdown */}
          <div
            className="relative"
            onMouseEnter={() => setDropdownOpen(true)}
            onMouseLeave={() => setDropdownOpen(false)}
          >
            <button
              type="button"
              aria-expanded={dropdownOpen}
              aria-haspopup="menu"
              onClick={() => setDropdownOpen((v) => !v)}
              className={`${navLinkClass(isPagesActive)} inline-flex items-center gap-1 cursor-pointer py-2`}
            >
              Pages
              <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
            {dropdownOpen && (
              <div
                role="menu"
                className="absolute top-full left-0 pt-1 min-w-[200px] z-50"
              >
                <div className="bg-[rgba(0,0,0,0.92)] border border-white/10 rounded-[4px] py-2 shadow-xl">
                  {PAGES_DROPDOWN.map((item) => (
                    <a
                      key={item.key}
                      role="menuitem"
                      href={item.href}
                      className={`block px-4 py-2 text-[13px] font-medium whitespace-nowrap transition-colors ${
                        currentPage === item.key
                          ? 'text-[#16a34a] bg-white/5'
                          : 'text-white hover:text-[#16a34a] hover:bg-white/5'
                      }`}
                    >
                      {item.label}
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>

          <a href="/blog.html" className={navLinkClass(currentPage === 'blog')}>
            Blog
          </a>
          <a href="/causes.html" className={navLinkClass(currentPage === 'causes')}>
            Causes
          </a>
          <a href="/contact.html" className={navLinkClass(currentPage === 'contact')}>
            Contact
          </a>

          <a
            href="/donate.html"
            className="bg-[#16a34a] text-white uppercase text-[13px] font-bold tracking-[0.02em] px-[20px] py-[8px] rounded-[4px] hover:bg-black transition-colors whitespace-nowrap shrink-0"
          >
            Donate
          </a>
        </nav>

        {/* Mobile Hamburger (< 900px) */}
        <div className="flex min-[900px]:hidden items-center gap-2 shrink-0">
          <a
            href="/donate.html"
            className="bg-[#16a34a] text-white uppercase text-[12px] font-bold px-3.5 py-2 rounded-[4px] hover:bg-black transition-colors whitespace-nowrap"
          >
            Donate
          </a>
          <button
            type="button"
            aria-label={drawerOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={drawerOpen}
            onClick={() => setDrawerOpen((v) => !v)}
            className="w-10 h-10 inline-flex items-center justify-center rounded-[4px] text-white border border-white/25 hover:bg-white/10 transition-colors cursor-pointer"
          >
            {drawerOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {drawerOpen && (
        <div className="min-[900px]:hidden bg-[rgba(0,0,0,0.96)] border-t border-white/10 shadow-xl max-h-[82vh] overflow-y-auto">
          <nav aria-label="Mobile Navigation" className="ghhf-container py-5 flex flex-col gap-1">
            <a
              href="/index.html"
              className={`py-2.5 px-2 text-[13px] font-medium uppercase ${
                currentPage === 'home' ? 'text-[#16a34a]' : 'text-white'
              }`}
            >
              Home
            </a>
            <a
              href="/about.html"
              className={`py-2.5 px-2 text-[13px] font-medium uppercase ${
                currentPage === 'about' ? 'text-[#16a34a]' : 'text-white'
              }`}
            >
              About Hope
            </a>
            <a
              href="/gallery.html"
              className={`py-2.5 px-2 text-[13px] font-medium uppercase ${
                currentPage === 'gallery' ? 'text-[#16a34a]' : 'text-white'
              }`}
            >
              Gallery
            </a>

            <div>
              <button
                type="button"
                aria-expanded={mobilePagesOpen}
                onClick={() => setMobilePagesOpen((v) => !v)}
                className={`w-full flex items-center justify-between py-2.5 px-2 text-[13px] font-medium uppercase cursor-pointer ${
                  isPagesActive ? 'text-[#16a34a]' : 'text-white'
                }`}
              >
                Pages
                <ChevronDown
                  className={`w-4 h-4 transition-transform ${mobilePagesOpen ? 'rotate-180' : ''}`}
                />
              </button>
              {mobilePagesOpen && (
                <div className="pl-5 pb-2 flex flex-col gap-1">
                  {PAGES_DROPDOWN.map((item) => (
                    <a
                      key={item.key}
                      href={item.href}
                      className={`py-2 text-[13px] ${
                        currentPage === item.key ? 'text-[#16a34a]' : 'text-white/80'
                      }`}
                    >
                      {item.label}
                    </a>
                  ))}
                </div>
              )}
            </div>

            <a
              href="/blog.html"
              className={`py-2.5 px-2 text-[13px] font-medium uppercase ${
                currentPage === 'blog' ? 'text-[#16a34a]' : 'text-white'
              }`}
            >
              Blog
            </a>
            <a
              href="/causes.html"
              className={`py-2.5 px-2 text-[13px] font-medium uppercase ${
                currentPage === 'causes' ? 'text-[#16a34a]' : 'text-white'
              }`}
            >
              Causes
            </a>
            <a
              href="/contact.html"
              className={`py-2.5 px-2 text-[13px] font-medium uppercase ${
                currentPage === 'contact' ? 'text-[#16a34a]' : 'text-white'
              }`}
            >
              Contact
            </a>
            <div className="pt-3 mt-2 border-t border-white/15 px-2 flex items-center justify-between text-[12px] text-[#22c55e] tabular-nums">
              <a href={`tel:${GHHF_INFO.primaryPhone}`} className="inline-flex items-center gap-1.5">
                <Phone className="w-3.5 h-3.5" aria-hidden="true" />
                {GHHF_INFO.primaryPhone}
              </a>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
