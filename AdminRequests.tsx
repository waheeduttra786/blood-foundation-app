import { useEffect, useState } from 'react';
import { Check, X, PackageCheck, Lock, Trash2, Phone, Plus, FileText, ShieldCheck } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { BLOOD_GROUPS, CASE_TYPES, type BloodRequest, type RequestStatus } from '@/lib/types';
import { inputClass, Field } from '@/components/FormShell';
import { StatusBadge, downloadCsv } from './AdminShared';
import { isValidPhone, cleanPhone } from '@/lib/validation';

const statusActions: { status: RequestStatus; label: string; icon: typeof Check; cls: string }[] = [
  { status: 'approved', label: 'Approve', icon: Check, cls: 'bg-accent-50 text-accent-700 hover:bg-accent-100' },
  { status: 'rejected', label: 'Reject', icon: X, cls: 'bg-amber-50 text-amber-700 hover:bg-amber-100' },
  { status: 'fulfilled', label: 'Fulfilled', icon: PackageCheck, cls: 'bg-blue-50 text-blue-700 hover:bg-blue-100' },
  { status: 'closed', label: 'Close', icon: Lock, cls: 'bg-gray-50 text-gray-600 hover:bg-gray-100' },
];

export default function AdminRequests() {
  const [requests, setRequests] = useState<BloodRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [caseFilter, setCaseFilter] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [viewError, setViewError] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    const { data } = await supabase.from('requests').select('*').order('created_at', { ascending: false });
    setRequests((data as BloodRequest[]) ?? []);
    setLoading(false);
  }

  useEffect(() => { load(); }, []);

  async function openStoragePath(path: string | null | undefined, label: string) {
    setViewError(null);
    if (!path) return;
    const { data, error: err } = await supabase.storage.from('blood-reports').createSignedUrl(path, 300);
    if (err || !data?.signedUrl) {
      setViewError(`Could not open the ${label}. It may have been removed.`);
      return;
    }
    window.open(data.signedUrl, '_blank', 'noopener');
  }

  async function viewReport(r: BloodRequest) {
    await openStoragePath(r.report_path, 'report');
  }

  async function viewRelativeReport(r: BloodRequest) {
    await openStoragePath(r.relative_report_path, "relative's report");
  }

  async function setVerified(r: BloodRequest, verified: boolean) {
    await supabase.from('requests').update({ blood_group_verified: verified }).eq('id', r.id);
    load();
  }

  async function approve(r: BloodRequest) {
    if (!r.blood_group_verified) {
      if (r.report_path) {
        if (!window.confirm('The blood group has NOT been verified against the report yet. Approve anyway?')) return;
      } else if (!window.confirm('No blood report was attached. Approve without verification?')) {
        return;
      }
    }
    setStatus(r, 'approved');
  }

  async function setStatus(r: BloodRequest, status: RequestStatus) {
    await supabase.from('requests').update({ status }).eq('id', r.id);
    load();
  }

  async function remove(r: BloodRequest) {
    if (!window.confirm(`Delete request for "${r.patient_name}"? This cannot be undone.`)) return;
    const pathsToRemove = [r.report_path, r.relative_report_path].filter((p): p is string => Boolean(p));
    if (pathsToRemove.length > 0) {
      const { error: delErr } = await supabase.storage.from('blood-reports').remove(pathsToRemove);
      if (delErr) {
        if (!window.confirm('An attached report file could not be deleted. Delete the request anyway?')) return;
      }
    }
    await supabase.from('requests').delete().eq('id', r.id);
    load();
  }

  function exportCsv() {
    downloadCsv('requests.csv', [
      ['Patient', 'Blood Group', 'Units', 'Hospital', 'City', 'Contact Name', 'Contact Phone', 'Urgency', 'Case Type', 'Case Description', 'Status', 'Note', 'Verified', 'Has Report', 'Has Relative Report', 'Created At'],
      ...filtered.map((r) => [r.patient_name, r.blood_group, String(r.units), r.hospital, r.city, r.contact_name, r.contact_phone, r.urgency, r.case_type, r.case_other, r.status, r.note, r.blood_group_verified ? 'Yes' : 'No', r.report_path ? 'Yes' : 'No', r.relative_report_path ? 'Yes' : 'No', r.created_at]),
    ]);
  }

  const filtered = requests.filter((r) => {
    if (statusFilter && r.status !== statusFilter) return false;
    if (caseFilter && r.case_type !== caseFilter) return false;
    return true;
  });

  return (
    <div>
      <div className="flex flex-wrap gap-2 items-center mb-4">
        <select className={inputClass + ' sm:w-auto flex-1'} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="">All Statuses</option>
          {['pending', 'approved', 'rejected', 'fulfilled', 'closed'].map((s) => (
            <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>
          ))}
        </select>
        <select className={inputClass + ' sm:w-auto flex-1'} value={caseFilter} onChange={(e) => setCaseFilter(e.target.value)}>
          <option value="">All Case Types</option>
          {CASE_TYPES.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <button onClick={() => setShowAdd(!showAdd)} className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-accent-600 text-white text-sm font-semibold hover:bg-accent-700 transition-colors">
          <Plus className="w-4 h-4" /> Add Request
        </button>
        <button onClick={exportCsv} className="px-4 py-2.5 rounded-xl border border-gray-200 text-sm font-semibold text-gray-700 hover:bg-gray-50 transition-colors">
          Export CSV
        </button>
      </div>

      {showAdd && <RequestForm onDone={() => { setShowAdd(false); load(); }} />}

      {viewError && <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">{viewError}</div>}

      {loading ? (
        <p className="text-center text-gray-500 py-10">Loading…</p>
      ) : filtered.length === 0 ? (
        <p className="text-center text-gray-500 py-10 bg-white rounded-2xl border border-gray-100">No requests found.</p>
      ) : (
        <div className="mt-4 space-y-3">
          {filtered.map((r) => (
            <div key={r.id} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2.5 py-1 rounded-full bg-primary-600 text-white text-xs font-bold">{r.blood_group}</span>
                    <StatusBadge status={r.status} />
                    <span className="text-xs font-semibold text-gray-500">{r.urgency}</span>
                    <span className="px-2.5 py-0.5 rounded-full bg-gray-100 text-gray-600 text-xs font-medium">{r.case_type}</span>
                    <span className="text-xs text-gray-400">{r.units} unit{r.units === 1 ? '' : 's'} · {new Date(r.created_at).toLocaleDateString()}</span>
                  </div>
                  <p className="mt-2 font-semibold text-gray-900">{r.patient_name}</p>
                  <p className="text-sm text-gray-500">{r.hospital}, {r.city}</p>
                  <p className="text-sm text-gray-600 mt-1 flex items-center gap-1.5">
                    <Phone className="w-3.5 h-3.5 text-gray-400" />
                    {r.contact_name} · <span dir="ltr">{r.contact_phone}</span>
                  </p>
                  {r.note && <p className="mt-1.5 text-sm text-gray-500 bg-gray-50 rounded-lg px-3 py-1.5">{r.note}</p>}
                  {r.case_type === 'Other' && r.case_other && (
                    <p className="mt-1 text-sm text-gray-600">Case: {r.case_other}</p>
                  )}
                  <label className="mt-2 inline-flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={r.blood_group_verified}
                      onChange={(e) => setVerified(r, e.target.checked)}
                      className="w-4 h-4 accent-green-600"
                    />
                    <ShieldCheck className="w-4 h-4 text-accent-600" />
                    Blood group verified against report
                  </label>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {r.report_path && (
                    <button onClick={() => viewReport(r)} className="inline-flex items-center gap-1 px-2.5 py-2 rounded-lg text-xs font-semibold bg-blue-50 text-blue-700 hover:bg-blue-100" title="View report (opens in a new tab)">
                      <FileText className="w-4 h-4" /> View report
                    </button>
                  )}
                  {r.relative_report_path && (
                    <button onClick={() => viewRelativeReport(r)} className="inline-flex items-center gap-1 px-2.5 py-2 rounded-lg text-xs font-semibold bg-indigo-50 text-indigo-700 hover:bg-indigo-100" title="View relative's report (opens in a new tab)">
                      <FileText className="w-4 h-4" /> Relative report
                    </button>
                  )}
                  {statusActions.map(({ status, label, icon: Icon, cls }) =>
                    r.status !== status ? (
                      <button
                        key={status}
                        onClick={() => (status === 'approved' ? approve(r) : setStatus(r, status))}
                        className={`inline-flex items-center gap-1 px-2.5 py-2 rounded-lg text-xs font-semibold ${cls}`}
                        title={label}
                      >
                        <Icon className="w-4 h-4" /> {label}
                      </button>
                    ) : null
                  )}
                  <button onClick={() => remove(r)} className="p-2 rounded-lg bg-red-50 text-red-600 hover:bg-red-100" title="Delete">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function RequestForm({ onDone }: { onDone: () => void }) {
  const [form, setForm] = useState({
    patient_name: '', blood_group: '', units: 1, hospital: '', city: '',
    contact_name: '', contact_phone: '', urgency: 'Normal', case_type: 'Other', case_other: '', note: '', status: 'approved',
  });
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const set = (k: string, v: string | number) => setForm((f) => ({ ...f, [k]: v }));

  async function save() {
    setError(null);
    if (form.patient_name.trim().length < 3) return setError('Patient name is required.');
    if (!form.blood_group) return setError('Select a blood group.');
    if (!form.hospital.trim() || !form.city.trim()) return setError('Hospital and city are required.');
    if (!form.contact_name.trim()) return setError('Contact name is required.');
    if (!isValidPhone(cleanPhone(form.contact_phone))) return setError('Enter a valid contact phone.');
    setSaving(true);
    const { error: err } = await supabase.from('requests').insert({
      patient_name: form.patient_name.trim().slice(0, 80),
      blood_group: form.blood_group,
      units: Number(form.units) || 1,
      hospital: form.hospital.trim().slice(0, 120),
      city: form.city.trim().slice(0, 60),
      contact_name: form.contact_name.trim().slice(0, 80),
      contact_phone: cleanPhone(form.contact_phone),
      urgency: form.urgency,
      case_type: form.case_type,
      case_other: form.case_type === 'Other' ? form.case_other.trim().slice(0, 100) || null : null,
      note: form.note.trim().slice(0, 500) || null,
      status: form.status,
    });
    setSaving(false);
    if (err) return setError('Could not save request.');
    onDone();
  }

  return (
    <div className="bg-white rounded-2xl border border-accent-200 shadow-sm p-5 mb-4 space-y-4">
      <h3 className="font-bold text-gray-900">Add Request</h3>
      {error && <p className="text-sm text-red-600">{error}</p>}
      <div className="grid sm:grid-cols-2 gap-3">
        <Field label="Patient Name" required><input className={inputClass} maxLength={80} value={form.patient_name} onChange={(e) => set('patient_name', e.target.value)} /></Field>
        <Field label="Blood Group" required>
          <select className={inputClass} value={form.blood_group} onChange={(e) => set('blood_group', e.target.value)}>
            <option value="">Select…</option>
            {BLOOD_GROUPS.map((g) => <option key={g} value={g}>{g}</option>)}
          </select>
        </Field>
        <Field label="Units" required><input className={inputClass} type="number" min={1} max={20} value={form.units} onChange={(e) => set('units', Number(e.target.value))} /></Field>
        <Field label="Urgency">
          <select className={inputClass} value={form.urgency} onChange={(e) => set('urgency', e.target.value)}>
            <option>Normal</option><option>Urgent</option><option>Emergency</option>
          </select>
        </Field>
        <Field label="Case Type" required>
          <select className={inputClass} value={form.case_type} onChange={(e) => set('case_type', e.target.value)}>
            {CASE_TYPES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </Field>
        {form.case_type === 'Other' && (
          <Field label="Describe the case" required>
            <input className={inputClass} maxLength={100} value={form.case_other} onChange={(e) => set('case_other', e.target.value)} placeholder="Briefly describe the case (max 100 characters)" />
          </Field>
        )}
        <Field label="Hospital" required><input className={inputClass} maxLength={120} value={form.hospital} onChange={(e) => set('hospital', e.target.value)} /></Field>
        <Field label="City" required><input className={inputClass} maxLength={60} value={form.city} onChange={(e) => set('city', e.target.value)} /></Field>
        <Field label="Contact Name" required><input className={inputClass} maxLength={80} value={form.contact_name} onChange={(e) => set('contact_name', e.target.value)} /></Field>
        <Field label="Contact Phone" required><input className={inputClass} type="tel" maxLength={16} value={form.contact_phone} onChange={(e) => set('contact_phone', e.target.value)} /></Field>
        <Field label="Status">
          <select className={inputClass} value={form.status} onChange={(e) => set('status', e.target.value)}>
            <option value="approved">Approved</option>
            <option value="pending">Pending</option>
          </select>
        </Field>
        <div className="sm:col-span-2">
          <Field label="Note"><textarea className={inputClass} rows={2} maxLength={500} value={form.note} onChange={(e) => set('note', e.target.value)} /></Field>
        </div>
      </div>
      <div className="flex gap-2">
        <button onClick={save} disabled={saving} className="px-5 py-2.5 rounded-xl bg-primary-600 text-white text-sm font-semibold hover:bg-primary-700 disabled:opacity-50">
          {saving ? 'Saving…' : 'Save Request'}
        </button>
        <button onClick={onDone} className="px-5 py-2.5 rounded-xl border border-gray-200 text-sm font-semibold text-gray-600 hover:bg-gray-50">
          Cancel
        </button>
      </div>
    </div>
  );
}
