import { useState } from 'react';
import ClipsPanel from '../components/admin/ClipsPanel';
import CollectionsPanel from '../components/admin/CollectionsPanel';
import Layout from '../components/Layout';

const TABS = ['Clips', 'Collections'] as const;
type Tab = (typeof TABS)[number];

/** Panel de administración. La ruta está envuelta en `RequireAuth role="ADMIN"` (ver App). */
export default function Admin() {
  const [tab, setTab] = useState<Tab>('Clips');

  return (
    <Layout>
      <nav className="flex gap-2 border-b border-slate-200" aria-label="Admin sections">
        {TABS.map((name) => (
          <button
            key={name}
            type="button"
            aria-current={tab === name ? 'page' : undefined}
            className={`-mb-px cursor-pointer border-b-2 px-4 py-2 text-sm font-medium ${
              tab === name
                ? 'border-blue-700 text-blue-800'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
            onClick={() => setTab(name)}
          >
            {name}
          </button>
        ))}
      </nav>
      {tab === 'Clips' ? <ClipsPanel /> : <CollectionsPanel />}
    </Layout>
  );
}
