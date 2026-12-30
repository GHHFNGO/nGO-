import { FormEvent, useState } from 'react';
import { Calendar, CheckCircle2, HeartHandshake, Sparkles, Users } from 'lucide-react';
import { InnerPageBanner, PageShell } from '../components/PageShell';
import { useSite } from '../context/SiteContext';
import { api } from '../lib/api';
import { PHOTOS, VOLUNTEER_INTERESTS, VolunteerInterest } from '../lib/siteData';

const BENEFITS = [
  {
    title: 'Real Grassroots Impact',
    desc: 'Stand directly beside communities supporting education, nutrition, health awareness, and elder dignity.',
    icon: HeartHandshake,
  },
  {
    title: 'Flexible Contribution',
    desc: 'Join weekend outreach drives, awareness sessions, fundraising efforts, or skill-mentoring programs.',
    icon: Users,
  },
  {
    title: 'Purposeful Growth',
    desc: 'Collaborate with committed citizens and shape future milestones like our 2027 Sultanpur initiatives.',
    icon: Sparkles,
  },
];

export function VolunteerPage() {
  const { news, showToast, dbConnected, publicLoaded } = useSite();
  const [name, setName] = useState('');
  const [mobile, setMobile] = useState('');
  const [email, setEmail] = useState('');
  const [city, setCity] = useState('');
  const [profession, setProfession] = useState('');
  const [interest, setInterest] = useState<VolunteerInterest>('Education');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    const nameClean = name.trim();
    const mobileClean = mobile.trim();
    const emailClean = email.trim();
    const cityClean = city.trim();
    const profClean = profession.trim();

    if (nameClean.length < 2 || nameClean.length > 120) {
      setErrorMsg('Please enter your full name (2–120 characters).');
      return;
    }
    if (!/^[0-9+\-\s()]{7,20}$/.test(mobileClean)) {
      setErrorMsg('Please enter a valid mobile number.');
      return;
    }
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(emailClean) || emailClean.length > 160) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }
    if (cityClean.length < 2 || cityClean.length > 100) {
      setErrorMsg('Please enter your city.');
      return;
    }

    setSubmitting(true);
    try {
      await api.submitVolunteer({
        name: nameClean,
        mobile: mobileClean,
        email: emailClean,
        city: cityClean,
        profession: profClean || undefined,
        interest,
      });
      setSubmitted(true);
      setName('');
      setMobile('');
      setEmail('');
      setCity('');
      setProfession('');
      showToast('Thank you! Your volunteer registration has been received.');
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Could not submit registration right now. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PageShell currentPage="volunteer">
      <InnerPageBanner
        title="Become a Volunteer"
        breadcrumb="Volunteer"
        imageUrl={PHOTOS.heroCommunity}
        subtitle="Join us for a better life and beautiful future — register directly below with no account login required."
      />

      {/* Benefits Strip */}
      <section className="py-14 bg-[#f3f5f7] border-b border-[#dfe6ee]">
        <div className="ghhf-container">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {BENEFITS.map(({ title, desc, icon: Icon }) => (
              <div key={title} className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-full bg-white shadow-sm flex items-center justify-center shrink-0">
                  <Icon className="w-6 h-6 text-[#16a34a]" aria-hidden="true" />
                </div>
                <div>
                  <h3 className="text-[18px] font-bold text-black mb-1">{title}</h3>
                  <p className="text-[13.5px] leading-[22px] text-[#666666]">{desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Registration Form + Upcoming Activities (NO login card!) */}
      <section className="py-16 bg-white">
        <div className="ghhf-container">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
            {/* Registration Form */}
            <div className="lg:col-span-7">
              <h2 className="text-[32px] md:text-[40px] font-bold leading-[1.15] tracking-[-1px] text-black mb-3">
                Volunteer <span className="text-[#16a34a]">Registration Form</span>
              </h2>
              <p className="text-[14px] text-[#949494] mb-8">
                Fill in your details below and our coordination team will reach out to connect you with upcoming activities.
              </p>

              {submitted ? (
                <div className="bg-[#ecfdf3] border border-[#16a34a]/30 rounded-[4px] p-8 text-center">
                  <CheckCircle2 className="w-12 h-12 text-[#16a34a] mx-auto mb-3" aria-hidden="true" />
                  <h3 className="text-[22px] font-bold text-black mb-2">
                    Registration Received!
                  </h3>
                  <p className="text-[14px] text-[#4b5563] mb-6 max-w-md mx-auto">
                    Thank you for stepping forward to serve with Glorious Human Help Foundation. Your details are saved for our volunteer coordinators to contact you.
                  </p>
                  <button
                    type="button"
                    onClick={() => setSubmitted(false)}
                    className="btn-success text-[14px] py-3 px-6"
                  >
                    Register Another Volunteer
                  </button>
                </div>
              ) : (
                <form
                  onSubmit={handleSubmit}
                  className="bg-white border border-[#dfe6ee] rounded-[4px] p-6 sm:p-8 space-y-5"
                >
                  {publicLoaded && !dbConnected && (
                    <div role="status" className="p-3.5 bg-amber-50 border border-amber-200 rounded-[4px] text-[13px] text-amber-900">
                      MySQL database is not connected in this preview environment. Form submissions will save once deployed on Hostinger with <strong>DATABASE_URL</strong> configured.
                    </div>
                  )}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="vol-name" className="block text-[13px] font-medium text-black mb-1.5">
                        Full Name *
                      </label>
                      <input
                        id="vol-name"
                        type="text"
                        required
                        maxLength={120}
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Your Name"
                        className="w-full h-11 px-3.5 border border-[#dfe6ee] rounded-[4px] text-[14px] text-black focus:outline-none focus:border-[#16a34a]"
                      />
                    </div>
                    <div>
                      <label htmlFor="vol-mobile" className="block text-[13px] font-medium text-black mb-1.5">
                        Mobile Number *
                      </label>
                      <input
                        id="vol-mobile"
                        type="tel"
                        required
                        maxLength={20}
                        value={mobile}
                        onChange={(e) => setMobile(e.target.value)}
                        placeholder="+91 98XXXXXXXX"
                        className="w-full h-11 px-3.5 border border-[#dfe6ee] rounded-[4px] text-[14px] text-black tabular-nums focus:outline-none focus:border-[#16a34a]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="vol-email" className="block text-[13px] font-medium text-black mb-1.5">
                        Email Address *
                      </label>
                      <input
                        id="vol-email"
                        type="email"
                        required
                        maxLength={160}
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@example.com"
                        className="w-full h-11 px-3.5 border border-[#dfe6ee] rounded-[4px] text-[14px] text-black focus:outline-none focus:border-[#16a34a]"
                      />
                    </div>
                    <div>
                      <label htmlFor="vol-city" className="block text-[13px] font-medium text-black mb-1.5">
                        City *
                      </label>
                      <input
                        id="vol-city"
                        type="text"
                        required
                        maxLength={100}
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        placeholder="e.g., New Delhi, Sultanpur"
                        className="w-full h-11 px-3.5 border border-[#dfe6ee] rounded-[4px] text-[14px] text-black focus:outline-none focus:border-[#16a34a]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="vol-profession" className="block text-[13px] font-medium text-black mb-1.5">
                        Profession
                      </label>
                      <input
                        id="vol-profession"
                        type="text"
                        maxLength={120}
                        value={profession}
                        onChange={(e) => setProfession(e.target.value)}
                        placeholder="Student, Teacher, Engineer, etc."
                        className="w-full h-11 px-3.5 border border-[#dfe6ee] rounded-[4px] text-[14px] text-black focus:outline-none focus:border-[#16a34a]"
                      />
                    </div>
                    <div>
                      <label htmlFor="vol-interest" className="block text-[13px] font-medium text-black mb-1.5">
                        Area of Interest *
                      </label>
                      <select
                        id="vol-interest"
                        value={interest}
                        onChange={(e) => setInterest(e.target.value as VolunteerInterest)}
                        className="w-full h-11 px-3.5 border border-[#dfe6ee] rounded-[4px] text-[14px] text-black bg-white focus:outline-none focus:border-[#16a34a]"
                      >
                        {VOLUNTEER_INTERESTS.map((item) => (
                          <option key={item} value={item}>
                            {item}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {errorMsg && (
                    <div role="alert" className="p-3 bg-red-50 border border-red-200 rounded-[4px] text-[13px] text-red-700">
                      {errorMsg}
                    </div>
                  )}

                  <button type="submit" disabled={submitting} className="btn-success">
                    {submitting ? 'Submitting...' : 'Submit Volunteer Registration'}
                  </button>
                </form>
              )}
            </div>

            {/* Upcoming Community Activities (public updates, no login required) */}
            <aside className="lg:col-span-5">
              <div className="bg-[#f3f5f7] border border-[#dfe6ee] rounded-[4px] p-7">
                <h3 className="text-[22px] font-bold text-black mb-2">
                  Upcoming Activities & Updates
                </h3>
                <p className="text-[13px] text-[#949494] mb-6">
                  Stay informed on community drives and planned GHHF initiatives.
                </p>
                <div className="space-y-4">
                  {news.slice(0, 4).map((item) => (
                    <div
                      key={item.id}
                      className="bg-white border border-[#dfe6ee] rounded-[4px] p-4"
                    >
                      <div className="flex items-center gap-1.5 text-[12px] font-medium text-[#15803d] mb-1">
                        <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{item.date}</span>
                      </div>
                      <div className="text-[14px] font-semibold text-black leading-snug">
                        {item.title}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </aside>
          </div>
        </div>
      </section>
    </PageShell>
  );
}
