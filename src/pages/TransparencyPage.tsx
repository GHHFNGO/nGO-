import { FileText, MapPin, ShieldCheck } from 'lucide-react';
import { InnerPageBanner, PageShell } from '../components/PageShell';
import { GHHF_INFO, PHOTOS, TRANSPARENCY_SECTIONS } from '../lib/siteData';

export function TransparencyPage() {
  return (
    <PageShell currentPage="transparency">
      <InnerPageBanner
        title="Transparency & Reports"
        breadcrumb="Transparency"
        imageUrl={PHOTOS.vriddhashram}
        subtitle="Open registration details, compliance disclosures, and upcoming annual & financial documentation."
      />

      <section className="py-16 bg-white">
        <div className="ghhf-container space-y-14">
          {/* Registration Certificate Panel */}
          <div className="bg-[#ecfdf3] border border-[#16a34a]/30 rounded-[4px] p-8 md:p-10 grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
            <div className="md:col-span-8">
              <div className="inline-flex items-center gap-2 text-[13px] font-semibold uppercase tracking-[0.04em] text-[#15803d] mb-3">
                <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                Registration Details
              </div>
              <h2 className="text-[28px] md:text-[36px] font-bold text-black leading-[1.15] mb-4">
                {GHHF_INFO.name} ({GHHF_INFO.shortName})
              </h2>
              <div className="space-y-2.5 text-[14px] text-[#374151]">
                <p>
                  <strong className="text-black">Licence No.:</strong>{' '}
                  <span className="font-bold text-[#15803d] tabular-nums">{GHHF_INFO.licenceNo}</span>
                </p>
                <p className="flex items-start gap-2">
                  <MapPin className="w-4 h-4 text-[#16a34a] shrink-0 mt-1" aria-hidden="true" />
                  <span>
                    <strong className="text-black">Registered Address:</strong>{' '}
                    {GHHF_INFO.registeredAddress}
                  </span>
                </p>
              </div>
            </div>
            <div className="md:col-span-4 bg-white border border-[#dfe6ee] rounded-[4px] p-6 text-center">
              <div className="text-[11px] uppercase tracking-[0.08em] text-[#949494] mb-1">
                Official Licence No.
              </div>
              <div className="text-[36px] font-extrabold text-[#16a34a] tabular-nums leading-none">
                {GHHF_INFO.licenceNo}
              </div>
              <div className="text-[12px] text-[#666666] mt-2">{GHHF_INFO.tagline}</div>
            </div>
          </div>

          {/* Document Tables Grouped by Type */}
          <div className="space-y-12">
            {TRANSPARENCY_SECTIONS.map((section) => (
              <div key={section.title}>
                <div className="mb-5">
                  <h3 className="text-[24px] font-bold text-black">{section.title}</h3>
                  <p className="text-[14px] text-[#949494] mt-1">{section.description}</p>
                </div>
                <div className="overflow-x-auto border border-[#dfe6ee] rounded-[4px]">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-[#f3f5f7] border-b border-[#dfe6ee] text-[12px] uppercase tracking-[0.04em] text-[#555555]">
                        <th className="py-3.5 px-5 font-semibold">Document</th>
                        <th className="py-3.5 px-5 font-semibold">Category / Period</th>
                        <th className="py-3.5 px-5 font-semibold text-right">Availability</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#dfe6ee] text-[14px]">
                      {section.items.map((docItem) => (
                        <tr key={docItem.label} className="hover:bg-[#f3f5f7]/60 transition-colors">
                          <td className="py-4 px-5 font-medium text-black">
                            <span className="inline-flex items-center gap-2.5">
                              <FileText className="w-4 h-4 text-[#16a34a] shrink-0" aria-hidden="true" />
                              {docItem.label}
                            </span>
                          </td>
                          <td className="py-4 px-5 text-[#666666]">{docItem.period}</td>
                          <td className="py-4 px-5 text-right font-medium text-[#949494]">
                            {docItem.status}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </PageShell>
  );
}
