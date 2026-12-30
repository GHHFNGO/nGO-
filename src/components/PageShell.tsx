import React from 'react';
import { SiteHeader } from './SiteHeader';
import { SiteFooter } from './SiteFooter';
import { ChatWidget } from './ChatWidget';

export function InnerPageBanner({
  title,
  breadcrumb,
  imageUrl,
  subtitle,
}: {
  title: string;
  breadcrumb: string;
  imageUrl: string;
  subtitle?: string;
}) {
  return (
    <section
      className="relative h-[320px] pt-[90px] flex items-center overflow-hidden bg-black"
      aria-label={title}
    >
      <img
        src={imageUrl}
        alt=""
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover object-center opacity-50"
      />
      <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/60 to-black/40" />
      <div className="ghhf-container relative z-10">
        <nav aria-label="Breadcrumb" className="text-[13px] text-white/80 mb-3">
          <a href="/index.html" className="hover:text-[#22c55e] transition-colors">
            Home
          </a>
          <span className="mx-2 text-white/50">/</span>
          <span className="text-[#22c55e] font-medium">{breadcrumb}</span>
        </nav>
        <h1 className="text-[36px] md:text-[52px] font-bold text-white leading-[1.1] tracking-[-1.5px]">
          {title}
        </h1>
        {subtitle && (
          <p className="text-white/85 text-[14px] md:text-[15px] mt-3 max-w-2xl leading-[24px]">
            {subtitle}
          </p>
        )}
      </div>
    </section>
  );
}

export function VolunteerBanner() {
  return (
    <section className="relative bg-[#16a34a] py-[80px] md:py-[100px] overflow-hidden text-center">
      <div className="absolute inset-0 ghhf-world-dots opacity-60 pointer-events-none" aria-hidden="true" />
      <div className="ghhf-container relative z-10">
        <h2 className="text-[36px] md:text-[64px] font-bold text-white leading-[1.1] tracking-[-1.5px]">
          Become a Volunteer
        </h2>
        <p className="text-[18px] md:text-[24px] font-normal text-white/95 mt-4 mb-9 max-w-2xl mx-auto leading-snug">
          Join us for a better life and beautiful future
        </p>
        <a href="/volunteer.html" className="btn-default">
          Join Us Now
        </a>
      </div>
    </section>
  );
}

export function PageShell({
  currentPage,
  transparentHeader = false,
  children,
}: {
  currentPage: string;
  transparentHeader?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen flex flex-col bg-white">
      <SiteHeader currentPage={currentPage} transparentOnTop={transparentHeader} />
      <main className="flex-1">{children}</main>
      <SiteFooter />
      <ChatWidget />
    </div>
  );
}
