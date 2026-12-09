import { useCallback, useEffect, useMemo, useState } from 'react';
import { serverSideTranslations } from 'next-i18next/serverSideTranslations';
import Layout from '@/components/layouts/admin';
import EdotoFilterBar, { FilterDef, FilterValues } from '@/components/filters/edoto-filter-bar';
import { apiCall } from '@/components/campaign/campaign-api';
import { adminOnly } from '@/utils/auth-utils';
import { roleName } from '@/utils/role-labels';
import { PageHead, Pager, Pill, when } from '@/components/teleconsultation/tc-ui';

// Journal (09/12/2026, rapports/PROPOSITION_ROLES_ADMIN.md, étape 7) : qui a fait quoi et quand, filtrable par
// membre et par domaine. Lu dans admin_audit_log : jamais le contenu des requêtes. Réservé au super admin.
const EMPTY: FilterValues = { actor: '', domain: '', date_from: '', date_to: '' };

export default function AuditLogPage() {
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
    apiCall(`admin/audit-log/facets?${query()}`).then(setFacets).catch(() => setFacets(null));
  }, [query]);
  const load = useCallback(async () => {
    setError(null);
    try {
      setData(await apiCall(`admin/audit-log?${query({ page: String(page) })}`));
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
        type: 'select', key: 'actor', label: 'Membre', placeholder: 'Tous les comptes',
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
        title="Journal"
        subtitle="Qui a fait quoi et quand dans l’admin : créations, modifications, suppressions et exports. Le contenu des demandes n’est jamais enregistré."
      />
      <EdotoFilterBar
        quick={{ key: 'domain', allLabel: 'Tous les domaines', options: (facets?.domains ?? []).filter((d: any) => d.count > 0 || d.value === values.domain) }}
        filters={filters}
        values={values}
        onChange={(p) => { setValues((v) => ({ ...v, ...p })); setPage(1); }}
        onReset={() => { setValues(EMPTY); setPage(1); }}
        resultLabel={`${total} action${total > 1 ? 's' : ''}`}
      />
      {error ? (
        <p className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">{error}</p>
      ) : !data ? (
        <div className="h-64 animate-pulse rounded-2xl bg-[#EFECE7]" />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-[#E9E5DF] bg-white">
          {data.data.length === 0 ? (
            <p className="py-16 text-center text-sm text-body">Aucune action pour ces filtres.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[880px] text-sm">
                <thead>
                  <tr className="border-b border-[#E9E5DF] text-left text-[11px] uppercase tracking-[0.12em] text-[#8A837A]">
                    <th className="px-5 py-3 font-medium">Quand</th>
                    <th className="px-5 py-3 font-medium">Qui</th>
                    <th className="px-5 py-3 font-medium">Action</th>
                    <th className="px-5 py-3 font-medium">Domaine</th>
                    <th className="px-5 py-3 font-medium">Résultat</th>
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
                        <p className="text-heading">{r.action}</p>
                        <p className="break-all font-mono text-xs text-[#8A837A]">{r.method} {r.route}</p>
                      </td>
                      <td className="px-5 py-3.5 text-heading">{r.domain_label ?? <span className="text-[#8A837A]">Sans domaine</span>}</td>
                      <td className="px-5 py-3.5">
                        <Pill tone={r.ok ? 'ok' : 'stop'}>{r.ok ? 'Fait' : 'Refusé ou en erreur'}</Pill>
                        <p className="mt-1 text-xs text-[#8A837A]">code {r.status}{r.ip ? ` · IP ${r.ip}` : ''}</p>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <Pager page={data.page} last={data.last_page} total={data.total} onPage={setPage} unit="actions" />
        </div>
      )}
    </>
  );
}

AuditLogPage.authenticate = { permissions: adminOnly };
AuditLogPage.Layout = Layout;

export const getStaticProps = async ({ locale }: any) => ({
  props: { ...(await serverSideTranslations(locale, ['table', 'common', 'form'])) },
});
