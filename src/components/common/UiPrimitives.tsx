import React, { useState } from 'react';
import { Coffee, Printer, X } from 'lucide-react';
import { Certificate } from '../../types/lms';
import { formatDateShort } from '../../lib/validation';

export const ImageWithFallback: React.FC<{
  src?: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
}> = ({ src, alt, className = '', fallbackLabel }) => {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#312118] via-[#4a3325] to-[#211610] text-[#f3e6d8] p-6 text-center ${className}`}
        role="img"
        aria-label={alt}
      >
        <Coffee className="w-8 h-8 opacity-75 mb-2" strokeWidth={1.5} />
        <span className="text-xs font-medium tracking-wide opacity-85 line-clamp-2">
          {fallbackLabel || alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
};

export const StatusLabel: React.FC<{ value: string; className?: string }> = ({ value, className = '' }) => {
  const v = value.toLowerCase();
  let color = 'text-[#664935]';
  if (['active', 'paid', 'issued', 'present', 'pass', 'graded', 'confirmed', 'completed', 'configured'].some((k) => v.includes(k))) {
    color = 'text-[#1c6b3a]';
  } else if (['pending', 'partially_paid', 'upcoming', 'follow_up', 'late', 'submitted', 'rescheduled', 'needs_review', 'interested', 'contacted', 'scheduled'].some((k) => v.includes(k))) {
    color = 'text-[#9b5927]';
  } else if (['overdue', 'revoked', 'absent', 'fail', 'cancelled', 'deactivated', 'not_interested', 'refunded'].some((k) => v.includes(k))) {
    color = 'text-[#a3261d]';
  }
  const readable = value.replace(/_/g, ' ');
  return (
    <span className={`text-xs font-semibold capitalize whitespace-nowrap ${color} ${className}`}>
      {readable}
    </span>
  );
};

export const StatTile: React.FC<{
  label: string;
  value: string | number;
  sublabel?: string;
}> = ({ label, value, sublabel }) => (
  <div className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl p-5 flex flex-col justify-between min-w-0">
    <span className="text-xs font-medium text-[#664935] truncate">{label}</span>
    <span className="font-display text-2xl lg:text-3xl font-semibold text-[#211610] tabular-nums mt-2 truncate">
      {value}
    </span>
    {sublabel && <span className="text-xs text-[#7c6554] mt-1.5 truncate">{sublabel}</span>}
  </div>
);

export const Modal: React.FC<{
  open: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: React.ReactNode;
  maxWidth?: string;
}> = ({ open, title, subtitle, onClose, children, maxWidth = 'max-w-2xl' }) => {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#160e09]/60 backdrop-blur-[2px] p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className={`w-full ${maxWidth} bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl my-8 overflow-hidden`}>
        <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-[#efe8dc]">
          <div className="min-w-0">
            <h3 className="font-display text-xl font-semibold text-[#211610]">{title}</h3>
            {subtitle && <p className="text-xs text-[#664935] mt-0.5">{subtitle}</p>}
          </div>
          <button
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-lg text-[#664935] hover:bg-[#efe8dc] hover:text-[#211610] transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-6 max-h-[75vh] overflow-y-auto">{children}</div>
      </div>
    </div>
  );
};

export const EmptyState: React.FC<{
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}> = ({ title, description, actionLabel, onAction }) => (
  <div className="bg-[#fdfcfa] border border-[#dfd4c2] rounded-xl p-10 text-center">
    <h4 className="font-display text-lg font-semibold text-[#211610]">{title}</h4>
    <p className="text-sm text-[#664935] mt-1.5 max-w-md mx-auto">{description}</p>
    {actionLabel && onAction && (
      <button
        onClick={onAction}
        className="mt-5 px-4 py-2 text-sm font-medium bg-[#211610] text-[#fdfcfa] rounded-lg hover:bg-[#312118] transition-colors"
      >
        {actionLabel}
      </button>
    )}
  </div>
);

export const ToastBar: React.FC<{
  message: string;
  tone: 'info' | 'success' | 'error';
}> = ({ message, tone }) => {
  const toneClass =
    tone === 'error'
      ? 'bg-[#7a1d17] text-[#fdfcfa]'
      : tone === 'success'
        ? 'bg-[#1f4d32] text-[#fdfcfa]'
        : 'bg-[#211610] text-[#fdfcfa]';
  return (
    <div
      className={`fixed bottom-5 right-5 z-[60] max-w-sm rounded-lg px-4 py-3 text-sm font-medium ${toneClass} border border-white/10 no-print`}
      role="status"
    >
      {message}
    </div>
  );
};

// Deterministic visual verification matrix representing certificate code
const VerificationQrSvg: React.FC<{ code: string }> = ({ code }) => {
  const size = 9;
  const seed = code.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 7);
  const cells: React.ReactElement[] = [];
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const corner = (r < 3 && c < 3) || (r < 3 && c >= size - 3) || (r >= size - 3 && c < 3);
      const hash = ((r * 31 + c * 17 + seed) % 5) < 2;
      if (corner || hash) {
        cells.push(<rect key={`${r}-${c}`} x={c * 8} y={r * 8} width="7" height="7" fill="#211610" rx="1" />);
      }
    }
  }
  return (
    <svg width="72" height="72" viewBox={`0 0 ${size * 8} ${size * 8}`} aria-label={`Verification code matrix for ${code}`}>
      {cells}
    </svg>
  );
};

