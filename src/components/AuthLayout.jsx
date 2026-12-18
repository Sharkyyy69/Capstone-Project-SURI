import { Link } from 'react-router-dom';
import { Icon } from '@iconify/react';
import { Shape } from './FreshnessMark';

// Shared frame for sign-in, sign-up and password reset.
// The left panel (wide screens only) shows what a SURI result looks like.
export default function AuthLayout({ title, subtitle, back, children, footer }) {
  return (
    <div className="flex min-h-[100dvh] bg-mist text-ink">
      <aside className="relative hidden w-[44%] flex-col justify-between overflow-hidden bg-[#1E5A43] px-12 py-10 text-white lg:flex">
        <Link to="/" className="flex items-center gap-2.5">
          <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-white text-leaf">
            <Icon icon="lucide:leaf" className="h-6 w-6" />
          </span>
          <span className="text-2xl font-extrabold tracking-tight">SURI</span>
        </Link>

        <div>
          <p className="max-w-md text-5xl font-extrabold leading-[1.05] tracking-tight">Check it before you buy it.</p>
          <p className="mt-4 max-w-sm text-lg text-white/85">
            Take a photo of fruit or meat at the market. SURI tells you how fresh it looks.
          </p>
        </div>

        {/* A sample result, drawn like a stall price tag */}
        <div className="w-72 -rotate-2 rounded-xl bg-paper text-ink shadow-[0_18px_40px_-12px_rgba(0,0,0,0.45)]" aria-hidden="true">
          <div className="flex items-center gap-3 rounded-t-xl bg-leaf-soft px-4 py-3">
            <span className="text-leaf"><Shape shape="circle" className="h-9 w-9" /></span>
            <span>
              <span className="block text-sm font-semibold text-muted">Mango</span>
              <span className="block text-3xl font-extrabold leading-none text-leaf">Fresh</span>
            </span>
          </div>
          <div className="px-4 py-3">
            <p className="text-lg font-bold">Good to buy.</p>
            <p className="text-sm text-muted">Freshness score 86 / 100</p>
          </div>
        </div>
      </aside>

      <main className="flex flex-1 items-start justify-center px-5 py-8 sm:items-center">
        <div className="w-full max-w-md">
          <div className="mb-8 flex items-center justify-between">
            <Link to="/" className="flex items-center gap-2 lg:invisible">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#1E5A43] text-white">
                <Icon icon="lucide:leaf" className="h-5 w-5" />
              </span>
              <span className="text-xl font-extrabold tracking-tight">SURI</span>
            </Link>
            {back}
          </div>

          <h1 className="text-4xl font-extrabold tracking-tight">{title}</h1>
          {subtitle && <p className="mt-2 text-lg text-muted">{subtitle}</p>}

          <div className="mt-6">{children}</div>

          {footer && <div className="mt-8 border-t border-line pt-5 text-muted">{footer}</div>}
        </div>
      </main>
    </div>
  );
}

export function Notice({ tone = 'error', children }) {
  const cls = tone === 'error'
    ? 'border-plum bg-plum-soft text-plum'
    : 'border-leaf bg-leaf-soft text-ink';
  return (
    <p role={tone === 'error' ? 'alert' : 'status'} className={`mb-5 rounded-lg border-2 px-4 py-3 font-semibold ${cls}`}>
      {children}
    </p>
  );
}

export const primaryButton =
  'flex h-12 w-full items-center justify-center rounded-lg bg-mango px-5 text-lg font-bold text-mango-ink transition hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-60';
export const linkButton = 'font-bold text-leaf underline underline-offset-4 hover:text-ink';
