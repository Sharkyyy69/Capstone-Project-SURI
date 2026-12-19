import { Icon } from '@iconify/react';

export function Panel({ title, children, className = '' }) {
  return (
    <section className={`rounded-lg border border-line ${className}`}>
      {title && <h2 className="border-b border-line px-4 py-3 font-bold">{title}</h2>}
      {children}
    </section>
  );
}

export function Table({ head, children, empty }) {
  return (
    <div className="overflow-x-auto rounded-lg border border-line">
      <table className="w-full min-w-[640px] border-collapse text-left">
        <thead className="bg-mist text-sm text-muted">
          <tr>
            {head.map((h) => (
              <th key={h} scope="col" className="whitespace-nowrap px-4 py-2.5 font-semibold">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-line">{children}</tbody>
      </table>
      {empty && <p className="px-4 py-8 text-center text-muted">{empty}</p>}
    </div>
  );
}

export function Thumb({ src, type }) {
  return (
    <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-md bg-mist">
      {src ? (
        <img src={src} alt="" className="h-full w-full object-cover" />
      ) : (
        <Icon icon={type === 'meat' ? 'lucide:beef' : 'lucide:apple'} className="h-5 w-5 text-muted" />
      )}
    </span>
  );
}

export function LoadError({ children }) {
  return <p role="alert" className="rounded-lg border-2 border-plum bg-plum-soft px-4 py-3 font-semibold text-plum">{children}</p>;
}

export function Loading() {
  return (
    <div className="space-y-2" aria-label="Loading">
      {[0, 1, 2, 3].map((i) => <div key={i} className="h-12 animate-pulse rounded-md bg-mist" />)}
    </div>
  );
}
