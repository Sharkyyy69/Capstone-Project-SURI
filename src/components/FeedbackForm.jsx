/**
 * FeedbackForm — lets users report an incorrect AI prediction.
 * Submits to POST /api/feedback and shows confirmation.
 *
 * Props:
 *   assessmentId  {string}
 *   currentResult {string}  The AI's classification as stored
 *   productType   {string}  'fruit' | 'meat' (decides which choices make sense)
 */
import { useState } from 'react';
import { Icon } from '@iconify/react';
import { Shape } from './FreshnessMark';
import { describeResult, TONE_CLASSES } from '../lib/freshness';
import api from '../lib/api';

const CHOICES = {
  fruit: ['Fresh', 'Overripe', 'Spoiled'],
  meat: ['Fresh', 'Questionable', 'Spoiled'],
};

export default function FeedbackForm({ assessmentId, currentResult, productType = 'fruit' }) {
  const [open, setOpen] = useState(false);
  const [corrected, setCorrected] = useState('');
  const [comment, setComment] = useState('');
  const [status, setStatus] = useState('idle'); // idle | loading | success | error
  const [message, setMessage] = useState('');

  const choices = (CHOICES[productType] || CHOICES.fruit).filter((r) => r !== currentResult);
  const currentLabel = describeResult(currentResult, productType).label;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!corrected) return;
    setStatus('loading');
    try {
      await api.post('/feedback', { assessmentId, correctedResult: corrected, comment });
      setStatus('success');
      setMessage('Report sent. It will be used to review this result.');
    } catch (err) {
      setStatus('error');
      setMessage(err.response?.data?.message || 'The report could not be sent. Try again.');
    }
  };

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex items-center gap-2 font-semibold text-muted underline underline-offset-4 hover:text-ink"
      >
        <Icon icon="lucide:flag" className="h-4 w-4" />
        This result looks wrong
      </button>
    );
  }

  return (
    <section className="rounded-xl border border-line bg-paper px-5 py-4">
      <h2 className="font-bold">What should it be?</h2>
      <p className="mt-0.5 text-muted">SURI said {currentLabel.toLowerCase()}.</p>

      {status === 'success' ? (
        <p className="mt-3 flex items-center gap-2 font-semibold text-leaf">
          <Icon icon="lucide:check" className="h-5 w-5" />
          {message}
        </p>
      ) : (
        <form onSubmit={handleSubmit} className="mt-3 space-y-3">
          <div className="flex flex-wrap gap-2">
            {choices.map((r) => {
              const state = describeResult(r, productType);
              const tone = TONE_CLASSES[state.tone];
              const selected = corrected === r;
              return (
                <button
                  key={r}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setCorrected(r)}
                  className={`flex items-center gap-2 rounded-lg border-2 px-3 py-2 font-semibold transition ${
                    selected ? `${tone.border} ${tone.bg} ${tone.text}` : 'border-line bg-paper text-ink hover:border-ink'
                  }`}
                >
                  <Shape shape={state.shape} className="h-4 w-4" />
                  {state.label}
                </button>
              );
            })}
          </div>

          <label className="block">
            <span className="text-sm font-semibold text-muted">What did you notice? (optional)</span>
            <textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              rows={2}
              maxLength={300}
              className="mt-1 w-full resize-none rounded-lg border border-line bg-paper px-3 py-2 text-ink outline-none focus:border-ink"
            />
          </label>

          {status === 'error' && <p className="font-semibold text-plum">{message}</p>}

          <div className="flex gap-2">
            <button
              type="submit"
              disabled={!corrected || status === 'loading'}
              className="h-11 rounded-lg bg-ink px-4 font-bold text-paper transition disabled:opacity-50"
            >
              {status === 'loading' ? 'Sending…' : 'Send report'}
            </button>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="h-11 rounded-lg border border-line px-4 font-semibold text-muted hover:text-ink"
            >
              Cancel
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
