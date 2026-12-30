import { FormEvent, useState } from 'react';
import { CheckCircle2, Globe, Mail, MapPin, Phone } from 'lucide-react';
import { InnerPageBanner, PageShell } from '../components/PageShell';
import { useSite } from '../context/SiteContext';
import { api } from '../lib/api';
import { GHHF_INFO, PHOTOS } from '../lib/siteData';

export function ContactPage() {
  const { showToast, dbConnected, publicLoaded } = useSite();
  const [name, setName] = useState('');
  const [mobile, setMobile] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    const n = name.trim();
    const m = mobile.trim();
    const em = email.trim();
    const s = subject.trim();
    const msg = message.trim();

    if (n.length < 2 || n.length > 120) {
      setErrorMsg('Please enter your name (2–120 characters).');
      return;
    }
    if (!/^[0-9+\-\s()]{7,20}$/.test(m)) {
      setErrorMsg('Please enter a valid mobile number.');
      return;
    }
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em) || em.length > 160) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }
    if (s.length < 2 || s.length > 160) {
      setErrorMsg('Please enter a subject.');
      return;
    }
    if (msg.length < 5 || msg.length > 2000) {
      setErrorMsg('Please enter a message (at least 5 characters).');
      return;
    }

    setSubmitting(true);
    try {
      await api.submitEnquiry({
        name: n,
        mobile: m,
        email: em,
        subject: s,
        message: msg,
      });
      setSent(true);
      setName('');
      setMobile('');
      setEmail('');
      setSubject('');
      setMessage('');
      showToast('Enquiry submitted! Our team will get back to you.');
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Could not submit your enquiry right now. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PageShell currentPage="contact">
      <InnerPageBanner
        title="Contact Us"
        breadcrumb="Contact"
        imageUrl={PHOTOS.heroEducation}
        subtitle="Connect with Glorious Human Help Foundation for enquiries, support, volunteering, or visits."
      />

      <section className="py-16 bg-white">
        <div className="ghhf-container">
          {/* Contact Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-16">
            <div className="bg-[#f3f5f7] border border-[#dfe6ee] rounded-[4px] p-6">
              <Phone className="w-6 h-6 text-[#16a34a] mb-3" aria-hidden="true" />
              <h3 className="text-[17px] font-bold text-black mb-2">Phone & Landline</h3>
              <div className="text-[13.5px] text-[#555555] space-y-1 tabular-nums">
                <div>
                  <a href="tel:+919818782880" className="hover:text-[#16a34a]">
                    +91-9818782880
                  </a>
                </div>
                <div>
                  <a href="tel:7529993681" className="hover:text-[#16a34a]">
                    7529993681
                  </a>
                </div>
                <div>Landline: {GHHF_INFO.landline}</div>
              </div>
            </div>

            <div className="bg-[#f3f5f7] border border-[#dfe6ee] rounded-[4px] p-6">
              <Mail className="w-6 h-6 text-[#16a34a] mb-3" aria-hidden="true" />
              <h3 className="text-[17px] font-bold text-black mb-2">Email & Web</h3>
              <div className="text-[13px] text-[#555555] space-y-1 break-all">
                <div>
                  <a href={`mailto:${GHHF_INFO.emails[0]}`} className="hover:text-[#16a34a]">
                    {GHHF_INFO.emails[0]}
                  </a>
                </div>
                <div>
                  <a href={`mailto:${GHHF_INFO.emails[1]}`} className="hover:text-[#16a34a]">
                    {GHHF_INFO.emails[1]}
                  </a>
                </div>
                <div className="pt-1 flex items-center gap-1.5">
                  <Globe className="w-3.5 h-3.5 text-[#16a34a] shrink-0" aria-hidden="true" />
                  <a
                    href={`https://${GHHF_INFO.website}`}
                    target="_blank"
                    rel="noreferrer"
                    className="hover:text-[#16a34a]"
                  >
                    {GHHF_INFO.website}
                  </a>
                </div>
              </div>
            </div>

            <div className="bg-[#f3f5f7] border border-[#dfe6ee] rounded-[4px] p-6">
              <MapPin className="w-6 h-6 text-[#16a34a] mb-3" aria-hidden="true" />
              <h3 className="text-[17px] font-bold text-black mb-2">Head Office</h3>
              <p className="text-[13px] leading-[21px] text-[#555555]">{GHHF_INFO.headOffice}</p>
            </div>

            <div className="bg-[#f3f5f7] border border-[#dfe6ee] rounded-[4px] p-6">
              <MapPin className="w-6 h-6 text-[#16a34a] mb-3" aria-hidden="true" />
              <h3 className="text-[17px] font-bold text-black mb-2">Registered Address</h3>
              <p className="text-[13px] leading-[21px] text-[#555555]">
                {GHHF_INFO.registeredAddress}
              </p>
            </div>
          </div>

          {/* Enquiry Form */}
          <div className="max-w-3xl mx-auto">
            <div className="text-center mb-10">
              <h2 className="text-[32px] md:text-[42px] font-bold text-black leading-[1.15] tracking-[-1px]">
                Send Us an <span className="text-[#16a34a]">Enquiry</span>
              </h2>
              <p className="text-[14px] text-[#949494] mt-2">
                Messages are stored securely for our team to review and respond to inside the Admin Portal.
              </p>
            </div>

            {sent ? (
              <div className="bg-[#ecfdf3] border border-[#16a34a]/30 rounded-[4px] p-8 text-center">
                <CheckCircle2 className="w-12 h-12 text-[#16a34a] mx-auto mb-3" aria-hidden="true" />
                <h3 className="text-[22px] font-bold text-black mb-2">Message Sent!</h3>
                <p className="text-[14px] text-[#4b5563] mb-6">
                  Thank you for contacting Glorious Human Help Foundation. We have recorded your enquiry.
                </p>
                <button
                  type="button"
                  onClick={() => setSent(false)}
                  className="btn-success text-[14px] py-3 px-6"
                >
                  Send Another Message
                </button>
              </div>
            ) : (
              <form
                onSubmit={handleSubmit}
                className="bg-white border border-[#dfe6ee] rounded-[4px] p-6 sm:p-10 space-y-5"
              >
                {publicLoaded && !dbConnected && (
                  <div role="status" className="p-3.5 bg-amber-50 border border-amber-200 rounded-[4px] text-[13px] text-amber-900">
                    MySQL database is not connected in this preview environment. Form submissions will save once deployed on Hostinger with <strong>DATABASE_URL</strong> configured.
                  </div>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="c-name" className="block text-[13px] font-medium text-black mb-1.5">
                      Name *
                    </label>
                    <input
                      id="c-name"
                      type="text"
                      required
                      maxLength={120}
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Your Full Name"
                      className="w-full h-11 px-3.5 border border-[#dfe6ee] rounded-[4px] text-[14px] text-black focus:outline-none focus:border-[#16a34a]"
                    />
                  </div>
                  <div>
                    <label htmlFor="c-mobile" className="block text-[13px] font-medium text-black mb-1.5">
                      Mobile *
                    </label>
                    <input
                      id="c-mobile"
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
                    <label htmlFor="c-email" className="block text-[13px] font-medium text-black mb-1.5">
                      Email *
                    </label>
                    <input
                      id="c-email"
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
                    <label htmlFor="c-subject" className="block text-[13px] font-medium text-black mb-1.5">
                      Subject *
                    </label>
                    <input
                      id="c-subject"
                      type="text"
                      required
                      maxLength={160}
                      value={subject}
                      onChange={(e) => setSubject(e.target.value)}
                      placeholder="How can we help?"
                      className="w-full h-11 px-3.5 border border-[#dfe6ee] rounded-[4px] text-[14px] text-black focus:outline-none focus:border-[#16a34a]"
                    />
                  </div>
                </div>
                <div>
                  <label htmlFor="c-message" className="block text-[13px] font-medium text-black mb-1.5">
                    Message *
                  </label>
                  <textarea
                    id="c-message"
                    required
                    rows={5}
                    maxLength={2000}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Write your message here..."
                    className="w-full p-3.5 border border-[#dfe6ee] rounded-[4px] text-[14px] text-black focus:outline-none focus:border-[#16a34a]"
                  />
                </div>
                {errorMsg && (
                  <div role="alert" className="p-3 bg-red-50 border border-red-200 rounded-[4px] text-[13px] text-red-700">
                    {errorMsg}
                  </div>
                )}
                <button type="submit" disabled={submitting} className="btn-success">
                  {submitting ? 'Submitting...' : 'Submit Enquiry'}
                </button>
              </form>
            )}
          </div>
        </div>
      </section>

      {/* Full-Width Google Map of Palam Gol Chakkar, New Delhi - 110045 */}
      <section aria-label="Head office location map" className="w-full h-[420px] bg-[#f3f5f7]">
        <iframe
          title="Palam Gol Chakkar, New Delhi - 110045 Map"
          src="https://maps.google.com/maps?q=Palam+Gol+Chakkar+New+Delhi+110045&t=&z=15&ie=UTF8&iwloc=&output=embed"
          className="w-full h-full border-0"
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
        />
      </section>
    </PageShell>
  );
}
