/**
 * FeedbackForm — lets users report an incorrect AI prediction.
 * Submits to POST /api/feedback and shows confirmation.
 *
 * Props:
 *   assessmentId  {string}
 *   currentResult {string}  The AI's classification
 */
import { useState } from 'react';
import api from '../lib/api';

const RESULTS = ['Fresh', 'Overripe', 'Spoiled', 'Questionable'];

export default function FeedbackForm({ assessmentId, currentResult }) {
  const [open, setOpen]               = useState(false);
  const [corrected, setCorrected]     = useState('');
  const [comment, setComment]         = useState('');
  const [status, setStatus]           = useState('idle'); // idle | loading | success | error
  const [message, setMessage]         = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!corrected) return;
    setStatus('loading');
    try {
      const { data } = await api.post('/feedback', {
        assessmentId,
        correctedResult: corrected,
        comment,
      });
      setStatus('success');
      setMessage(data.message);
    } catch (err) {
      setStatus('error');
      setMessage(err.response?.data?.message || 'Could not submit feedback.');
    }
  };

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-600 transition hover:border-amber-300 hover:bg-amber-50 hover:text-amber-700"
      >
        🚩 Report incorrect prediction
      </button>
    );
  }

  return (
    <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5">
      <p className="text-sm font-semibold text-amber-800">Report incorrect prediction</p>
      <p className="mt-1 text-xs text-amber-700">
        AI classified this as <strong>{currentResult}</strong>. What should it be?
      </p>

      {status === 'success' ? (
        <div className="mt-4 rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm text-emerald-700">
          ✅ {message} Your feedback helps improve the model.
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="mt-4 space-y-3">
          <div className="grid grid-cols-2 gap-2">
            {RESULTS.filter(r => r !== currentResult).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setCorrected(r)}
                className={`rounded-xl border px-3 py-2 text-sm font-medium transition ${
                  corrected === r
                    ? 'border-amber-500 bg-amber-100 text-amber-800'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-amber-300'
                }`}
              >
                {r}
              </button>
            ))}
          </div>

          <textarea
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Optional: describe what you observed (e.g. 'slight browning but still firm')"
            rows={2}
            maxLength={300}
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-amber-400 resize-none"
          />

          {status === 'error' && (
            <p className="text-xs text-rose-600">{message}</p>
          )}

          <div className="flex gap-2">
            <button
              type="submit"
              disabled={!corrected || status === 'loading'}
              className="rounded-xl bg-amber-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-amber-600 disabled:opacity-50"
            >
              {status === 'loading' ? 'Submitting...' : 'Submit feedback'}
            </button>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
