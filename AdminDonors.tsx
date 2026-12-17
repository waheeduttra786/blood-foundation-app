import { useEffect, useState } from 'react';
import { Phone, MessageCircle, Search, UserPlus, Check, X, Droplet, HandHeart, Trash2, Pencil, History } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { BLOOD_GROUPS, type Donor } from '@/lib/types';
import { inputClass, Field } from '@/components/FormShell';
import { StatusBadge, downloadCsv } from './AdminShared';
import type { Donation } from '@/lib/types';
import { waLink, isValidPhone, cleanPhone } from '@/lib/validation';

export default function AdminDonors() {
  const [donors, setDonors] = useState<Donor[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [groupFilter, setGroupFilter] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [editing, setEditing] = useState<Donor | null>(null);
  const [historyFor, setHistoryFor] = useState<Donor | null>(null);

  async function load() {
    setLoading(true);
    const { data } = await supabase.from('donors').select('*').order('created_at', { ascending: false });
    setDonors((data as Donor[]) ?? []);
    setLoading(false);
  }

  useEffect(() => { load(); }, []);

  async function setStatus(d: Donor, status: Donor['status']) {
    await supabase.from('donors').update({ status }).eq('id', d.id);
    load();
  }

  async function recordDonation(d: Donor) {
    const { error } = await supabase.from('donations').insert({
      donor_id: d.id,
      donor_name: d.full_name,
      blood_group: d.blood_group,
      donation_date: new Date().toISOString().slice(0, 10),
      hospital: 'Not specified',
      recorded_by_email: (await supabase.auth.getUser()).data.user?.email ?? null,
    });
    if (!error) load();
  }

  async function remove(d: Donor) {
    if (!window.confirm(`Delete donor "${d.full_name}"? This cannot be undone.`)) return;
    await supabase.from('donors').delete().eq('id', d.id);
    load();
  }

  function exportCsv() {
    downloadCsv('donors.csv', [
      ['Full Name', 'Phone', 'Blood Group', 'City', 'Area', 'Last Donation', 'Status', 'Registered At'],
      ...filtered.map((d) => [d.full_name, d.phone, d.blood_group, d.city, d.area, d.last_donation_date, d.status, d.created_at]),
    ]);
  }

  const filtered = donors.filter((d) => {
    if (statusFilter && d.status !== statusFilter) return false;
    if (groupFilter && d.blood_group !== groupFilter) return false;
    if (search) {
      const q = search.toLowerCase();
      return (
        d.full_name.toLowerCase().includes(q) ||
        d.phone.includes(q) ||
        d.city.toLowerCase().includes(q) ||
        d.area.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div>
      <div className="flex flex-wrap gap-2 items-center mb-4">
        <div className="relative flex-1 min-w-[180px]">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input className={inputClass + ' pl-9'} placeholder="Search name, phone, city…" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <select className={inputClass + ' w-auto'} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="">All Statuses</option>
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
        </select>
        <select className={inputClass + ' w-auto'} value={groupFilter} onChange={(e) => setGroupFilter(e.target.value)}>
          <option value="">All Groups</option>
          {BLOOD_GROUPS.map((g) => <option key={g} value={g}>{g}</option>)}
        </select>
        <button onClick={() => setShowAdd(!showAdd)} className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-accent-600 text-white text-sm font-semibold hover:bg-accent-700 transition-colors">
          <UserPlus className="w-4 h-4" /> Add Donor
        </button>
        <button onClick={exportCsv} className="px-4 py-2.5 rounded-xl border border-gray-200 text-sm font-semibold text-gray-700 hover:bg-gray-50 transition-colors">
          Export CSV
        </button>
      </div>

      {showAdd && <DonorForm onDone={() => { setShowAdd(false); load(); }} />}
      {editing && <DonorForm donor={editing} onDone={() => { setEditing(null); load(); }} />}
      {historyFor && <DonorHistory donor={historyFor} onClose={() => setHistoryFor(null)} />}

      {loading ? (
        <p className="text-center text-gray-500 py-10">Loading…</p>
      ) : filtered.length === 0 ? (
        <p className="text-center text-gray-500 py-10 bg-white rounded-2xl border border-gray-100">No donors found.</p>
      ) : (
        <div className="mt-4 space-y-3">
          {filtered.map((d) => (
            <div key={d.id} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-primary-600 text-white text-xs font-bold shrink-0">
                    <Droplet className="w-3.5 h-3.5" fill="currentColor" />
                    {d.blood_group}
                  </span>
                  <div>
                    <p className="font-semibold text-gray-900">{d.full_name}</p>
                    <p className="text-sm text-gray-500">{d.city} · {d.area}</p>
                    <p className="text-sm text-gray-700 mt-0.5" dir="ltr">{d.phone}</p>
                    {d.last_donation_date && <p className="text-xs text-gray-400">Last donation: {d.last_donation_date}</p>}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <StatusBadge status={d.status} />
                  {isValidPhone(d.phone) && (
                    <>
                      <a href={`tel:${d.phone}`} className="p-2 rounded-lg bg-primary-50 text-primary-700 hover:bg-primary-100" title="Call">
                        <Phone className="w-4 h-4" />
                      </a>
                      <a href={waLink(d.phone, 'Assalam-o-Alaikum, we are contacting you from Gunjial Blood Foundation.')} target="_blank" rel="noopener noreferrer" className="p-2 rounded-lg bg-accent-50 text-accent-700 hover:bg-accent-100" title="WhatsApp">
                        <MessageCircle className="w-4 h-4" />
                      </a>
                    </>
                  )}
                  {d.status !== 'approved' && (
                    <button onClick={() => setStatus(d, 'approved')} className="p-2 rounded-lg bg-accent-50 text-accent-700 hover:bg-accent-100" title="Approve">
                      <Check className="w-4 h-4" />
                    </button>
                  )}
                  {d.status !== 'rejected' && (
                    <button onClick={() => setStatus(d, 'rejected')} className="p-2 rounded-lg bg-amber-50 text-amber-700 hover:bg-amber-100" title="Reject">
                      <X className="w-4 h-4" />
                    </button>
                  )}
                  <button onClick={() => recordDonation(d)} className="p-2 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100" title="Record donation today">
                    <HandHeart className="w-4 h-4" />
                  </button>
                  <button onClick={() => setHistoryFor(d)} className="p-2 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100" title="Donation history">
                    <History className="w-4 h-4" />
                  </button>
                  <button onClick={() => setEditing(d)} className="p-2 rounded-lg bg-gray-50 text-gray-600 hover:bg-gray-100" title="Edit">
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button onClick={() => remove(d)} className="p-2 rounded-lg bg-red-50 text-red-600 hover:bg-red-100" title="Delete">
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

function DonorHistory({ donor, onClose }: { donor: Donor; onClose: () => void }) {
  const [donations, setDonations] = useState<Donation[] | null>(null);

  useEffect(() => {
    (async () => {
      const { data } = await supabase
        .from('donations')
        .select('*')
        .eq('donor_id', donor.id)
        .order('donation_date', { ascending: false });
      setDonations((data as Donation[]) ?? []);
    })();
  }, [donor.id]);

  const total = donations?.length ?? 0;

  return (
    <div className="bg-white rounded-2xl border border-blue-200 shadow-sm p-5 mb-4">
      <div className="flex items-center justify-between mb-3">
        <div>
          <h3 className="font-bold text-gray-900">{donor.full_name} — Donation History</h3>
          <p className="text-sm text-accent-700 font-medium">
            Total donations: {total}
            {donor.last_donation_date ? ` · Last: ${donor.last_donation_date}` : ''}
          </p>
        </div>
        <button onClick={onClose} className="px-3 py-1.5 rounded-lg border border-gray-200 text-sm font-semibold text-gray-600 hover:bg-gray-50">
          Close
        </button>
      </div>
      {donations === null ? (
        <p className="text-sm text-gray-500 py-4">Loading…</p>
      ) : total === 0 ? (
        <p className="text-sm text-gray-500 py-4">No donations recorded for this donor yet.</p>
      ) : (
        <div className="divide-y divide-gray-50">
          {donations.map((d) => (
            <div key={d.id} className="py-2.5 flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-sm font-medium text-gray-900">{d.donation_date} · {d.units} unit{d.units === 1 ? '' : 's'}</p>
                <p className="text-xs text-gray-500">{d.hospital}{d.patient_name ? ` · for ${d.patient_name}` : ''}</p>
              </div>
              <span className="text-xs text-gray-400">Recorded by {d.recorded_by_email ?? 'unknown'}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function DonorForm({ donor, onDone }: { donor?: Donor; onDone: () => void }) {
  const [form, setForm] = useState({
    full_name: donor?.full_name ?? '',
    phone: donor?.phone ?? '',
    blood_group: donor?.blood_group ?? '',
    city: donor?.city ?? '',
    area: donor?.area ?? '',
    last_donation_date: donor?.last_donation_date ?? '',
    status: donor?.status ?? 'approved',
  });
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));

  async function save() {
    setError(null);
    if (form.full_name.trim().length < 3) return setError('Name must be at least 3 characters.');
    if (!isValidPhone(cleanPhone(form.phone))) return setError('Please enter a valid phone number.');
    if (!form.blood_group) return setError('Select a blood group.');
    if (!form.city.trim() || !form.area.trim()) return setError('City and area are required.');
    setSaving(true);
    const payload = {
      full_name: form.full_name.trim().slice(0, 80),
      phone: cleanPhone(form.phone),
      blood_group: form.blood_group,
      city: form.city.trim().slice(0, 60),
      area: form.area.trim().slice(0, 60),
      last_donation_date: form.last_donation_date || null,
      status: form.status,
    };
    const err = donor
      ? (await supabase.from('donors').update(payload).eq('id', donor.id)).error
      : (await supabase.from('donors').insert(payload)).error;
    setSaving(false);
    if (err) return setError('Could not save donor.');
    onDone();
  }

  return (
    <div className="bg-white rounded-2xl border border-accent-200 shadow-sm p-5 mb-4 space-y-4">
      <h3 className="font-bold text-gray-900">{donor ? 'Edit Donor' : 'Add Donor (approved immediately)'}</h3>
      {error && <p className="text-sm text-red-600">{error}</p>}
      <div className="grid sm:grid-cols-2 gap-3">
        <Field label="Full Name" required><input className={inputClass} maxLength={80} value={form.full_name} onChange={(e) => set('full_name', e.target.value)} /></Field>
        <Field label="Phone" required><input className={inputClass} type="tel" maxLength={16} value={form.phone} onChange={(e) => set('phone', e.target.value)} /></Field>
        <Field label="Blood Group" required>
          <select className={inputClass} value={form.blood_group} onChange={(e) => set('blood_group', e.target.value)}>
            <option value="">Select…</option>
            {BLOOD_GROUPS.map((g) => <option key={g} value={g}>{g}</option>)}
          </select>
        </Field>
        <Field label="Status">
          <select className={inputClass} value={form.status} onChange={(e) => set('status', e.target.value)}>
            <option value="approved">Approved</option>
            <option value="pending">Pending</option>
            <option value="rejected">Rejected</option>
          </select>
        </Field>
        <Field label="City" required><input className={inputClass} maxLength={60} value={form.city} onChange={(e) => set('city', e.target.value)} /></Field>
        <Field label="Area" required><input className={inputClass} maxLength={60} value={form.area} onChange={(e) => set('area', e.target.value)} /></Field>
        <Field label="Last Donation Date"><input className={inputClass} type="date" value={form.last_donation_date ?? ''} onChange={(e) => set('last_donation_date', e.target.value)} /></Field>
      </div>
      <div className="flex gap-2">
        <button onClick={save} disabled={saving} className="px-5 py-2.5 rounded-xl bg-primary-600 text-white text-sm font-semibold hover:bg-primary-700 disabled:opacity-50">
          {saving ? 'Saving…' : 'Save Donor'}
        </button>
        <button onClick={onDone} className="px-5 py-2.5 rounded-xl border border-gray-200 text-sm font-semibold text-gray-600 hover:bg-gray-50">
          Cancel
        </button>
      </div>
    </div>
  );
}
