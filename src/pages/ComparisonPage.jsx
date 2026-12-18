/**
 * ComparisonPage — side-by-side comparison of two assessments.
 * Users pick two from their history to see which is fresher.
 */
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Icon } from '@iconify/react';
import api from '../lib/api';
import AppShell from '../components/AppShell';
import FreshnessMark from '../components/FreshnessMark';
import { describeResult, TONE_CLASSES } from '../lib/freshness';

function formatDate(iso) {
  return new Date(iso).toLocaleString('en-PH', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
}

function optionLabel(h) {
  return `${h.itemName}, ${describeResult(h.result, h.productType).label.toLowerCase()}, ${formatDate(h.createdAt)}`;
}

function Side({ letter, assessment, history, value, other, onChange, disabled }) {
  const state = assessment ? describeResult(assessment.result, assessment.productType) : null;
  const tone = state ? TONE_CLASSES[state.tone] : null;
  const score = assessment ? Math.max(0, Math.min(100, assessment.score || 0)) : 0;

  return (
    <section className="flex flex-col gap-3">
      <label className="block">
        <span className="font-bold">Check {letter}</span>
        <select
          value={value}
          onChange={(e) => onChange(e.target.value)}
          disabled={disabled}
          className="mt-1 h-12 w-full rounded-lg border-2 border-line bg-paper px-3 text-ink outline-none focus:border-ink"
        >
          <option value="">Choose a check</option>
          {history.map((h) => (
            <option key={h.id} value={h.id} disabled={h.id === other}>{optionLabel(h)}</option>
          ))}
        </select>
      </label>

      {assessment ? (
        <div className={`flex-1 overflow-hidden rounded-xl border-2 ${tone.border} bg-paper`}>
          {assessment.imageUrl && (
            <img src={assessment.imageUrl} alt={`Photo of ${assessment.itemName}`} className="h-44 w-full bg-mist object-cover" />
          )}
          <div className="space-y-3 px-4 py-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-2xl font-extrabold">{assessment.itemName}</p>
                <p className="text-sm text-muted">{formatDate(assessment.createdAt)}</p>
              </div>
              <FreshnessMark result={assessment.result} productType={assessment.productType} size="lg" />
            </div>
            <div>
              <div className="flex items-baseline justify-between">
                <span className="font-semibold text-muted">Freshness score</span>
                <span className="text-xl font-extrabold">{score}<span className="text-sm font-semibold text-muted"> / 100</span></span>
              </div>
              <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-mist">
                <div className={`h-full ${tone.fill}`} style={{ width: `${score}%` }} />
              </div>
            </div>
            <p className="font-semibold">{assessment.recommendation}</p>
          </div>
        </div>
      ) : (
        <div className="flex min-h-[14rem] flex-1 items-center justify-center rounded-xl border-2 border-dashed border-line bg-paper px-4 text-center text-muted">
          Choose a check from the list above.
        </div>
      )}
    </section>
  );
}

function Verdict({ a, b }) {
  const diff = a.score - b.score;
  let text;
  if (diff === 0) text = 'Both have the same freshness score.';
  else {
    const fresher = diff > 0 ? 'A' : 'B';
    const item = diff > 0 ? a.itemName : b.itemName;
    text = `Check ${fresher} (${item.toLowerCase()}) scores ${Math.abs(diff)} ${Math.abs(diff) === 1 ? 'point' : 'points'} higher.`;
  }
  return (
    <p className="flex items-center gap-3 rounded-xl bg-ink px-5 py-4 text-lg font-bold text-paper">
      <Icon icon="lucide:scale" className="h-6 w-6 shrink-0" />
      {text}
    </p>
  );
}

export default function ComparisonPage() {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [idA, setIdA] = useState('');
  const [idB, setIdB] = useState('');

  useEffect(() => {
    api.get('/assessments/history')
      .then((r) => setHistory(r.data || []))
      .catch(() => setError('Your checks could not be loaded. Refresh the page to try again.'))
      .finally(() => setLoading(false));
  }, []);

  const a = history.find((h) => h.id === idA) || null;
  const b = history.find((h) => h.id === idB) || null;

  return (
    <AppShell>
      <h1 className="text-3xl font-extrabold tracking-tight">Compare two checks</h1>
      <p className="mt-1 text-muted">Useful when choosing between two pieces at the stall.</p>

      {error && <p role="alert" className="mt-4 rounded-lg border-2 border-plum bg-plum-soft px-4 py-3 font-semibold text-plum">{error}</p>}

      {!loading && !error && history.length < 2 ? (
        <div className="mt-5 rounded-xl border-2 border-dashed border-line bg-paper px-5 py-8 text-center">
          <p className="text-lg font-bold">You need at least two checks to compare</p>
          <p className="mt-1 text-muted">You have {history.length} so far.</p>
          <Link to="/assess" className="mt-4 inline-flex h-12 items-center gap-2 rounded-lg bg-mango px-5 font-bold text-mango-ink">
            <Icon icon="lucide:camera" className="h-5 w-5" />
            Check a product
          </Link>
        </div>
      ) : (
        <div className="mt-5 space-y-4">
          {a && b && <Verdict a={a} b={b} />}
          <div className="grid gap-5 md:grid-cols-2">
            <Side letter="A" assessment={a} history={history} value={idA} other={idB} onChange={setIdA} disabled={loading} />
            <Side letter="B" assessment={b} history={history} value={idB} other={idA} onChange={setIdB} disabled={loading} />
          </div>
        </div>
      )}
    </AppShell>
  );
}
