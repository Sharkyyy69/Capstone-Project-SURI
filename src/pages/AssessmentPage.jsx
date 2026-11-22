import { useRef, useState } from 'react';
import BackButton from '../components/BackButton';
import api from '../lib/api';

export default function AssessmentPage() {
  const fileInputRef = useRef(null);
  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [productType, setProductType] = useState('fruit');
  const [itemName, setItemName] = useState('Mango');
  const [assessment, setAssessment] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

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

  const handleTypeChange = (event) => {
    const type = event.target.value;
    setProductType(type);
    setItemName(type === 'meat' ? 'Beef' : 'Mango');
  };

  const runAssessment = async () => {
    if (!file) {
      setError('Select an image before running the assessment.');
      return;
    }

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

  return (
    <div className="min-h-screen bg-slate-100 px-6 py-10">
      <div className="mx-auto max-w-5xl">
        <header className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="text-sm uppercase tracking-[0.2em] text-emerald-600">Freshness Assessment</p>
            <h1 className="mt-2 text-3xl font-bold text-slate-900">Upload product image</h1>
          </div>
          <BackButton />
        </header>

        {error && <div className="mb-6 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>}

        <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
          <div className="card">
            <div
              className="cursor-pointer rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 p-6 text-center"
              onDragOver={(event) => event.preventDefault()}
              onDrop={(event) => {
                event.preventDefault();
                selectFile(event.dataTransfer.files?.[0]);
              }}
              onClick={() => fileInputRef.current?.click()}
            >
              {previewUrl ? (
                <img src={previewUrl} alt="Selected product" className="mx-auto max-h-72 rounded-xl object-contain" />
              ) : (
                <>
                  <p className="text-lg font-medium text-slate-700">Drag and drop a product image here</p>
                  <p className="mt-2 text-sm text-slate-500">or click to browse from your device</p>
                </>
              )}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={(event) => selectFile(event.target.files?.[0])}
              />
              <button type="button" className="btn-primary mt-6">{previewUrl ? 'Change Image' : 'Select Image'}</button>
            </div>

            <div className="mt-6 grid gap-4 md:grid-cols-2">
              <label className="space-y-2 text-sm font-medium text-slate-700">
                Product type
                <select value={productType} onChange={handleTypeChange} className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-slate-900 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200">
                  <option value="fruit">Fruit</option>
                  <option value="meat">Meat</option>
                </select>
              </label>

              <label className="space-y-2 text-sm font-medium text-slate-700">
                Selected item
                <select value={itemName} onChange={(event) => setItemName(event.target.value)} className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-slate-900 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200">
                  {itemOptions.map((item) => <option key={item}>{item}</option>)}
                </select>
              </label>
            </div>
          </div>

          <div className="card">
            <h2 className="text-xl font-semibold text-slate-900">Prediction</h2>
            {assessment ? (
              <>
                <div className="mt-6 rounded-2xl bg-emerald-50 p-5">
                  <p className="text-sm text-emerald-700">Classification</p>
                  <p className="mt-2 text-3xl font-bold text-emerald-900">{assessment.result}</p>
                </div>
                <div className="mt-6 space-y-4">
                  <div>
                    <div className="mb-2 flex items-center justify-between text-sm text-slate-600"><span>Freshness score</span><span className="font-semibold text-slate-900">{assessment.score}%</span></div>
                    <div className="h-2.5 rounded-full bg-slate-200"><div className="h-2.5 rounded-full bg-emerald-500" style={{ width: `${assessment.score}%` }} /></div>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600">Recommendation: <span className="font-semibold text-slate-900">{assessment.recommendation}</span></div>
                </div>
              </>
            ) : (
              <div className="mt-6 rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center text-sm text-slate-500">Select an image and run the assessment.</div>
            )}
            <button type="button" onClick={runAssessment} disabled={loading} className="btn-primary mt-6 w-full">{loading ? 'Analyzing...' : 'Run assessment'}</button>
          </div>
        </div>
      </div>
    </div>
  );
}
