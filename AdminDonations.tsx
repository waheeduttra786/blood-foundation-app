import { useEffect, useState, useMemo } from 'react';
import { Plus, Pencil, Trash2, Search, Download } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { BLOOD_GROUPS, type Donation, type Donor, type BloodRequest } from '@/lib/types';
import { inputClass, Field } from '@/components/FormShell';
import { downloadCsv } from './AdminShared';

export default function AdminDonations() {
  const [donations, setDonations] = useState<Donation[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [groupFilter, setGroupFilter] = useState('');
  const [hospitalFilter, setHospitalFilter] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Donation | null>(null);

  async function load() {
    setLoading(true);
    const { data } = await supabase.from('donations').select('*').order('donation_date', { ascending: false });
    setDonations((data as Donation[]) ?? []);
    setLoading(false);
  }

  useEffect(() => { load(); }, []);

  const hospitals = useMemo(
    () => Array.from(new Set(donations.map((d) => d.hospital))).sort(),
    [donations]
  );

  const filtered = donations.filter((d) => {
    if (search && !d.donor_name.toLowerCase().includes(search.toLowerCase())) return false;
    if (groupFilter && d.blood_group !== groupFilter) return false;
    if (hospitalFilter && d.hospital !== hospitalFilter) return false;
    if (dateFrom && d.donation_date < dateFrom) return false;
    if (dateTo && d.donation_date > dateTo) return false;
    return true;
  });

  function exportCsv() {
    downloadCsv('donations.csv', [
      ['Donor Name', 'Blood Group', 'Donation Date', 'Hospital', 'Patient Name', 'Units', 'Note', 'Recorded By', 'Linked Request ID'],
      ...filtered.map((d) => [
        d.donor_name, d.blood_group, d.donation_date, d.hospital, d.patient_name,
        String(d.units), d.note, d.recorded_by_email, d.request_id,
      ]),
    ]);
  }

  async function remove(d: Donation) {
    if (!window.confirm(`Delete the donation by "${d.donor_name}" on ${d.donation_date}? This cannot be undone.`)) return;
    const { error } = await supabase.from('donations').delete().eq('id', d.id);
    if (error) {
      window.alert('Could not delete the donation. Please try again.');
      return;
    }
    load();
  }

  return (
    <div>
      <div className="flex flex-wrap gap-2 items-center mb-4">
        <div className="relative flex-1 min-w-[160px]">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input className={inputClass + ' pl-9'} placeholder="Search donor name…" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <select className={inputClass + ' sm:w-auto'} value={groupFilter} onChange={(e) => setGroupFilter(e.target.value)}>
          <option value="">All Groups</option>
          {BLOOD_GROUPS.map((g) => <option key={g} value={g}>{g}</option>)}
        </select>
        <select className={inputClass + ' sm:w-auto'} value={hospitalFilter} onChange={(e) => setHospitalFilter(e.target.value)}>
          <option value="">All Hospitals</option>
          {hospitals.map((h) => <option key={h} value={h}>{h}</option>)}
        </select>
        <input className={inputClass + ' sm:w-auto'} type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} title="From date" />
        <input className={inputClass + ' sm:w-auto'} type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} title="To date" />
        <button onClick={() => { setEditing(null); setShowForm(!showForm); }} className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-accent-600 text-white text-sm font-semibold hover:bg-accent-700 transition-colors">
          <Plus className="w-4 h-4" /> Add Donation
        </button>
        <button onClick={exportCsv} className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-gray-200 text-sm font-semibold text-gray-700 hover:bg-gray-50 transition-colors">
          <Download className="w-4 h-4" /> Export CSV
        </button>
      </div>

      {showForm && !editing && <DonationForm onDone={() => { setShowForm(false); load(); }} onCancel={() => setShowForm(false)} />}
      {editing && <DonationForm donation={editing} onDone={() => { setEditing(null); load(); }} onCancel={() => setEditing(null)} />}

      {loading ? (
        <p className="text-center text-gray-500 py-10">Loading…</p>
      ) : filtered.length === 0 ? (
        <p className="text-center text-gray-500 py-10 bg-white rounded-2xl border border-gray-100">No donations found.</p>
      ) : (
        <div className="mt-4 space-y-3">
          {filtered.map((d) => (
            <div key={d.id} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2.5 py-1 rounded-full bg-primary-600 text-white text-xs font-bold">{d.blood_group}</span>
                  <span className="text-xs text-gray-400">{d.units} unit{d.units === 1 ? '' : 's'} · {d.donation_date}</span>
                </div>
                <p className="mt-1.5 font-semibold text-gray-900">{d.donor_name}</p>
                <p className="text-sm text-gray-500">{d.hospital}</p>
                {d.patient_name && <p className="text-sm text-gray-500">For patient: {d.patient_name}</p>}
                {d.note && <p className="mt-1 text-sm text-gray-500 bg-gray-50 rounded-lg px-3 py-1.5">{d.note}</p>}
                <p className="mt-1 text-xs text-gray-400">Recorded by {d.recorded_by_email ?? 'unknown'}</p>
              </div>
              <div className="flex items-center gap-1.5">
                <button onClick={() => { setShowForm(false); setEditing(d); }} className="p-2 rounded-lg bg-gray-50 text-gray-600 hover:bg-gray-100" title="Edit">
                  <Pencil className="w-4 h-4" />
                </button>
                <button onClick={() => remove(d)} className="p-2 rounded-lg bg-red-50 text-red-600 hover:bg-red-100" title="Delete">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function DonationForm({ donation, onDone, onCancel }: { donation?: Donation; onDone: () => void; onCancel: () => void }) {
  const [donors, setDonors] = useState<Donor[]>([]);
  const [requests, setRequests] = useState<BloodRequest[]>([]);
  const [donorQuery, setDonorQuery] = useState(donation?.donor_name ?? '');
  const [selectedDonor, setSelectedDonor] = useState<Donor | null>(null);
  const [form, setForm] = useState({
    donation_date: donation?.donation_date ?? new Date().toISOString().slice(0, 10),
    blood_group: donation?.blood_group ?? '',
    hospital: donation?.hospital ?? '',
    patient_name: donation?.patient_name ?? '',
    units: donation?.units ?? 1,
    note: donation?.note ?? '',
    request_id: donation?.request_id ?? '',
  });
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const set = (k: string, v: string | number) => setForm((f) => ({ ...f, [k]: v }));

  useEffect(() => {
    (async () => {
      const [{ data: donorData }, { data: requestData }] = await Promise.all([
        supabase.from('donors').select('id, full_name, blood_group, city, phone').order('full_name'),
        supabase.from('requests').select('id, patient_name, blood_group, hospital, created_at').order('created_at', { ascending: false }),
      ]);
      setDonors((donorData as Donor[]) ?? []);
      setRequests((requestData as BloodRequest[]) ?? []);
      if (donation?.donor_id) {
        const match = ((donorData as Donor[]) ?? []).find((d) => d.id === donation.donor_id);
        if (match) setSelectedDonor(match);
      }
    })();
  }, [donation]);

  const matches = donorQuery.trim().length >= 1 && !selectedDonor
    ? donors.filter((d) => d.full_name.toLowerCase().includes(donorQuery.trim().toLowerCase())).slice(0, 6)
    : [];

  function pickDonor(d: Donor) {
    setSelectedDonor(d);
    setDonorQuery(d.full_name);
    set('blood_group', d.blood_group);
  }

  function clearDonor() {
    setSelectedDonor(null);
    setDonorQuery('');
  }

  async function save() {
    setError(null);
    const name = donorQuery.trim();
    if (name.length < 3) return setError('Donor name must be at least 3 characters.');
    if (!form.blood_group) return setError('Select a blood group.');
    if (!form.hospital.trim()) return setError('Hospital is required.');
    const units = Number(form.units);
    if (!Number.isInteger(units) || units < 1 || units > 20) return setError('Units must be a whole number between 1 and 20.');

    setSaving(true);
    const payload = {
      donor_id: selectedDonor?.id ?? null,
      donor_name: name.slice(0, 80),
      blood_group: form.blood_group,
      donation_date: form.donation_date,
      hospital: form.hospital.trim().slice(0, 120),
      patient_name: form.patient_name.trim().slice(0, 80) || null,
      units,
      note: form.note.trim().slice(0, 500) || null,
      request_id: form.request_id || null,
    };
    const err = donation
      ? (await supabase.from('donations').update(payload).eq('id', donation.id)).error
      : (await supabase.from('donations').insert(payload)).error;
    setSaving(false);
    if (err) return setError('Could not save the donation.');
    onDone();
  }

  return (
    <div className="bg-white rounded-2xl border border-accent-200 shadow-sm p-5 mb-4 space-y-4">
      <h3 className="font-bold text-gray-900">{donation ? 'Edit Donation' : 'Add Donation'}</h3>
      {error && <p className="text-sm text-red-600">{error}</p>}

      <Field label="Donor" required>
        {selectedDonor ? (
          <div className="flex items-center justify-between gap-2 p-3 rounded-xl bg-accent-50 border border-accent-200">
            <div>
              <p className="text-sm font-semibold text-gray-900">{selectedDonor.full_name}</p>
              <p className="text-xs text-gray-500">Registered donor · {selectedDonor.blood_group} · {selectedDonor.city}</p>
            </div>
            <button type="button" onClick={clearDonor} className="text-xs font-semibold text-red-600 hover:underline">
              Change
            </button>
          </div>
        ) : (
          <div>
            <input
              className={inputClass}
              maxLength={80}
              value={donorQuery}
              onChange={(e) => setDonorQuery(e.target.value)}
              placeholder="Type to search registered donors, or enter a new name"
            />
            {matches.length > 0 && (
              <div className="mt-1.5 rounded-xl border border-gray-200 divide-y divide-gray-50 bg-white shadow-sm">
                {matches.map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => pickDonor(d)}
                    className="w-full text-left px-3 py-2.5 hover:bg-primary-50 transition-colors"
                  >
                    <span className="text-sm font-medium text-gray-900">{d.full_name}</span>
                    <span className="ml-2 text-xs text-gray-500">{d.blood_group} · {d.city}</span>
                  </button>
                ))}
              </div>
            )}
            {donorQuery.trim().length >= 1 && matches.length === 0 && (
              <p className="mt-1.5 text-xs text-gray-400">No registered donor matches — the donation will be recorded for this name only.</p>
            )}
          </div>
        )}
      </Field>

      <div className="grid sm:grid-cols-2 gap-3">
        <Field label="Donation Date" required>
          <input className={inputClass} type="date" required value={form.donation_date} onChange={(e) => set('donation_date', e.target.value)} />
        </Field>
        <Field label="Blood Group" required>
          <select className={inputClass} value={form.blood_group} onChange={(e) => set('blood_group', e.target.value)}>
            <option value="">Select…</option>
            {BLOOD_GROUPS.map((g) => <option key={g} value={g}>{g}</option>)}
          </select>
        </Field>
        <Field label="Hospital" required>
          <input className={inputClass} maxLength={120} value={form.hospital} onChange={(e) => set('hospital', e.target.value)} placeholder="e.g. THQ Hospital Quaidabad" />
        </Field>
        <Field label="Patient Name (optional)">
          <input className={inputClass} maxLength={80} value={form.patient_name} onChange={(e) => set('patient_name', e.target.value)} />
        </Field>
        <Field label="Units" required>
          <input className={inputClass} type="number" min={1} max={20} value={form.units} onChange={(e) => set('units', Number(e.target.value))} />
        </Field>
        <Field label="Link to Blood Request (optional)">
          <select className={inputClass} value={form.request_id} onChange={(e) => set('request_id', e.target.value)}>
            <option value="">None</option>
            {requests.map((r) => (
              <option key={r.id} value={r.id}>
                {r.patient_name} · {r.blood_group} · {r.hospital} · {new Date(r.created_at).toLocaleDateString()}
              </option>
            ))}
          </select>
        </Field>
      </div>
      <Field label="Note (optional)">
        <textarea className={inputClass} rows={2} maxLength={500} value={form.note} onChange={(e) => set('note', e.target.value)} />
      </Field>

      <div className="flex gap-2">
        <button onClick={save} disabled={saving} className="px-5 py-2.5 rounded-xl bg-primary-600 text-white text-sm font-semibold hover:bg-primary-700 disabled:opacity-50">
          {saving ? 'Saving…' : 'Save Donation'}
        </button>
        <button onClick={onCancel} className="px-5 py-2.5 rounded-xl border border-gray-200 text-sm font-semibold text-gray-600 hover:bg-gray-50">
          Cancel
        </button>
      </div>
    </div>
  );
}
