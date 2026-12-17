import { useState, type FormEvent } from 'react';
import { Lock, HeartPulse } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { inputClass } from '@/components/FormShell';

export default function AdminLogin({ onSuccess }: { onSuccess: () => void }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const { error: err } = await supabase.auth.signInWithPassword({ email, password });
    setLoading(false);
    if (err) {
      setError('Invalid email or password.');
      return;
    }
    onSuccess();
  }

  return (
    <div className="min-h-[60vh] flex items-center justify-center px-4">
      <div className="w-full max-w-sm bg-white rounded-2xl shadow-sm border border-gray-100 p-8">
        <div className="text-center mb-6">
          <span className="w-14 h-14 rounded-2xl bg-primary-600 text-white mx-auto flex items-center justify-center">
            <Lock className="w-7 h-7" />
          </span>
          <h1 className="mt-4 text-xl font-bold text-gray-900">Admin Login</h1>
          <p className="text-sm text-gray-500">Foundation administration only</p>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">{error}</div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <label className="block">
            <span className="block text-sm font-medium text-gray-700 mb-1.5">Email</span>
            <input className={inputClass} type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="admin@example.org" />
          </label>
          <label className="block">
            <span className="block text-sm font-medium text-gray-700 mb-1.5">Password</span>
            <input className={inputClass} type="password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" />
          </label>
          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl bg-primary-600 text-white font-semibold hover:bg-primary-700 disabled:opacity-50 transition-colors"
          >
            {loading ? 'Signing in…' : 'Sign In'}
          </button>
        </form>
        <div className="mt-4 flex items-center justify-center gap-1.5 text-xs text-gray-400">
          <HeartPulse className="w-3.5 h-3.5" />
          Gunjial Blood Foundation
        </div>
      </div>
    </div>
  );
}
