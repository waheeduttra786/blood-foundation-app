import { HeartPulse } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="bg-gray-900 text-gray-400 mt-auto">
      <div className="max-w-6xl mx-auto px-4 py-8 text-center space-y-3">
        <div className="flex items-center justify-center gap-2 text-white font-semibold">
          <HeartPulse className="w-5 h-5 text-primary-400" />
          Gunjial Quaidabad Blood Donation & Foundation
        </div>
        <p className="text-sm">Serving humanity in Quaidabad, Pakistan — every drop counts.</p>
        <p className="text-xs text-gray-500">
          © {new Date().getFullYear()} Gunjial Quaidabad Blood Donation & Foundation. All rights reserved.
        </p>
        <a href="/admin" className="inline-block text-xs text-gray-500 hover:text-primary-400 transition-colors">
          Admin
        </a>
      </div>
    </footer>
  );
}
