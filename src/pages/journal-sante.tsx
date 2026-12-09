import { useCallback, useEffect, useMemo, useState } from 'react';
import { serverSideTranslations } from 'next-i18next/serverSideTranslations';
import Layout from '@/components/layouts/admin';
import EdotoFilterBar, { FilterDef, FilterValues } from '@/components/filters/edoto-filter-bar';
import { apiCall } from '@/components/campaign/campaign-api';
import { adminOnly } from '@/utils/auth-utils';
import { roleName } from '@/utils/role-labels';
import { PageHead, Pager, when } from '@/components/teleconsultation/tc-ui';

// Journal santé (09/12/2026) : qui a ouvert quel dossier de santé, quand, depuis quelle IP (health_access_log).
// Noms et dates seulement, jamais le contenu médical. Réservé au super admin.
const EMPTY: FilterValues = { actor: '', resource: '', date_from: '', date_to: '' };

export default function HealthLogPage() {
  const [facets, setFacets] = useState<any>(null);
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [values, setValues] = useState<FilterValues>(EMPTY);
  const [page, setPage] = useState(1);

  const query = useCallback((extra: Record<string, string> = {}) => {
    const q = new URLSearchParams(extra);
    Object.entries(values).forEach(([k, v]) => v && q.set(k, v));
    return q.toString();
  }, [values]);

  useEffect(() => {
    apiCall(`admin/health-log/facets?${query()}`).then(setFacets).catch(() => setFacets(null));
  }, [query]);
  const load = useCallback(async () => {
    setError(null);
    try {
      setData(await apiCall(`admin/health-log?${query({ page: String(page) })}`));
    } catch (e: any) {
      setError(e.message);
    }
  }, [page, query]);
  useEffect(() => {
    load();
  }, [load]);

  const filters: FilterDef[] = useMemo(
    () => [
      {
        type: 'select', key: 'actor', label: 'Lecteur', placeholder: 'Tous les lecteurs',
        options: (facets?.actors ?? []).map((a: any) => ({ value: a.value, label: `${a.label} (${roleName(a.role)})`, count: a.count })),
      },
      { type: 'dates', key: 'period', label: 'Date', fromKey: 'date_from', toKey: 'date_to' },
    ],
    [facets],
  );
  const total = data?.total ?? 0;

  return (
    <>
      <PageHead
        eyebrow="Équipe"
        title="Journal santé"
        subtitle="Chaque ouverture d’un dossier de santé : par un médecin, un centre, l’équipe santé ou le super admin. Le contenu médical n’apparaît jamais ici."
      />
      <EdotoFilterBar
        quick={{ key: 'resource', allLabel: 'Tous les dossiers', options: facets?.resources ?? [] }}
        filters={filters}
        values={values}
        onChange={(p) => { setValues((v) => ({ ...v, ...p })); setPage(1); }}
        onReset={() => { setValues(EMPTY); setPage(1); }}
        resultLabel={`${total} ouverture${total > 1 ? 's' : ''}`}
      />
      {error ? (
        <p className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">{error}</p>
      ) : !data ? (
        <div className="h-64 animate-pulse rounded-2xl bg-[#EFECE7]" />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-[#E9E5DF] bg-white">
          {data.data.length === 0 ? (
            <p className="py-16 text-center text-sm text-body">Aucune ouverture de dossier pour ces filtres.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[820px] text-sm">
                <thead>
                  <tr className="border-b border-[#E9E5DF] text-left text-[11px] uppercase tracking-[0.12em] text-[#8A837A]">
                    <th className="px-5 py-3 font-medium">Quand</th>
                    <th className="px-5 py-3 font-medium">Lecteur</th>
                    <th className="px-5 py-3 font-medium">Dossier</th>
                    <th className="px-5 py-3 font-medium">Jeune concerné</th>
                    <th className="px-5 py-3 font-medium">IP</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFECE7]">
                  {data.data.map((r: any) => (
                    <tr key={r.id} className="align-top">
                      <td className="whitespace-nowrap px-5 py-3.5 text-heading">{when(r.at)}</td>
                      <td className="px-5 py-3.5">
                        <p className="text-heading">{r.actor.name}</p>
                        <p className="text-xs text-[#8A837A]">{roleName(r.actor.role)}{r.actor.email ? ` · ${r.actor.email}` : ''}</p>
                      </td>
                      <td className="px-5 py-3.5">
                        <p className="text-heading">{r.resource_label}</p>
                        <p className="text-xs text-[#8A837A]">n° {r.resource_id}</p>
                      </td>
                      <td className="px-5 py-3.5 text-heading">{r.patient?.name ?? <span className="text-[#8A837A]">Non renseigné</span>}</td>
                      <td className="px-5 py-3.5 font-mono text-xs text-[#57524B]">{r.ip ?? ''}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <Pager page={data.page} last={data.last_page} total={data.total} onPage={setPage} unit="ouvertures" />
        </div>
      )}
    </>
  );
}

HealthLogPage.authenticate = { permissions: adminOnly };
HealthLogPage.Layout = Layout;

export const getStaticProps = async ({ locale }: any) => ({
  props: { ...(await serverSideTranslations(locale, ['table', 'common', 'form'])) },
});
