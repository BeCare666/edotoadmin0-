import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import { serverSideTranslations } from 'next-i18next/serverSideTranslations';
import Layout from '@/components/layouts/admin';
import Card from '@/components/common/card';
import PageHeading from '@/components/common/page-heading';
import { adminAndTeam } from '@/utils/auth-utils';
import CampaignForm, { CampaignFormValues } from '@/components/campaign/campaign-form';
import { apiCall } from '@/components/campaign/campaign-api';

export default function EditCampaignPage() {
  const router = useRouter();
  const id = Number(router.query.id);
  const [initial, setInitial] = useState<CampaignFormValues | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!router.isReady || !id) return;
    apiCall(`admin/campaigns/${id}`)
      .then((c) =>
        setInitial({
          title: c.title ?? '',
          objective_kits: String(c.objective_kits ?? ''),
          date_start: c.date_start ?? '',
          date_end: c.date_end ?? '',
          description: c.description ?? '',
          image_url: c.image_url ?? '',
          cities: c.cities ?? [],
          // Liens sans sponsor enregistré (anciennes données) : non modifiables ici
          sponsors: (c.sponsors ?? []).filter((s: any) => s.sponsor_id).map((s: any) => ({ sponsor_id: s.sponsor_id, amount: String(s.amount) })),
          target_sex: c.target_sex ?? 'all',
          target_age_min: c.target_age_min === null || c.target_age_min === undefined ? '' : String(c.target_age_min),
          target_age_max: c.target_age_max === null || c.target_age_max === undefined ? '' : String(c.target_age_max),
          // Produit et téléconsultations financés (26/11/2026)
          funded_product_id: c.funded_product_id ? String(c.funded_product_id) : '',
          funded_product_qty: c.funded_product_qty ? String(c.funded_product_qty) : '',
          funded_tc_qty: c.funded_tc_qty ? String(c.funded_tc_qty) : '',
          funded_tc_city_only: Boolean(c.funded_tc_city_only),
        }),
      )
      .catch((e) => setError(e.message));
  }, [router.isReady, id]);

  return (
    <>
      <Card className="mb-8">
        <PageHeading title="Modifier la campagne" />
      </Card>
      {error ? <p className="text-sm text-red-600">{error}</p> : !initial ? <p className="text-sm text-body">Chargement…</p> : <CampaignForm campaignId={id} initial={initial} />}
    </>
  );
}

EditCampaignPage.authenticate = { permissions: adminAndTeam, domain: 'campaigns', level: 'manage' };
EditCampaignPage.Layout = Layout;

export const getServerSideProps = async ({ locale }: any) => ({
  props: { ...(await serverSideTranslations(locale, ['table', 'common', 'form'])) },
});
