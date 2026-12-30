import { ArrowRight, Compass, Eye, HeartHandshake, Leaf, ShieldCheck, Target, Users } from 'lucide-react';
import { InnerPageBanner, PageShell, VolunteerBanner } from '../components/PageShell';
import { useSite } from '../context/SiteContext';
import { GHHF_INFO, PHOTOS } from '../lib/siteData';

const CORE_VALUES = [
  {
    title: 'Compassion',
    desc: 'Approaching every child, family, and senior citizen with warmth, patience, and genuine empathy.',
    icon: HeartHandshake,
  },
  {
    title: 'Integrity',
    desc: 'Upholding honest communication, careful stewardship of funds, and open public documentation.',
    icon: ShieldCheck,
  },
  {
    title: 'Sustainability',
    desc: 'Focusing on education, skills, and community resilience that support lasting dignity.',
    icon: Leaf,
  },
  {
    title: 'Community Service',
    desc: 'Working alongside local families and volunteers to address real, everyday needs together.',
    icon: Users,
  },
];

export function AboutPage() {
  const { pageContent } = useSite();
  const custom = pageContent.about;

  return (
    <PageShell currentPage="about">
      <InnerPageBanner
        title={custom?.heading || 'About GHHF'}
        breadcrumb="About Us"
        imageUrl={PHOTOS.heroEducation}
        subtitle={custom?.subheading || `${GHHF_INFO.name} — ${GHHF_INFO.tagline}`}
      />

      {/* Foundation Story: half text, half photo */}
      <section className="py-20 bg-white">
        <div className="ghhf-container">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-stretch">
            <div className="flex flex-col justify-center">
              <div className="text-[13px] font-semibold uppercase tracking-[0.05em] text-[#16a34a] mb-3">
                Our Story
              </div>
              <h2 className="text-[36px] md:text-[48px] font-bold leading-[1.1] tracking-[-1.5px] text-black mb-6">
                Serving Humanity with <span className="text-[#16a34a]">Dignity & Care</span>
              </h2>
              <p className="text-[15px] leading-[27px] text-[#666666] mb-5">
                {custom?.body ||
                  'Glorious Human Help Foundation (GHHF) is committed to creating a society where every individual gets access to basic opportunities, dignity and support. Rooted in grassroots compassion, our efforts span education support, community healthcare awareness, food distribution, and social welfare programs.'}
              </p>
              <p className="text-[15px] leading-[27px] text-[#949494] mb-8">
                Looking ahead to 2027, GHHF is preparing two dedicated community landmarks in Sultanpur district near Ayodhya: a peaceful Vriddhashram (Old-Age Home) for senior citizens and a free Skill Development Centre & Computer Lab for children who cannot afford fees.
              </p>
              <div className="flex flex-wrap gap-4">
                <a href="/causes.html" className="btn-success">
                  Explore Our Causes
                </a>
                <a href="/contact.html" className="btn-primary">
                  Contact Office
                </a>
              </div>
            </div>
            <div className="overflow-hidden rounded-[4px] bg-[#f3f5f7] min-h-[340px]">
              <img
                src={PHOTOS.heroCommunity}
                alt="GHHF community welfare outreach"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Vision & Mission Cards Side by Side */}
      <section className="py-20 bg-[#f3f5f7]">
        <div className="ghhf-container">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="bg-white border border-[#dfe6ee] rounded-[4px] p-10">
              <div className="w-16 h-16 rounded-full bg-[#ecfdf3] flex items-center justify-center mb-6">
                <Eye className="w-7 h-7 text-[#16a34a]" aria-hidden="true" />
              </div>
              <h3 className="text-[28px] font-bold text-black mb-4">Our Vision</h3>
              <p className="text-[15px] leading-[27px] text-[#666666]">
                To create a compassionate, equitable society where every individual — child, youth, family, and senior citizen — gets access to basic opportunities, dignity, respect, and dependable community support.
              </p>
            </div>
            <div className="bg-white border border-[#dfe6ee] rounded-[4px] p-10">
              <div className="w-16 h-16 rounded-full bg-[#ecfdf3] flex items-center justify-center mb-6">
                <Target className="w-7 h-7 text-[#16a34a]" aria-hidden="true" />
              </div>
              <h3 className="text-[28px] font-bold text-black mb-4">Our Mission</h3>
              <p className="text-[15px] leading-[27px] text-[#666666]">
                To advance practical education resources, free digital skill training, healthcare awareness, nutritious food assistance, and respectful elder care through transparent stewardship and active volunteer participation.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Core Values Grid */}
      <section className="py-20 bg-white">
        <div className="ghhf-container">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <h2 className="text-[36px] md:text-[48px] font-bold leading-[1.1] tracking-[-1.5px] text-black">
              Our Core <span className="text-[#16a34a]">Values</span>
            </h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {CORE_VALUES.map(({ title, desc, icon: Icon }) => (
              <div key={title} className="text-center group">
                <div className="w-20 h-20 rounded-full bg-white border border-[#dfe6ee] shadow-[0_8px_20px_rgba(0,0,0,0.05)] flex items-center justify-center mx-auto mb-5 transition-transform duration-200 group-hover:scale-[1.08]">
                  <Icon className="w-8 h-8 text-[#16a34a]" strokeWidth={1.75} aria-hidden="true" />
                </div>
                <h3 className="text-[20px] font-bold text-black mb-2">{title}</h3>
                <p className="text-[14px] leading-[24px] text-[#949494]">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Leadership Profiles */}
      <section className="py-20 bg-[#f3f5f7]">
        <div className="ghhf-container">
          <div className="max-w-2xl mb-12">
            <h2 className="text-[36px] md:text-[48px] font-bold leading-[1.1] tracking-[-1.5px] text-black">
              Leadership & <span className="text-[#16a34a]">Key People</span>
            </h2>
            <p className="text-[15px] text-[#949494] mt-3">
              Guiding Glorious Human Help Foundation with accountability, service, and steady purpose.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {GHHF_INFO.leadership.map((person) => (
              <div
                key={person.name}
                className="bg-white border border-[#dfe6ee] rounded-[4px] p-8 flex items-start gap-6"
              >
                <div className="w-16 h-16 rounded-full bg-[#16a34a] text-white font-bold text-[20px] flex items-center justify-center shrink-0">
                  {person.name
                    .replace('Mr. ', '')
                    .split(' ')
                    .map((w) => w[0])
                    .join('')
                    .slice(0, 2)}
                </div>
                <div>
                  <h3 className="text-[22px] font-bold text-black">{person.name}</h3>
                  <div className="text-[13px] font-medium text-[#15803d] mb-3">{person.role}</div>
                  <p className="text-[14px] leading-[24px] text-[#666666]">{person.bio}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Registration Strip */}
      <section className="py-14 bg-white border-t border-[#e4ebf0]">
        <div className="ghhf-container flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-full bg-[#ecfdf3] flex items-center justify-center shrink-0">
              <Compass className="w-6 h-6 text-[#16a34a]" aria-hidden="true" />
            </div>
            <div>
              <h3 className="text-[20px] font-bold text-black">
                Registered Foundation · Licence No.: {GHHF_INFO.licenceNo}
              </h3>
              <p className="text-[13px] text-[#949494] mt-1">
                Registered Address: {GHHF_INFO.registeredAddress}
              </p>
            </div>
          </div>
          <a href="/transparency.html" className="btn-primary shrink-0">
            View Transparency
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </a>
        </div>
      </section>

      <VolunteerBanner />
    </PageShell>
  );
}
