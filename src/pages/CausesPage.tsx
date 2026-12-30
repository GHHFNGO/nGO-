import { Calendar, MapPin } from 'lucide-react';
import { InnerPageBanner, PageShell, VolunteerBanner } from '../components/PageShell';
import { useSite } from '../context/SiteContext';
import { PHOTOS } from '../lib/siteData';

const PURPOSE_MAP: Record<string, string> = {
  education: 'Education & Computer Lab',
  healthcare: 'Healthcare',
  food: 'Food Distribution',
  vriddhashram: 'Vriddhashram',
  community: 'Skill Development',
};

export function CausesPage() {
  const { projects, pageContent } = useSite();
  const custom = pageContent.causes;

  return (
    <PageShell currentPage="causes">
      <InnerPageBanner
        title={custom?.heading || 'Our Work & Causes'}
        breadcrumb="Causes"
        imageUrl={PHOTOS.computerLab}
        subtitle={
          custom?.subheading ||
          'Focused humanitarian initiatives in education, healthcare, food assistance, dignified elder care, and community skill development.'
        }
      />

      {/* Sticky In-Page Cause Menu */}
      <div className="sticky top-[90px] z-30 bg-white border-b border-[#dfe6ee]">
        <div className="ghhf-container py-3 flex items-center gap-2 overflow-x-auto">
          {projects.map((p) => (
            <a
              key={p.id}
              href={`#${p.slug}`}
              className="text-[13px] font-medium px-4 py-2 rounded-[4px] whitespace-nowrap shrink-0 text-black hover:bg-[#ecfdf3] hover:text-[#15803d] transition-colors"
            >
              {p.title.split('(')[0].trim()}
            </a>
          ))}
        </div>
      </div>

      {/* Alternating Large Image & Text Rows */}
      <div>
        {projects.map((project, idx) => {
          const isAlt = idx % 2 === 1;
          const donatePurpose = PURPOSE_MAP[project.slug] || 'General Fund';
          const imgSrc = project.imageUrl || PHOTOS.heroEducation;

          return (
            <section
              key={project.id}
              id={project.slug}
              className={`py-20 scroll-mt-[150px] ${isAlt ? 'bg-[#f3f5f7]' : 'bg-white'}`}
            >
              <div className="ghhf-container">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-stretch">
                  <div
                    className={`overflow-hidden rounded-[4px] bg-[#dfe6ee]/40 min-h-[320px] ${
                      isAlt ? 'lg:order-2' : 'lg:order-1'
                    }`}
                  >
                    <img
                      src={imgSrc}
                      alt={project.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div
                    className={`flex flex-col justify-center ${
                      isAlt ? 'lg:order-1 lg:pr-6' : 'lg:order-2 lg:pl-6'
                    }`}
                  >
                    <div className="flex flex-wrap items-center gap-4 text-[13px] text-[#15803d] font-medium mb-3">
                      {project.launchYear && (
                        <span className="inline-flex items-center gap-1.5">
                          <Calendar className="w-4 h-4" aria-hidden="true" />
                          {project.launchYear}
                        </span>
                      )}
                      {project.location && (
                        <span className="inline-flex items-center gap-1.5">
                          <MapPin className="w-4 h-4" aria-hidden="true" />
                          {project.location}
                        </span>
                      )}
                    </div>
                    <h2 className="text-[32px] md:text-[42px] font-bold leading-[1.15] tracking-[-1px] text-black mb-5">
                      {project.title}
                    </h2>
                    <p className="text-[16px] leading-[27px] text-[#4b5563] mb-4 font-medium">
                      {project.summary}
                    </p>
                    {project.description && (
                      <p className="text-[14px] leading-[26px] text-[#949494] mb-8">
                        {project.description}
                      </p>
                    )}
                    <div>
                      <a
                        href={`/donate.html?purpose=${encodeURIComponent(donatePurpose)}`}
                        className="btn-success"
                      >
                        Support This Cause
                      </a>
                    </div>
                  </div>
                </div>
              </div>
            </section>
          );
        })}
      </div>

      <VolunteerBanner />
    </PageShell>
  );
}
