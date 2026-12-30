import { useEffect, type ReactNode } from 'react';
import { AlertCircle, X } from 'lucide-react';
import clsx from 'clsx';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: ReactNode;
  maxWidthClass?: string;
}

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  children,
  maxWidthClass = 'max-w-lg',
}: ModalProps) {
  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={clsx(
          'w-full rounded-2xl border border-[#2A2D38] bg-[#15161B] shadow-2xl',
          maxWidthClass,
        )}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#24262F] px-6 py-4">
          <div>
            <h2 id="modal-title" className="text-lg font-semibold text-[#F5F6F8]">
              {title}
            </h2>
            {subtitle && <p className="mt-0.5 text-sm text-[#9CA3AF]">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#9CA3AF] transition-colors hover:bg-[#22252E] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="max-h-[82vh] overflow-y-auto px-6 py-5">{children}</div>
      </div>
    </div>
  );
}

export function ErrorAlert({
  message,
  items,
  className,
}: {
  message?: string | null;
  items?: Array<{ id: string; text: string }>;
  className?: string;
}) {
  if (!message && (!items || items.length === 0)) return null;

  return (
    <div
      role="alert"
      tabIndex={-1}
      className={clsx(
        'flex items-start gap-3 rounded-xl border border-[#E0243C]/40 bg-[#E0243C]/10 px-4 py-3 text-sm text-[#FCA5A5]',
        className,
      )}
    >
      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#F43F5E]" aria-hidden="true" />
      <div className="space-y-1">
        {message && <p className="font-medium text-[#FECACA]">{message}</p>}
        {items && items.length > 0 && (
          <ul className="list-disc pl-4 space-y-0.5 text-xs text-[#FCA5A5]">
            {items.map((item) => (
              <li key={item.id}>
                <a href={`#${item.id}`} className="underline hover:text-white">
                  {item.text}
                </a>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#2B2E3A] bg-[#131419] px-6 py-10 text-center">
      <p className="text-base font-semibold text-[#F5F6F8]">{title}</p>
      <p className="mt-1 max-w-sm text-sm text-[#9CA3AF]">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function SkeletonRow() {
  return (
    <div className="h-16 animate-pulse rounded-xl border border-[#24262F] bg-[#1B1D24]" />
  );
}
