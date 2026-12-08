import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { serverSideTranslations } from 'next-i18next/serverSideTranslations';
import EdotoAuthShell, { authButtonClass, authInputClass, authLabelClass, authLinkClass } from '@/components/auth/edoto-auth-shell';
import { apiCall } from '@/components/campaign/campaign-api';
import Button from '@/components/ui/button';
import PasswordInput from '@/components/ui/password-input';
import { Routes } from '@/config/routes';
import { PASSWORD_RULES, passwordInput } from '@/utils/field-rules';

// Activation d'un compte de l'équipe (08/12/2026) : la personne invitée choisit son mot de passe, puis se connecte
export default function TeamActivationPage() {
  const { isReady, query } = useRouter();
  const token = typeof query.token === 'string' ? query.token : '';
  const [person, setPerson] = useState<{ name: string; email: string } | null>(null);
  const [linkError, setLinkError] = useState<string | null>(null);
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState<string | undefined>();
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (!isReady) return;
    if (!token) {
      setLinkError("Lien d'invitation incomplet : ouvrez le lien reçu par e-mail.");
      return;
    }
    apiCall(`team-invitations/${encodeURIComponent(token)}`)
      .then(setPerson)
      .catch((e) => setLinkError(e.message));
  }, [isReady, token]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!PASSWORD_RULES.every((r) => r.test(password))) return setError('Le mot de passe ne respecte pas toutes les règles.');
    if (password !== confirm) return setError('Les deux mots de passe sont différents.');
    setBusy(true);
    setError(undefined);
    try {
      await apiCall('team-invitations/accept', { method: 'POST', body: JSON.stringify({ token, password }) });
      setDone(true);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const login = <Link href={Routes.login} className={authLinkClass}>Aller à la connexion</Link>;

  if (linkError) {
    return (
      <EdotoAuthShell title="Invitation non valable" footer={login}>
        <p className="text-center text-sm text-[#6B655D]">{linkError}</p>
      </EdotoAuthShell>
    );
  }
  if (done) {
    return (
      <EdotoAuthShell title="Votre accès est activé" footer={login}>
        <p className="text-center text-sm text-[#6B655D]">
          Connectez-vous avec {person?.email}. Préparez votre téléphone : une application d&apos;authentification
          (Google Authenticator, Microsoft Authenticator…) vous sera demandée.
        </p>
      </EdotoAuthShell>
    );
  }
  return (
    <EdotoAuthShell title="Rejoindre l'équipe" subtitle={person ? `${person.name} · ${person.email}` : 'Vérification du lien…'}>
      {person && (
        <form onSubmit={submit}>
          <PasswordInput
            label="Choisissez votre mot de passe"
            name="password"
            autoComplete="new-password"
            variant="outline"
            className="mb-3"
            labelClassName={authLabelClass}
            inputClassName={authInputClass}
            value={password}
            onChange={(e) => setPassword(passwordInput(e.target.value))}
            error={undefined}
          />
          <ul className="mb-5 grid grid-cols-2 gap-1 text-xs">
            {PASSWORD_RULES.map((r) => (
              <li key={r.key} className={r.test(password) ? 'text-[#3F6B45]' : 'text-[#8A837A]'}>{r.label}</li>
            ))}
          </ul>
          <PasswordInput
            label="Confirmez le mot de passe"
            name="confirm"
            autoComplete="new-password"
            variant="outline"
            className="mb-6"
            labelClassName={authLabelClass}
            inputClassName={authInputClass}
            value={confirm}
            onChange={(e) => setConfirm(passwordInput(e.target.value))}
            error={error}
          />
          <Button type="submit" className={authButtonClass} loading={busy} disabled={busy}>
            Activer mon accès
          </Button>
        </form>
      )}
    </EdotoAuthShell>
  );
}

export const getStaticProps = async ({ locale }: any) => ({
  props: { ...(await serverSideTranslations(locale, ['common', 'form'])) },
});
