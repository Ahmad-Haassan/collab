import {
  BedDouble,
  Car,
  Fuel,
  Receipt,
  ShoppingCart,
  UtensilsCrossed,
  Zap,
} from 'lucide-react';
import type { ExpenseCategory, Group } from '@/types/domain';

export function ExpenseCategoryTile({ category }: { category: ExpenseCategory }) {
  const styles: Record<
    ExpenseCategory,
    { bg: string; iconColor: string; Icon: typeof UtensilsCrossed }
  > = {
    FOOD: {
      bg: 'bg-gradient-to-br from-[#3A1E1B] to-[#1D1517] border-[#592E28]/70',
      iconColor: 'text-[#F59E0B]',
      Icon: UtensilsCrossed,
    },
    FUEL: {
      bg: 'bg-gradient-to-br from-[#2B1F27] to-[#181920] border-[#4C2D3D]/70',
      iconColor: 'text-[#F43F5E]',
      Icon: Fuel,
    },
    GROCERIES: {
      bg: 'bg-gradient-to-br from-[#1D2D2A] to-[#151B1C] border-[#2C4B44]/70',
      iconColor: 'text-[#34D399]',
      Icon: ShoppingCart,
    },
    STAY: {
      bg: 'bg-gradient-to-br from-[#22253A] to-[#161822] border-[#383F63]/70',
      iconColor: 'text-[#818CF8]',
      Icon: BedDouble,
    },
    TRANSPORT: {
      bg: 'bg-gradient-to-br from-[#2B2720] to-[#19191E] border-[#4B4232]/70',
      iconColor: 'text-[#FBBF24]',
      Icon: Car,
    },
    UTILITIES: {
      bg: 'bg-gradient-to-br from-[#1C2A35] to-[#151920] border-[#2B4357]/70',
      iconColor: 'text-[#38BDF8]',
      Icon: Zap,
    },
    OTHER: {
      bg: 'bg-gradient-to-br from-[#252730] to-[#17181E] border-[#363947]/70',
      iconColor: 'text-[#CBD5E1]',
      Icon: Receipt,
    },
  };

  const { bg, iconColor, Icon } = styles[category] ?? styles.OTHER;

  return (
    <div
      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border ${bg}`}
      aria-hidden="true"
    >
      <Icon className={`h-5 w-5 ${iconColor}`} strokeWidth={1.8} />
    </div>
  );
}

export function GroupCoverArt({
  variant,
  className = 'h-24 w-24',
}: {
  variant: Group['coverVariant'];
  className?: string;
}) {
  if (variant === 'lahore') {
    return (
      <div
        className={`relative overflow-hidden rounded-xl border border-white/10 bg-[#1B1D26] shrink-0 ${className}`}
        aria-hidden="true"
      >
        <svg viewBox="0 0 120 120" className="h-full w-full" preserveAspectRatio="xMidYMid slice">
          <defs>
            <linearGradient id="lahoreSky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#6D7A8E" />
              <stop offset="55%" stopColor="#C8A98E" />
              <stop offset="100%" stopColor="#3B2E2A" />
            </linearGradient>
          </defs>
          <rect width="120" height="120" fill="url(#lahoreSky)" />
          <circle cx="88" cy="40" r="14" fill="#FDE6C4" fillOpacity="0.45" />
          {/* Distant skyline */}
          <path
            d="M0 90 L16 86 L28 92 L46 84 L74 87 L94 82 L120 88 L120 120 L0 120 Z"
            fill="#231D1E"
          />
          {/* Minar-e-Pakistan silhouette */}
          <path d="M58 24 L62 24 L64 78 L56 78 Z" fill="#2E2623" />
          <ellipse cx="60" cy="24" rx="4.5" ry="2.2" fill="#463832" />
          <path d="M60 15 L61.2 23 L58.8 23 Z" fill="#3D312C" />
          <path d="M51 78 Q60 66 69 78 L75 94 L45 94 Z" fill="#3A2F2A" />
          <path d="M35 94 L85 94 L92 104 L28 104 Z" fill="#1F1918" />
          {/* Foreground lawn */}
          <rect x="0" y="102" width="120" height="18" fill="#171619" />
          <path d="M10 102 Q24 94 36 102 Z" fill="#252B22" />
          <path d="M84 102 Q98 92 114 102 Z" fill="#252B22" />
        </svg>
      </div>
    );
  }

  if (variant === 'mountains') {
    return (
      <div
        className={`relative overflow-hidden rounded-xl border border-white/10 bg-[#151D2A] shrink-0 ${className}`}
        aria-hidden="true"
      >
        <svg viewBox="0 0 120 120" className="h-full w-full" preserveAspectRatio="xMidYMid slice">
          <defs>
            <linearGradient id="hunzaSky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1E3A5F" />
              <stop offset="65%" stopColor="#4E6F8D" />
              <stop offset="100%" stopColor="#1B2330" />
            </linearGradient>
          </defs>
          <rect width="120" height="120" fill="url(#hunzaSky)" />
          <path d="M0 90 L32 42 L60 76 L88 30 L120 82 L120 120 L0 120 Z" fill="#1C2534" />
          <path d="M88 30 L76 50 L85 46 L94 52 L100 48 Z" fill="#E2E8F0" fillOpacity="0.85" />
          <path d="M32 42 L23 56 L32 52 L41 58 Z" fill="#CBD5E1" fillOpacity="0.7" />
          <path d="M0 96 Q45 84 120 96 L120 120 L0 120 Z" fill="#121822" />
        </svg>
      </div>
    );
  }

  if (variant === 'apartment') {
    return (
      <div
        className={`relative overflow-hidden rounded-xl border border-white/10 bg-[#1B1C24] shrink-0 ${className}`}
        aria-hidden="true"
      >
        <svg viewBox="0 0 120 120" className="h-full w-full" preserveAspectRatio="xMidYMid slice">
          <defs>
            <linearGradient id="aptSky" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#2B2335" />
              <stop offset="100%" stopColor="#161820" />
            </linearGradient>
          </defs>
          <rect width="120" height="120" fill="url(#aptSky)" />
          <rect x="20" y="34" width="44" height="86" fill="#232632" />
          <rect x="64" y="50" width="38" height="70" fill="#1B1E28" />
          <rect x="28" y="46" width="10" height="10" rx="1" fill="#F59E0B" fillOpacity="0.75" />
          <rect x="44" y="46" width="10" height="10" rx="1" fill="#374151" />
          <rect x="28" y="64" width="10" height="10" rx="1" fill="#374151" />
          <rect x="44" y="64" width="10" height="10" rx="1" fill="#F59E0B" fillOpacity="0.6" />
          <rect x="72" y="62" width="10" height="10" rx="1" fill="#E0243C" fillOpacity="0.65" />
          <rect x="86" y="62" width="8" height="10" rx="1" fill="#374151" />
          <rect x="72" y="80" width="10" height="10" rx="1" fill="#F59E0B" fillOpacity="0.55" />
        </svg>
      </div>
    );
  }

  return (
    <div
      className={`relative overflow-hidden rounded-xl border border-white/10 bg-[#1B1920] shrink-0 ${className}`}
      aria-hidden="true"
    >
      <svg viewBox="0 0 120 120" className="h-full w-full">
        <defs>
          <linearGradient id="nightCover" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#3B1520" />
            <stop offset="100%" stopColor="#14151C" />
          </linearGradient>
        </defs>
        <rect width="120" height="120" fill="url(#nightCover)" />
        <circle cx="88" cy="34" r="24" fill="#E0243C" fillOpacity="0.22" />
        <path d="M0 84 Q40 68 80 84 T120 80 L120 120 L0 120 Z" fill="#121319" />
      </svg>
    </div>
  );
}
