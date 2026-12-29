import type { SVGProps } from 'react';

/** A small sun and two quiet lines of water: Cove's visual signature. */
export function CoveMark({ className, ...props }: SVGProps<SVGSVGElement> & { className?: string }) {
  return <svg className={className} viewBox="0 0 32 32" fill="none" aria-hidden="true" {...props}>
    <circle cx="16" cy="7" r="2.25" fill="currentColor" />
    <path d="M5 17c4-4 8 4 12 0s8 4 12 0M5 23c4-4 8 4 12 0s8 4 12 0" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" />
  </svg>;
}
