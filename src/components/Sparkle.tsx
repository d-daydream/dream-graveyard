import { memo } from 'react';

/** Small four-point watercolor star used beside the greeting heading. */
export const Sparkle = memo(function Sparkle({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 20 20" aria-hidden="true" focusable="false">
      <path
        d="M10 0 C11 6 14 9 20 10 C14 11 11 14 10 20 C9 14 6 11 0 10 C6 9 9 6 10 0 Z"
        fill="#ffd98a"
        filter="url(#wc-edge)"
      />
    </svg>
  );
});
