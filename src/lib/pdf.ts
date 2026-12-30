import { jsPDF } from 'jspdf';
import { GHHF_INFO, formatINR } from './siteData';

export interface ReceiptDocData {
  receiptNo: string;
  donorName: string;
  purpose: string;
  amount: number;
  dateLabel: string;
  status: string;
  logoDataUrl?: string | null;
}

function drawWatermark(doc: jsPDF) {
  doc.saveGraphicsState();
  doc.setTextColor(220, 38, 38);
  doc.setFontSize(34);
  doc.setFont('helvetica', 'bold');
  try {
    const gState = new (doc as unknown as { GState: new (opts: { opacity: number }) => object }).GState({
      opacity: 0.16,
    });
    doc.setGState(gState);
  } catch {
    // Fallback if GState unavailable
    doc.setTextColor(245, 200, 200);
  }
  doc.text('SAMPLE, NOT A RECEIPT', 105, 148, { align: 'center', angle: 34 });
  doc.restoreGraphicsState();
}

export function downloadSampleReceiptPdf(data: ReceiptDocData) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

  // Outer border
  doc.setDrawColor(22, 163, 74);
  doc.setLineWidth(1.2);
  doc.rect(12, 12, 186, 273);

  // Header band
  doc.setFillColor(236, 253, 243);
  doc.rect(13, 13, 184, 38, 'F');

  if (data.logoDataUrl && data.logoDataUrl.startsWith('data:image/')) {
    try {
      const fmt = data.logoDataUrl.includes('image/jpeg') ? 'JPEG' : data.logoDataUrl.includes('image/webp') ? 'WEBP' : 'PNG';
      doc.addImage(data.logoDataUrl, fmt, 19, 18, 26, 26);
    } catch {
      // Ignore logo decode error
    }
  } else {
    doc.setFillColor(22, 163, 74);
    doc.circle(32, 31, 11, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.text('GHHF', 32, 32.5, { align: 'center' });
  }

  doc.setTextColor(0, 0, 0);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(17);
  doc.text(GHHF_INFO.name, 52, 26);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(21, 128, 61);
  doc.text(`${GHHF_INFO.tagline}  |  Licence No.: ${GHHF_INFO.licenceNo}`, 52, 33);
  doc.setTextColor(100, 100, 100);
  doc.setFontSize(8.5);
  doc.text(GHHF_INFO.headOffice, 52, 40, { maxWidth: 138 });

  // Title
  doc.setTextColor(0, 0, 0);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text('DONATION ACKNOWLEDGEMENT (SAMPLE PREVIEW)', 105, 66, { align: 'center' });

  doc.setFontSize(9.5);
  doc.setTextColor(185, 28, 28);
  doc.text('WATERMARKED DEMO — NOT A VALID TAX OR PAYMENT RECEIPT', 105, 73, { align: 'center' });

  // Table rows
  const rows: [string, string][] = [
    ['Receipt / Reference No.', data.receiptNo],
    ['Donor Name', data.donorName],
    ['Date Recorded', data.dateLabel],
    ['Designated Purpose', data.purpose],
    ['Pledged Amount', `${formatINR(data.amount)} (INR)`],
    ['Verification Status', data.status.replace('_', ' ').toUpperCase()],
  ];

  let y = 88;
  doc.setDrawColor(223, 230, 238);
  doc.setLineWidth(0.3);
  rows.forEach(([label, val]) => {
    doc.rect(22, y, 166, 14);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(60, 60, 60);
    doc.text(label, 27, y + 9);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(0, 0, 0);
    doc.text(val, 88, y + 9, { maxWidth: 96 });
    y += 14;
  });

  // Notice box
  doc.setFillColor(243, 245, 247);
  doc.rect(22, y + 12, 166, 28, 'F');
  doc.setTextColor(70, 70, 70);
  doc.setFontSize(9.2);
  doc.text(
    'Important Notice: Payment verification and official email dispatch require server-side bank reconciliation by GHHF. This client-generated PDF is provided strictly as a sample preview and does not confirm settlement.',
    27,
    y + 21,
    { maxWidth: 156 }
  );

  // Footer
  doc.setTextColor(120, 120, 120);
  doc.setFontSize(8.5);
  doc.text(
    `Phone: ${GHHF_INFO.phones.join(', ')}  |  Landline: ${GHHF_INFO.landline}  |  ${GHHF_INFO.emails[0]}`,
    105,
    270,
    { align: 'center' }
  );
  doc.text(`Official UPI: ${GHHF_INFO.bank.upiId}  |  ${GHHF_INFO.website}`, 105, 276, { align: 'center' });

  drawWatermark(doc);
  doc.save(`${data.receiptNo}-SAMPLE-RECEIPT.pdf`);
}

