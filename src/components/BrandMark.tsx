import { QrCode } from 'lucide-react';
import { GHHF_INFO } from '../lib/siteData';

export function GhhfLogo({
  logoDataUrl,
  size = 52,
  className = '',
}: {
  logoDataUrl?: string | null;
  size?: number;
  className?: string;
}) {
  if (logoDataUrl) {
    return (
      <img
        src={logoDataUrl}
        alt={`${GHHF_INFO.name} circular logo`}
        width={size}
        height={size}
        referrerPolicy="no-referrer"
        style={{ width: size, height: size }}
        className={`rounded-full object-contain bg-white p-0.5 shrink-0 ${className}`}
      />
    );
  }

  return (
    <div
      style={{ width: size, height: size }}
      aria-label={`${GHHF_INFO.name} emblem`}
      className={`rounded-full bg-[#16a34a] border-2 border-white flex flex-col items-center justify-center text-white shrink-0 select-none ${className}`}
    >
      <span
        style={{ fontSize: Math.max(10, Math.round(size * 0.25)) }}
        className="font-extrabold tracking-tight leading-none"
      >
        GHHF
      </span>
      <svg
        width={Math.round(size * 0.34)}
        height={Math.round(size * 0.2)}
        viewBox="0 0 24 14"
        fill="none"
        className="mt-0.5"
        aria-hidden="true"
      >
        <path
          d="M2 12C5 4 19 4 22 12M12 2V9M8 6L12 2L16 6"
          stroke="white"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
}

export function UpiQrDisplay({
  upiQrDataUrl,
  sizeClass = 'w-56 h-56',
}: {
  upiQrDataUrl?: string | null;
  sizeClass?: string;
}) {
  if (upiQrDataUrl) {
    return (
      <div className="bg-white border border-[#dfe6ee] rounded-[4px] p-4 flex items-center justify-center">
        <img
          src={upiQrDataUrl}
          alt={`Official UPI QR code for ${GHHF_INFO.name} (${GHHF_INFO.bank.upiId})`}
          referrerPolicy="no-referrer"
          className={`${sizeClass} object-contain`}
        />
      </div>
    );
  }

  return (
    <div
      className={`bg-white border border-dashed border-[#dfe6ee] rounded-[4px] p-6 flex flex-col items-center justify-center text-center ${sizeClass} mx-auto`}
    >
      <QrCode className="w-16 h-16 text-[#16a34a] mb-3" strokeWidth={1.5} />
      <p className="text-[13px] font-semibold text-black leading-snug">Official Bank UPI QR</p>
      <p className="text-[11px] text-[#949494] mt-1 leading-snug">
        Upload official QR image inside Admin Portal
      </p>
      <p className="text-[11px] font-medium text-[#15803d] mt-2 break-all">
        {GHHF_INFO.bank.upiId}
      </p>
    </div>
  );
}
