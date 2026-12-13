import { useRef, useState } from 'react';
import BackButton from '../components/BackButton';
import ConfidenceScore from '../components/ConfidenceScore';
import FeedbackForm from '../components/FeedbackForm';
import FreshnessEstimate from '../components/FreshnessEstimate';
import FreshnessTips from '../components/FreshnessTips';
import { generateReport } from '../lib/generateReport';
import api from '../lib/api';

const floatingItems = [
  { icon: '🍊', style: { top: '6%',  left: '1%',   fontSize: '2.6rem', transform: 'rotate(-14deg)', opacity: 0.5  } },
  { icon: '🥩', style: { top: '22%', left: '0.5%', fontSize: '2.4rem', transform: 'rotate(8deg)',   opacity: 0.45 } },
  { icon: '🍋', style: { top: '8%',  right: '1%',  fontSize: '2.3rem', transform: 'rotate(10deg)',  opacity: 0.45 } },
  { icon: '🍎', style: { top: '40%', right: '0.5%',fontSize: '2.5rem', transform: 'rotate(-8deg)',  opacity: 0.5  } },
  { icon: '🍇', style: { top: '65%', left: '0.5%', fontSize: '2.3rem', transform: 'rotate(12deg)',  opacity: 0.45 } },
  { icon: '🍖', style: { top: '72%', right: '1%',  fontSize: '2.4rem', transform: 'rotate(-6deg)',  opacity: 0.45 } },
  { icon: '🍓', style: { top: '88%', left: '44%',  fontSize: '1.8rem', transform: 'rotate(8deg)',   opacity: 0.3  } },
];

const resultStyle = {
  Fresh:        { bg: 'bg-emerald-50', border: 'border-emerald-200', label: 'text-emerald-700', value: 'text-emerald-900', cls: 'cb-fresh'        },
  Overripe:     { bg: 'bg-orange-50',  border: 'border-orange-200',  label: 'text-orange-700',  value: 'text-orange-900',  cls: 'cb-overripe'     },
  Spoiled:      { bg: 'bg-rose-50',    border: 'border-rose-200',    label: 'text-rose-700',    value: 'text-rose-900',    cls: 'cb-spoiled'      },
  Questionable: { bg: 'bg-amber-50',   border: 'border-amber-200',   label: 'text-amber-700',   value: 'text-amber-900',   cls: 'cb-questionable' },
};

