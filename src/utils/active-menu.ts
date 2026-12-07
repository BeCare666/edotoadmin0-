import { useMemo } from 'react';
import { useRouter } from 'next/router';
import { siteSettings } from '@/settings/site.settings';

/**
 * Entrée active du menu latéral (07/12/2026).
 * Avant : comparaison exacte de l'adresse, donc rien d'allumé sur une page de détail, de création ou de modification.
 * Maintenant : l'entrée dont l'adresse est le plus long début de l'adresse ouverte
 * (/campaigns/12/edit → /campaigns, /campaigns/create → /campaigns/create).
 */
export type ActiveMenu = { href: string | null; section: string | null };

// Pages sans entrée propre, ouvertes depuis une autre page
const PARENT_PAGE: Record<string, string> = { '/site-font': '/settings' };

// Détail d'une commande : elle peut être à traiter, traitée ou retirée. Seul le titre de la rubrique s'allume,
// pour ne pas annoncer « à traiter » à tort.
const SECTION_ONLY = ['/orders'];

export function cleanPath(path?: string | null): string {
  return (path ?? '').split(/[?#]/)[0].replace(/\/+$/, '') || '/';
}

export function itemHref(item: any, shop?: any): string {
  if (typeof item?.href === 'function') return shop ? item.href(String(shop)) : '#';
  return item?.href ?? '#';
}

export function containsHref(items: any[] | undefined, href: string | null, shop?: any): boolean {
  if (!href || !Array.isArray(items)) return false;
  return items.some((i) => (i?.childMenu?.length ? containsHref(i.childMenu, href, shop) : itemHref(i, shop) === href));
}

export function findActiveMenu(path: string, menu: Record<string, any>, shop?: any): ActiveMenu {
  const clean = cleanPath(path);
  const target = PARENT_PAGE[clean] ?? clean;
  const home = shop ? `/${shop}` : '/';
  let best: ActiveMenu = { href: null, section: null };
  const visit = (items: any[] | undefined, section: string) =>
    items?.forEach((item) => {
      if (item?.childMenu?.length) return visit(item.childMenu, section);
      const href = itemHref(item, shop);
      if (href === '#') return;
      // Le tableau de bord est le début de toutes les adresses : il ne s'allume que sur sa propre page
      const match = target === href || (href !== home && target.startsWith(`${href}/`));
      if (match && href.length > (best.href?.length ?? 0)) best = { href, section };
    });
  Object.keys(menu).forEach((section) => visit(menu[section]?.childMenu, section));
  if (best.href && best.href !== target && SECTION_ONLY.includes(best.href)) return { href: null, section: best.section };
  return best;
}

export function useActiveMenu(): ActiveMenu {
  const { asPath, query } = useRouter();
  const shop = query?.shop;
  return useMemo(
    () => findActiveMenu(asPath, shop ? siteSettings.sidebarLinks.shop : siteSettings.sidebarLinks.admin, shop),
    [asPath, shop],
  );
}

/** Fait défiler le menu (jamais la page) jusqu'à l'entrée active, seulement si elle n'est pas déjà visible */
export function revealActiveItem(root: HTMLElement | null) {
  const el =
    root?.querySelector<HTMLElement>('[data-nav-active="true"]') ??
    root?.querySelector<HTMLElement>('[data-nav-section="active"]');
  if (!root || !el || !el.offsetParent) return;
  let box: HTMLElement | null = el.parentElement;
  while (box && box !== root && !(box.scrollHeight > box.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(box).overflowY))) {
    box = box.parentElement;
  }
  if (!box || box === root) return;
  const b = box.getBoundingClientRect();
  const e = el.getBoundingClientRect();
  if (e.top >= b.top + 8 && e.bottom <= b.bottom - 8) return;
  box.scrollTo({ top: box.scrollTop + e.top - b.top - (b.height - e.height) / 2, behavior: 'smooth' });
}