export const CertificateSheet: React.FC<{ certificate: Certificate }> = ({ certificate }) => (
  <div className="bg-[#fdfcfa] border-2 border-[#c7b8a0] rounded-xl p-8 md:p-10 text-center">
    <div className="border border-[#dfd4c2] rounded-lg p-6 md:p-10">
      <p className="text-xs font-medium tracking-widest text-[#9b5927] uppercase">
        {certificate.organization || 'Barista Beings'}
      </p>
      <h3 className="font-display text-3xl md:text-4xl font-semibold text-[#211610] mt-3">
        Certificate of Completion
      </h3>
      <p className="text-sm text-[#664935] mt-5">This certifies that</p>
      <p className="font-display text-2xl md:text-3xl font-semibold text-[#211610] mt-2 pb-2 border-b border-[#dfd4c2] max-w-md mx-auto">
        {certificate.studentName}
      </p>
      <p className="text-sm text-[#664935] mt-5">has successfully completed the training program</p>
      <p className="font-display text-xl font-semibold text-[#9b5927] mt-1">
        {certificate.courseTitle}
      </p>
      <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-6 items-end text-left">
        <div>
          <p className="text-xs text-[#664935]">Completion Date</p>
          <p className="text-sm font-semibold text-[#211610] tabular-nums mt-0.5">
            {formatDateShort(certificate.completionDate)}
          </p>
          <p className="text-xs text-[#664935] mt-3">Certificate ID</p>
          <p className="font-mono text-sm font-medium text-[#211610] mt-0.5">
            {certificate.certificateCode}
          </p>
        </div>
        <div className="flex flex-col items-center justify-center">
          <VerificationQrSvg code={certificate.certificateCode} />
          <p className="text-[11px] text-[#664935] mt-2">
            Status: <StatusLabel value={certificate.status} />
          </p>
        </div>
        <div className="md:text-right">
          <p className="font-display text-lg font-semibold text-[#211610]">{certificate.signatory}</p>
          <p className="text-xs text-[#664935]">Authorized Signatory · Barista Beings</p>
          <p className="text-xs text-[#664935] mt-3">Issued {formatDateShort(certificate.issueDate || certificate.completionDate)}</p>
        </div>
      </div>
    </div>
    <div className="mt-5 flex items-center justify-center gap-3 no-print">
      <button
        onClick={() => window.print()}
        className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium bg-[#211610] text-[#fdfcfa] rounded-lg hover:bg-[#312118] transition-colors"
      >
        <Printer className="w-4 h-4" />
        Print / Save PDF
      </button>
    </div>
  </div>
);

export const FieldLabel: React.FC<{ label: string; required?: boolean; children: React.ReactNode }> = ({
  label,
  required,
  children,
}) => (
  <label className="block">
    <span className="block text-xs font-medium text-[#4a3325] mb-1.5">
      {label}
      {required && <span className="text-[#a3261d] ml-0.5">*</span>}
    </span>
    {children}
  </label>
);

export const inputCls =
  'w-full rounded-lg border border-[#d4c7b3] bg-[#fdfcfa] px-3 py-2 text-sm text-[#211610] placeholder:text-[#8f7968] focus:border-[#9b5927] focus:outline-none transition-colors';
export const btnPrimaryCls =
  'inline-flex items-center justify-center gap-2 rounded-lg bg-[#211610] px-4 py-2 text-sm font-medium text-[#fdfcfa] hover:bg-[#312118] transition-colors whitespace-nowrap shrink-0 disabled:opacity-50';
export const btnAccentCls =
  'inline-flex items-center justify-center gap-2 rounded-lg bg-[#9b5927] px-4 py-2 text-sm font-medium text-[#fdfcfa] hover:bg-[#7f471d] transition-colors whitespace-nowrap shrink-0 disabled:opacity-50';
export const btnSecondaryCls =
  'inline-flex items-center justify-center gap-2 rounded-lg border border-[#d4c7b3] bg-[#fdfcfa] px-4 py-2 text-sm font-medium text-[#211610] hover:bg-[#efe8dc] transition-colors whitespace-nowrap shrink-0 disabled:opacity-50';