export function downloadSampleCertificatePdf(data: ReceiptDocData) {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });

  // Double border
  doc.setDrawColor(22, 163, 74);
  doc.setLineWidth(2);
  doc.rect(10, 10, 277, 190);
  doc.setDrawColor(223, 230, 238);
  doc.setLineWidth(0.6);
  doc.rect(14, 14, 269, 182);

  if (data.logoDataUrl && data.logoDataUrl.startsWith('data:image/')) {
    try {
      const fmt = data.logoDataUrl.includes('image/jpeg') ? 'JPEG' : data.logoDataUrl.includes('image/webp') ? 'WEBP' : 'PNG';
      doc.addImage(data.logoDataUrl, fmt, 134, 20, 28, 28);
    } catch {
      // Ignore logo decode error
    }
  } else {
    doc.setFillColor(22, 163, 74);
    doc.circle(148.5, 34, 12, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.text('GHHF', 148.5, 36, { align: 'center' });
  }

  doc.setTextColor(22, 163, 74);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text(GHHF_INFO.name.toUpperCase(), 148.5, 58, { align: 'center' });

  doc.setTextColor(0, 0, 0);
  doc.setFontSize(30);
  doc.text('Certificate of Appreciation', 148.5, 76, { align: 'center' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(12);
  doc.setTextColor(90, 90, 90);
  doc.text('This sample appreciation certificate acknowledges the generous pledge of', 148.5, 92, { align: 'center' });

  doc.setTextColor(0, 0, 0);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(26);
  doc.text(data.donorName, 148.5, 110, { align: 'center' });

  doc.setDrawColor(22, 163, 74);
  doc.setLineWidth(0.6);
  doc.line(82, 116, 215, 116);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(12);
  doc.setTextColor(65, 65, 65);
  doc.text(
    `for supporting "${data.purpose}" with a recorded amount of ${formatINR(data.amount)} on ${data.dateLabel}.`,
    148.5,
    130,
    { align: 'center' }
  );

  doc.setFontSize(10);
  doc.setTextColor(120, 120, 120);
  doc.text(`Reference No.: ${data.receiptNo}   |   Status: ${data.status.replace('_', ' ').toUpperCase()}`, 148.5, 146, {
    align: 'center',
  });
  doc.setTextColor(185, 28, 28);
  doc.setFontSize(9.5);
  doc.text('DEMO SAMPLE ONLY — NOT A VERIFIED RECEIPT OR TAX DOCUMENT', 148.5, 155, { align: 'center' });

  doc.setTextColor(90, 90, 90);
  doc.setFontSize(9.5);
  doc.text(`${GHHF_INFO.tagline}  ·  Licence No.: ${GHHF_INFO.licenceNo}  ·  ${GHHF_INFO.website}`, 148.5, 180, {
    align: 'center',
  });

  // Watermark across landscape page
  doc.saveGraphicsState();
  doc.setTextColor(220, 38, 38);
  doc.setFontSize(44);
  doc.setFont('helvetica', 'bold');
  try {
    const gState = new (doc as unknown as { GState: new (opts: { opacity: number }) => object }).GState({
      opacity: 0.14,
    });
    doc.setGState(gState);
  } catch {
    doc.setTextColor(245, 200, 200);
  }
  doc.text('SAMPLE, NOT A RECEIPT', 148.5, 108, { align: 'center', angle: 26 });
  doc.restoreGraphicsState();

  doc.save(`${data.receiptNo}-SAMPLE-CERTIFICATE.pdf`);
}
