import { Facebook, Globe, Instagram, Mail, Phone, ShieldCheck, Twitter } from 'lucide-react';
import { useSite } from '../context/SiteContext';
import { GHHF_INFO } from '../lib/siteData';
import { GhhfLogo } from './BrandMark';

export function SiteFooter() {
  const { logoDataUrl } = useSite();

  return (
    <footer className="bg-white pt-[100px] pb-[85px] border-t border-[#f3f5f7]">
      <div className="ghhf-container">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10 lg:gap-8">
          {/* Column 1: Logo & Head Office */}
          <div className="lg:col-span-1">
            <a href="/index.html" className="inline-flex items-center gap-3 mb-4">
              <GhhfLogo logoDataUrl={logoDataUrl} size={52} />
              <div className="leading-tight">
                <div className="font-bold text-black text-[15px] uppercase">GHHF</div>
                <div className="text-[11px] text-[#16a34a] font-medium">{GHHF_INFO.tagline}</div>
              </div>
            </a>
            <p className="text-[13px] leading-[22px] text-[#949494] mt-3">
              <strong className="text-black font-medium">Head Office:</strong>{' '}
              {GHHF_INFO.headOffice}
            </p>
          </div>

          {/* Column 2: About Us */}
          <div>
            <h3 className="text-[16px] font-medium uppercase tracking-[-0.5px] text-black mb-5">
              About Us
            </h3>
            <ul className="space-y-2.5 text-[14px] text-[#949494]">
              <li>
                <a href="/about.html" className="hover:text-[#16a34a] transition-colors">
                  Who We Are
                </a>
              </li>
              <li>
                <a href="/causes.html" className="hover:text-[#16a34a] transition-colors">
                  Our Work
                </a>
              </li>
              <li>
                <a href="/transparency.html" className="hover:text-[#16a34a] transition-colors">
                  Transparency
                </a>
              </li>
              <li>
                <a href="/blog.html" className="hover:text-[#16a34a] transition-colors">
                  Blog
                </a>
              </li>
            </ul>
          </div>

          {/* Column 3: Your Help */}
          <div>
            <h3 className="text-[16px] font-medium uppercase tracking-[-0.5px] text-black mb-5">
              Your Help
            </h3>
            <ul className="space-y-2.5 text-[14px] text-[#949494]">
              <li>
                <a href="/donate.html" className="hover:text-[#16a34a] transition-colors">
                  Donate Now
                </a>
              </li>
              <li>
                <a href="/volunteer.html" className="hover:text-[#16a34a] transition-colors">
                  Become a Volunteer
                </a>
              </li>
              <li>
                <a href="/donor-dashboard.html" className="hover:text-[#16a34a] transition-colors">
                  Donor Dashboard
                </a>
              </li>
              <li>
                <a href="/donate.html?purpose=Education%20%26%20Computer%20Lab" className="hover:text-[#16a34a] transition-colors">
                  Sponsor A Child
                </a>
              </li>
            </ul>
          </div>

          {/* Column 4: Our Impact */}
          <div>
            <h3 className="text-[16px] font-medium uppercase tracking-[-0.5px] text-black mb-5">
              Our Impact
            </h3>
            <ul className="space-y-2.5 text-[14px] text-[#949494]">
              <li>
                <a href="/causes.html#education" className="hover:text-[#16a34a] transition-colors">
                  Education Support
                </a>
              </li>
              <li>
                <a href="/causes.html#healthcare" className="hover:text-[#16a34a] transition-colors">
                  Healthcare
                </a>
              </li>
              <li>
                <a href="/causes.html#food" className="hover:text-[#16a34a] transition-colors">
                  Food Distribution
                </a>
              </li>
              <li>
                <a href="/causes.html#vriddhashram" className="hover:text-[#16a34a] transition-colors">
                  Vriddhashram
                </a>
              </li>
            </ul>
          </div>

          {/* Column 5: Follow Us & Contact */}
          <div>
            <h3 className="text-[16px] font-medium uppercase tracking-[-0.5px] text-black mb-5">
              Follow Us & Contact
            </h3>
            <ul className="space-y-2 text-[13px] text-[#949494] tabular-nums">
              <li className="flex items-start gap-2">
                <Phone className="w-3.5 h-3.5 text-[#16a34a] mt-1 shrink-0" aria-hidden="true" />
                <div>
                  <a href="tel:+919818782880" className="hover:text-[#16a34a] transition-colors">
                    +91-9818782880
                  </a>
                  {', '}
                  <a href="tel:7529993681" className="hover:text-[#16a34a] transition-colors">
                    7529993681
                  </a>
                  <div className="text-[12px]">Landline: {GHHF_INFO.landline}</div>
                </div>
              </li>
              <li className="flex items-start gap-2">
                <Mail className="w-3.5 h-3.5 text-[#16a34a] mt-1 shrink-0" aria-hidden="true" />
                <div className="break-all">
                  <a
                    href={`mailto:${GHHF_INFO.emails[0]}`}
                    className="hover:text-[#16a34a] transition-colors block"
                  >
                    {GHHF_INFO.emails[0]}
                  </a>
                  <a
                    href={`mailto:${GHHF_INFO.emails[1]}`}
                    className="hover:text-[#16a34a] transition-colors block"
                  >
                    {GHHF_INFO.emails[1]}
                  </a>
                </div>
              </li>
              <li className="flex items-center gap-2">
                <Globe className="w-3.5 h-3.5 text-[#16a34a] shrink-0" aria-hidden="true" />
                <a
                  href={`https://${GHHF_INFO.website}`}
                  target="_blank"
                  rel="noreferrer"
                  className="hover:text-[#16a34a] transition-colors"
                >
                  {GHHF_INFO.website}
                </a>
              </li>
            </ul>

            <div className="flex items-center gap-4 mt-5">
              <a
                href="/contact.html"
                aria-label="Facebook"
                className="text-[#d0d7dd] hover:text-[#16a34a] transition-colors"
              >
                <Facebook className="w-5 h-5" />
              </a>
              <a
                href="/contact.html"
                aria-label="X"
                className="text-[#d0d7dd] hover:text-[#16a34a] transition-colors"
              >
                <Twitter className="w-5 h-5" />
              </a>
              <a
                href="/contact.html"
                aria-label="Instagram"
                className="text-[#d0d7dd] hover:text-[#16a34a] transition-colors"
              >
                <Instagram className="w-5 h-5" />
              </a>
            </div>
          </div>
        </div>

        {/* Bottom Divider (80% width) */}
        <div className="w-4/5 mx-auto h-px bg-[#e4ebf0] mt-16 mb-8" />

        <div className="text-center text-[13px] text-[#949494] space-y-2">
          <p>
            Copyright © {GHHF_INFO.name} ({GHHF_INFO.shortName}) 2026. All Rights Reserved. |
            Licence No.: {GHHF_INFO.licenceNo}
          </p>
          <div>
            <a
              href="/admin.html"
              className="inline-flex items-center gap-1 text-[12px] text-[#949494] hover:text-[#16a34a] transition-colors"
            >
              <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
              Admin Portal
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
