import { serverSideTranslations } from 'next-i18next/serverSideTranslations';
import Layout from '@/components/layouts/admin';
import { adminAndTeam } from '@/utils/auth-utils';
import OrdersBoard from '@/components/order/orders-board';

// Commandes : étape « to_process » (voir components/order/orders-board.tsx)
export default function OrdersToProcess() {
  return <OrdersBoard stage="to_process" />;
}

OrdersToProcess.authenticate = {
  permissions: adminAndTeam,
  domain: 'orders',
};
OrdersToProcess.Layout = Layout;

export const getStaticProps = async ({ locale }: any) => ({
  props: {
    ...(await serverSideTranslations(locale, ['table', 'common', 'form'])),
  },
});
