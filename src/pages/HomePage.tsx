import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  HeartPulse,
  Play,
  Users,
  Utensils,
  X,
} from 'lucide-react';
import { PageShell, VolunteerBanner } from '../components/PageShell';
import { UpiQrDisplay } from '../components/BrandMark';
import { useSite } from '../context/SiteContext';
import { GHHF_INFO, PHOTOS, formatINR } from '../lib/siteData';

const HERO_SLIDES: { image: string; alt: string; fitClass?: string }[] = [
  {
    image: PHOTOS.heroEducation,
    alt: 'Smiling Indian schoolchildren studying together with open notebooks in sunlight',
  },
  {
    image: '/assets/aistudio/unnamed_add58fad.jpg',
    alt: 'Glorious Human Help Foundation official circular logo',
    fitClass: 'object-contain object-center md:object-right bg-white p-10 md:p-20',
  },
  {
    image: PHOTOS.heroHealthcare,
    alt: 'Doctor conducting a warm community health awareness camp for senior citizens',
  },
];

function CounterValue({ raw }: { raw: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [display, setDisplay] = useState(raw);
  const trimmed = raw.trim();
  const numericTarget = /^\d[\d,]*$/.test(trimmed)
    ? parseInt(trimmed.replace(/,/g, ''), 10)
    : null;

  useEffect(() => {
    if (numericTarget === null) {
      setDisplay(trimmed || '[ADD NUMBER]');
      return;
    }

    let started = false;
    const node = ref.current;
    if (!node) return;

    const runAnimation = () => {
      if (started) return;
      started = true;
      const startTime = performance.now();
      const duration = 1000;
      const step = (now: number) => {
        const progress = Math.min((now - startTime) / duration, 1);
        const eased = 1 - Math.pow(1 - progress, 3);
        const val = Math.round(eased * numericTarget);
        setDisplay(val.toLocaleString('en-IN'));
        if (progress < 1) {
          requestAnimationFrame(step);
        }
      };
      requestAnimationFrame(step);
    };

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          runAnimation();
          observer.disconnect();
        }
      },
      { threshold: 0.25 }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [numericTarget, trimmed]);

  return (
    <div
      ref={ref}
      className={`font-bold text-[#22c55e] leading-none tabular-nums ${
        numericTarget === null ? 'text-[26px] md:text-[32px] py-3' : 'text-[44px] md:text-[64px]'
      }`}
    >
      {display}
    </div>
  );
}

