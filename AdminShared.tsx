import { useEffect, useState } from 'react';
import { HeartPulse, LogOut } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import type { Session } from '@supabase/supabase-js';

export function useAdminAuth() {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => {
      setSession(s);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  return { session, loading };
}

export async function isAdminUser(): Promise<boolean> {
  const { data } = await supabase.rpc('is_admin');
  return data === true;
}

export async function adminSignOut() {
  await supabase.auth.signOut();
}

export function AdminHeader({ onSignOut }: { onSignOut: () => void }) {
  return (
    <div className="bg-white border-b border-gray-200 sticky top-0 z-30">
      <div className="max-w-6xl mx-auto px-4 h-14 flex items-center justify-between">
        <div className="flex items-center gap-2 font-bold text-gray-900">
          <HeartPulse className="w-5 h-5 text-primary-600" />
          Admin Panel
        </div>
        <button
          onClick={onSignOut}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium text-gray-600 hover:bg-gray-100 transition-colors"
        >
          <LogOut className="w-4 h-4" />
          Sign Out
        </button>
      </div>
    </div>
  );
}

export function AdminTabs({ tab, setTab }: { tab: string; setTab: (t: string) => void }) {
  const tabs = ['Overview', 'Donors', 'Donations', 'Requests', 'Team', 'Settings'];
  return (
    <div className="flex gap-1 overflow-x-auto bg-white rounded-2xl border border-gray-100 shadow-sm p-1.5">
      {tabs.map((t) => (
        <button
          key={t}
          onClick={() => setTab(t)}
          className={`flex-1 whitespace-nowrap px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
            tab === t ? 'bg-primary-600 text-white shadow-sm' : 'text-gray-600 hover:bg-primary-50 hover:text-primary-700'
          }`}
        >
          {t}
        </button>
      ))}
    </div>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    pending: 'bg-amber-100 text-amber-800',
    approved: 'bg-accent-100 text-accent-800',
    rejected: 'bg-red-100 text-red-700',
    fulfilled: 'bg-blue-100 text-blue-800',
    closed: 'bg-gray-100 text-gray-600',
  };
  return (
    <span className={`px-2.5 py-1 rounded-full text-xs font-semibold capitalize ${styles[status] ?? styles.pending}`}>
      {status}
    </span>
  );
}

export function downloadCsv(filename: string, rows: (string | null | undefined)[][]) {
  const esc = (v: string | null | undefined) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const csv = rows.map((r) => r.map(esc).join(',')).join('\r\n');
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