export default function AssessmentPage() {
  const fileInputRef = useRef(null);
  const [file, setFile]           = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [productType, setProductType] = useState('fruit');
  const [itemName, setItemName]   = useState('Mango');
  const [assessment, setAssessment] = useState(null);
  const [loading, setLoading]     = useState(false);
  const [error, setError]         = useState('');

  const itemOptions = productType === 'meat'
    ? ['Beef', 'Pork']
    : ['Mango', 'Banana', 'Apple', 'Orange', 'Other fruit'];

  const selectFile = (selectedFile) => {
    if (!selectedFile) return;
    if (!/^image\/(jpeg|png|webp)$/i.test(selectedFile.type)) {
      setError('Choose a JPEG, PNG, or WebP image.');
      return;
    }
    if (selectedFile.size > 10 * 1024 * 1024) {
      setError('The image must be 10 MB or smaller.');
      return;
    }
    setFile(selectedFile);
    setPreviewUrl(URL.createObjectURL(selectedFile));
    setAssessment(null);
    setError('');
  };

  const handleTypeChange = (e) => {
    const type = e.target.value;
    setProductType(type);
    setItemName(type === 'meat' ? 'Beef' : 'Mango');
  };

  const runAssessment = async () => {
    if (!file) { setError('Select an image before running the assessment.'); return; }
    setLoading(true);
    setError('');
    const formData = new FormData();
    formData.append('image', file);
    formData.append('productType', productType);
    formData.append('itemName', itemName);
    try {
      const response = await api.post('/assessments/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setAssessment(response.data.assessment);
    } catch (submitError) {
      setError(submitError.response?.data?.message || 'Unable to run the assessment.');
    } finally {
      setLoading(false);
    }
  };

  const rs = assessment ? (resultStyle[assessment.result] || resultStyle.Questionable) : null;

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#edf4ee]">

      {/* Decorative circles */}
      <div className="pointer-events-none absolute -left-24 -top-8 h-[340px] w-[340px] rounded-full border border-[#d2dfcd] bg-[#dfe9d9]/70" />
      <div className="pointer-events-none absolute -right-16 top-0 h-[240px] w-[240px] rounded-full border border-[#d2dfcd] bg-[#dfe9d9]/70" />
      <div className="pointer-events-none absolute bottom-[-60px] right-[-40px] h-[280px] w-[280px] rounded-full border border-[#d2dfcd] bg-[#dfe9d9]/55" />

      {/* Floating food */}
      {floatingItems.map((item, i) => (
        <div key={i} className="pointer-events-none absolute select-none" style={item.style} aria-hidden="true">
          {item.icon}
        </div>
      ))}

      <div className="relative z-10 mx-auto max-w-6xl px-6 py-10">

        {/* Header */}
        <header className="mb-10 flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-emerald-600">Freshness Assessment</p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight text-[#1f2d27]">Upload a product image</h1>
            <p className="mt-1 text-sm text-[#5a7a63]">Get an AI-powered freshness classification in seconds.</p>
          </div>
          <BackButton />
        </header>

        {error && (
          <div className="mb-6 rounded-2xl border border-rose-200 bg-rose-50 px-5 py-4 text-sm font-medium text-rose-700">
            {error}
          </div>
        )}

        <div className="grid gap-6 lg:grid-cols-[1.3fr_0.9fr]">

          {/* ── Left: Upload + controls ── */}
          <div className="rounded-2xl border border-[#dfe7df] bg-[#f5f7f5]/90 p-7 shadow-sm">

            {/* Drop zone */}
            <div
              className="group cursor-pointer rounded-2xl border-2 border-dashed border-[#b8d4be] bg-[#edf4ee] transition hover:border-emerald-400 hover:bg-emerald-50"
              style={{ minHeight: '260px' }}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => { e.preventDefault(); selectFile(e.dataTransfer.files?.[0]); }}
              onClick={() => fileInputRef.current?.click()}
            >
              {previewUrl ? (
                <img
                  src={previewUrl}
                  alt="Selected product"
                  className="mx-auto max-h-80 w-full rounded-2xl object-contain p-2"
                />
              ) : (
                <div className="flex flex-col items-center justify-center gap-4 py-16 px-6 text-center">
                  <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-[#cfe1d2] bg-white text-3xl shadow-sm">
                    📷
                  </div>
                  <div>
                    <p className="text-base font-semibold text-[#2a5c3f]">Drag & drop your image here</p>
                    <p className="mt-1 text-sm text-[#5a7a63]">or click to browse — JPEG, PNG, WebP up to 10 MB</p>
                  </div>
                  <span className="rounded-xl bg-[#2e8b5d] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition group-hover:bg-[#236b49]">
                    Select image
                  </span>
                </div>
              )}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={(e) => selectFile(e.target.files?.[0])}
              />
            </div>

            {previewUrl && (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="mt-3 w-full rounded-xl border border-[#cfe1d2] bg-white py-2.5 text-sm font-medium text-[#2e8b5d] transition hover:bg-emerald-50"
              >
                Change image
              </button>
            )}

            {/* Controls */}
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <label className="block text-sm font-semibold text-[#2a5c3f]">
                Product type
                <select
                  value={productType}
                  onChange={handleTypeChange}
                  className="mt-2 w-full rounded-xl border border-[#cfe1d2] bg-white px-4 py-3 text-sm text-slate-800 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200"
                >
                  <option value="fruit">🍎 Fruit</option>
                  <option value="meat">🥩 Meat</option>
                </select>
              </label>

              <label className="block text-sm font-semibold text-[#2a5c3f]">
                Selected item
                <select
                  value={itemName}
                  onChange={(e) => setItemName(e.target.value)}
                  className="mt-2 w-full rounded-xl border border-[#cfe1d2] bg-white px-4 py-3 text-sm text-slate-800 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200"
                >
                  {itemOptions.map((item) => <option key={item}>{item}</option>)}
                </select>
              </label>
            </div>

            {/* Tip */}
            <div className="mt-5 flex items-start gap-3 rounded-xl border border-[#cfe1d2] bg-[#edf4ee] px-4 py-3">
              <span className="text-lg">💡</span>
              <p className="text-xs leading-relaxed text-[#4a7a5e]">
                For best results, use a clear, well-lit photo showing the full surface of the item. Avoid heavy shadows or blur.
              </p>
            </div>
          </div>

          {/* ── Right: Results ── */}
          <div className="flex flex-col gap-5">

            {/* Result card */}
            <div className="rounded-2xl border border-[#dfe7df] bg-[#f5f7f5]/90 p-7 shadow-sm">
              <h2 className="text-lg font-bold text-[#1f2d27]">Prediction</h2>

              {assessment ? (
                <div className="mt-5 space-y-4">
                  {/* Classification banner */}
                  <div className={`rounded-2xl border ${rs.border} ${rs.bg} ${rs.cls} px-5 py-4`}>
                    <p className={`text-xs font-semibold uppercase tracking-wider ${rs.label}`}>Classification</p>
                    <p className={`mt-1 text-3xl font-bold ${rs.value}`}>{assessment.result}</p>
                  </div>

                  <ConfidenceScore score={assessment.score} result={assessment.result} />
                  <FreshnessEstimate score={assessment.score} result={assessment.result} productType={assessment.productType} />

                  {/* Score bar */}
                  <div className="rounded-2xl border border-[#dfe7df] bg-white px-5 py-4">
                    <div className="mb-2 flex items-center justify-between text-sm font-medium text-slate-600">
                      <span>Freshness score</span>
                      <span className="font-bold text-slate-900">{assessment.score}%</span>
                    </div>
                    <div className="h-3 rounded-full bg-slate-100">
                      <div
                        className="h-3 rounded-full bg-emerald-500 transition-all duration-500"
                        style={{ width: `${assessment.score}%` }}
                      />
                    </div>
                  </div>

                  {/* Recommendation */}
                  <div className="rounded-2xl border border-[#dfe7df] bg-white px-5 py-4 text-sm">
                    <p className="font-semibold text-slate-700">Recommendation</p>
                    <p className="mt-1 text-base font-bold text-slate-900">{assessment.recommendation}</p>
                  </div>

                  <FeedbackForm assessmentId={assessment.id} currentResult={assessment.result} />
                </div>
              ) : (
                <div className="mt-5 flex flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-[#cfe1d2] bg-[#edf4ee] py-12 text-center">
                  <span className="text-4xl">🔬</span>
                  <p className="text-sm font-medium text-[#4a7a5e]">Select an image and run the assessment</p>
                  <p className="text-xs text-[#7a9e85]">Results will appear here</p>
                </div>
              )}
            </div>

            {/* Action buttons */}
            <button
              type="button"
              onClick={runAssessment}
              disabled={loading}
              className="w-full rounded-2xl bg-[#2e8b5d] py-4 text-base font-bold text-white shadow-[0_8px_24px_rgba(46,139,93,0.3)] transition hover:bg-[#236b49] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? '⏳ Analyzing...' : '🔬 Run Assessment'}
            </button>

            {assessment && (
              <button
                type="button"
                onClick={() => generateReport(assessment, previewUrl)}
                className="w-full rounded-2xl border border-emerald-300 bg-emerald-50 py-3.5 text-sm font-semibold text-emerald-700 transition hover:bg-emerald-100"
              >
                📄 Download PDF Report
              </button>
            )}
          </div>
        </div>

        {/* Freshness tips — full width below */}
        {assessment && (
          <div className="mt-8">
            <FreshnessTips
              result={assessment.result}
              productType={assessment.productType}
              itemName={assessment.itemName}
            />
          </div>
        )}
      </div>
    </div>
  );
}
