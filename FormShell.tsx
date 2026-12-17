import { type ReactNode, type FormEvent } from 'react';

interface FormShellProps {
  title: string;
  subtitle: string;
  icon: ReactNode;
  children: ReactNode;
  onSubmit: (e: FormEvent) => void;
  submitLabel: string;
  submitting: boolean;
  success: string | null;
  error: string | null;
}

export default function FormShell({
  title, subtitle, icon, children, onSubmit, submitLabel, submitting, success, error,
}: FormShellProps) {
  return (
    <div className="max-w-xl mx-auto">
      <div className="flex items-center gap-3 mb-6">
        <span className="w-12 h-12 rounded-2xl bg-primary-100 text-primary-700 flex items-center justify-center">{icon}</span>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{title}</h1>
          <p className="text-sm text-gray-500">{subtitle}</p>
        </div>
      </div>

      {success && (
        <div className="mb-6 p-4 rounded-xl bg-accent-50 border border-accent-200 text-accent-800 text-sm font-medium">
          {success}
        </div>
      )}
      {error && (
        <div className="mb-6 p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm font-medium">
          {error}
        </div>
      )}

      <form onSubmit={onSubmit} className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 space-y-5">
        {children}
        <button
          type="submit"
          disabled={submitting}
          className="w-full py-3 rounded-xl bg-primary-600 text-white font-semibold hover:bg-primary-700 disabled:opacity-50 transition-colors"
        >
          {submitting ? 'Submitting…' : submitLabel}
        </button>
      </form>
    </div>
  );
}

export function Field({ label, required, children }: { label: string; required?: boolean; children: ReactNode }) {
  return (
    <label className="block">
      <span className="block text-sm font-medium text-gray-700 mb-1.5">
        {label} {required && <span className="text-primary-600">*</span>}
      </span>
      {children}
    </label>
  );
}

export const inputClass =
  'w-full px-3.5 py-2.5 rounded-xl border border-gray-200 focus:border-primary-500 focus:ring-2 focus:ring-primary-100 outline-none transition text-gray-900 placeholder:text-gray-400';

export function Honeypot({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div className="hidden" aria-hidden="true">
      <label>
        Website
        <input
          type="text"
          name="website"
          tabIndex={-1}
          autoComplete="off"
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
      </label>
    </div>
  );
}
