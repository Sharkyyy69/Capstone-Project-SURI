/**
 * ComparisonPage — side-by-side comparison of two assessments.
 * Users pick two from their history and see all metrics diff'd.
 */
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../lib/api';
import BackButton from '../components/BackButton';

const statusColors = {
  Fresh:        'bg-emerald-100 text-emerald-700 border-emerald-200',
  Questionable: 'bg-amber-100 text-amber-700 border-amber-200',
  Spoiled:      'bg-rose-100 text-rose-700 border-rose-200',
  Overripe:     'bg-orange-100 text-orange-700 border-orange-200',
};

function ScoreBar({ score, color }) {
  return (
    <div className="mt-1 h-2.5 rounded-full bg-slate-200">
      <div className="h-2.5 rounded-full transition-all duration-500" style={{ width: `${score}%`, backgroundColor: color }} />
    </div>
  );
}

function AssessmentCard({ assessment, label, imageBase }) {
  if (!assessment) {
    return (
      <div className="flex h-full min-h-[260px] items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 text-sm text-slate-400">
        {label} not selected
      </div>
    );
  }

  const scoreColor = assessment.score >= 75 ? '#10b981' : assessment.score >= 55 ? '#f59e0b' : '#f43f5e';
  const imgSrc = assessment.imageUrl ? `${imageBase}${assessment.imageUrl}` : null;

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">{label}</p>

      {imgSrc && (
        <img src={imgSrc} alt={assessment.itemName} className="mt-3 h-36 w-full rounded-xl object-cover" />
      )}

      <div className="mt-4 space-y-3">
        <div>
          <p className="text-lg font-bold text-slate-900">{assessment.itemName}</p>
          <p className="text-sm capitalize text-slate-500">{assessment.productType}</p>
        </div>

        <span className={`inline-block rounded-full border px-3 py-1 text-xs font-semibold ${statusColors[assessment.result] || 'bg-slate-100 text-slate-700 border-slate-200'}`}>
          {assessment.result}
        </span>

        <div>
          <div className="flex justify-between text-sm text-slate-600">
            <span>Freshness score</span>
            <span className="font-bold" style={{ color: scoreColor }}>{assessment.score}%</span>
          </div>
          <ScoreBar score={assessment.score} color={scoreColor} />
        </div>

        <div className="rounded-xl bg-slate-50 p-3 text-sm text-slate-600">
          <span className="font-medium text-slate-800">Recommendation: </span>
          {assessment.recommendation}
        </div>

        <p className="text-xs text-slate-400">{new Date(assessment.createdAt).toLocaleString()}</p>
      </div>
    </div>
  );
}

function DiffRow({ label, a, b }) {
  const different = String(a) !== String(b);
  return (
    <tr className={different ? 'bg-amber-50' : ''}>
      <td className="py-2 pr-4 text-sm font-medium text-slate-500">{label}</td>
      <td className="py-2 pr-4 text-sm text-slate-900">{a ?? '—'}</td>
      <td className="py-2 text-sm text-slate-900">{b ?? '—'}</td>
      {different && <td className="py-2 pl-3 text-xs font-semibold text-amber-600">Different</td>}
    </tr>
  );
}

export default function ComparisonPage() {
  const [history, setHistory]   = useState([]);
  const [loading, setLoading]   = useState(true);
  const [idA, setIdA]           = useState('');
  const [idB, setIdB]           = useState('');

  const imageBase = window.location.origin;

  useEffect(() => {
    api.get('/assessments/history')
      .then(r => setHistory(r.data || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const a = history.find(h => h.id === idA) || null;
  const b = history.find(h => h.id === idB) || null;

  const scoreDiff = a && b ? Math.abs(a.score - b.score) : null;

  return (
    <div className="min-h-screen bg-[#edf4ee] px-6 py-10">
      <div className="mx-auto max-w-5xl">
        <header className="mb-8 flex items-start justify-between gap-4">
          <div>
            <p className="text-sm uppercase tracking-[0.2em] text-emerald-600">Compare</p>
            <h1 className="mt-2 text-3xl font-bold text-slate-900">Assessment Comparison</h1>
            <p className="mt-1 text-sm text-slate-500">Pick two assessments to compare side by side.</p>
          </div>
          <BackButton />
        </header>

        {/* Selectors */}
        <div className="mb-8 grid gap-4 sm:grid-cols-2">
          {[
            { label: 'Assessment A', value: idA, set: setIdA, other: idB },
            { label: 'Assessment B', value: idB, set: setIdB, other: idA },
          ].map(({ label, value, set, other }) => (
            <div key={label}>
              <label className="block text-sm font-medium text-slate-700 mb-1">{label}</label>
              <select
                value={value}
                onChange={e => set(e.target.value)}
                disabled={loading}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-emerald-500"
              >
                <option value="">— Select assessment —</option>
                {history.map(h => (
                  <option key={h.id} value={h.id} disabled={h.id === other}>
                    {h.itemName} · {h.result} · {new Date(h.createdAt).toLocaleDateString()}
                  </option>
                ))}
              </select>
            </div>
          ))}
        </div>

        {/* Cards */}
        <div className="grid gap-6 sm:grid-cols-2">
          <AssessmentCard assessment={a} label="Assessment A" imageBase={imageBase} />
          <AssessmentCard assessment={b} label="Assessment B" imageBase={imageBase} />
        </div>

        {/* Diff table */}
        {a && b && (
          <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-slate-900 mb-4">Differences</h2>

            {scoreDiff !== null && (
              <div className={`mb-4 rounded-xl px-4 py-3 text-sm font-medium ${scoreDiff === 0 ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>
                {scoreDiff === 0
                  ? '✅ Both assessments have the same freshness score.'
                  : `⚠️ Score difference: ${scoreDiff} points — ${a.score > b.score ? 'Assessment A' : 'Assessment B'} is fresher.`}
              </div>
            )}

            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-100">
                  <th className="pb-2 text-left text-xs font-semibold uppercase tracking-wider text-slate-400">Field</th>
                  <th className="pb-2 text-left text-xs font-semibold uppercase tracking-wider text-slate-400">A</th>
                  <th className="pb-2 text-left text-xs font-semibold uppercase tracking-wider text-slate-400">B</th>
                  <th />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                <DiffRow label="Item"         a={a.itemName}    b={b.itemName} />
                <DiffRow label="Type"         a={a.productType} b={b.productType} />
                <DiffRow label="Result"       a={a.result}      b={b.result} />
                <DiffRow label="Score"        a={`${a.score}%`} b={`${b.score}%`} />
                <DiffRow label="Recommendation" a={a.recommendation} b={b.recommendation} />
              </tbody>
            </table>
          </div>
        )}

        {history.length === 0 && !loading && (
          <div className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-10 text-center text-sm text-slate-500">
            No assessments yet.{' '}
            <Link to="/assess" className="font-semibold text-emerald-600 hover:underline">Run your first assessment</Link>
          </div>
        )}
      </div>
    </div>
  );
}
