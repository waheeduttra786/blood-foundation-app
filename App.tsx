import { useEffect, useState } from 'react';
import Header from './components/Header';
import Footer from './components/Footer';
import Home from './pages/Home';
import BecomeDonor from './pages/BecomeDonor';
import NeedBlood from './pages/NeedBlood';
import FindDonors from './pages/FindDonors';
import OpenRequests from './pages/OpenRequests';
import Team from './pages/Team';
import Admin from './pages/admin/Admin';
import { useSiteSettings } from './lib/useSiteSettings';

const PUBLIC_ROUTES = ['/', '/become-donor', '/need-blood', '/find-donors', '/open-requests', '/team'];

function getPath() {
  return window.location.pathname.replace(/\/+$/, '') || '/';
}

function PublicShell({ path }: { path: string }) {
  const { foundationName, logoUrl } = useSiteSettings();
  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <Header logoUrl={logoUrl} foundationName={foundationName} />
      <main className="flex-1 py-8 px-4 w-full">
        {path === '/' && <Home foundationName={foundationName} logoUrl={logoUrl} />}
        {path === '/become-donor' && <BecomeDonor />}
        {path === '/need-blood' && <NeedBlood />}
        {path === '/find-donors' && <FindDonors />}
        {path === '/open-requests' && <OpenRequests />}
        {path === '/team' && <Team />}
        {!PUBLIC_ROUTES.includes(path) && (
          <div className="text-center py-20">
            <p className="text-2xl font-bold text-gray-900">Page not found</p>
            <a href="/" className="mt-4 inline-block text-primary-700 font-semibold hover:underline">Go Home</a>
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}

export default function App() {
  const [path, setPath] = useState(getPath);

  useEffect(() => {
    const onPop = () => setPath(getPath());
    window.addEventListener('popstate', onPop);

    const onClick = (e: MouseEvent) => {
      const a = (e.target as HTMLElement).closest('a');
      if (!a) return;
      const href = a.getAttribute('href');
      if (href && href.startsWith('/') && !a.target) {
        e.preventDefault();
        window.history.pushState({}, '', href);
        setPath(getPath());
        window.scrollTo(0, 0);
      }
    };
    document.addEventListener('click', onClick);

    return () => {
      window.removeEventListener('popstate', onPop);
      document.removeEventListener('click', onClick);
    };
  }, []);

  if (path === '/admin') {
    return <Admin />;
  }

  return <PublicShell key={path} path={path} />;
}
