'use client';

/**
 * TierBadge displays the user's subscription tier and daily message limit.
 *
 * Shows a visual badge with the tier name and the daily credit allocation.
 *
 * Requirements: 12.6
 */

export interface TierBadgeProps {
  tier: 'guest' | 'free';
  dailyLimit: number;
}

export function TierBadge({ tier, dailyLimit }: TierBadgeProps) {
  const tierLabel = tier === 'guest' ? 'Guest' : 'Free';

  const badgeColor =
    tier === 'guest'
      ? 'bg-muted text-muted-foreground border-border'
      : 'bg-primary/10 text-primary border-primary/20';

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium ${badgeColor}`}
      aria-label={`${tierLabel} tier with ${dailyLimit} messages per day`}
    >
      {tierLabel} · {dailyLimit}/day
    </span>
  );
}
