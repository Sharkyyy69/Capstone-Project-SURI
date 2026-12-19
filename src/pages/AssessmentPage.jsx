import { useCallback, useEffect, useRef, useState } from 'react';
import { Icon } from '@iconify/react';
import AppShell from '../components/AppShell';
import FeedbackForm from '../components/FeedbackForm';
import FreshnessTips from '../components/FreshnessTips';
import CategoryPicker from '../components/CategoryPicker';
import { Shape } from '../components/FreshnessMark';
import { getEstimate } from '../lib/estimate';
import { generateReport } from '../lib/generateReport';
import { describeResult, PRODUCTS, TONE_CLASSES } from '../lib/freshness';
import api from '../lib/api';

const MAX_BYTES = 10 * 1024 * 1024;

function cameraErrorMessage(error) {
  if (error?.name === 'NotAllowedError' || error?.name === 'PermissionDeniedError') {
    return 'Camera access is blocked. Allow the camera in your browser settings, then try again.';
  }
  if (error?.name === 'NotFoundError' || error?.name === 'OverconstrainedError') {
    return 'No camera was found. Connect one, or switch to Upload photo.';
  }
  return 'The camera could not start. Close other apps using it, then try again.';
}

function withArticle({ name, type }) {
  const word = name.toLowerCase();
  if (type === 'meat') return word;
  return /^[aeiou]/.test(word) ? `an ${word}` : `a ${word}`;
}

/* ── Sensory questions (shown only after the photo is accepted) ──── */
function QuestionsCard({ analysis, answers, onAnswer, onSubmit, submitting }) {
  const { product, questions } = analysis;
  const answered = questions.filter((q) => answers[q.id] !== undefined).length;
  const complete = answered === questions.length;

  return (
    <section aria-labelledby="questions-heading" className="rounded-xl border border-line bg-paper px-5 py-4">
      <p className="font-semibold text-muted">Photo accepted</p>
      <h2 id="questions-heading" className="text-2xl font-extrabold">
        {product.name === 'Grapes' ? 'These look like grapes' : `This looks like ${withArticle(product)}`}
      </h2>
      <p className="mt-1 text-muted">
        A photo can’t show smell or firmness. Answer these from touching and smelling the {product.name.toLowerCase()}.
      </p>

      <form
        className="mt-4 space-y-5"
        onSubmit={(e) => {
          e.preventDefault();
          if (complete) onSubmit();
        }}
      >
        {questions.map((q) => (
          <fieldset key={q.id} disabled={submitting}>
            <legend className="text-lg font-bold">{q.text}</legend>
            <div className="mt-2 grid gap-2">
              {q.options.map((opt) => {
                const selected = answers[q.id] === opt.value;
                return (
                  <label
                    key={opt.value}
                    className={`flex cursor-pointer items-center gap-3 rounded-lg border-2 px-3 py-2.5 font-semibold transition ${
                      selected ? 'border-leaf bg-leaf-soft' : 'border-line hover:border-ink'
                    }`}
                  >
                    <input
                      type="radio"
                      name={q.id}
                      value={opt.value}
                      checked={selected}
                      onChange={() => onAnswer(q.id, opt.value)}
                      className="h-5 w-5 shrink-0 accent-[rgb(var(--leaf))]"
                    />
                    {opt.label}
                  </label>
                );
              })}
            </div>
          </fieldset>
        ))}

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
          <p className="text-muted">
            {answered} of {questions.length} answered
          </p>
          <button
            type="submit"
            disabled={!complete || submitting}
            className="flex h-12 items-center gap-2 rounded-lg bg-mango px-5 font-bold text-mango-ink transition hover:brightness-95 disabled:opacity-50"
          >
            {submitting ? 'Working out the result…' : 'Show result'}
          </button>
        </div>
        <p className="text-sm text-muted">
          Don’t taste the food to check it. A normal smell and look don’t guarantee it is safe.
        </p>
      </form>
    </section>
  );
}