export function HomePage() {
  const { settings, upiQrDataUrl, news } = useSite();
  const [slideIdx, setSlideIdx] = useState(0);
  const [selectedAmount, setSelectedAmount] = useState<number>(1000);
  const [customAmount, setCustomAmount] = useState<string>('');
  const [videoOpen, setVideoOpen] = useState(false);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 6000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!videoOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setVideoOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [videoOpen]);

  const effectiveAmount =
    customAmount.trim() && Number(customAmount) > 0 ? Math.round(Number(customAmount)) : selectedAmount;

  const tickerItems = news.length > 0 ? [...news, ...news] : [];

  const storyPillars = [
    {
      title: 'Education Support',
      desc: 'Learning resources and a planned free computer lab for children who cannot afford fees.',
      icon: BookOpen,
    },
    {
      title: 'Healthcare Support',
      desc: 'Medical support guidance and community health awareness camps.',
      icon: HeartPulse,
    },
    {
      title: 'Food & Nutrition',
      desc: 'Nutritious food assistance and emergency relief support for families in need.',
      icon: Utensils,
    },
    {
      title: 'Community Development',
      desc: 'Social welfare programs, awareness outreach, and youth skill development.',
      icon: Users,
    },
  ];

  const featuredCards = [
    {
      title: 'Vriddhashram (Old-Age Home)',
      meta: 'Sultanpur near Ayodhya · Starting 2027',
      desc: 'A home of love, respect and dignified support for senior citizens in Sultanpur district near Ayodhya, starting in 2027.',
      image: PHOTOS.vriddhashram,
      href: '/causes.html#vriddhashram',
    },
    {
      title: 'Skill Development Centre & Computer Lab',
      meta: 'Sultanpur near Ayodhya · Starting 2027',
      desc: 'Free computer lab and practical skill training for children and youth who cannot afford fees, launching in 2027.',
      image: PHOTOS.computerLab,
      href: '/causes.html#education',
    },
    {
      title: 'Success Stories & Community Impact',
      meta: 'Gallery & Updates · Ongoing',
      desc: 'Real glimpses showing how GHHF works alongside families, volunteers, and local communities to create lasting positive change.',
      image: PHOTOS.heroCommunity,
      href: '/gallery.html',
    },
  ];

  const counters = [
    { label: 'Lives Touched', value: settings.livesTouched },
    { label: 'Families Supported', value: settings.familiesSupported },
    { label: 'Volunteers Connected', value: settings.volunteersConnected },
    { label: 'Social Initiatives', value: settings.socialInitiatives },
  ];

  return (
    <PageShell currentPage="home" transparentHeader>
      {/* SECTION 1: Hero Slider (850px) */}
      <section
        aria-label="Hero showcase"
        className="relative h-[680px] md:h-[850px] bg-black overflow-hidden flex items-center"
      >
        {HERO_SLIDES.map((slide, i) => (
          <img
            key={slide.image}
            src={slide.image}
            alt={slide.alt}
            referrerPolicy="no-referrer"
            className={`absolute inset-0 w-full h-full ${
              slide.fitClass || 'object-cover object-center'
            } transition-opacity duration-700 ${
              i === slideIdx ? 'opacity-100' : 'opacity-0 pointer-events-none'
            }`}
          />
        ))}
        <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/45 to-black/25" />

        <div className="ghhf-container relative z-10 pt-20">
          <div className="max-w-4xl">
            <h1 className="text-white font-bold text-[46px] sm:text-[72px] lg:text-[108px] xl:text-[120px] leading-[1.05] tracking-[-2px]">
              Serving Humanity,
              <br />
              Spreading Hope
            </h1>
            <p className="text-white/90 uppercase text-[12px] sm:text-[14px] md:text-[15px] font-medium tracking-[0.08em] mt-6 max-w-2xl leading-[24px]">
              Together, we can create opportunities, support communities and bring meaningful change.
            </p>
            <div className="flex flex-wrap items-center gap-[30px] mt-10">
              <a href="/volunteer.html" className="btn-default">
                Become A Volunteer
              </a>
              <a href="/donate.html" className="btn-success">
                Donate Now
              </a>
            </div>
          </div>
        </div>

        {/* Edge Arrows */}
        <button
          type="button"
          aria-label="Previous slide"
          onClick={() => setSlideIdx((prev) => (prev - 1 + HERO_SLIDES.length) % HERO_SLIDES.length)}
          className="hidden sm:flex absolute left-4 md:left-8 top-1/2 -translate-y-1/2 z-20 w-12 h-12 rounded-full bg-black/35 hover:bg-[#16a34a] text-white items-center justify-center transition-colors cursor-pointer"
        >
          <ChevronLeft className="w-6 h-6" />
        </button>
        <button
          type="button"
          aria-label="Next slide"
          onClick={() => setSlideIdx((prev) => (prev + 1) % HERO_SLIDES.length)}
          className="hidden sm:flex absolute right-4 md:right-8 top-1/2 -translate-y-1/2 z-20 w-12 h-12 rounded-full bg-black/35 hover:bg-[#16a34a] text-white items-center justify-center transition-colors cursor-pointer"
        >
          <ChevronRight className="w-6 h-6" />
        </button>

        {/* Three Indicator Dots */}
        <div className="absolute bottom-8 left-1/2 -translate-x-1/2 z-20 flex items-center gap-3">
          {HERO_SLIDES.map((_, i) => (
            <button
              key={i}
              type="button"
              aria-label={`Go to slide ${i + 1}`}
              aria-current={i === slideIdx ? 'true' : undefined}
              onClick={() => setSlideIdx(i)}
              className={`h-3 rounded-full transition-all cursor-pointer ${
                i === slideIdx ? 'w-8 bg-[#16a34a]' : 'w-3 bg-white/55 hover:bg-white'
              }`}
            />
          ))}
        </div>
      </section>

      {/* SECTION 2: Latest News Ticker */}
      <section
        aria-label="Latest news and updates"
        className="bg-white py-[40px] border-b border-[#f3f5f7] overflow-hidden"
      >
        <div className="ghhf-container">
          <div className="flex flex-col md:flex-row md:items-center gap-4">
            <a
              href="/gallery.html"
              className="shrink-0 text-[13px] font-bold uppercase tracking-[0.04em] text-[#16a34a] pr-4 md:border-r border-[#dfe6ee] whitespace-nowrap hover:text-[#15803d]"
            >
              Latest Updates
            </a>
            <div className="ghhf-ticker-wrapper flex-1 overflow-hidden">
              <div className="ghhf-ticker-track gap-12 items-center">
                {tickerItems.map((item, idx) => (
                  <a
                    key={`${item.id}-${idx}`}
                    href="/gallery.html"
                    className="inline-flex items-center gap-3 text-[14px] text-black hover:text-[#16a34a] transition-colors whitespace-nowrap shrink-0"
                  >
                    <span className="text-[12px] font-medium text-[#15803d]">{item.date}</span>
                    <span aria-hidden="true" className="text-[#dfe6ee]">·</span>
                    <span>{item.title}</span>
                  </a>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 3: Story About What We Do */}
      <section className="bg-[#f3f5f7] pt-[85px] pb-[115px]">
        <div className="ghhf-container">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            {/* Left Half */}
            <div className="lg:col-span-5">
              <h2 className="text-[36px] md:text-[56px] lg:text-[64px] font-bold leading-[1.08] tracking-[-1.5px] text-black">
                Story About
                <br />
                <span className="text-[#16a34a]">What We Do</span>
              </h2>
              <p className="text-[16px] leading-[28px] text-[#666666] mt-6 mb-9">
                To create a society where every individual gets access to basic opportunities, dignity and support.
              </p>
              <a href="/about.html" className="btn-primary">
                Know More
              </a>
            </div>

            {/* Right Half: 2x2 Grid with 80px White Circular Icons */}
            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-10 lg:pl-8">
              {storyPillars.map(({ title, desc, icon: Icon }) => (
                <div key={title} className="group flex flex-col items-start">
                  <div className="w-[80px] h-[80px] rounded-full bg-white shadow-[0_8px_24px_rgba(0,0,0,0.06)] flex items-center justify-center mb-5 transition-transform duration-200 group-hover:scale-[1.08]">
                    <Icon className="w-8 h-8 text-[#16a34a]" strokeWidth={1.75} aria-hidden="true" />
                  </div>
                  <h3 className="text-[20px] font-bold text-black group-hover:text-[#16a34a] transition-colors mb-2">
                    {title}
                  </h3>
                  <p className="text-[14px] leading-[24px] text-[#949494]">{desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 4: Donation Split */}
      <section className="bg-white pt-[120px] pb-[100px]">
        <div className="ghhf-container">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            {/* Left: Charity Photo + Large UPI QR Card */}
            <div className="space-y-6">
              <div className="overflow-hidden rounded-[4px] bg-[#f3f5f7]">
                <img
                  src={PHOTOS.heroCommunity}
                  alt="GHHF community support and ration assistance drive"
                  referrerPolicy="no-referrer"
                  className="w-full h-[260px] object-cover"
                />
              </div>
              <div className="bg-[#f3f5f7] border border-[#dfe6ee] rounded-[4px] p-6 sm:p-8 flex flex-col sm:flex-row items-center gap-6">
                <UpiQrDisplay upiQrDataUrl={upiQrDataUrl} sizeClass="w-40 h-40" />
                <div className="text-center sm:text-left">
                  <div className="text-[12px] font-semibold uppercase tracking-[0.04em] text-[#15803d] mb-1">
                    Official UPI ID
                  </div>
                  <div className="text-[18px] font-bold text-black break-all tabular-nums">
                    {GHHF_INFO.bank.upiId}
                  </div>
                  <p className="text-[13px] leading-[21px] text-[#555555] mt-3">
                    {GHHF_INFO.bank.verifyNote}
                  </p>
                </div>
              </div>
            </div>

            {/* Right: Appeal & Amount Selector */}
            <div className="lg:pl-[60px]">
              <h2 className="text-[36px] md:text-[52px] lg:text-[60px] font-bold leading-[1.08] tracking-[-1.5px] text-black">
                Your Support Can{' '}
                <span className="text-[#16a34a]">Change Someone’s Life</span>
              </h2>
              <p className="text-[15px] leading-[26px] text-[#949494] mt-6 mb-8">
                Choose a contribution amount below to support education resources, healthcare awareness, nutritious meals, or our upcoming 2027 Vriddhashram and free Computer Lab in Sultanpur near Ayodhya.
              </p>

              <div className="flex flex-wrap gap-3 mb-8">
                {[500, 1000, 2500].map((amt) => {
                  const active = !customAmount.trim() && selectedAmount === amt;
                  return (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => {
                        setSelectedAmount(amt);
                        setCustomAmount('');
                      }}
                      className={`w-[100px] h-[60px] rounded-[4px] border text-[16px] font-bold tabular-nums transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#16a34a] border-[#16a34a] text-white'
                          : 'bg-white border-[#dfe6ee] text-black hover:border-[#16a34a] hover:text-[#16a34a]'
                      }`}
                    >
                      {formatINR(amt)}
                    </button>
                  );
                })}
                <div className="relative">
                  <input
                    type="number"
                    min={1}
                    max={10000000}
                    inputMode="numeric"
                    value={customAmount}
                    onChange={(e) => setCustomAmount(e.target.value)}
                    placeholder="More (₹)"
                    aria-label="Custom donation amount in rupees"
                    className={`w-[130px] h-[60px] px-3 rounded-[4px] border text-[15px] font-semibold tabular-nums text-black focus:outline-none focus:border-[#16a34a] ${
                      customAmount.trim() ? 'border-[#16a34a] bg-[#ecfdf3]' : 'border-[#dfe6ee] bg-white'
                    }`}
                  />
                </div>
              </div>

              <a
                href={`/donate.html?amount=${encodeURIComponent(String(effectiveAmount))}`}
                className="btn-primary"
              >
                Donate Now
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 5: Video Banner */}
      <section
        aria-label="Community video banner"
        className="relative bg-black py-[140px] md:py-[275px] overflow-hidden flex items-center justify-center"
      >
        <img
          src={PHOTOS.videoBannerJoy}
          alt="Smiling Indian children looking warmly toward the camera"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover object-left-top opacity-80"
        />
        <div className="absolute inset-0 bg-black/25" />

        <button
          type="button"
          onClick={() => setVideoOpen(true)}
          aria-label="Play GHHF community video"
          className="relative z-10 w-[120px] h-[120px] rounded-full bg-white/30 backdrop-blur-[2px] flex items-center justify-center transition-transform duration-200 hover:scale-[1.08] cursor-pointer focus-visible:outline-2 focus-visible:outline-white"
        >
          <span className="w-[100px] h-[100px] rounded-full bg-[#16a34a] hover:bg-[#15803d] flex items-center justify-center text-white shadow-xl transition-colors">
            <Play className="w-10 h-10 fill-white ml-1" aria-hidden="true" />
          </span>
        </button>
      </section>

      {/* Video Lightbox */}
      {videoOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="GHHF Video Player"
          className="fixed inset-0 z-[110] bg-black/85 flex items-center justify-center p-4"
          onClick={() => setVideoOpen(false)}
        >
          <div
            className="relative w-full max-w-4xl bg-black rounded-[4px] overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              aria-label="Close video lightbox"
              onClick={() => setVideoOpen(false)}
              className="absolute top-3 right-3 z-20 w-10 h-10 rounded-full bg-black/70 text-white hover:bg-[#16a34a] flex items-center justify-center transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            {settings.youtubeVideoId ? (
              <div className="aspect-video w-full">
                <iframe
                  className="w-full h-full"
                  src={`https://www.youtube.com/embed/${settings.youtubeVideoId}?autoplay=1`}
                  title="Glorious Human Help Foundation video"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              </div>
            ) : (
              <div className="aspect-video w-full flex flex-col items-center justify-center p-8 text-center bg-[#111111] text-white">
                <div className="w-16 h-16 rounded-full bg-[#16a34a]/20 flex items-center justify-center mb-4">
                  <Play className="w-7 h-7 text-[#22c55e]" />
                </div>
                <h3 className="text-[22px] font-bold text-white mb-2">Official Video Coming Soon</h3>
                <p className="text-[14px] text-white/75 max-w-md leading-[24px]">
                  An administrator can add the official GHHF YouTube video ID anytime from the Admin Portal settings tab to stream it directly here.
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* SECTION 6: Featured Projects & Stories */}
      <section className="bg-white pt-[95px] pb-[70px]">
        <div className="ghhf-container">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <h2 className="text-[36px] md:text-[56px] lg:text-[64px] font-bold leading-[1.08] tracking-[-1.5px] text-black">
              Featured <span className="text-[#16a34a]">Projects & Stories</span>
            </h2>
            <p className="text-[15px] text-[#949494] mt-4">
              Initiatives bringing dignity, learning, and compassionate support to communities across Delhi and Sultanpur near Ayodhya.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {featuredCards.map((card) => (
              <article
                key={card.title}
                className="group bg-white border border-[#dfe6ee] rounded-[4px] overflow-hidden flex flex-col transition-transform duration-200 hover:-translate-y-1.5 hover:shadow-[0_14px_30px_rgba(0,0,0,0.07)]"
              >
                <div className="aspect-[4/3] overflow-hidden bg-[#f3f5f7]">
                  <img
                    src={card.image}
                    alt={card.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
                  />
                </div>
                <div className="p-7 flex-1 flex flex-col">
                  <div className="text-[12px] font-medium text-[#15803d] mb-2">{card.meta}</div>
                  <h3 className="text-[22px] md:text-[24px] font-bold leading-[1.25] text-black group-hover:text-[#16a34a] transition-colors mb-3">
                    {card.title}
                  </h3>
                  <p className="text-[14px] leading-[24px] text-[#949494] flex-1 mb-6">{card.desc}</p>
                  <a
                    href={card.href}
                    className="inline-flex items-center gap-2 text-[14px] font-bold text-black hover:text-[#16a34a] transition-colors mt-auto"
                  >
                    Read More
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </a>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 7: Impact Counters */}
      <section className="relative bg-black pt-[80px] pb-[65px] overflow-hidden">
        <img
          src={PHOTOS.heroHealthcare}
          alt=""
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover object-center opacity-45"
        />
        <div className="absolute inset-0 bg-[rgba(0,0,0,0.55)]" />
        <div className="ghhf-container relative z-10">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10 text-center">
            {counters.map((counter) => (
              <div key={counter.label} className="space-y-3">
                <CounterValue raw={counter.value} />
                <div className="text-[15px] font-medium text-white/95 tracking-[0.02em]">
                  {counter.label}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 8: Volunteer Banner */}
      <VolunteerBanner />
    </PageShell>
  );
}
