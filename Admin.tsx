import { useState } from 'react';
import AdminLogin from './AdminLogin';
import AdminDonors from './AdminDonors';
import AdminDonations from './AdminDonations';
import AdminRequests from './AdminRequests';
import AdminTeam from './AdminTeam';
import AdminSettings from './AdminSettings';
import AdminOverview from './AdminOverview';
import { useAdminAuth, isAdminUser, adminSignOut, AdminHeader, AdminTabs } from './AdminShared';

export default function Admin() {
  const { session, loading } = useAdminAuth();
  const [verified, setVerified] = useState<boolean | null>(null);
  const [tab, setTab] = useState('Overview');

  const sessionReady = !loading;
  const signedIn = !!session;

  if (signedIn && verified === null) {
    isAdminUser().then(setVerified);
  }

  if (!sessionReady) {
    return <p className="text-center text-gray-500 py-20">Loading…</p>;
  }

  if (!signedIn) {
    return <AdminLogin onSuccess={() => setVerified(null)} />;
  }

  if (verified === null) {
    return <p className="text-center text-gray-500 py-20">Checking access…</p>;
  }

  if (!verified) {
    return (
      <div className="max-w-md mx-auto text-center py-20 px-4">
        <h1 className="text-xl font-bold text-gray-900">Access denied</h1>
        <p className="mt-2 text-gray-500 text-sm">
          This account is not listed as a foundation admin. Ask an existing admin to add you to the admins list.
        </p>
        <button onClick={adminSignOut} className="mt-6 px-5 py-2.5 rounded-xl bg-primary-600 text-white text-sm font-semibold hover:bg-primary-700">
          Sign Out
        </button>
      </div>
    );
  }

  return (
    <div className="pb-16">
      <AdminHeader onSignOut={() => { adminSignOut(); setVerified(null); }} />
      <div className="max-w-6xl mx-auto px-4 py-6 space-y-5">
        <AdminTabs tab={tab} setTab={setTab} />
        {tab === 'Overview' && <AdminOverview />}
        {tab === 'Donors' && <AdminDonors />}
        {tab === 'Donations' && <AdminDonations />}
        {tab === 'Requests' && <AdminRequests />}
        {tab === 'Team' && <AdminTeam />}
        {tab === 'Settings' && <AdminSettings />}
      </div>
    </div>
  );
}
