import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import type { Settings } from '@/lib/types';

const FALLBACK_NAME = 'Gunjial Quaidabad Blood Donation & Foundation';

export function useSiteSettings() {
  const [settings, setSettings] = useState<Settings | null>(null);

  useEffect(() => {
    (async () => {
      const { data } = await supabase.from('settings').select('*').eq('id', 1).maybeSingle();
      if (data) setSettings(data as Settings);
    })();
  }, []);

  const foundationName = settings?.foundation_name || FALLBACK_NAME;
  const logoUrl = settings?.logo_url || null;

  useEffect(() => {
    document.title = foundationName;
  }, [foundationName]);

  return { foundationName, logoUrl };
}
