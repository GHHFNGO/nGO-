import { FormEvent, useState } from 'react';
import { Download, FileSearch, ShieldAlert } from 'lucide-react';
import { doc, getDoc } from 'firebase/firestore';
import { InnerPageBanner, PageShell } from '../components/PageShell';
import { useSite } from '../context/SiteContext';
import { db } from '../lib/firebase';
import { downloadSampleCertificatePdf, downloadSampleReceiptPdf } from '../lib/pdf';
import { GHHF_INFO, PHOTOS, formatINR } from '../lib/siteData';

interface LookupResult {
  receiptNo: string;
  donorFirstName: string;
  purpose: string;
  amount: number;
  status: string;
  dateLabel: string;
}

export function DonorDashboardPage() {
  const { logoDataUrl } = useSite();
  const [receiptInput, setReceiptInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [notFound, setNotFound] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [result, setResult] = useState<LookupResult | null>(null);

  const handleLookup = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setNotFound(false);
    setResult(null);

    const code = receiptInput.trim().toUpperCase();
    if (!/^[A-Z0-9\-]{6,40}$/.test(code)) {
      setErrorMsg('Please enter a valid Receipt Number (e.g., GHHF-2026-AB12CD).');
      return;
    }

    setLoading(true);
    try {
      const snap = await getDoc(doc(db, 'receiptLookups', code));
      if (!snap.exists()) {
        setNotFound(true);
      } else {
        const d = snap.data();
        const createdDate = d.createdAt?.toDate
          ? d.createdAt.toDate().toLocaleDateString('en-IN', {
              day: '2-digit',
              month: 'short',
              year: 'numeric',
            })
          : 'Recorded';
        setResult({
          receiptNo: String(d.receiptNo || code),
          donorFirstName: String(d.donorFirstName || 'Donor'),
          purpose: String(d.purpose || 'General Fund'),
          amount: Number(d.amount || 0),
          status: String(d.status || 'pending_verification'),
          dateLabel: createdDate,
        });
      }
    } catch {
      setErrorMsg('Unable to look up receipt right now. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <PageShell currentPage="donor-dashboard">
      <InnerPageBanner
        title="Donor Receipt Lookup"
        breadcrumb="Donor Dashboard"
        imageUrl={PHOTOS.vriddhashram}
        subtitle="Check your recorded donation pledge status by Receipt Number — no sign-in or password required."
      />

      <section className="py-16 bg-white">
        <div className="ghhf-container max-w-4xl">
          {/* Privacy-Safe Lookup Card (NO login option!) */}
          <div className="bg-[#f3f5f7] border border-[#dfe6ee] rounded-[4px] p-8 md:p-10 mb-10">
            <div className="flex items-start gap-4 mb-6">
              <div className="w-12 h-12 rounded-full bg-[#16a34a] text-white flex items-center justify-center shrink-0">
                <FileSearch className="w-6 h-6" aria-hidden="true" />
              </div>
              <div>
                <h2 className="text-[24px] font-bold text-black">Look Up Your Receipt</h2>
                <p className="text-[14px] text-[#666666] mt-1">
                  Enter the exact Receipt Number shown after submitting a pledge on the Donate page. For donor privacy, email addresses and phone numbers are never displayed publicly.
                </p>
              </div>
            </div>

            <form onSubmit={handleLookup} className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                value={receiptInput}
                onChange={(e) => setReceiptInput(e.target.value)}
                placeholder="e.g., GHHF-2026-XXXXXX"
                aria-label="Receipt Number"
                maxLength={40}
                className="flex-1 h-12 px-4 bg-white border border-[#dfe6ee] rounded-[4px] text-[15px] text-black uppercase tabular-nums focus:outline-none focus:border-[#16a34a]"
              />
              <button
                type="submit"
                disabled={loading}
                className="btn-success h-12 py-0 px-8"
              >
                {loading ? 'Searching...' : 'Find Receipt'}
              </button>
            </form>

            {errorMsg && (
              <p role="alert" className="mt-4 text-[13px] text-red-600 font-medium">
                {errorMsg}
              </p>
            )}
            {notFound && (
              <p className="mt-4 text-[13.5px] text-[#555555]">
                No record was found matching that Receipt Number. Please double-check the code or contact us at{' '}
                <a href={`tel:${GHHF_INFO.primaryPhone}`} className="text-[#16a34a] font-medium">
                  {GHHF_INFO.primaryPhone}
                </a>
                .
              </p>
            )}
          </div>

          {/* Lookup Result Table */}
          {result && (
            <div className="bg-white border border-[#dfe6ee] rounded-[4px] overflow-hidden mb-10">
              <div className="bg-[#ecfdf3] px-6 py-4 border-b border-[#dfe6ee] flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-[18px] font-bold text-black">Donation Record Summary</h3>
                <span className="text-[12px] font-semibold uppercase tracking-[0.04em] text-[#15803d]">
                  {result.status.replace('_', ' ')}
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-[#f3f5f7] border-b border-[#dfe6ee] text-[12px] uppercase text-[#555555]">
                      <th className="py-3 px-5">Date</th>
                      <th className="py-3 px-5">Receipt No.</th>
                      <th className="py-3 px-5">Donor</th>
                      <th className="py-3 px-5">Purpose</th>
                      <th className="py-3 px-5">Amount</th>
                      <th className="py-3 px-5">Status</th>
                    </tr>
                  </thead>
                  <tbody className="text-[14px]">
                    <tr>
                      <td className="py-4 px-5 text-[#666666] tabular-nums">{result.dateLabel}</td>
                      <td className="py-4 px-5 font-bold text-black tabular-nums">{result.receiptNo}</td>
                      <td className="py-4 px-5 text-black">{result.donorFirstName}</td>
                      <td className="py-4 px-5 text-black">{result.purpose}</td>
                      <td className="py-4 px-5 font-bold text-[#16a34a] tabular-nums">
                        {formatINR(result.amount)}
                      </td>
                      <td className="py-4 px-5 font-medium text-black capitalize">
                        {result.status.replace('_', ' ')}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <div className="p-6 bg-[#f3f5f7]/60 border-t border-[#dfe6ee] flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() =>
                    downloadSampleReceiptPdf({
                      receiptNo: result.receiptNo,
                      donorName: result.donorFirstName,
                      purpose: result.purpose,
                      amount: result.amount,
                      dateLabel: result.dateLabel,
                      status: result.status,
                      logoDataUrl,
                    })
                  }
                  className="btn-success text-[13px] py-3 px-5"
                >
                  <Download className="w-4 h-4" aria-hidden="true" />
                  Download Sample Receipt PDF
                </button>
                <button
                  type="button"
                  onClick={() =>
                    downloadSampleCertificatePdf({
                      receiptNo: result.receiptNo,
                      donorName: result.donorFirstName,
                      purpose: result.purpose,
                      amount: result.amount,
                      dateLabel: result.dateLabel,
                      status: result.status,
                      logoDataUrl,
                    })
                  }
                  className="btn-primary text-[13px] py-3 px-5"
                >
                  <Download className="w-4 h-4" aria-hidden="true" />
                  Download Sample Certificate PDF
                </button>
              </div>
            </div>
          )}

          {/* Privacy & Sample Notice */}
          <div className="border border-[#dfe6ee] rounded-[4px] p-6 flex items-start gap-4 text-[13px] text-[#666666] leading-[22px]">
            <ShieldAlert className="w-5 h-5 text-[#16a34a] shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <strong className="text-black">Privacy & Sample PDF Notice:</strong> To keep donor records protected without requiring public accounts, this page only displays non-sensitive summary details for exact Receipt Numbers. All downloadable demo PDFs carry a{' '}
              <strong>“SAMPLE, NOT A RECEIPT”</strong> watermark. Need help locating a donation? Call{' '}
              <a href={`tel:${GHHF_INFO.primaryPhone}`} className="text-[#16a34a] font-medium">
                {GHHF_INFO.primaryPhone}
              </a>{' '}
              or email{' '}
              <a href={`mailto:${GHHF_INFO.emails[0]}`} className="text-[#16a34a] font-medium">
                {GHHF_INFO.emails[0]}
              </a>
              .
            </div>
          </div>
        </div>
      </section>
    </PageShell>
  );
}
