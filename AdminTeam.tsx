import { useEffect, useState, useRef } from 'react';
import { supabase } from '@/lib/supabase';
import type { TeamMember } from '@/lib/types';
import { inputClass, Field } from '@/components/FormShell';
import { isValidPhone, cleanPhone } from '@/lib/validation';
import { ArrowUp, ArrowDown, Trash2, Pencil, Plus, X } from 'lucide-react';

const LOGO_BUCKET = 'media';

export default function AdminTeam() {
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<TeamMember | 'new' | null>(null);

  async function load() {
    setLoading(true);
    const { data } = await supabase.from('team_members').select('*').order('sort_order', { ascending: true });
    setMembers((data as TeamMember[]) ?? []);
    setLoading(false);
  }

  useEffect(() => { load(); }, []);

  async function move(m: TeamMember, dir: -1 | 1) {
    const idx = members.findIndex((x) => x.id === m.id);
    const swapIdx = idx + dir;
    if (swapIdx < 0 || swapIdx >= members.length) return;
    const a = members[idx], b = members[swapIdx];
    await supabase.from('team_members').update({ sort_order: b.sort_order }).eq('id', a.id);
    await supabase.from('team_members').update({ sort_order: a.sort_order }).eq('id', b.id);
    load();
  }

  async function remove(m: TeamMember) {
    if (!window.confirm(`Delete team member "${m.name}"?`)) return;
    await supabase.from('team_members').delete().eq('id', m.id);
    load();
  }

  return (
    <div>
      <div className="flex justify-end mb-4">
        <button onClick={() => setEditing('new')} className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-accent-600 text-white text-sm font-semibold hover:bg-accent-700 transition-colors">
          <Plus className="w-4 h-4" /> Add Member
        </button>
      </div>

      {editing && (
        <TeamForm
          member={editing === 'new' ? undefined : editing}
          onDone={() => { setEditing(null); load(); }}
          onCancel={() => setEditing(null)}
        />
      )}

      {loading ? (
        <p className="text-center text-gray-500 py-10">Loading…</p>
      ) : (
        <div className="space-y-3 mt-2">
          {members.map((m, i) => (
            <div key={m.id} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 flex items-center gap-3">
              {m.photo_url ? (
                <img src={m.photo_url} alt={m.name} className="w-12 h-12 rounded-full object-cover" />
              ) : (
                <span className="w-12 h-12 rounded-full bg-primary-50 text-primary-400 flex items-center justify-center font-bold">
                  {m.name.charAt(0)}
                </span>
              )}
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-gray-900 truncate">{m.name}</p>
                <p className="text-sm text-gray-500">{m.role}{m.phone ? ` · ${m.phone}` : ' · No phone yet'}</p>
              </div>
              <div className="flex items-center gap-1">
                <button onClick={() => move(m, -1)} disabled={i === 0} className="p-2 rounded-lg bg-gray-50 text-gray-600 hover:bg-gray-100 disabled:opacity-30" title="Move up"><ArrowUp className="w-4 h-4" /></button>
                <button onClick={() => move(m, 1)} disabled={i === members.length - 1} className="p-2 rounded-lg bg-gray-50 text-gray-600 hover:bg-gray-100 disabled:opacity-30" title="Move down"><ArrowDown className="w-4 h-4" /></button>
                <button onClick={() => setEditing(m)} className="p-2 rounded-lg bg-gray-50 text-gray-600 hover:bg-gray-100" title="Edit"><Pencil className="w-4 h-4" /></button>
                <button onClick={() => remove(m)} className="p-2 rounded-lg bg-red-50 text-red-600 hover:bg-red-100" title="Delete"><Trash2 className="w-4 h-4" /></button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function TeamForm({ member, onDone, onCancel }: { member?: TeamMember; onDone: () => void; onCancel: () => void }) {
  const [name, setName] = useState(member?.name ?? '');
  const [role, setRole] = useState(member?.role ?? '');
  const [phone, setPhone] = useState(member?.phone ?? '');
  const [photoUrl, setPhotoUrl] = useState(member?.photo_url ?? '');
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  async function uploadPhoto(file: File) {
    setError(null);
    if (file.size > 2 * 1024 * 1024) return setError('Photo must be under 2 MB.');
    setUploading(true);
    const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg';
    const path = `team/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const { error: upErr } = await supabase.storage.from(LOGO_BUCKET).upload(path, file, { contentType: file.type });
    setUploading(false);
    if (upErr) return setError('Photo upload failed: ' + upErr.message);
    const { data } = supabase.storage.from(LOGO_BUCKET).getPublicUrl(path);
    setPhotoUrl(data.publicUrl);
  }

  async function save() {
    setError(null);
    if (name.trim().length < 3) return setError('Name must be at least 3 characters.');
    if (role.trim().length < 2) return setError('Role is required.');
    if (phone && !isValidPhone(cleanPhone(phone))) return setError('Enter a valid phone number or leave it empty.');
    setSaving(true);
    const payload = {
      name: name.trim().slice(0, 80),
      role: role.trim().slice(0, 60),
      phone: phone ? cleanPhone(phone) : null,
      photo_url: photoUrl || null,
    };
    const err = member
      ? (await supabase.from('team_members').update(payload).eq('id', member.id)).error
      : (await supabase.from('team_members').insert({ ...payload, sort_order: Date.now() % 100000 })).error;
    setSaving(false);
    if (err) return setError('Could not save team member.');
    onDone();
  }

  return (
    <div className="bg-white rounded-2xl border border-accent-200 shadow-sm p-5 mb-4 space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="font-bold text-gray-900">{member ? 'Edit Member' : 'Add Team Member'}</h3>
        <button onClick={onCancel} className="p-1.5 rounded-lg text-gray-400 hover:bg-gray-100"><X className="w-4 h-4" /></button>
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}
      <div className="grid sm:grid-cols-2 gap-3">
        <Field label="Name" required><input className={inputClass} maxLength={80} value={name} onChange={(e) => setName(e.target.value)} /></Field>
        <Field label="Role" required><input className={inputClass} maxLength={60} value={role} onChange={(e) => setRole(e.target.value)} placeholder="e.g. Coordinator" /></Field>
        <Field label="Phone (optional — enables Call/WhatsApp buttons)"><input className={inputClass} type="tel" maxLength={16} value={phone ?? ''} onChange={(e) => setPhone(e.target.value)} placeholder="e.g. 03001234567" /></Field>
        <Field label="Photo (optional)">
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => fileRef.current?.click()} className="px-3 py-2 rounded-xl border border-gray-200 text-sm text-gray-600 hover:bg-gray-50" disabled={uploading}>
              {uploading ? 'Uploading…' : 'Upload Photo'}
            </button>
            {photoUrl && <img src={photoUrl} alt="" className="w-9 h-9 rounded-full object-cover" />}
            <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) uploadPhoto(f); }} />
          </div>
        </Field>
      </div>
      <button onClick={save} disabled={saving} className="px-5 py-2.5 rounded-xl bg-primary-600 text-white text-sm font-semibold hover:bg-primary-700 disabled:opacity-50">
        {saving ? 'Saving…' : 'Save Member'}
      </button>
    </div>
  );
}
