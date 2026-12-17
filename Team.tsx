import { useEffect, useState } from 'react';
import { Users, Phone, MessageCircle, UserRound } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import type { TeamMember } from '@/lib/types';
import { waLink, isValidPhone } from '@/lib/validation';

export default function Team() {
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const { data } = await supabase
        .from('team_members')
        .select('*')
        .order('sort_order', { ascending: true });
      setMembers((data as TeamMember[]) ?? []);
      setLoading(false);
    })();
  }, []);

  return (
    <div className="max-w-4xl mx-auto">
      <div className="flex items-center gap-3 mb-6">
        <span className="w-12 h-12 rounded-2xl bg-accent-100 text-accent-700 flex items-center justify-center">
          <Users className="w-6 h-6" />
        </span>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Our Team</h1>
          <p className="text-sm text-gray-500">The people behind the foundation — call us any time</p>
        </div>
      </div>

      {loading ? (
        <p className="text-center text-gray-500 py-10">Loading…</p>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {members.map((m) => {
            const hasPhone = !!m.phone && isValidPhone(m.phone);
            return (
              <div key={m.id} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 text-center hover:shadow-md transition-shadow">
                {m.photo_url ? (
                  <img src={m.photo_url} alt={m.name} className="w-20 h-20 rounded-full object-cover mx-auto ring-4 ring-accent-100" />
                ) : (
                  <span className="w-20 h-20 rounded-full bg-primary-50 text-primary-500 mx-auto flex items-center justify-center">
                    <UserRound className="w-10 h-10" />
                  </span>
                )}
                <h3 className="mt-3 font-bold text-gray-900">{m.name}</h3>
                <p className="text-sm text-accent-700 font-medium">{m.role}</p>
                {m.phone && (
                  <p className="mt-1 text-sm text-gray-500" dir="ltr">{m.phone}</p>
                )}
                {hasPhone && (
                  <div className="mt-4 flex gap-2 justify-center">
                    <a
                      href={`tel:${m.phone}`}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary-600 text-white text-sm font-semibold hover:bg-primary-700 transition-colors"
                    >
                      <Phone className="w-4 h-4" />
                      Call
                    </a>
                    <a
                      href={waLink(m.phone as string, 'Assalam-o-Alaikum, I am contacting you from Gunjial Blood Foundation.')}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-accent-600 text-white text-sm font-semibold hover:bg-accent-700 transition-colors"
                    >
                      <MessageCircle className="w-4 h-4" />
                      WhatsApp
                    </a>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
