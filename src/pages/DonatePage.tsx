import { FormEvent, useEffect, useState } from 'react';
import {
  AlertTriangle,
  Building2,
  Check,
  Copy,
  CreditCard,
  Download,
  FileCheck2,
  Landmark,
  Smartphone,
} from 'lucide-react';
import { doc, serverTimestamp, writeBatch } from 'firebase/firestore';
import { InnerPageBanner, PageShell } from '../components/PageShell';
import { UpiQrDisplay } from '../components/BrandMark';
import { useSite } from '../context/SiteContext';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { downloadSampleCertificatePdf, downloadSampleReceiptPdf } from '../lib/pdf';
import {
  DONATION_PURPOSES,
  DonationPurpose,
  GHHF_INFO,
  PHOTOS,
  formatINR,
  generateReceiptNumber,
} from '../lib/siteData';

type PaymentMethod = 'upi' | 'card_handoff' | 'netbanking_handoff';

interface ConfirmedSubmission {
  receiptNo: string;
  donorName: string;
  purpose: string;
  amount: number;
  dateLabel: string;
  status: string;
  paymentMethod: PaymentMethod;
}

export function DonatePage() {
  const { upiQrDataUrl, logoDataUrl, showToast } = useSite();

  const [donorName, setDonorName] = useState('');
  const [mobile, setMobile] = useState('');
  const [email, setEmail] = useState('');
  const [presetAmount, setPresetAmount] = useState<number>(1000);
  const [customAmount, setCustomAmount] = useState<string>('');
  const [purpose, setPurpose] = useState<DonationPurpose>('General Fund');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('upi');
  const [utrReference, setUtrReference] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [copiedUpi, setCopiedUpi] = useState(false);
  const [confirmation, setConfirmation] = useState<ConfirmedSubmission | null>(null);

  // Read amount & purpose from URL query params
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const amtParam = params.get('amount');
    if (amtParam) {
      const parsed = Math.round(Number(amtParam));
      if (Number.isFinite(parsed) && parsed > 0) {
        if ([500, 1000, 2500, 5000].includes(parsed)) {
          setPresetAmount(parsed);
          setCustomAmount('');
        } else {
          setCustomAmount(String(parsed));
        }
      }
    }
    const purposeParam = params.get('purpose');
    if (purposeParam) {
      const match = DONATION_PURPOSES.find(
        (p) => p.toLowerCase() === purposeParam.trim().toLowerCase()
      );
      if (match) setPurpose(match);
    }
  }, []);

  const finalAmount =
    customAmount.trim() && Number(customAmount) > 0
      ? Math.round(Number(customAmount))
      : presetAmount;

  const copyUpi = async () => {
    try {
      await navigator.clipboard.writeText(GHHF_INFO.bank.upiId);
      setCopiedUpi(true);
      showToast('UPI ID copied to clipboard.');
      window.setTimeout(() => setCopiedUpi(false), 2000);
    } catch {
      showToast('Please copy the UPI ID manually: ' + GHHF_INFO.bank.upiId, 'error');
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    const nameClean = donorName.trim();
    const mobileClean = mobile.trim();
    const emailClean = email.trim();
    const utrClean = utrReference.trim();

    if (nameClean.length < 2 || nameClean.length > 120) {
      setErrorMsg('Please enter a valid donor name (2–120 characters).');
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
    if (!Number.isFinite(finalAmount) || finalAmount < 1 || finalAmount > 10000000) {
      setErrorMsg('Please select or enter a donation amount between ₹1 and ₹1,00,00,000.');
      return;
    }

    setSubmitting(true);
    const receiptNo = generateReceiptNumber();
    const donationId = receiptNo;
    const firstName = nameClean.split(/\s+/)[0].slice(0, 60) || 'Donor';

    try {
      const batch = writeBatch(db);
      const donationPayload: Record<string, unknown> = {
        receiptNo,
        donorName: nameClean,
        mobile: mobileClean,
        email: emailClean,
        amount: finalAmount,
        purpose,
        paymentMethod,
        status: 'pending_verification',
        isSample: true,
        createdAt: serverTimestamp(),
      };
      if (utrClean) {
        donationPayload.utrReference = utrClean.slice(0, 64);
      }

      batch.set(doc(db, 'donations', donationId), donationPayload);
      batch.set(doc(db, 'receiptLookups', receiptNo), {
        receiptNo,
        donorFirstName: firstName,
        purpose,
        amount: finalAmount,
        status: 'pending_verification',
        isSample: true,
        createdAt: serverTimestamp(),
      });

      await batch.commit();

      const dateLabel = new Date().toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      });

      setConfirmation({
        receiptNo,
        donorName: nameClean,
        purpose,
        amount: finalAmount,
        dateLabel,
        status: 'pending_verification',
        paymentMethod,
      });
      showToast('Donation pledge recorded as Pending Verification.');
    } catch (err) {
      setErrorMsg('Could not submit donation pledge right now. Please try again.');
      handleFirestoreError(err, OperationType.CREATE, `donations/${donationId}`);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PageShell currentPage="donate">
      <InnerPageBanner
        title="Make a Donation"
        breadcrumb="Donate"
        imageUrl={PHOTOS.heroCommunity}
        subtitle="Your generosity helps expand education resources, healthcare awareness, nutritious meals, and dignified elder care."
      />

      <section className="py-16 bg-white">
        <div className="ghhf-container">
          <div className="max-w-2xl mb-10">
            <h2 className="text-[34px] md:text-[48px] font-bold leading-[1.1] tracking-[-1.5px] text-black">
              Your Support Can <span className="text-[#16a34a]">Change Someone’s Life</span>
            </h2>
            <p className="text-[14px] text-[#949494] mt-3">
              Please transfer directly using the verified HDFC Bank or UPI details on the right, then record your pledge below for administrative reconciliation.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            {/* Left Column: Step-by-Step Donation Form or Confirmation */}
            <div className="lg:col-span-7">
              {confirmation ? (
                <div className="bg-[#f3f5f7] border border-[#dfe6ee] rounded-[4px] p-8 md:p-10">
                  <div className="w-14 h-14 rounded-full bg-[#16a34a] text-white flex items-center justify-center mb-5">
                    <FileCheck2 className="w-7 h-7" aria-hidden="true" />
                  </div>
                  <h3 className="text-[26px] font-bold text-black mb-2">
                    Donation Pledge Recorded
                  </h3>
                  <p className="text-[14px] leading-[24px] text-[#555555] mb-6">
                    Your record has been saved with status{' '}
                    <strong className="text-black">Pending Verification</strong>. No payment has been automatically verified and no email has been sent automatically from this browser demo. Once GHHF verifies your bank/UPI transfer, status updates in{' '}
                    <a href="/donor-dashboard.html" className="text-[#16a34a] underline font-medium">
                      Donor Dashboard
                    </a>
                    .
                  </p>

                  <div className="bg-white border border-[#dfe6ee] rounded-[4px] p-5 mb-6 space-y-2.5 text-[14px]">
                    <div className="flex justify-between gap-4 border-b border-[#f3f5f7] pb-2">
                      <span className="text-[#949494]">Reference / Receipt No.</span>
                      <span className="font-bold text-black tabular-nums">{confirmation.receiptNo}</span>
                    </div>
                    <div className="flex justify-between gap-4 border-b border-[#f3f5f7] pb-2">
                      <span className="text-[#949494]">Donor Name</span>
                      <span className="font-semibold text-black">{confirmation.donorName}</span>
                    </div>
                    <div className="flex justify-between gap-4 border-b border-[#f3f5f7] pb-2">
                      <span className="text-[#949494]">Purpose</span>
                      <span className="font-semibold text-black">{confirmation.purpose}</span>
                    </div>
                    <div className="flex justify-between gap-4 border-b border-[#f3f5f7] pb-2">
                      <span className="text-[#949494]">Amount</span>
                      <span className="font-bold text-[#16a34a] tabular-nums">
                        {formatINR(confirmation.amount)}
                      </span>
                    </div>
                    <div className="flex justify-between gap-4">
                      <span className="text-[#949494]">Date Recorded</span>
                      <span className="text-black tabular-nums">{confirmation.dateLabel}</span>
                    </div>
                  </div>

                  <div className="bg-amber-50 border border-amber-200 rounded-[4px] p-4 text-[12.5px] text-amber-900 mb-6">
                    <strong>Watermarked Preview Notice:</strong> Client-generated PDFs below are clearly watermarked <strong>“SAMPLE, NOT A RECEIPT”</strong> until server-verified settlement.
                  </div>

                  <div className="flex flex-wrap gap-3 mb-6">
                    <button
                      type="button"
                      onClick={() =>
                        downloadSampleReceiptPdf({
                          ...confirmation,
                          logoDataUrl,
                        })
                      }
                      className="btn-success text-[14px] py-3.5 px-5"
                    >
                      <Download className="w-4 h-4" aria-hidden="true" />
                      Download Sample Receipt PDF
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        downloadSampleCertificatePdf({
                          ...confirmation,
                          logoDataUrl,
                        })
                      }
                      className="btn-primary text-[14px] py-3.5 px-5"
                    >
                      <Download className="w-4 h-4" aria-hidden="true" />
                      Download Sample Certificate PDF
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setConfirmation(null);
                      setUtrReference('');
                    }}
                    className="text-[13px] font-semibold text-[#16a34a] hover:underline cursor-pointer"
                  >
                    Record Another Donation Pledge
                  </button>
                </div>
              ) : (
                <form
                  onSubmit={handleSubmit}
                  className="bg-white border border-[#dfe6ee] rounded-[4px] p-6 sm:p-8 space-y-6"
                >
                  {/* Step 1: Amount */}
                  <div>
                    <label className="block text-[14px] font-bold text-black mb-3">
                      1. Select Amount (₹)
                    </label>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-3">
                      {[500, 1000, 2500, 5000].map((amt) => {
                        const active = !customAmount.trim() && presetAmount === amt;
                        return (
                          <button
                            key={amt}
                            type="button"
                            onClick={() => {
                              setPresetAmount(amt);
                              setCustomAmount('');
                            }}
                            className={`h-[52px] rounded-[4px] border text-[15px] font-bold tabular-nums transition-colors cursor-pointer ${
                              active
                                ? 'bg-[#16a34a] border-[#16a34a] text-white'
                                : 'bg-white border-[#dfe6ee] text-black hover:border-[#16a34a]'
                            }`}
                          >
                            {formatINR(amt)}
                          </button>
                        );
                      })}
                    </div>
                    <input
                      type="number"
                      min={1}
                      max={10000000}
                      inputMode="numeric"
                      value={customAmount}
                      onChange={(e) => setCustomAmount(e.target.value)}
                      placeholder="Or enter custom amount in ₹"
                      aria-label="Custom amount in rupees"
                      className="w-full h-12 px-4 border border-[#dfe6ee] rounded-[4px] text-[14px] text-black tabular-nums focus:outline-none focus:border-[#16a34a]"
                    />
                  </div>

                  {/* Step 2: Purpose */}
                  <div>
                    <label
                      htmlFor="donate-purpose"
                      className="block text-[14px] font-bold text-black mb-2"
                    >
                      2. Choose Purpose
                    </label>
                    <select
                      id="donate-purpose"
                      value={purpose}
                      onChange={(e) => setPurpose(e.target.value as DonationPurpose)}
                      className="w-full h-12 px-4 border border-[#dfe6ee] rounded-[4px] text-[14px] text-black bg-white focus:outline-none focus:border-[#16a34a]"
                    >
                      {DONATION_PURPOSES.map((p) => (
                        <option key={p} value={p}>
                          {p}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Step 3: Donor Details */}
                  <div className="space-y-4">
                    <div className="text-[14px] font-bold text-black">3. Your Details</div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label htmlFor="donor-name" className="block text-[12.5px] text-[#555555] mb-1">
                          Donor Name *
                        </label>
                        <input
                          id="donor-name"
                          type="text"
                          required
                          maxLength={120}
                          value={donorName}
                          onChange={(e) => setDonorName(e.target.value)}
                          placeholder="Full Name"
                          className="w-full h-11 px-3.5 border border-[#dfe6ee] rounded-[4px] text-[14px] text-black focus:outline-none focus:border-[#16a34a]"
                        />
                      </div>
                      <div>
                        <label htmlFor="donor-mobile" className="block text-[12.5px] text-[#555555] mb-1">
                          Mobile Number *
                        </label>
                        <input
                          id="donor-mobile"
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
                    <div>
                      <label htmlFor="donor-email" className="block text-[12.5px] text-[#555555] mb-1">
                        Email Address *
                      </label>
                      <input
                        id="donor-email"
                        type="email"
                        required
                        maxLength={160}
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@example.com"
                        className="w-full h-11 px-3.5 border border-[#dfe6ee] rounded-[4px] text-[14px] text-black focus:outline-none focus:border-[#16a34a]"
                      />
                    </div>
                  </div>

                  {/* Step 4: Payment Method (NO card/netbanking credential fields!) */}
                  <div>
                    <div className="text-[14px] font-bold text-black mb-3">
                      4. Payment Method
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-4">
                      {[
                        { key: 'upi' as const, label: 'UPI Transfer', icon: Smartphone },
                        { key: 'card_handoff' as const, label: 'Debit / Credit Card', icon: CreditCard },
                        { key: 'netbanking_handoff' as const, label: 'Net Banking', icon: Landmark },
                      ].map(({ key, label, icon: Icon }) => (
                        <button
                          key={key}
                          type="button"
                          onClick={() => setPaymentMethod(key)}
                          className={`flex items-center justify-center gap-2 h-12 px-3 rounded-[4px] border text-[13px] font-semibold transition-colors cursor-pointer ${
                            paymentMethod === key
                              ? 'bg-[#ecfdf3] border-[#16a34a] text-[#15803d]'
                              : 'bg-white border-[#dfe6ee] text-black hover:border-[#16a34a]'
                          }`}
                        >
                          <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                          <span>{label}</span>
                        </button>
                      ))}
                    </div>

                    {paymentMethod === 'upi' ? (
                      <div>
                        <label htmlFor="utr-ref" className="block text-[12.5px] text-[#555555] mb-1">
                          UPI Transaction / UTR Reference (optional, helps manual verification)
                        </label>
                        <input
                          id="utr-ref"
                          type="text"
                          maxLength={64}
                          value={utrReference}
                          onChange={(e) => setUtrReference(e.target.value)}
                          placeholder="e.g., 4123XXXXXXXX"
                          className="w-full h-11 px-3.5 border border-[#dfe6ee] rounded-[4px] text-[14px] text-black tabular-nums focus:outline-none focus:border-[#16a34a]"
                        />
                      </div>
                    ) : (
                      <div className="bg-[#f3f5f7] border border-[#dfe6ee] rounded-[4px] p-4 text-[13px] text-[#555555] leading-[22px]">
                        For your security, this website <strong>never collects or stores</strong> card numbers, CVVs, or net banking passwords. Submitting records your pledge and prepares a gateway-handoff reference; connect your live payment gateway (e.g., Razorpay/PayU) on the server before enabling live card/bank checkout.
                      </div>
                    )}
                  </div>

                  {errorMsg && (
                    <div
                      role="alert"
                      className="p-3.5 bg-red-50 border border-red-200 rounded-[4px] text-[13px] text-red-700"
                    >
                      {errorMsg}
                    </div>
                  )}

                  <div className="pt-2">
                    <button
                      type="submit"
                      disabled={submitting}
                      className="btn-success w-full sm:w-auto"
                    >
                      {submitting
                        ? 'Recording Pledge...'
                        : `Proceed to Donate (${formatINR(finalAmount)})`}
                    </button>
                    <p className="text-[12px] text-[#949494] mt-3 leading-[20px]">
                      Demo Notice: Submissions are saved as <strong>Pending Verification</strong> until confirmed by GHHF administration.
                    </p>
                  </div>
                </form>
              )}
            </div>

            {/* Right Column: Sticky Bank & UPI Card */}
            <aside className="lg:col-span-5 lg:sticky lg:top-[110px]">
              <div className="bg-[#f3f5f7] border border-[#dfe6ee] rounded-[4px] p-6 sm:p-8 space-y-6">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-full bg-[#16a34a] text-white flex items-center justify-center shrink-0">
                    <Building2 className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div>
                    <h3 className="text-[20px] font-bold text-black leading-tight">
                      Official Bank & UPI Details
                    </h3>
                    <div className="text-[12px] text-[#949494]">HDFC Bank · Verified Foundation Account</div>
                  </div>
                </div>

                {/* Highlighted verification note */}
                <div className="bg-[#ecfdf3] border border-[#16a34a]/35 rounded-[4px] p-4 flex items-start gap-3">
                  <AlertTriangle className="w-5 h-5 text-[#15803d] shrink-0 mt-0.5" aria-hidden="true" />
                  <p className="text-[13px] font-semibold text-[#14532d] leading-[20px]">
                    {GHHF_INFO.bank.verifyNote}
                  </p>
                </div>

                {/* Account rows */}
                <dl className="divide-y divide-[#dfe6ee] text-[13.5px]">
                  <div className="py-2.5 flex justify-between gap-4">
                    <dt className="text-[#666666]">Account Holder</dt>
                    <dd className="font-bold text-black text-right">{GHHF_INFO.bank.accountHolder}</dd>
                  </div>
                  <div className="py-2.5 flex justify-between gap-4">
                    <dt className="text-[#666666]">Account No.</dt>
                    <dd className="font-bold text-black tabular-nums">{GHHF_INFO.bank.accountNo}</dd>
                  </div>
                  <div className="py-2.5 flex justify-between gap-4">
                    <dt className="text-[#666666]">IFSC Code</dt>
                    <dd className="font-bold text-black tabular-nums">{GHHF_INFO.bank.ifsc}</dd>
                  </div>
                  <div className="py-2.5 flex justify-between gap-4">
                    <dt className="text-[#666666]">Branch</dt>
                    <dd className="font-medium text-black text-right">{GHHF_INFO.bank.branch}</dd>
                  </div>
                </dl>

                {/* UPI ID with Copy button */}
                <div className="bg-white border border-[#dfe6ee] rounded-[4px] p-4 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-[11px] uppercase tracking-[0.04em] text-[#949494] font-medium">
                      Official UPI ID
                    </div>
                    <div className="text-[16px] font-bold text-black tabular-nums truncate">
                      {GHHF_INFO.bank.upiId}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={copyUpi}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[4px] bg-[#16a34a] hover:bg-[#15803d] text-white text-[12px] font-bold transition-colors shrink-0 cursor-pointer"
                  >
                    {copiedUpi ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    {copiedUpi ? 'Copied' : 'Copy'}
                  </button>
                </div>

                {/* Large Official QR Code */}
                <UpiQrDisplay upiQrDataUrl={upiQrDataUrl} sizeClass="w-56 h-56" />
              </div>
            </aside>
          </div>
        </div>
      </section>
    </PageShell>
  );
}
