import Link from 'next/link';
import { useTranslation } from 'next-i18next';
import { PageHead } from '@/components/teleconsultation/tc-ui';
import { ChevronNavIcon } from '@/components/icons/edoto-nav-icons';
import { Routes } from '@/config/routes';
import { useMeQuery } from '@/data/user';
import { useAdminMenu, useTeamAccess } from '@/utils/team-access';

// Accueil d'un membre de l'équipe (08/12/2026) : les écrans qui lui sont ouverts, rien d'autre
const leaves = (items: any[]): any[] => items.flatMap((i) => (i.childMenu?.length ? leaves(i.childMenu) : [i]));

export default function TeamDashboard() {
  const { t } = useTranslation();
  const { data: me } = useMeQuery();
  const { access, error } = useTeamAccess();
  const menu = useAdminMenu();
  const sections = Object.entries(menu)
    .map(([key, s]) => ({ key, label: s.label, items: leaves(s.childMenu).filter((i) => i.href !== Routes.dashboard) }))
    .filter((s) => s.items.length > 0);

  return (
    <>
      <PageHead eyebrow="Équipe E.doto family" title={me?.name ? `Bonjour ${me.name}` : 'Bonjour'} subtitle="Voici les écrans qui vous sont ouverts." />
      {error && !access ? (
        <p className="text-sm text-red-600">{error.message}</p>
      ) : !access ? (
        <p className="text-sm text-body">Chargement…</p>
      ) : sections.length === 0 ? (
        <div className="rounded-2xl border border-[#E9E5DF] bg-white p-8 text-sm text-body">
          Aucun écran ne vous est encore ouvert. Le super admin peut vous donner des accès : ils apparaîtront ici et dans le menu.
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {sections.map((s) => (
            <section key={s.key} className="rounded-2xl border border-[#E9E5DF] bg-white p-5">
              <h2 className="text-xs font-semibold uppercase tracking-[0.12em] text-[#8A837A]">{t(s.label)}</h2>
              <ul className="mt-3 divide-y divide-[#F3F1EE]">
                {s.items.map((i) => (
                  <li key={i.href}>
                    <Link href={i.href} className="flex items-center justify-between py-2.5 text-sm text-[#1A1814] hover:text-[#C2185B]">
                      {t(i.label)}
                      <ChevronNavIcon className="h-3.5 w-3.5" />
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </>
  );
}
