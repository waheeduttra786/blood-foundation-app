import { useEffect, useState, useRef } from 'react';
import { Upload } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import type { Settings } from '@/lib/types';
import { inputClass, Field } from '@/components/FormShell';

const LOGO_BUCKET = 'media';

export default function AdminSettings() {
  const [settings, setSettings] = useState<Settings | null>(null);
  const [name, setName] = useState('');
  const [logoUrl, setLogoUrl] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    (async () => {
      const { data } = await supabase.from('settings').select('*').eq('id', 1).maybeSingle();
      if (data) {
        setSettings(data as Settings);
        setName((data as Settings).foundation_name);
        setLogoUrl((data as Settings).logo_url ?? '');
      }
      setLoading(false);
    })();
  }, []);

  async function uploadLogo(file: File) {
    setError(null);
    setMessage(null);
    if (file.size > 2 * 1024 * 1024) return setError('Logo must be under 2 MB.');
    setSaving(true);
    const ext = file.name.split('.').pop()?.toLowerCase() || 'png';
    const path = `logo/foundation-logo-${Date.now()}.${ext}`;
    const { error: upErr } = await supabase.storage.from(LOGO_BUCKET).upload(path, file, { contentType: file.type });
    if (upErr) {
      setSaving(false);
      return setError('Logo upload failed: ' + upErr.message);
    }
    const { data } = supabase.storage.from(LOGO_BUCKET).getPublicUrl(path);
    setLogoUrl(data.publicUrl);
    setSaving(false);
    setMessage('Logo uploaded. Press Save to apply it.');
  }

  async function save() {
    setError(null);
    setMessage(null);
    if (name.trim().length < 3) return setError('Foundation name must be at least 3 characters.');
    setSaving(true);
    const { error: err } = await supabase
      .from('settings')
      .update({ foundation_name: name.trim().slice(0, 120), logo_url: logoUrl || null, updated_at: new Date().toISOString() })
      .eq('id', 1);
    setSaving(false);
    if (err) return setError('Could not save settings.');
    setMessage('Settings saved. The header, home page and browser title now use the new name and logo.');
  }

  if (loading) return <p className="text-center text-gray-500 py-10">Loading…</p>;

  return (
    <div className="max-w-xl bg-white rounded-2xl border border-gray-100 shadow-sm p-6 space-y-5">
      <h3 className="font-bold text-gray-900">Foundation Settings</h3>
      {message && <div className="p-3 rounded-xl bg-accent-50 border border-accent-200 text-accent-800 text-sm">{message}</div>}
      {error && <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">{error}</div>}

      <Field label="Foundation Name (shown in header, home page and browser title)" required>
        <input className={inputClass} maxLength={120} value={name} onChange={(e) => setName(e.target.value)} />
      </Field>

      <Field label="Logo">
        <div className="flex items-center gap-3">
          {logoUrl ? (
            <img src={logoUrl} alt="Logo preview" className="w-14 h-14 rounded-full object-cover ring-2 ring-primary-200" />
          ) : (
            <span className="w-14 h-14 rounded-full bg-primary-50 text-primary-400 flex items-center justify-center text-xs">None</span>
          )}
          <button type="button" onClick={() => fileRef.current?.click()} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-gray-200 text-sm font-medium text-gray-600 hover:bg-gray-50" disabled={saving}>
            <Upload className="w-4 h-4" />
            {saving ? 'Uploading…' : 'Upload New Logo'}
          </button>
          {logoUrl && (
            <button type="button" onClick={() => setLogoUrl('')} className="text-sm text-red-600 hover:underline">
              Remove
            </button>
          )}
          <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) uploadLogo(f); }} />
        </div>
        <span className="mt-1.5 block text-xs text-gray-400">PNG or JPG, up to 2 MB. A blood-drop icon is shown until a logo is uploaded.</span>
      </Field>

      <button onClick={save} disabled={saving} className="px-6 py-3 rounded-xl bg-primary-600 text-white font-semibold hover:bg-primary-700 disabled:opacity-50 transition-colors">
        {saving ? 'Saving…' : 'Save Settings'}
      </button>
    </div>
  );
}
