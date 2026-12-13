import { Link } from 'react-router-dom';

const floatingItems = [
  { icon: '🍊', style: { top: '5%',  left: '1%',  fontSize: '3rem',   transform: 'rotate(-14deg)', opacity: 0.55 } },
  { icon: '🍋', style: { top: '15%', right: '2%', fontSize: '2.6rem',  transform: 'rotate(10deg)',  opacity: 0.5  } },
  { icon: '🥩', style: { top: '32%', left: '0.5%',fontSize: '2.8rem',  transform: 'rotate(6deg)',   opacity: 0.5  } },
  { icon: '🍇', style: { top: '42%', right: '1%', fontSize: '2.5rem',  transform: 'rotate(-8deg)',  opacity: 0.55 } },
  { icon: '🍎', style: { top: '58%', left: '2%',  fontSize: '2.9rem',  transform: 'rotate(12deg)',  opacity: 0.5  } },
  { icon: '🍖', style: { top: '72%', left: '1%',  fontSize: '2.7rem',  transform: 'rotate(-6deg)',  opacity: 0.5  } },
  { icon: '🍓', style: { top: '84%', right: '2%', fontSize: '2.5rem',  transform: 'rotate(14deg)',  opacity: 0.55 } },
  { icon: '🥭', style: { top: '6%',  right: '18%',fontSize: '1.8rem',  transform: 'rotate(-5deg)',  opacity: 0.25 } },
  { icon: '🍌', style: { top: '88%', left: '42%', fontSize: '1.9rem',  transform: 'rotate(8deg)',   opacity: 0.25 } },
  { icon: '🥦', style: { top: '62%', right: '1%', fontSize: '2.4rem',  transform: 'rotate(-10deg)', opacity: 0.45 } },
  { icon: '🍍', style: { top: '76%', right: '1%', fontSize: '2.5rem',  transform: 'rotate(-8deg)',  opacity: 0.4  } },
  { icon: '🥩', style: { top: '22%', right: '1%', fontSize: '2.2rem',  transform: 'rotate(-12deg)', opacity: 0.35 } },
];

const categories = [
  { label: 'Fresh',        emoji: '✅', desc: 'Vibrant color, firm texture — safe to buy.',       bg: 'bg-emerald-50', border: 'border-emerald-200', text: 'text-emerald-700' },
  { label: 'Questionable', emoji: '🔍', desc: 'Mixed cues — inspect closely before purchase.',   bg: 'bg-amber-50',   border: 'border-amber-200',   text: 'text-amber-700'   },
  { label: 'Overripe',     emoji: '⚠️', desc: 'Past peak — use in cooking or consume soon.',     bg: 'bg-orange-50',  border: 'border-orange-200',  text: 'text-orange-700'  },
  { label: 'Spoiled',      emoji: '🚫', desc: 'Signs of spoilage — avoid purchase.',             bg: 'bg-rose-50',    border: 'border-rose-200',    text: 'text-rose-700'    },
];

const features = [
  { icon: '🤖', title: 'AI-Powered Analysis',      desc: 'Visual freshness classification using image-based AI assessment.' },
  { icon: '📊', title: 'Confidence Score',          desc: 'Each result includes a reliability score so you know how certain the AI is.' },
  { icon: '⏱️', title: 'Freshness Estimate',        desc: 'Get an estimated remaining consumable window — "2–3 days", "Use today".' },
  { icon: '📄', title: 'PDF Report',                desc: 'Download a full assessment report with image, classification, and recommendation.' },
  { icon: '🔁', title: 'Feedback System',           desc: 'Report incorrect predictions to help improve the model over time.' },
  { icon: '🌙', title: 'Dark & Color Blind Mode',   desc: 'Accessibility-first design with dark mode and deuteranopia-safe palette.' },
];

