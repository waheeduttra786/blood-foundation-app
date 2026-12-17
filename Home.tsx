import { HeartPulse, Droplet, Users, Search, HandHeart, ShieldCheck } from 'lucide-react';

interface HomeProps {
  foundationName: string;
  logoUrl: string | null;
}

export default function Home({ foundationName, logoUrl }: HomeProps) {
  return (
    <div>
      <section className="bg-gradient-to-b from-primary-50 to-white">
        <div className="max-w-4xl mx-auto px-4 py-14 text-center">
          {logoUrl ? (
            <img
              src={logoUrl}
              alt="Foundation logo"
              className="w-32 h-32 rounded-full object-cover mx-auto ring-4 ring-primary-200 shadow-lg"
            />
          ) : (
            <div className="w-32 h-32 rounded-full bg-primary-600 mx-auto flex items-center justify-center shadow-lg ring-8 ring-primary-100">
              <Droplet className="w-16 h-16 text-white" fill="currentColor" />
            </div>
          )}
          <h1 className="mt-6 text-3xl sm:text-4xl font-extrabold text-gray-900 leading-tight">
            {foundationName}
          </h1>
          <p className="mt-4 text-gray-600 max-w-2xl mx-auto leading-relaxed">
            We connect voluntary blood donors with patients in need across Quaidabad, Pakistan.
            Every donation can save up to three lives. Join our network of heroes or request blood
            when it matters most.
          </p>
          <div className="mt-8 flex flex-col sm:flex-row gap-3 justify-center">
            <a
              href="/become-donor"
              className="inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-xl bg-primary-600 text-white font-semibold shadow-sm hover:bg-primary-700 hover:shadow transition"
            >
              <HandHeart className="w-5 h-5" />
              Become a Donor
            </a>
            <a
              href="/need-blood"
              className="inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-xl bg-white border-2 border-accent-600 text-accent-700 font-semibold hover:bg-accent-50 transition"
            >
              <Droplet className="w-5 h-5" />
              Need Blood?
            </a>
          </div>
        </div>
      </section>

      <section className="max-w-6xl mx-auto px-4 py-12 grid sm:grid-cols-3 gap-5">
        {[
          { icon: <Search className="w-6 h-6" />, title: 'Find a Donor', text: 'Search our approved donor network by blood group, city and area — instantly.', to: '/find-donors', cta: 'Search now' },
          { icon: <Users className="w-6 h-6" />, title: 'Meet the Team', text: 'The volunteers working around the clock to connect donors with patients.', to: '/team', cta: 'Meet us' },
          { icon: <ShieldCheck className="w-6 h-6" />, title: 'Trusted Process', text: 'Every donor and request is reviewed by our team before going live.', to: '/open-requests', cta: 'View requests' },
        ].map((c) => (
          <div key={c.title} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 hover:shadow-md transition-shadow">
            <span className="w-11 h-11 rounded-xl bg-primary-50 text-primary-600 flex items-center justify-center">{c.icon}</span>
            <h3 className="mt-4 font-bold text-gray-900">{c.title}</h3>
            <p className="mt-1.5 text-sm text-gray-600 leading-relaxed">{c.text}</p>
            <a href={c.to} className="mt-3 inline-block text-sm font-semibold text-accent-700 hover:text-accent-800">
              {c.cta} →
            </a>
          </div>
        ))}
      </section>

      <section className="bg-primary-700 text-white">
        <div className="max-w-4xl mx-auto px-4 py-12 text-center">
          <HeartPulse className="w-10 h-10 mx-auto text-primary-200" />
          <p className="mt-4 text-xl font-semibold leading-relaxed">
            "A single pint of blood can save three lives. Be someone's reason to smile today."
          </p>
        </div>
      </section>
    </div>
  );
}
