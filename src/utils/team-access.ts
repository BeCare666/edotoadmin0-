import { useMemo } from 'react';
import { useQuery } from 'react-query';
import { apiCall } from '@/components/campaign/campaign-api';
import { Routes } from '@/config/routes';
import { siteSettings } from '@/settings/site.settings';
import { getAuthCredentials, hasAccess } from '@/utils/auth-utils';
import { TEAM_MEMBER } from '@/utils/constants';

/**
 * Équipe E.doto family (08/12/2026) : menu et accueil limités aux accès du membre (GET admin/team/me).
 * L'affichage seul : l'API vérifie chaque requête. Une page absente de cette table reste au super admin.
 */
export type TeamLevel = 'view' | 'manage';
export type TeamAccess = Record<string, TeamLevel>;

const PAGES: { href: string; domain: string; level?: TeamLevel }[] = [
  { href: Routes.campaign.list, domain: 'campaigns' },
  { href: Routes.campaign.create, domain: 'campaigns', level: 'manage' },
  { href: Routes.campaignProposals, domain: 'campaigns' },
  { href: Routes.campaignRequests, domain: 'kit_requests' },
  { href: Routes.campaignRequestsProcessed, domain: 'kit_requests' },
  { href: Routes.campaignRequestsWithdrawn, domain: 'kit_requests' },
  { href: Routes.sponsors, domain: 'sponsors' },
  { href: Routes.sponsorExports, domain: 'sponsors' },
  { href: Routes.teleconsultation, domain: 'teleconsultation' },
  { href: Routes.teleconsultationDoctors, domain: 'teleconsultation' },
  { href: Routes.teleconsultationCenters, domain: 'teleconsultation' },
  { href: Routes.teleconsultationReferrals, domain: 'teleconsultation' },
  { href: Routes.contraception, domain: 'contraception' },
  { href: Routes.contraceptionMethods, domain: 'contraception' },
  { href: Routes.shop.list, domain: 'shop' },
  { href: Routes.newShops, domain: 'shop' },
  { href: Routes.product.list, domain: 'shop' },
  { href: Routes.draftProducts, domain: 'shop' },
  { href: Routes.outOfStockOrLowProducts, domain: 'shop' },
  { href: Routes.productInventory, domain: 'shop' },
  { href: Routes.tag.list, domain: 'shop' },
  { href: Routes.order.list, domain: 'orders' },
  { href: Routes.ordersProcessed, domain: 'orders' },
  { href: Routes.ordersWithdrawn, domain: 'orders' },
  { href: Routes.customDeliveries, domain: 'orders' },
  { href: Routes.pickupPoints, domain: 'pickup_points' },
  { href: Routes.transactions, domain: 'finances' },
  { href: Routes.commissions, domain: 'finances' },
  { href: Routes.pickupWithdrawals, domain: 'finances' },
  { href: Routes.customerList, domain: 'customers' },
  { href: Routes.reviews.list, domain: 'reviews' },
  { href: Routes.question.list, domain: 'reviews' },
  { href: Routes.settings, domain: 'appearance' },
];

export function canOpen(href: string, access: TeamAccess): boolean {
  if (href === Routes.dashboard) return true;
  const page = PAGES.find((p) => p.href === href);
  if (!page) return false;
  return page.level === 'manage' ? access[page.domain] === 'manage' : !!access[page.domain];
}

function filterItems(items: any[], access: TeamAccess): any[] {
  return items
    .map((i) => (i.childMenu?.length ? { ...i, childMenu: filterItems(i.childMenu, access) } : i))
    .filter((i) => (i.childMenu ? i.childMenu.length > 0 : canOpen(i.href, access)));
}

export function filterMenu(menu: Record<string, any>, access: TeamAccess): Record<string, any> {
  return Object.fromEntries(
    Object.entries(menu)
      .map(([key, section]) => [key, { ...section, childMenu: filterItems(section.childMenu ?? [], access) }] as const)
      .filter(([, section]) => section.childMenu.length > 0),
  );
}

export const isTeamMember = () => hasAccess([TEAM_MEMBER], getAuthCredentials().permissions);

/** Accès du membre connecté, relus toutes les minutes et au retour sur l'onglet */
export function useTeamAccess() {
  const member = isTeamMember();
  const { data, error } = useQuery<{ access: TeamAccess }, Error>(['team-access'], () => apiCall('admin/team/me'), {
    enabled: member,
    retry: 1,
    refetchInterval: 60_000,
  });
  return { member, access: data?.access, error };
}

/** Droits sur un domaine, pour masquer les boutons : le super admin a tout, un membre ce qui lui est accordé */
export function useDomainAccess(domain: string) {
  const { member, access } = useTeamAccess();
  return { member, canView: !member || !!access?.[domain], canManage: !member || access?.[domain] === 'manage' };
}

/** Menu de l'admin : complet pour le super admin, limité aux accès pour un membre */
export function useAdminMenu(): Record<string, any> {
  const { member, access } = useTeamAccess();
  return useMemo(
    () => (member ? filterMenu(siteSettings.sidebarLinks.admin, access ?? {}) : siteSettings.sidebarLinks.admin),
    [member, access],
  );
}