export default function HomePage() {
  return (
    <div className="relative min-h-screen overflow-hidden bg-[#edf4ee]">

      {/* Decorative circles */}
      <div className="pointer-events-none absolute -left-28 -top-10 h-[400px] w-[400px] rounded-full border border-[#d2dfcd] bg-[#dfe9d9]/70" />
      <div className="pointer-events-none absolute -right-20 top-0 h-[280px] w-[280px] rounded-full border border-[#d2dfcd] bg-[#dfe9d9]/70" />
      <div className="pointer-events-none absolute bottom-[-60px] left-[38%] h-[240px] w-[240px] rounded-full border border-[#d2dfcd] bg-[#dfe9d9]/55" />
      <div className="pointer-events-none absolute bottom-32 right-[-50px] h-[320px] w-[320px] rounded-full border border-[#d2dfcd] bg-[#dfe9d9]/55" />

      {/* Floating food emojis */}
      {floatingItems.map((item, i) => (
        <div key={i} className="pointer-events-none absolute select-none" style={item.style} aria-hidden="true">
          {item.icon}
        </div>
      ))}

      <div className="relative z-10">

        {/* ── Nav ───────────────────────────────────────────────────────── */}
        <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-6">
          <div className="flex items-center gap-3 rounded-[1.25rem] border border-[#cfe1d2] bg-[#f0f5f0] px-4 py-2.5 shadow-sm">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#2e8b5d] text-xl font-black text-white">
              🍊
            </div>
            <div>
              <p className="text-lg font-black tracking-[-0.05em] text-[#1d3f2f]">SURI</p>
              <p className="text-[0.65rem] font-medium uppercase tracking-widest text-[#4a7a5e]">AI Freshness Assessment</p>
            </div>
          </div>

          <nav className="flex items-center gap-3">
            <Link
              to="/login"
              className="rounded-xl border border-[#cfe1d2] bg-[#f0f5f0] px-5 py-2.5 text-sm font-semibold text-[#2e8b5d] transition hover:bg-[#e0ede0]"
            >
              Sign In
            </Link>
            <Link
              to="/register"
              className="rounded-xl bg-[#2e8b5d] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#236b49]"
            >
              Get Started →
            </Link>
          </nav>
        </header>

        {/* ── Hero ──────────────────────────────────────────────────────── */}
        <main className="mx-auto max-w-6xl px-6 pb-24 pt-12">
          <section className="grid gap-14 lg:grid-cols-2 lg:items-center">

            {/* Left — copy */}
            <div>
              <span className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-100 px-3.5 py-1 text-xs font-semibold text-emerald-700">
                🤖 AI-Assisted Image-Based Assessment
              </span>

              <h1 className="mt-6 text-5xl font-extrabold leading-[1.08] tracking-[-0.03em] text-[#1f2d27]">
                See freshness.<br />
                <span className="text-[#2e8b5d]">Choose better.</span>
              </h1>

              <p className="mt-5 max-w-lg text-base leading-7 text-[#415947]">
                SURI uses AI to analyze images of fruits and meat — classifying freshness,
                estimating shelf life, and helping you make safer buying decisions in seconds.
              </p>

              <div className="mt-8 flex flex-wrap gap-3">
                <Link
                  to="/register"
                  className="rounded-2xl bg-[#2e8b5d] px-7 py-3.5 text-base font-bold text-white shadow-[0_8px_24px_rgba(46,139,93,0.35)] transition hover:bg-[#236b49]"
                >
                  Try it free →
                </Link>
                <Link
                  to="/login"
                  className="rounded-2xl border border-[#cfe1d2] bg-[#f0f5f0] px-7 py-3.5 text-base font-semibold text-[#2e8b5d] transition hover:bg-[#e0ede0]"
                >
                  Sign in
                </Link>
              </div>

              {/* Result categories */}
              <div className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {categories.map(({ label, emoji, desc, bg, border, text }) => (
                  <div key={label} className={`rounded-2xl border ${border} ${bg} p-3.5`}>
                    <p className={`text-base font-bold ${text}`}>{emoji} {label}</p>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600">{desc}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Right — mock assessment card */}
            <div className="rounded-[2rem] border border-[#dfe7df] bg-[#f5f7f5]/90 p-6 shadow-[0_20px_50px_rgba(32,61,44,0.1)]">

              {/* Header */}
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-emerald-600">Assessment Preview</p>
                <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-700">Live Demo</span>
              </div>

              {/* Product image mock */}
              <div className="mt-4 overflow-hidden rounded-2xl border border-[#dfe7df] bg-[#1e2d24]">
                <div className="relative flex h-48 items-center justify-center">
                  <div className="absolute inset-0 bg-[radial-gradient(circle_at_40%_40%,_rgba(46,139,93,0.18),_transparent_60%)]" />
                  <span className="text-8xl drop-shadow-lg">🍎</span>
                  <div className="pointer-events-none absolute inset-6 rounded-2xl border-2 border-white/20" />
                </div>
              </div>

              {/* Result */}
              <div className="mt-4 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs text-emerald-600">Classification</p>
                    <p className="text-xl font-black text-emerald-800">Fresh</p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-emerald-600">Confidence</p>
                    <p className="text-xl font-black text-emerald-800">92%</p>
                  </div>
                </div>
              </div>

              {/* Score bar */}
              <div className="mt-4">
                <div className="mb-1.5 flex justify-between text-xs text-slate-500">
                  <span>Freshness score</span><span className="font-semibold text-slate-700">92%</span>
                </div>
                <div className="h-2.5 rounded-full bg-slate-200">
                  <div className="h-2.5 w-[92%] rounded-full bg-emerald-500" />
                </div>
              </div>

              {/* Info row */}
              <div className="mt-4 grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-slate-200 bg-white p-3">
                  <p className="text-xs text-slate-500">Estimate</p>
                  <p className="mt-0.5 text-sm font-bold text-slate-800">3–5 days</p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-white p-3">
                  <p className="text-xs text-slate-500">Recommendation</p>
                  <p className="mt-0.5 text-sm font-bold text-emerald-700">✅ Buy</p>
                </div>
              </div>

              <p className="mt-4 text-center text-xs text-slate-400">
                🍊 Apple · Fruit · {new Date().toLocaleDateString()}
              </p>
            </div>
          </section>

          {/* ── Features grid ─────────────────────────────────────────── */}
          <section className="mt-24">
            <div className="mb-10 text-center">
              <p className="text-xs font-semibold uppercase tracking-[0.15em] text-emerald-600">What SURI offers</p>
              <h2 className="mt-2 text-3xl font-bold tracking-[-0.02em] text-[#1f2d27]">Everything you need to assess freshness</h2>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {features.map(({ icon, title, desc }) => (
                <div
                  key={title}
                  className="rounded-2xl border border-[#dfe7df] bg-[#f5f7f5]/90 p-5 shadow-sm transition hover:shadow-md hover:-translate-y-0.5"
                >
                  <span className="text-2xl">{icon}</span>
                  <p className="mt-3 text-sm font-semibold text-[#1f2d27]">{title}</p>
                  <p className="mt-1 text-sm leading-relaxed text-[#415947]">{desc}</p>
                </div>
              ))}
            </div>
          </section>

          {/* ── CTA banner ────────────────────────────────────────────── */}
          <section className="mt-20 overflow-hidden rounded-[2rem] bg-[#2e8b5d] px-8 py-12 text-center shadow-[0_20px_50px_rgba(46,139,93,0.3)]">
            <p className="text-4xl">🍊🥩🍋🍎</p>
            <h2 className="mt-4 text-2xl font-bold tracking-[-0.02em] text-white">
              Know your freshness.
            </h2>
            <p className="mt-3 text-sm text-[#a8d5be]">
              Join SURI and start making smarter, safer food decisions today.
            </p>
            <Link
              to="/register"
              className="mt-7 inline-block rounded-2xl bg-white px-8 py-3.5 font-bold text-[#2e8b5d] shadow-sm transition hover:bg-emerald-50"
            >
              Create a free account →
            </Link>
          </section>

          {/* ── Footer ────────────────────────────────────────────────── */}
          <footer className="mt-14 flex flex-col items-center gap-2 text-center text-xs text-[#6b8f76]">
            <div className="flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#2e8b5d] text-sm font-black text-white">🍊</div>
              <span className="font-bold text-[#1d3f2f]">SURI</span>
              <span>· AI Freshness Assessment</span>
            </div>
            <p>© {new Date().getFullYear()} SURI. Built for smarter food decisions.</p>
          </footer>
        </main>
      </div>
    </div>
  );
}
