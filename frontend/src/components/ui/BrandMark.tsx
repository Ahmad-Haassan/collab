import clsx from 'clsx';

export function BrandMark({ compact = false }: { compact?: boolean }) {
  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <span
        className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#E0243C] text-white shadow-[0_6px_18px_rgba(224,36,60,0.28)]"
        aria-hidden="true"
      >
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none">
          <path
            d="M4.5 7.5C4.5 6.39543 5.39543 5.5 6.5 5.5H17.5C18.6046 5.5 19.5 6.39543 19.5 7.5V16.5C19.5 17.6046 18.6046 18.5 17.5 18.5H6.5C5.39543 18.5 4.5 17.6046 4.5 16.5V7.5Z"
            fill="currentColor"
            fillOpacity="0.2"
            stroke="currentColor"
            strokeWidth="1.8"
          />
          <path
            d="M15.5 10.5H20V14H15.5C14.6716 14 14 13.3284 14 12.5V12C14 11.1716 14.6716 10.5 15.5 10.5Z"
            fill="currentColor"
          />
          <path
            d="M7.5 5.5L13.5 3.5L15.2 5.5"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
      {!compact && (
        <span className="text-[19px] font-bold tracking-[-0.02em] text-[#F5F6F8]">BillSplit</span>
      )}
    </div>
  );
}

interface AvatarProps {
  initials: string;
  tone?: 'crimson' | 'slate' | 'zinc';
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
  title?: string;
}

export function Avatar({ initials, tone = 'slate', size = 'sm', className, title }: AvatarProps) {
  const sizeClass =
    size === 'xs'
      ? 'h-6 w-6 text-[10px]'
      : size === 'sm'
        ? 'h-8 w-8 text-[11px]'
        : size === 'md'
          ? 'h-9 w-9 text-xs'
          : 'h-11 w-11 text-sm';

  const toneClass =
    tone === 'crimson'
      ? 'bg-[#DC2638] text-white border-[#F43F5E]/40'
      : tone === 'zinc'
        ? 'bg-[#3C414E] text-[#E5E7EB] border-[#4E5566]'
        : 'bg-[#5A6070] text-[#F3F4F6] border-[#6C7385]';

  return (
    <span
      title={title}
      className={clsx(
        'inline-flex shrink-0 items-center justify-center rounded-full border font-semibold tracking-tight select-none',
        sizeClass,
        toneClass,
        className,
      )}
    >
      {initials}
    </span>
  );
}
