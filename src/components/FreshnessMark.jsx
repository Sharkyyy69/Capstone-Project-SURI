import { describeResult, TONE_CLASSES } from '../lib/freshness';

// The shape that stands for a freshness state: full circle, half circle, or cross.
export function Shape({ shape, className = 'h-5 w-5' }) {
  if (shape === 'circle') {
    return (
      <svg viewBox="0 0 20 20" className={className} aria-hidden="true">
        <circle cx="10" cy="10" r="8" fill="currentColor" />
      </svg>
    );
  }
  if (shape === 'half') {
    return (
      <svg viewBox="0 0 20 20" className={className} aria-hidden="true">
        <circle cx="10" cy="10" r="7.5" fill="none" stroke="currentColor" strokeWidth="2" />
        <path d="M10 2.5a7.5 7.5 0 0 0 0 15z" fill="currentColor" />
      </svg>
    );
  }
  if (shape === 'cross') {
    return (
      <svg viewBox="0 0 20 20" className={className} aria-hidden="true">
        <path d="M4 4l12 12M16 4L4 16" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" />
      </svg>
    );
  }
  return null;
}

// Small inline badge for lists: shape + word.
export default function FreshnessMark({ result, productType, size = 'sm' }) {
  const state = describeResult(result, productType);
  const tone = TONE_CLASSES[state.tone];
  const big = size === 'lg';
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border ${tone.border} ${tone.bg} ${tone.text} font-bold ${big ? 'px-3 py-1.5 text-lg' : 'px-2 py-0.5 text-sm'}`}
    >
      <Shape shape={state.shape} className={big ? 'h-5 w-5' : 'h-3.5 w-3.5'} />
      {state.label}
    </span>
  );
}