/* ── Result tag ─────────────────────────────────────────────────── */
function ResultTag({ assessment, photo, onAgain }) {
  const state = describeResult(assessment.result, assessment.productType);
  const tone = TONE_CLASSES[state.tone];
  const estimate = getEstimate(assessment.score, assessment.result, assessment.productType);
  const score = Math.max(0, Math.min(100, assessment.score || 0));

  return (
    <section aria-live="polite" className={`overflow-hidden rounded-xl border-2 ${tone.border} bg-paper shadow-tag`}>
      <div className={`flex items-center gap-4 px-5 py-4 ${tone.bg}`}>
        <span className={tone.text}>
          <Shape shape={state.shape} className="h-12 w-12" />
        </span>
        <div>
          <p className="text-base font-semibold text-muted">{assessment.itemName}</p>
          <p className={`text-4xl font-extrabold leading-none ${tone.text}`}>{state.label}</p>
        </div>
      </div>

      <div className="space-y-4 px-5 py-4">
        <p className="text-2xl font-bold">{state.advice}</p>

        <div>
          <div className="flex items-baseline justify-between">
            <span className="font-semibold text-muted">Freshness score</span>
            <span className="text-2xl font-extrabold">
              {score}
              <span className="text-base font-semibold text-muted"> / 100</span>
            </span>
          </div>
          <div className="mt-1.5 h-3 overflow-hidden rounded-full bg-mist" role="presentation">
            <div className={`h-full ${tone.fill}`} style={{ width: `${score}%` }} />
          </div>
        </div>

        <div className="rounded-lg border border-line px-4 py-3">
          <p className="font-bold">{estimate.range}</p>
          <p className="mt-0.5 text-muted">{estimate.detail}</p>
        </div>

        <p className="text-sm text-muted">
          SURI checks only how the product looks. If it smells or feels wrong, do not eat it.
        </p>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onAgain}
            className="flex h-12 items-center gap-2 rounded-lg bg-mango px-5 font-bold text-mango-ink transition hover:brightness-95"
          >
            <Icon icon="lucide:rotate-ccw" className="h-5 w-5" />
            Check another
          </button>
          <button
            type="button"
            onClick={() => generateReport(assessment, photo)}
            className="flex h-12 items-center gap-2 rounded-lg border-2 border-line bg-paper px-5 font-bold transition hover:border-ink"
          >
            <Icon icon="lucide:file-down" className="h-5 w-5" />
            Save PDF
          </button>
        </div>
      </div>
    </section>
  );
}

