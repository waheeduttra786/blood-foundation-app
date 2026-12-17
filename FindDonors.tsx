import { useEffect, useState } from 'react';
import { Search, Droplet, MapPin, CalendarDays } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { BLOOD_GROUPS, type PublicDonor } from '@/lib/types';
import { inputClass } from '@/components/FormShell';

export default function FindDonors() {
  const [bloodGroup, setBloodGroup] = useState('');
  const [city, setCity] = useState('');
  const [area, setArea] = useState('');
  const [donors, setDonors] = useState<PublicDonor[]>([]);
  const [loading, setLoading] = useState(true);
  const [searched, setSearched] = useState(false);

  async function runSearch() {
    setLoading(true);
    const { data, error } = await supabase.rpc('public_find_donors', {
      p_blood_group: bloodGroup || null,
      p_city: city.trim() || null,
      p_area: area.trim() || null,
    });
    if (!error && Array.isArray(data)) setDonors(data as PublicDonor[]);
    else setDonors([]);
    setLoading(false);
    setSearched(true);
  }

  useEffect(() => { runSearch(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, []);

  return (
    <div className="max-w-4xl mx-auto">
      <div className="flex items-center gap-3 mb-6">
        <span className="w-12 h-12 rounded-2xl bg-primary-100 text-primary-700 flex items-center justify-center">
          <Search className="w-6 h-6" />
        </span>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Find Donors</h1>
          <p className="text-sm text-gray-500">Search approved donors by blood group, city and area</p>
        </div>
      </div>

      <form
        className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 grid sm:grid-cols-4 gap-3 items-end"
        onSubmit={(e) => { e.preventDefault(); runSearch(); }}
      >
        <label className="block">
          <span className="block text-sm font-medium text-gray-700 mb-1.5">Blood Group</span>
          <select className={inputClass} value={bloodGroup} onChange={(e) => setBloodGroup(e.target.value)}>
            <option value="">Any</option>
            {BLOOD_GROUPS.map((g) => <option key={g} value={g}>{g}</option>)}
          </select>
        </label>
        <label className="block">
          <span className="block text-sm font-medium text-gray-700 mb-1.5">City</span>
          <input className={inputClass} maxLength={60} value={city} onChange={(e) => setCity(e.target.value)} placeholder="e.g. Quaidabad" />
        </label>
        <label className="block">
          <span className="block text-sm font-medium text-gray-700 mb-1.5">Area</span>
          <input className={inputClass} maxLength={60} value={area} onChange={(e) => setArea(e.target.value)} placeholder="e.g. Main Bazaar" />
        </label>
        <button type="submit" className="py-2.5 px-4 rounded-xl bg-primary-600 text-white font-semibold hover:bg-primary-700 transition-colors">
          Search
        </button>
      </form>

      <div className="mt-6">
        {loading ? (
          <p className="text-center text-gray-500 py-10">Searching…</p>
        ) : donors.length === 0 ? (
          <p className="text-center text-gray-500 py-10 bg-white rounded-2xl border border-gray-100">
            No approved donors found matching your filters.
          </p>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {donors.map((d) => (
              <div key={d.id} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 hover:shadow-md transition-shadow">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-primary-600 text-white text-xs font-bold">
                    <Droplet className="w-3.5 h-3.5" fill="currentColor" />
                    {d.blood_group}
                  </span>
                  {d.last_donation_date && (
                    <span className="inline-flex items-center gap-1 text-xs text-gray-400">
                      <CalendarDays className="w-3.5 h-3.5" />
                      {d.last_donation_date}
                    </span>
                  )}
                </div>
                <h3 className="mt-3 font-bold text-gray-900">{d.first_name}</h3>
                <p className="mt-1 text-sm text-gray-600 flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-gray-400" />
                  {d.city} · {d.area}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
      {searched && !loading && donors.length > 0 && (
        <p className="mt-4 text-xs text-gray-400 text-center">
          Showing {donors.length} donor{donors.length === 1 ? '' : 's'}. Contact details are kept private — the foundation coordinates all donations.
        </p>
      )}
    </div>
  );
}
