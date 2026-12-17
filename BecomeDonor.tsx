import { useState, type FormEvent } from 'react';
import { HandHeart, CheckCircle2 } from 'lucide-react';
import FormShell, { Field, inputClass, Honeypot } from '@/components/FormShell';
import { supabase } from '@/lib/supabase';
import { BLOOD_GROUPS } from '@/lib/types';
import { isValidPhone, isValidName, isNonEmpty, cleanPhone, NAME_MAX, CITY_MAX, AREA_MAX } from '@/lib/validation';

export default function BecomeDonor() {
  const [form, setForm] = useState({
    full_name: '', phone: '', blood_group: '', city: '', area: '', last_donation_date: '', agree: false, website: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const set = (k: string, v: string | boolean) => setForm((f) => ({ ...f, [k]: v }));

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (form.website) return; // honeypot: silently drop bots
    if (!isValidName(form.full_name)) return setError('Please enter your full name (3-80 letters).');
    if (!isValidPhone(cleanPhone(form.phone))) return setError('Please enter a valid phone number, e.g. 03001234567.');
    if (!form.blood_group) return setError('Please select your blood group.');
    if (!isNonEmpty(form.city, CITY_MAX)) return setError('Please enter your city.');
    if (!isNonEmpty(form.area, AREA_MAX)) return setError('Please enter your area.');
    if (!form.agree) return setError('You must agree to be contacted by the foundation.');

    setSubmitting(true);
    const { error: err } = await supabase.from('donors').insert({
      full_name: form.full_name.trim().slice(0, NAME_MAX),
      phone: cleanPhone(form.phone),
      blood_group: form.blood_group,
      city: form.city.trim().slice(0, CITY_MAX),
      area: form.area.trim().slice(0, AREA_MAX),
      last_donation_date: form.last_donation_date || null,
      status: 'pending',
    });
    setSubmitting(false);

    if (err) {
      setError('Something went wrong. Please try again.');
      return;
    }
    setSuccess(
      'Thank you! Your donor registration has been received and is pending approval by the foundation. We will contact you soon.'
    );
    setForm({ full_name: '', phone: '', blood_group: '', city: '', area: '', last_donation_date: '', agree: false, website: '' });
    setTimeout(() => setSuccess(null), 12000);
  }

  return (
    <FormShell
      title="Become a Donor"
      subtitle="Join our network of life-savers"
      icon={<HandHeart className="w-6 h-6" />}
      onSubmit={handleSubmit}
      submitLabel="Submit Registration"
      submitting={submitting}
      success={success}
      error={error}
    >
      <Field label="Full Name" required>
        <input className={inputClass} maxLength={80} required value={form.full_name} onChange={(e) => set('full_name', e.target.value)} placeholder="e.g. Muhammad Ali" />
      </Field>
      <Field label="Phone Number" required>
        <input className={inputClass} type="tel" maxLength={16} required value={form.phone} onChange={(e) => set('phone', e.target.value)} placeholder="e.g. 03001234567" />
      </Field>
      <div className="grid grid-cols-2 gap-4">
        <Field label="Blood Group" required>
          <select className={inputClass} required value={form.blood_group} onChange={(e) => set('blood_group', e.target.value)}>
            <option value="">Select…</option>
            {BLOOD_GROUPS.map((g) => <option key={g} value={g}>{g}</option>)}
          </select>
        </Field>
        <Field label="Last Donation Date (optional)">
          <input className={inputClass} type="date" value={form.last_donation_date} onChange={(e) => set('last_donation_date', e.target.value)} />
        </Field>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <Field label="City" required>
          <input className={inputClass} maxLength={60} required value={form.city} onChange={(e) => set('city', e.target.value)} placeholder="e.g. Quaidabad" />
        </Field>
        <Field label="Area" required>
          <input className={inputClass} maxLength={60} required value={form.area} onChange={(e) => set('area', e.target.value)} placeholder="e.g. Main Bazaar" />
        </Field>
      </div>
      <label className="flex items-start gap-2.5 text-sm text-gray-700 cursor-pointer">
        <input
          type="checkbox"
          checked={form.agree}
          onChange={(e) => set('agree', e.target.checked)}
          className="mt-0.5 w-4 h-4 accent-red-600"
        />
        <span>I agree to be contacted by the foundation <span className="text-primary-600">*</span></span>
      </label>
      <Honeypot value={form.website} onChange={(v) => set('website', v)} />
      <div className="flex items-start gap-2 text-xs text-gray-500">
        <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0 text-accent-600" />
        Your phone number is never shown publicly. It is only visible to foundation admins.
      </div>
    </FormShell>
  );
}
