import { useEffect, useState } from 'react';
import { HeartPulse, Menu, X, Phone } from 'lucide-react';

interface HeaderProps {
  logoUrl: string | null;
  foundationName: string;
}

export default function Header({ logoUrl, foundationName }: HeaderProps) {
  const [open, setOpen] = useState(false);
  const shortName = foundationName.split('&')[0].trim() || 'Gunjial Blood Foundation';

  const links = [
    { to: '/', label: 'Home' },
    { to: '/become-donor', label: 'Become a Donor' },
    { to: '/need-blood', label: 'Need Blood?' },
    { to: '/find-donors', label: 'Find Donors' },
    { to: '/open-requests', label: 'Open Requests' },
    { to: '/team', label: 'Our Team' },
  ];

  return (
    <header className="sticky top-0 z-40 bg-white shadow-sm border-b border-primary-100">
      <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between gap-3">
        <a href="/" className="flex items-center gap-2.5 min-w-0" onClick={() => setOpen(false)}>
          {logoUrl ? (
            <img src={logoUrl} alt="Logo" className="w-9 h-9 rounded-full object-cover ring-2 ring-primary-200" />
          ) : (
            <span className="w-9 h-9 rounded-full bg-primary-600 flex items-center justify-center shrink-0">
              <HeartPulse className="w-5 h-5 text-white" strokeWidth={2.2} />
            </span>
          )}
          <span className="font-bold text-gray-900 truncate text-sm sm:text-base">{shortName}</span>
        </a>

        <nav className="hidden md:flex items-center gap-1">
          {links.map((l) => (
            <a
              key={l.to}
              href={l.to}
              className="px-3 py-2 rounded-lg text-sm font-medium text-gray-600 hover:text-primary-700 hover:bg-primary-50 transition-colors"
            >
              {l.label}
            </a>
          ))}
        </nav>

        <button
          className="md:hidden p-2 rounded-lg text-gray-600 hover:bg-gray-100"
          onClick={() => setOpen(!open)}
          aria-label="Toggle menu"
        >
          {open ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </div>

      {open && (
        <nav className="md:hidden border-t border-gray-100 bg-white px-4 pb-4 flex flex-col">
          {links.map((l) => (
            <a
              key={l.to}
              href={l.to}
              onClick={() => setOpen(false)}
              className="py-3 border-b border-gray-50 text-gray-700 font-medium flex items-center justify-between"
            >
              {l.label}
              <Phone className="w-4 h-4 text-gray-300" />
            </a>
          ))}
        </nav>
      )}
    </header>
  );
}
