import { useCallback, useEffect, useState } from 'react';
import { serverSideTranslations } from 'next-i18next/serverSideTranslations';
import { toast } from 'react-toastify';
import Layout from '@/components/layouts/admin';
import { apiCall } from '@/components/campaign/campaign-api';
import { Field, inputClass, Modal, PageHead, Pill, when } from '@/components/teleconsultation/tc-ui';
import { useMeQuery } from '@/data/user';
import { adminOnly } from '@/utils/auth-utils';
import { nameInput } from '@/utils/field-rules';
import type { TeamAccess, TeamLevel } from '@/utils/team-access';

// Équipe (08/12/2026, remplace « Administrateurs ») : super admins et membres, accès par domaine, invitation, suspension.
type Domain = { key: string; label: string; max: TeamLevel; open: boolean };
type Profile = { key: string; label: string; access: TeamAccess };
type Member = {
  id: number;
  name: string;
  email: string;
  role: 'super_admin' | 'team_member';
  profile: string | null;
  status: 'active' | 'invited' | 'suspended';
  activated: boolean;
  invitation_expired: boolean;
  last_activity_at: string | null;
  two_factor: boolean;
  access: TeamAccess;
};
type Team = { domains: Domain[]; profiles: Profile[]; members: Member[] };

const STATUS: Record<Member['status'], { label: string; tone: string }> = {
  active: { label: 'Actif', tone: 'ok' },
  invited: { label: 'Invité', tone: 'wait' },
  suspended: { label: 'Suspendu', tone: 'stop' },
};
const LEVEL: Record<TeamLevel, string> = { view: 'Voir', manage: 'Gérer' };
const PRIMARY = 'rounded-full bg-accent px-5 py-2.5 text-sm font-semibold text-white hover:bg-accent-hover disabled:opacity-50';
const LINK = 'text-xs font-medium text-heading hover:text-accent disabled:opacity-40';