/* ═══ Page ═══════════════════════════════════════════════════════ */
export default function AssessmentPage() {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const fileInputRef = useRef(null);

  const [category, setCategory] = useState(null); // fruit | meat, picked before the photo
  const [wrongCategory, setWrongCategory] = useState(null);
  const lastBlobRef = useRef(null);
  const [mode, setMode] = useState('camera'); // camera | upload
  const [cameraState, setCameraState] = useState('off'); // off | starting | live | error
  const [cameras, setCameras] = useState([]);
  const [deviceId, setDeviceId] = useState('');
  const [photo, setPhoto] = useState('');
  const [status, setStatus] = useState('idle'); // idle | checking | questions | finishing | done | error
  const [analysis, setAnalysis] = useState(null);
  const [answers, setAnswers] = useState({});
  const [assessment, setAssessment] = useState(null);
  const [error, setError] = useState('');

  const busy = status === 'checking' || status === 'finishing';

  const stopCamera = useCallback(() => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
  }, []);

  useEffect(() => stopCamera, [stopCamera]);

  const startCamera = useCallback(async (id) => {
    setError('');
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraState('error');
      setError('This browser cannot use the camera. Switch to Upload photo.');
      return;
    }
    stopCamera();
    setCameraState('starting');
    try {
      const video = id
        ? { deviceId: { exact: id }, width: { ideal: 1280 }, height: { ideal: 960 } }
        : { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 960 } };
      const stream = await navigator.mediaDevices.getUserMedia({ video, audio: false });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      // Camera names are only available after permission, so list them now.
      const devices = await navigator.mediaDevices.enumerateDevices();
      setCameras(devices.filter((d) => d.kind === 'videoinput'));
      setDeviceId(stream.getVideoTracks()[0]?.getSettings().deviceId || id || '');
      setCameraState('live');
    } catch (err) {
      setCameraState('error');
      setError(cameraErrorMessage(err));
    }
  }, [stopCamera]);

  const runCheck = async (blob, dataUrl, checkCategory = category) => {
    lastBlobRef.current = blob;
    setWrongCategory(null);
    setPhoto(dataUrl);
    setAssessment(null);
    setAnalysis(null);
    setAnswers({});
    setStatus('checking');
    setError('');
    const form = new FormData();
    // category goes first so the server can read it before the file arrives.
    form.append('category', checkCategory);
    form.append('image', blob, 'suri-photo.jpg');
    try {
      const { data } = await api.post('/assessments/analyze', form, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setAnalysis(data);
      setStatus('questions');
    } catch (err) {
      setStatus('error');
      setError(err.response?.data?.message || 'The photo could not be checked. Try again.');
      if (err.response?.data?.code === 'WRONG_CATEGORY') setWrongCategory(err.response.data.foundCategory);
    }
  };

  const switchCategoryAndRetry = () => {
    setCategory(wrongCategory);
    if (lastBlobRef.current) runCheck(lastBlobRef.current, photo, wrongCategory);
  };

  const changeCategory = () => {
    if (busy) return;
    stopCamera();
    setCameraState('off');
    setPhoto('');
    setAssessment(null);
    setAnalysis(null);
    setAnswers({});
    setStatus('idle');
    setError('');
    setWrongCategory(null);
    setCategory(null);
  };

  const submitAnswers = async () => {
    setStatus('finishing');
    setError('');
    try {
      const { data } = await api.post(`/assessments/analyze/${analysis.analysisId}/answers`, { answers });
      setAssessment(data.assessment);
      setStatus('done');
    } catch (err) {
      setStatus('questions');
      setError(err.response?.data?.message || 'The result could not be worked out. Try again.');
      if (err.response?.status === 404) setStatus('error');
    }
  };

  const capture = () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || video.readyState < 2) return;
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext('2d').drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
    stopCamera();
    setCameraState('off');
    canvas.toBlob((blob) => blob && runCheck(blob, dataUrl), 'image/jpeg', 0.9);
  };

  const onFile = (file) => {
    if (!file) return;
    if (!/^image\/(jpeg|png|webp)$/i.test(file.type)) {
      setError('Choose a JPEG, PNG, or WebP photo.');
      return;
    }
    if (file.size > MAX_BYTES) {
      setError('The photo must be 10 MB or smaller.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => runCheck(file, reader.result);
    reader.readAsDataURL(file);
  };

  const reset = () => {
    setPhoto('');
    setAssessment(null);
    setAnalysis(null);
    setAnswers({});
    setStatus('idle');
    setError('');
    if (mode === 'camera') startCamera(deviceId);
  };

  const switchMode = (next) => {
    if (next === mode || busy) return;
    setMode(next);
    setError('');
    if (next === 'upload') {
      stopCamera();
      setCameraState('off');
    }
  };

  const showPhoto = Boolean(photo);

  if (!category) {
    return (
      <AppShell activeTab="assess">
        <h1 className="text-3xl font-extrabold tracking-tight">What are you checking?</h1>
        <p className="mb-4 mt-1 text-muted">Pick one. You will take the photo next, and SURI works out the exact product.</p>
        <CategoryPicker onPick={setCategory} />
      </AppShell>
    );
  }

  const categoryProducts = PRODUCTS.filter((p) => p.type === category).map((p) => p.name.toLowerCase());
  const categoryList = categoryProducts.length > 1
    ? `${categoryProducts.slice(0, -1).join(', ')} and ${categoryProducts.at(-1)}`
    : categoryProducts[0];

  return (
    <AppShell activeTab="assess">
      <button
        type="button"
        onClick={changeCategory}
        disabled={busy}
        className="mb-2 inline-flex items-center gap-1.5 font-semibold text-leaf underline-offset-4 hover:underline disabled:opacity-50"
      >
        <Icon icon="lucide:arrow-left" className="h-4 w-4" />
        Change category
      </button>
      <h1 className="text-3xl font-extrabold tracking-tight">Check {category === 'meat' ? 'meat' : 'a fruit'}</h1>
      <p className="mt-1 text-muted">Take or upload one clear photo. SURI works out which {category === 'meat' ? 'cut' : 'fruit'} it is.</p>

      <div className="mt-4 grid gap-5 lg:grid-cols-[1fr_420px] lg:items-start">
        <div className="space-y-4">
          {/* Camera / upload */}
          <section className="overflow-hidden rounded-xl border border-line bg-paper">
            <div className="flex items-center justify-between gap-3 border-b border-line px-3 py-2">
              <div role="tablist" aria-label="Photo source" className="flex rounded-lg bg-mist p-1">
                {[
                  { key: 'camera', icon: 'lucide:camera', label: 'Camera' },
                  { key: 'upload', icon: 'lucide:image-up', label: 'Upload photo' },
                ].map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    role="tab"
                    aria-selected={mode === tab.key}
                    onClick={() => switchMode(tab.key)}
                    className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-bold transition ${
                      mode === tab.key ? 'bg-paper text-ink shadow-sm' : 'text-muted hover:text-ink'
                    }`}
                  >
                    <Icon icon={tab.icon} className="h-4 w-4" />
                    {tab.label}
                  </button>
                ))}
              </div>

              {mode === 'camera' && cameras.length > 1 && cameraState === 'live' && (
                <label className="flex items-center gap-2 text-sm font-semibold text-muted">
                  <span className="sr-only sm:not-sr-only">Camera</span>
                  <select
                    value={deviceId}
                    onChange={(e) => startCamera(e.target.value)}
                    className="max-w-[11rem] truncate rounded-md border border-line bg-paper px-2 py-1.5 text-sm text-ink"
                  >
                    {cameras.map((cam, i) => (
                      <option key={cam.deviceId} value={cam.deviceId}>
                        {cam.label || `Camera ${i + 1}`}
                      </option>
                    ))}
                  </select>
                </label>
              )}
            </div>

            <div className="relative aspect-[4/3] max-h-[46vh] w-full bg-[#0d1410]">
              {showPhoto && <img src={photo} alt="Photo being checked" className="h-full w-full object-contain" />}

              {!showPhoto && mode === 'camera' && (
                <>
                  <video
                    ref={videoRef}
                    muted
                    playsInline
                    className={`h-full w-full object-cover ${cameraState === 'live' ? 'block' : 'hidden'}`}
                  />
                  {cameraState === 'live' && (
                    <div className="pointer-events-none absolute inset-[12%] rounded-xl border-2 border-dashed border-white/70" />
                  )}
                  {cameraState !== 'live' && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-6 text-center text-white">
                      <Icon icon="lucide:camera" className="h-10 w-10 opacity-80" />
                      <p className="max-w-xs text-white/80">
                        {cameraState === 'error' ? error : 'Use your phone or a camera connected to this computer.'}
                      </p>
                      <button
                        type="button"
                        onClick={() => startCamera(deviceId)}
                        disabled={cameraState === 'starting'}
                        className="flex h-12 items-center gap-2 rounded-lg bg-mango px-5 font-bold text-mango-ink disabled:opacity-60"
                      >
                        {cameraState === 'starting' ? 'Starting camera…' : cameraState === 'error' ? 'Try again' : 'Turn on camera'}
                      </button>
                    </div>
                  )}
                </>
              )}

              {!showPhoto && mode === 'upload' && (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    onFile(e.dataTransfer.files?.[0]);
                  }}
                  className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-6 text-center text-white disabled:cursor-not-allowed"
                >
                  <Icon icon="lucide:image-up" className="h-10 w-10 opacity-80" />
                  <span className="text-lg font-bold">Choose a photo</span>
                  <span className="text-white/70">JPEG, PNG or WebP, up to 10 MB. You can also drop it here.</span>
                </button>
              )}

              {mode === 'camera' && cameraState === 'live' && !showPhoto && (
                <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-3 bg-gradient-to-t from-black/75 to-transparent px-4 pb-3 pt-8">
                  <p className="font-semibold text-white">
                    {category === 'meat' ? 'Fit the whole meat cut inside the frame.' : 'Fit the whole fruit or bunch inside the frame.'}
                  </p>
                  <button
                    type="button"
                    onClick={capture}
                    className="flex h-14 shrink-0 items-center gap-2 rounded-full bg-mango px-6 text-lg font-bold text-mango-ink transition hover:brightness-95 disabled:opacity-50"
                  >
                    <Icon icon="lucide:aperture" className="h-6 w-6" />
                    Take photo
                  </button>
                </div>
              )}

              {busy && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/55">
                  <p className="flex items-center gap-2 rounded-lg bg-paper px-4 py-2 font-bold text-ink">
                    <Icon icon="lucide:loader-circle" className="h-5 w-5 animate-spin" />
                    {status === 'finishing' ? 'Working out the result…' : 'Checking the photo…'}
                  </p>
                </div>
              )}
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={(e) => {
                onFile(e.target.files?.[0]);
                e.target.value = '';
              }}
            />
            <canvas ref={canvasRef} className="hidden" />

          </section>

          {error && status === 'error' && (
            <div role="alert" className="flex items-start justify-between gap-3 rounded-lg border-2 border-plum bg-plum-soft px-4 py-3">
              <p className="font-semibold text-plum">{error}</p>
              <div className="flex shrink-0 flex-col items-end gap-1">
                {wrongCategory && (
                  <button type="button" onClick={switchCategoryAndRetry} className="font-bold underline">
                    Check as {wrongCategory === 'meat' ? 'meat' : 'fruit'}
                  </button>
                )}
                <button type="button" onClick={reset} className="font-bold underline">
                  Take another photo
                </button>
              </div>
            </div>
          )}
          {error && status !== 'error' && cameraState !== 'error' && (
            <p role="alert" className="font-semibold text-plum">{error}</p>
          )}
        </div>

        {/* Result column */}
        <div className="space-y-4">
          {assessment && status === 'done' ? (
            <>
              <ResultTag assessment={assessment} photo={photo} onAgain={reset} />
              <FeedbackForm assessmentId={assessment.id} currentResult={assessment.result} productType={assessment.productType} />
            </>
          ) : analysis && (status === 'questions' || status === 'finishing') ? (
            <>
              <QuestionsCard
                analysis={analysis}
                answers={answers}
                onAnswer={(id, value) => setAnswers((prev) => ({ ...prev, [id]: value }))}
                onSubmit={submitAnswers}
                submitting={status === 'finishing'}
              />
              {error && <p role="alert" className="font-semibold text-plum">{error}</p>}
              {analysis.placeholder && (
                <p className="text-sm text-muted">
                  No AI model is connected yet, so the product and score are placeholders for testing.
                </p>
              )}
            </>
          ) : (
            <section className="rounded-xl border border-line bg-paper px-5 py-4">
              <h2 className="font-bold">For a clear result</h2>
              <ul className="mt-2 list-disc space-y-1.5 pl-5 text-muted">
                <li>Stand 15 to 30 cm away. Step back to fit a whole bunch.</li>
                <li>Use steady white light. Avoid the red lamps at meat stalls if you can.</li>
                <li>Photograph only the piece you plan to buy.</li>
                <li>For {category === 'meat' ? 'meat' : 'fruits'}, SURI supports {categoryList}.</li>
              </ul>
            </section>
          )}
        </div>
      </div>

      {assessment && status === 'done' && (
        <div className="mt-5">
          <FreshnessTips result={assessment.result} productType={assessment.productType} itemName={assessment.itemName} />
        </div>
      )}
    </AppShell>
  );
}
