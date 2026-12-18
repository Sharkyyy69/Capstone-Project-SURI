import { Link } from 'react-router-dom';
import { Icon } from '@iconify/react';
import { Shape } from '../components/FreshnessMark';
import { describeResult, TONE_CLASSES } from '../lib/freshness';

// Three sample results, hung like price tags at a stall.
const SAMPLE_TAGS = [
  { item: 'Mango', type: 'fruit', result: 'Fresh', score: 86, tilt: '-rotate-3', offset: 'lg:translate-x-0' },
  { item: 'Pork', type: 'meat', result: 'Questionable', score: 58, tilt: 'rotate-2', offset: 'lg:translate-x-10' },
  { item: 'Banana', type: 'fruit', result: 'Spoiled', score: 22, tilt: '-rotate-1', offset: 'lg:-translate-x-4' },
];

const STEPS = [
  { icon: 'lucide:camera', title: 'Take a photo', text: 'Point your phone at the fruit or meat cut you want to buy. SURI works out what it is.' },
  { icon: 'lucide:hand', title: 'Answer three questions', text: 'Tell SURI how it feels and smells. A photo can’t show those.' },
  { icon: 'lucide:tag', title: 'Read the result', text: 'Fresh, overripe or less fresh, or spoiled, with a score and what to do.' },
];

const PRODUCTS = ['Lakatan banana', 'Fuji apple', 'Orange', 'Carabao mango', 'Red Globe grapes', 'Pork', 'Beef'];

function SampleTag({ item, type, result, score, tilt, offset }) {
  const state = describeResult(result, type);
  const tone = TONE_CLASSES[state.tone];
  return (
    <div className={`relative w-72 ${tilt} ${offset} rounded-xl border-2 ${tone.border} bg-paper shadow-tag`}>
      {/* the hole a tag hangs from */}
      <span className="absolute -top-2 left-1/2 h-4 w-4 -translate-x-1/2 rounded-full border-2 border-line bg-mist" />
      <div className={`flex items-center gap-3 rounded-t-[10px] px-4 py-3 ${tone.bg}`}>
        <span className={tone.text}><Shape shape={state.shape} className="h-9 w-9" /></span>
        <span>
          <span className="block text-sm font-semibold text-muted">{item}</span>
          <span className={`block text-3xl font-extrabold leading-none ${tone.text}`}>{state.label}</span>
        </span>
      </div>
      <div className="px-4 py-3">
        <p className="text-lg font-bold">{state.advice}</p>
        <p className="text-sm text-muted">Freshness score {score} / 100</p>
      </div>
    </div>
  );
}

export default function HomePage() {
  return (
    <div className="min-h-[100dvh] bg-mist text-ink">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4">
        <Link to="/" className="flex items-center gap-2.5">
          <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#1E5A43] text-white">
            <Icon icon="lucide:leaf" className="h-6 w-6" />
          </span>
          <span className="text-2xl font-extrabold tracking-tight">SURI</span>
        </Link>
        <nav className="flex items-center gap-2">
          <Link to="/login" className="flex h-11 items-center rounded-lg px-4 font-bold hover:bg-paper">Sign in</Link>
          <Link to="/register" className="flex h-11 items-center rounded-lg bg-ink px-4 font-bold text-paper">Create account</Link>
        </nav>
      </header>

      <main>
        <section className="mx-auto grid max-w-6xl items-center gap-12 px-5 pb-16 pt-8 lg:grid-cols-[1.1fr_1fr] lg:pt-14">
          <div>
            <h1 className="text-5xl font-extrabold leading-[1.02] tracking-tight sm:text-6xl">
              Check it before you buy it.
            </h1>
            <p className="mt-5 max-w-xl text-xl text-muted">
              SURI looks at a photo of fruit or meat from the market and tells you, in large plain words, whether it looks fresh.
              Made for shoppers who find colour changes hard to see.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/register" className="flex h-14 items-center gap-2 rounded-lg bg-mango px-6 text-lg font-bold text-mango-ink hover:brightness-95">
                <Icon icon="lucide:camera" className="h-6 w-6" />
                Start checking
              </Link>
              <Link to="/login" className="flex h-14 items-center rounded-lg border-2 border-line bg-paper px-6 text-lg font-bold hover:border-ink">
                I have an account
              </Link>
            </div>
          </div>

          <div className="flex flex-col items-center gap-6 lg:items-start" aria-label="Example results">
            {SAMPLE_TAGS.map((tag) => <SampleTag key={tag.item} {...tag} />)}
          </div>
        </section>

        <section className="border-y border-line bg-paper">
          <div className="mx-auto max-w-6xl px-5 py-14">
            <h2 className="text-3xl font-extrabold tracking-tight">How a check works</h2>
            <ol className="mt-8 grid gap-8 md:grid-cols-3">
              {STEPS.map((step, i) => (
                <li key={step.title} className="flex gap-4">
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#1E5A43] text-xl font-extrabold text-white">
                    {i + 1}
                  </span>
                  <span>
                    <span className="flex items-center gap-2 text-xl font-bold">
                      <Icon icon={step.icon} className="h-5 w-5 text-leaf" />
                      {step.title}
                    </span>
                    <span className="mt-1 block text-muted">{step.text}</span>
                  </span>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="mx-auto grid max-w-6xl gap-10 px-5 py-14 md:grid-cols-2">
          <div>
            <h2 className="text-3xl font-extrabold tracking-tight">Readable without colour</h2>
            <p className="mt-3 text-lg text-muted">
              Every result has a shape and a word as well as a colour. Text can be made larger from your profile.
            </p>
            <ul className="mt-5 space-y-3">
              {[['Fresh', 'fruit'], ['Overripe', 'fruit'], ['Spoiled', 'fruit']].map(([r, t]) => {
                const state = describeResult(r, t);
                return (
                  <li key={r} className="flex items-center gap-3 text-xl font-bold">
                    <span className={TONE_CLASSES[state.tone].text}><Shape shape={state.shape} className="h-7 w-7" /></span>
                    {r === 'Overripe' ? 'Overripe or less fresh' : state.label}
                  </li>
                );
              })}
            </ul>
          </div>
          <div>
            <h2 className="text-3xl font-extrabold tracking-tight">What SURI can check</h2>
            <ul className="mt-5 flex flex-wrap gap-2">
              {PRODUCTS.map((p) => (
                <li key={p} className="rounded-lg border-2 border-line bg-paper px-3 py-1.5 text-lg font-semibold">{p}</li>
              ))}
            </ul>
            <p className="mt-5 text-muted">
              SURI judges what a photo shows, plus your answers about touch and smell. It does not replace a food safety inspection.
              If food smells or looks unsafe, don’t eat it.
            </p>
          </div>
        </section>
      </main>

      <footer className="border-t border-line">
        <p className="mx-auto max-w-6xl px-5 py-6 text-muted">
          SURI is a capstone project for market shoppers in Barangay Makiling, Calamba City.
        </p>
      </footer>
    </div>
  );
}
