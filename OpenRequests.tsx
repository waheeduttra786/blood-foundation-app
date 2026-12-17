import { useEffect, useState } from 'react';
import { Droplet, MapPin, Phone, CalendarDays, AlertTriangle } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import type { BloodRequest } from '@/lib/types';

const urgencyStyles: Record<string, string> = {
  Normal: 'bg-gray-100 text-gray-700',
  Urgent: 'bg-amber-100 text-amber-800',
  Emergency: 'bg-primary-100 text-primary-800',
};

export default function OpenRequests() {
  const [requests, setRequests] = useState<BloodRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    (async () => {
      const { data, error: err } = await supabase
        .from('requests')
        .select('id, blood_group, units, hospital, city, contact_name, contact_phone, urgency, note, created_at, case_type, case_other')
        .eq('status', 'approved')
        .order('created_at', { ascending: false });
      if (err) setError(true);
      else setRequests(data as BloodRequest[]);
      setLoading(false);
    })();
  }, []);

  return (
    <div className="max-w-4xl mx-auto">
      <div className="flex items-center gap-3 mb-6">
        <span className="w-12 h-12 rounded-2xl bg-primary-100 text-primary-700 flex items-center justify-center">
          <Droplet className="w-6 h-6" />
        </span>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Open Requests</h1>
          <p className="text-sm text-gray-500">Approved blood requests waiting for donors</p>
        </div>
      </div>

      {loading ? (
        <p className="text-center text-gray-500 py-10">Loading…</p>
      ) : error ? (
        <p className="text-center text-red-600 py-10">Could not load requests. Please try again later.</p>
      ) : requests.length === 0 ? (
        <p className="text-center text-gray-500 py-10 bg-white rounded-2xl border border-gray-100">
          There are no open requests right now.
        </p>
      ) : (
        <div className="space-y-4">
          {requests.map((r) => (
            <div key={r.id} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
              <div className="flex flex-wrap items-center gap-2 justify-between">
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-primary-600 text-white text-xs font-bold">
                    <Droplet className="w-3.5 h-3.5" fill="currentColor" />
                    {r.blood_group}
                  </span>
                  <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${urgencyStyles[r.urgency] ?? urgencyStyles.Normal}`}>
                    {r.urgency === 'Emergency' && <AlertTriangle className="w-3 h-3 inline mr-1 -mt-0.5" />}
                    {r.urgency}
                  </span>
                  <span className="text-xs text-gray-500">{r.units} unit{r.units === 1 ? '' : 's'}</span>
                  <span className="px-2.5 py-1 rounded-full bg-gray-100 text-gray-600 text-xs font-medium">{r.case_type}</span>
                </div>
                <span className="inline-flex items-center gap-1 text-xs text-gray-400">
                  <CalendarDays className="w-3.5 h-3.5" />
                  {new Date(r.created_at).toLocaleDateString()}
                </span>
              </div>
              <div className="mt-3 grid sm:grid-cols-2 gap-2 text-sm">
                <p className="text-gray-700 flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-gray-400" />
                  {r.hospital}, {r.city}
                </p>
                <a href={`tel:${r.contact_phone}`} className="text-gray-700 flex items-center gap-1.5 hover:text-primary-700">
                  <Phone className="w-4 h-4 text-gray-400" />
                  {r.contact_name} · {r.contact_phone}
                </a>
              </div>
              {r.note && <p className="mt-2 text-sm text-gray-500 bg-gray-50 rounded-lg px-3 py-2">{r.note}</p>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
