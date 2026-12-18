import { Icon } from '@iconify/react';
import { PRODUCTS } from '../lib/freshness';

// Fixed colours so the cards keep their contrast in dark mode too.
const CATEGORIES = [
  {
    key: 'fruit',
    title: 'Fruits',
    text: 'Take or upload a photo of the fruit. SURI tells you which fruit it is and how fresh it looks.',
    bg: 'bg-[#1E5A43]',
    ring: 'focus-visible:outline-[#1E5A43]',
    art: ['noto:banana', 'noto:mango', 'noto:red-apple', 'noto:grapes', 'noto:tangerine'],
  },
  {
    key: 'meat',
    title: 'Meat',
    text: 'Take or upload a photo of the cut. SURI tells you whether it is pork or beef and how fresh it looks.',
    bg: 'bg-[#7A2E35]',
    ring: 'focus-visible:outline-[#7A2E35]',
    art: ['noto:cut-of-meat', 'noto:bacon', 'noto:cut-of-meat'],
  },
];

// Where each piece sits in the top of the card, as a share of the card's width.
const PILES = {
  5: [
    { left: '2%', top: '14%', size: 26, rotate: -16 },
    { left: '26%', top: '0%', size: 30, rotate: 6 },
    { left: '55%', top: '10%', size: 24, rotate: -8 },
    { left: '14%', top: '44%', size: 22, rotate: 12 },
    { left: '74%', top: '-4%', size: 20, rotate: 20 },
  ],
  3: [
    { left: '4%', top: '6%', size: 36, rotate: -12 },
    { left: '42%', top: '26%', size: 32, rotate: 8 },
    { left: '64%', top: '-6%', size: 28, rotate: 24 },
  ],
};

export default function CategoryPicker({ onPick }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:min-h-[min(calc(100dvh-16rem),620px)]">
      {CATEGORIES.map((cat) => {
        const examples = PRODUCTS.filter((p) => p.type === cat.key);
        return (
          <button
            key={cat.key}
            type="button"
            onClick={() => onPick(cat.key)}
            className={`group relative flex flex-col overflow-hidden rounded-2xl ${cat.bg} p-5 text-left text-white transition hover:-translate-y-0.5 hover:shadow-tag focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-4 ${cat.ring} sm:p-6`}
          >
            <span aria-hidden="true" className="pointer-events-none relative -mx-5 -mt-5 mb-3 block min-h-[11rem] flex-1 overflow-hidden sm:-mx-6 sm:-mt-6 sm:min-h-[14rem]">
              {cat.art.map((icon, i) => {
                const spot = PILES[cat.art.length][i];
                return (
                  <Icon
                    key={`${icon}-${i}`}
                    icon={icon}
                    className="absolute drop-shadow-[0_8px_10px_rgba(0,0,0,0.25)] transition duration-300 group-hover:scale-105"
                    style={{
                      left: spot.left,
                      top: spot.top,
                      width: `${spot.size}%`,
                      height: 'auto',
                      aspectRatio: '1 / 1',
                      transform: `rotate(${spot.rotate}deg)`,
                    }}
                  />
                );
              })}
            </span>

            <span className="relative">
              <span className="flex items-center justify-between gap-3">
                <span className="text-3xl font-extrabold sm:text-4xl">{cat.title}</span>
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/15 transition group-hover:bg-white/25">
                  <Icon icon="lucide:arrow-right" className="h-5 w-5 transition group-hover:translate-x-0.5" />
                </span>
              </span>
              <span className="mt-1 block max-w-md text-white/85">{cat.text}</span>
              <span className="mt-4 flex flex-wrap gap-2">
                {examples.map((p) => (
                  <span key={p.name} className="rounded-full border border-white/40 px-3 py-1 text-sm font-semibold">
                    {p.name}
                  </span>
                ))}
              </span>
            </span>
          </button>
        );
      })}
    </div>
  );
}
