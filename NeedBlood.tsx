import { useState, type FormEvent, type ChangeEvent } from 'react';
import { Droplet, AlertTriangle, FileText, X, Camera } from 'lucide-react';
import FormShell, { Field, inputClass, Honeypot } from '@/components/FormShell';
import { supabase } from '@/lib/supabase';
import { BLOOD_GROUPS, CASE_TYPES, type Urgency, type CaseType } from '@/lib/types';
import { isValidPhone, isValidName, isNonEmpty, cleanPhone, NAME_MAX, CITY_MAX, HOSPITAL_MAX, NOTE_MAX, UNITS_MAX } from '@/lib/validation';

const REPORT_BUCKET = 'blood-reports';
const REPORT_MAX_BYTES = 5 * 1024 * 1024;
const IMAGE_MAX_DIMENSION = 1600;
const IMAGE_TARGET_BYTES = 1024 * 1024;

function randomReportPath(ext: string): string {
  const buf = new Uint8Array(16);
  crypto.getRandomValues(buf);
  const hex = Array.from(buf, (b) => b.toString(16).padStart(2, '0')).join('');
  const uuid = `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20, 32)}`;
  return `reports/${uuid}.${ext}`;
}

async function shrinkImage(file: File): Promise<File | null> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('decode failed'));
      el.src = objectUrl;
    });
    const scale = Math.min(1, IMAGE_MAX_DIMENSION / Math.max(img.width, img.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(img.width * scale);
    canvas.height = Math.round(img.height * scale);
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    let quality = 0.85;
    let blob: Blob | null = null;
    for (let i = 0; i < 6; i++) {
      blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality));
      if (blob && blob.size <= IMAGE_TARGET_BYTES) break;
      quality -= 0.15;
    }
    if (!blob) return null;
    return new File([blob], 'report.jpg', { type: 'image/jpeg' });
  } catch {
    return null;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

async function prepareReport(file: File): Promise<{ file: File; error?: string }> {
  if (file.type === 'application/pdf') {
    if (file.size > REPORT_MAX_BYTES) return { file, error: 'PDF is too large. Maximum size is 5 MB.' };
    return { file };
  }
  if (file.type.startsWith('image/')) {
    if (file.size <= IMAGE_TARGET_BYTES) return { file };
    const shrunk = await shrinkImage(file);
    if (!shrunk) return { file, error: 'This photo could not be read. Please retake it or choose a different one.' };
    return { file: shrunk };
  }
  return { file, error: 'Only photos or PDF files are allowed.' };
}

export default function NeedBlood() {
  const [form, setForm] = useState({
    patient_name: '', blood_group: '', units: 1, hospital: '', city: '',
    contact_name: '', contact_phone: '', urgency: 'Normal' as Urgency, case_type: '' as CaseType | '', case_other: '', note: '', website: '',
  });
  const [report, setReport] = useState<{ file: File; name: string; size: number } | null>(null);
  const [reportPreview, setReportPreview] = useState<string | null>(null);
  const [reportError, setReportError] = useState<string | null>(null);
  const [processing, setProcessing] = useState(false);

  const [relativeReport, setRelativeReport] = useState<{ file: File; name: string; size: number } | null>(null);
  const [relativeReportPreview, setRelativeReportPreview] = useState<string | null>(null);
  const [relativeReportError, setRelativeReportError] = useState<string | null>(null);
  const [relativeProcessing, setRelativeProcessing] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const set = (k: string, v: string | number) => setForm((f) => ({ ...f, [k]: v }));

  async function handleReportChange(e: ChangeEvent<HTMLInputElement>) {
    setReportError(null);
    if (reportPreview) URL.revokeObjectURL(reportPreview);
    setReportPreview(null);
    setReport(null);
    const picked = e.target.files?.[0];
    e.target.value = '';
    if (!picked) return;
    setProcessing(true);
    const { file, error: problem } = await prepareReport(picked);
    setProcessing(false);
    if (problem) {
      setReportError(problem);
      return;
    }
    setReport({ file, name: picked.name, size: file.size });
    if (file.type.startsWith('image/')) setReportPreview(URL.createObjectURL(file));
  }

  function clearReport() {
    if (reportPreview) URL.revokeObjectURL(reportPreview);
    setReportPreview(null);
    setReport(null);
    setReportError(null);
  }

  async function handleRelativeReportChange(e: ChangeEvent<HTMLInputElement>) {
    setRelativeReportError(null);
    if (relativeReportPreview) URL.revokeObjectURL(relativeReportPreview);
    setRelativeReportPreview(null);
    setRelativeReport(null);
    const picked = e.target.files?.[0];
    e.target.value = '';
    if (!picked) return;
    setRelativeProcessing(true);
    const { file, error: problem } = await prepareReport(picked);
    setRelativeProcessing(false);
    if (problem) {
      setRelativeReportError(problem);
      return;
    }
    setRelativeReport({ file, name: picked.name, size: file.size });
    if (file.type.startsWith('image/')) setRelativeReportPreview(URL.createObjectURL(file));
  }

  function clearRelativeReport() {
    if (relativeReportPreview) URL.revokeObjectURL(relativeReportPreview);
    setRelativeReportPreview(null);
    setRelativeReport(null);
    setRelativeReportError(null);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (form.website) return;
    if (!isValidName(form.patient_name)) return setError('Please enter the patient name (3-80 letters).');
    if (!form.blood_group) return setError('Please select the required blood group.');
    const units = Number(form.units);
    if (!Number.isInteger(units) || units < 1 || units > UNITS_MAX) return setError(`Units must be a whole number between 1 and ${UNITS_MAX}.`);
    if (!isNonEmpty(form.hospital, HOSPITAL_MAX)) return setError('Please enter the hospital name.');
    if (!isNonEmpty(form.city, CITY_MAX)) return setError('Please enter the city.');
    if (!isValidName(form.contact_name)) return setError('Please enter the contact person name.');
    if (!isValidPhone(cleanPhone(form.contact_phone))) return setError('Please enter a valid contact phone, e.g. 03001234567.');
    if (!form.case_type) return setError('Please select the case type.');
    if (form.case_type === 'Other' && form.case_other.trim().length === 0) return setError('Please briefly describe the case.');
    if (form.case_other.length > 100) return setError('The case description must be 100 characters or fewer.');
    if (form.note.length > NOTE_MAX) return setError(`Note must be under ${NOTE_MAX} characters.`);

    setSubmitting(true);
    let reportPath: string | null = null;
    if (report) {
      const ext = report.file.type === 'application/pdf' ? 'pdf' : report.file.type === 'image/png' ? 'png' : 'jpg';
      reportPath = randomReportPath(ext);
      const { error: upErr } = await supabase.storage.from(REPORT_BUCKET).upload(reportPath, report.file, { contentType: report.file.type });
      if (upErr) {
        console.error('Blood report upload failed:', upErr.message, upErr);
        setSubmitting(false);
        return setError('The blood report could not be uploaded. Please try again.');
      }
    }

    let relativeReportPath: string | null = null;
    if (relativeReport) {
      const ext = relativeReport.file.type === 'application/pdf' ? 'pdf' : relativeReport.file.type === 'image/png' ? 'png' : 'jpg';
      relativeReportPath = randomReportPath(ext);
      const { error: relUpErr } = await supabase.storage.from(REPORT_BUCKET).upload(relativeReportPath, relativeReport.file, { contentType: relativeReport.file.type });
      if (relUpErr) {
        console.error('Relative blood report upload failed:', relUpErr.message, relUpErr);
        setSubmitting(false);
        return setError("The relative's blood report could not be uploaded. Please try again.");
      }
    }

    const { error: err } = await supabase.from('requests').insert({
      patient_name: form.patient_name.trim().slice(0, NAME_MAX),
      blood_group: form.blood_group,
      units,
      hospital: form.hospital.trim().slice(0, HOSPITAL_MAX),
      city: form.city.trim().slice(0, CITY_MAX),
      contact_name: form.contact_name.trim().slice(0, NAME_MAX),
      contact_phone: cleanPhone(form.contact_phone),
      urgency: form.urgency,
      case_type: form.case_type,
      case_other: form.case_type === 'Other' ? form.case_other.trim().slice(0, 100) : null,
      note: form.note.trim().slice(0, NOTE_MAX) || null,
      status: 'pending',
      report_path: reportPath,
      relative_report_path: relativeReportPath,
    });
    setSubmitting(false);

    if (err) {
      setError('Something went wrong. Please try again.');
      return;
    }
    setSuccess('Request received! It is pending approval and will appear under Open Requests once approved. For emergencies, please also call the foundation directly.');
    clearReport();
    clearRelativeReport();
    setForm({ patient_name: '', blood_group: '', units: 1, hospital: '', city: '', contact_name: '', contact_phone: '', urgency: 'Normal', case_type: '', case_other: '', note: '', website: '' });
    setTimeout(() => setSuccess(null), 12000);
  }

  return (
    <FormShell
      title="Need Blood?"
      subtitle="Submit a blood request for a patient"
      icon={<Droplet className="w-6 h-6" />}
      onSubmit={handleSubmit}
      submitLabel="Submit Request"
      submitting={submitting}
      success={success}
      error={error}
    >
      <Field label="Patient Name" required>
        <input className={inputClass} maxLength={80} required value={form.patient_name} onChange={(e) => set('patient_name', e.target.value)} />
      </Field>
      <div className="grid grid-cols-2 gap-4">
        <Field label="Blood Group" required>
          <select className={inputClass} required value={form.blood_group} onChange={(e) => set('blood_group', e.target.value)}>
            <option value="">Select…</option>
            {BLOOD_GROUPS.map((g) => <option key={g} value={g}>{g}</option>)}
          </select>
        </Field>
        <Field label="Units Needed" required>
          <input className={inputClass} type="number" min={1} max={UNITS_MAX} required value={form.units} onChange={(e) => set('units', Number(e.target.value))} />
        </Field>
      </div>
      <Field label="Hospital" required>
        <input className={inputClass} maxLength={120} required value={form.hospital} onChange={(e) => set('hospital', e.target.value)} placeholder="e.g. THQ Hospital Quaidabad" />
      </Field>
      <Field label="City" required>
        <input className={inputClass} maxLength={60} required value={form.city} onChange={(e) => set('city', e.target.value)} placeholder="e.g. Quaidabad" />
      </Field>
      <div className="grid grid-cols-2 gap-4">
        <Field label="Contact Name" required>
          <input className={inputClass} maxLength={80} required value={form.contact_name} onChange={(e) => set('contact_name', e.target.value)} />
        </Field>
        <Field label="Contact Phone" required>
          <input className={inputClass} type="tel" maxLength={16} required value={form.contact_phone} onChange={(e) => set('contact_phone', e.target.value)} placeholder="e.g. 03001234567" />
        </Field>
      </div>
      <Field label="Urgency" required>
        <select className={inputClass} value={form.urgency} onChange={(e) => set('urgency', e.target.value)}>
          <option>Normal</option>
          <option>Urgent</option>
          <option>Emergency</option>
        </select>
      </Field>
      <Field label="Case Type" required>
        <select className={inputClass} required value={form.case_type} onChange={(e) => set('case_type', e.target.value)}>
          <option value="">Select…</option>
          {CASE_TYPES.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      </Field>
      {form.case_type === 'Other' && (
        <Field label="Describe the case" required>
          <input className={inputClass} maxLength={100} required value={form.case_other} onChange={(e) => set('case_other', e.target.value)} placeholder="Briefly describe the case (max 100 characters)" />
        </Field>
      )}
      <Field label="Note (optional)">
        <textarea className={inputClass} rows={3} maxLength={500} value={form.note} onChange={(e) => set('note', e.target.value)} placeholder="Any details that could help, e.g. surgery date, ward" />
      </Field>
      <Field label="Blood report (photo or PDF) — optional">
        {report ? (
          <div className="flex items-center gap-3 p-3 rounded-xl border border-gray-200 bg-gray-50">
            {reportPreview ? (
              <img src={reportPreview} alt="Report preview" className="w-12 h-12 rounded-lg object-cover" />
            ) : (
              <span className="w-12 h-12 rounded-lg bg-primary-100 text-primary-700 flex items-center justify-center shrink-0">
                <FileText className="w-6 h-6" />
              </span>
            )}
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-gray-900 truncate">{report.name}</p>
              <p className="text-xs text-gray-500">
                {report.size < 1024 * 1024 ? `${Math.round(report.size / 1024)} KB` : `${(report.size / 1024 / 1024).toFixed(2)} MB`}
              </p>
            </div>
            <button type="button" onClick={clearReport} className="p-1.5 rounded-lg text-gray-400 hover:bg-gray-200" title="Remove file">
              <X className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <label className={`flex items-center justify-center gap-2 px-4 py-3 rounded-xl border-2 border-dashed border-gray-300 text-sm text-gray-600 cursor-pointer hover:border-primary-400 hover:text-primary-700 transition-colors ${processing ? 'opacity-60 pointer-events-none' : ''}`}>
            <Camera className="w-4 h-4" />
            {processing ? 'Preparing photo…' : 'Take photo or choose file'}
            <input
              type="file"
              accept="image/*,application/pdf"
              className="hidden"
              onChange={handleReportChange}
            />
          </label>
        )}
        {reportError && <p className="mt-2 text-sm text-red-600">{reportError}</p>}
        <span className="mt-1.5 block text-xs text-gray-400">Photo or PDF, up to 5 MB. Large photos are shrunk automatically. On a phone you can take a photo with the camera or pick one from your gallery.</span>
      </Field>
      <Field label="Relative's blood report (photo or PDF) — optional">
        {relativeReport ? (
          <div className="flex items-center gap-3 p-3 rounded-xl border border-gray-200 bg-gray-50">
            {relativeReportPreview ? (
              <img src={relativeReportPreview} alt="Relative report preview" className="w-12 h-12 rounded-lg object-cover" />
            ) : (
              <span className="w-12 h-12 rounded-lg bg-primary-100 text-primary-700 flex items-center justify-center shrink-0">
                <FileText className="w-6 h-6" />
              </span>
            )}
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-gray-900 truncate">{relativeReport.name}</p>
              <p className="text-xs text-gray-500">
                {relativeReport.size < 1024 * 1024 ? `${Math.round(relativeReport.size / 1024)} KB` : `${(relativeReport.size / 1024 / 1024).toFixed(2)} MB`}
              </p>
            </div>
            <button type="button" onClick={clearRelativeReport} className="p-1.5 rounded-lg text-gray-400 hover:bg-gray-200" title="Remove file">
              <X className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <label className={`flex items-center justify-center gap-2 px-4 py-3 rounded-xl border-2 border-dashed border-gray-300 text-sm text-gray-600 cursor-pointer hover:border-primary-400 hover:text-primary-700 transition-colors ${relativeProcessing ? 'opacity-60 pointer-events-none' : ''}`}>
            <Camera className="w-4 h-4" />
            {relativeProcessing ? 'Preparing photo…' : 'Take photo or choose file'}
            <input
              type="file"
              accept="image/*,application/pdf"
              className="hidden"
              onChange={handleRelativeReportChange}
            />
          </label>
        )}
        {relativeReportError && <p className="mt-2 text-sm text-red-600">{relativeReportError}</p>}
        <span className="mt-1.5 block text-xs text-gray-400">Optional: attach a relative's blood report (photo or PDF, up to 5 MB).</span>
      </Field>
      <div className="flex items-start gap-2 text-xs text-gray-500">
        <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0 text-primary-600" />
        Requests are reviewed by the foundation before appearing publicly. Contact phone will be visible on the Open Requests page.
      </div>
      <Honeypot value={form.website} onChange={(v) => set('website', v)} />
    </FormShell>
  );
}
