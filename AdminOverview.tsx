import { useEffect, useState } from 'react';
import { HeartPulse, Droplet, PackageCheck, Users } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import type { Donation } from '@/lib/types';

export default function AdminOverview() {
  const [stats, setStats] = useState({ pendingDonors: 0, pendingRequests: 0, month: 0, year: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const now = new Date();
      const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().slice(0, 10);
      const yearStart = new Date(now.getFullYear(), 0, 1).toISOString().slice(0, 10);

      const [donorsRes, requestsRes, donationsRes] = await Promise.all([
        supabase.from('donors').select('id').eq('status', 'pending'),
        supabase.from('requests').select('id').eq('status', 'pending'),
        supabase.from('donations').select('donation_date').gte('donation_date', yearStart),
      ]);

      const donations = ((donationsRes.data as Pick<Donation, 'donation_date'>[]) ?? []).map((d) => d.donation_date);
      setStats({
        pendingDonors: donorsRes.data?.length ?? 0,
        pendingRequests: requestsRes.data?.length ?? 0,
        month: donations.filter((d) => d >= monthStart).length,
        year: donations.length,
      });
      setLoading(false);
    })();
  }, []);

  const cards = [
    { label: 'Donations this month', value: stats.month, icon: <HeartPulse className="w-6 h-6" />, cls: 'bg-primary-600' },
    { label: 'Donations this year', value: stats.year, icon: <Droplet className="w-6 h-6" />, cls: 'bg-accent-600' },
    { label: 'Pending donors', value: stats.pendingDonors, icon: <Users className="w-6 h-6" />, cls: 'bg-amber-500' },
    { label: 'Pending requests', value: stats.pendingRequests, icon: <PackageCheck className="w-6 h-6" />, cls: 'bg-blue-600' },
  ];

  return (
    <div>
      <h2 className="text-lg font-bold text-gray-900 mb-4">Overview</h2>
      {loading ? (
        <p className="text-center text-gray-500 py-10">Loading…</p>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {cards.map((c) => (
            <div key={c.label} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
              <span className={`w-11 h-11 rounded-xl ${c.cls} text-white flex items-center justify-center`}>
                {c.icon}
              </span>
              <p className="mt-3 text-3xl font-extrabold text-gray-900">{c.value}</p>
              <p className="text-sm text-gray-500">{c.label}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