function MemberForm({ team, member, onClose, onDone }: { team: Team; member: Member | null; onClose: () => void; onDone: () => void }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<Member['role']>('team_member');
  const [profile, setProfile] = useState(member?.profile ?? '');
  const [access, setAccess] = useState<TeamAccess>(member?.access ?? {});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const chooseProfile = (key: string) => {
    setProfile(key);
    const p = team.profiles.find((x) => x.key === key);
    if (p) setAccess({ ...p.access });
  };
  const setLevel = (key: string, level: TeamLevel | 'none') => {
    const next = { ...access };
    if (level === 'none') delete next[key];
    else next[key] = level;
    setAccess(next);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = member
        ? await apiCall(`admin/team/${member.id}/access`, { method: 'PUT', body: JSON.stringify({ profile, access }) })
        : await apiCall('admin/team', { method: 'POST', body: JSON.stringify({ name, email, role, profile, access }) });
      toast.success(res.message);
      onDone();
      onClose();
    } catch (err: any) {
      setError(err.message);
      onDone(); // le compte peut être enregistré même si l'e-mail n'est pas parti
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal title={member ? `Accès de ${member.name}` : 'Ajouter une personne'} onClose={onClose} wide>
      <form onSubmit={submit} className="space-y-5">
        {!member && (
          <>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Nom complet">
                <input className={inputClass} required maxLength={100} value={name} onChange={(e) => setName(nameInput(e.target.value))} />
              </Field>
              <Field label="Adresse e-mail">
                <input className={inputClass} type="email" required maxLength={190} value={email} onChange={(e) => setEmail(e.target.value)} />
              </Field>
            </div>
            <Field label="Rôle">
              <select className={inputClass} value={role} onChange={(e) => setRole(e.target.value as Member['role'])}>
                <option value="team_member">Membre de l&apos;équipe : accès choisis ci-dessous</option>
                <option value="super_admin">Super admin : tous les accès, gestion de l&apos;équipe comprise</option>
              </select>
            </Field>
          </>
        )}

        {role === 'super_admin' ? (
          <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
            Un super admin voit tout, données de santé comprises, et peut tout modifier. Réservez ce rôle à une personne de confiance.
          </p>
        ) : (
          <>
            <Field label="Profil de départ" hint="il préremplit les accès, que vous pouvez ensuite ajuster">
              <select className={inputClass} value={profile} onChange={(e) => chooseProfile(e.target.value)}>
                <option value="">Aucun profil</option>
                {team.profiles.map((p) => (
                  <option key={p.key} value={p.key}>{p.label}</option>
                ))}
              </select>
            </Field>
            <div className="divide-y divide-[#F3F1EE] rounded-2xl border border-[#E9E5DF]">
              {team.domains.map((d) => (
                <div key={d.key} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5">
                  <span className="text-sm text-[#1A1814]">
                    {d.label}
                    {!d.open && <span className="ms-2 text-xs text-[#8A837A]">pas encore ouvert</span>}
                  </span>
                  <select
                    aria-label={`Accès ${d.label}`}
                    className="w-28 rounded-lg border border-[#E9E5DF] bg-white px-2 py-1.5 text-sm"
                    value={access[d.key] ?? 'none'}
                    onChange={(e) => setLevel(d.key, e.target.value as TeamLevel | 'none')}
                  >
                    <option value="none">Aucun</option>
                    <option value="view">Voir</option>
                    {d.max === 'manage' && <option value="manage">Gérer</option>}
                  </select>
                </div>
              ))}
            </div>
            <p className="text-xs text-body">
              « Pas encore ouvert » : l&apos;accès est enregistré, mais il ne servira que lorsque ce domaine sera ouvert à l&apos;équipe.
              Contraception : une seule personne à la fois.
            </p>
          </>
        )}

        {error && <p className="text-sm text-red-600">{error}</p>}
        <div className="flex justify-end gap-3">
          <button type="button" onClick={onClose} className="px-4 py-2.5 text-sm text-body">Annuler</button>
          <button type="submit" disabled={busy} className={PRIMARY}>
            {busy ? 'Enregistrement…' : member ? 'Enregistrer les accès' : "Envoyer l'invitation"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export default function TeamPage() {
  const { data: me } = useMeQuery();
  const [team, setTeam] = useState<Team | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);
  // null : fermé ; 'new' : ajout ; sinon le membre dont on change les accès
  const [form, setForm] = useState<Member | 'new' | null>(null);
  const closeForm = useCallback(() => setForm(null), []);

  const load = useCallback(async () => {
    try {
      setTeam(await apiCall('admin/team'));
      setError(null);
    } catch (e: any) {
      setError(e.message);
    }
  }, []);
  useEffect(() => {
    load();
  }, [load]);

  const act = async (m: Member, action: 'invite' | 'suspend' | 'reactivate') => {
    if (action === 'suspend' && !window.confirm(`Suspendre ${m.name} ? Son accès est coupé tout de suite.`)) return;
    setBusyId(m.id);
    try {
      const res = await apiCall(`admin/team/${m.id}/${action}`, { method: 'POST' });
      toast.success(res.message);
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setBusyId(null);
      load();
    }
  };

  const label = (key: string) => team?.domains.find((d) => d.key === key)?.label ?? key;

  return (
    <>
      <PageHead
        eyebrow="Comptes"
        title="Équipe"
        subtitle="Invitez une personne et choisissez ce qu'elle peut voir ou gérer. Elle choisit elle-même son mot de passe avec le lien reçu par e-mail (valable 7 jours)."
        action={team && <button type="button" onClick={() => setForm('new')} className={PRIMARY}>Ajouter une personne</button>}
      />
      <div className="overflow-x-auto rounded-2xl border border-[#E9E5DF] bg-white">
        {error && !team ? (
          <p className="p-6 text-sm text-red-600">{error}</p>
        ) : !team ? (
          <p className="p-6 text-sm text-body">Chargement…</p>
        ) : (
          <table className="w-full min-w-[980px] text-left text-sm">
            <thead className="border-b border-[#E9E5DF] text-xs uppercase tracking-wider text-body">
              <tr>
                <th className="px-5 py-4 font-medium">Personne</th>
                <th className="px-5 py-4 font-medium">Accès</th>
                <th className="px-5 py-4 font-medium">État</th>
                <th className="px-5 py-4 font-medium">Dernière activité</th>
                <th className="px-5 py-4 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F3F1EE]">
              {team.members.map((m) => {
                const entries = Object.entries(m.access);
                const busy = busyId === m.id;
                return (
                  <tr key={m.id} className="align-top">
                    <td className="px-5 py-4">
                      <div className="font-medium text-heading">{m.name}</div>
                      <div className="text-xs text-body">{m.email}</div>
                    </td>
                    <td className="max-w-md px-5 py-4">
                      {m.role === 'super_admin' ? (
                        <Pill tone="info">Super admin : tous les accès</Pill>
                      ) : (
                        <>
                          {m.profile && <div className="mb-1.5 text-xs text-body">Profil {team.profiles.find((p) => p.key === m.profile)?.label ?? m.profile}</div>}
                          <div className="flex flex-wrap gap-1.5">
                            {entries.length === 0 && <span className="text-body">Aucun accès</span>}
                            {entries.map(([key, level]) => (
                              <Pill key={key}>{label(key)} : {LEVEL[level] ?? level}</Pill>
                            ))}
                          </div>
                        </>
                      )}
                    </td>
                    <td className="px-5 py-4">
                      <Pill tone={STATUS[m.status].tone}>{STATUS[m.status].label}</Pill>
                      {m.status === 'invited' && m.invitation_expired && <div className="mt-1 text-xs text-red-600">Lien expiré</div>}
                      <div className="mt-1 text-xs text-body">{m.two_factor ? 'Double authentification activée' : 'Double authentification non activée'}</div>
                    </td>
                    <td className="px-5 py-4 text-body">{m.last_activity_at ? when(m.last_activity_at, false) : 'Aucune'}</td>
                    <td className="px-5 py-4">
                      <div className="flex flex-col items-end gap-2">
                        {m.role === 'team_member' && <button type="button" disabled={busy} onClick={() => setForm(m)} className={LINK}>Modifier les accès</button>}
                        {m.status === 'invited' && <button type="button" disabled={busy} onClick={() => act(m, 'invite')} className={LINK}>Renvoyer l&apos;invitation</button>}
                        {m.status === 'suspended' ? (
                          <button type="button" disabled={busy} onClick={() => act(m, 'reactivate')} className={LINK}>Réactiver</button>
                        ) : (
                          Number(me?.id) !== m.id && <button type="button" disabled={busy} onClick={() => act(m, 'suspend')} className="text-xs font-medium text-red-600 hover:underline disabled:opacity-40">Suspendre</button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
      {team && form && <MemberForm team={team} member={form === 'new' ? null : form} onClose={closeForm} onDone={load} />}
    </>
  );
}

TeamPage.authenticate = { permissions: adminOnly };
TeamPage.Layout = Layout;

export const getStaticProps = async ({ locale }: any) => ({
  props: { ...(await serverSideTranslations(locale, ['table', 'common', 'form'])) },
});
