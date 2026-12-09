import Layout from '@/components/layouts/admin';
import UsersBrowser from '@/components/user/users-browser';
import { serverSideTranslations } from 'next-i18next/serverSideTranslations';
import { adminAndTeam } from '@/utils/auth-utils';

// Clients : comptes users.role = 'customer' (l'ancienne liste lisait une table de permissions vide)
export default function CustomersPage() {
  // Étape 6 (09/12/2026) : lu par admin/customers, ouvert à l'équipe selon l'accès Clients
  return <UsersBrowser customers fixedRole="customer" eyebrow="Comptes" title="Clients" subtitle="Comptes clients du site, avec leurs commandes." />;
}

CustomersPage.authenticate = {
  permissions: adminAndTeam,
  domain: 'customers',
};
CustomersPage.Layout = Layout;

export const getStaticProps = async ({ locale }: any) => ({
  props: {
    ...(await serverSideTranslations(locale, ['table', 'common', 'form'])),
  },
});
