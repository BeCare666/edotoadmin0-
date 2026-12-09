import React from 'react';
import { useRouter } from 'next/router';
import { getAuthCredentials, hasAccess } from './auth-utils';
import Loader from '@/components/ui/loader/loader';
import AccessDeniedPage from '@/components/common/access-denied';
import { Routes } from '@/config/routes';
import { useTeamAccess } from '@/utils/team-access';

// Page ouverte à l'équipe (authenticate.domain) : un membre doit avoir au moins « Voir » sur ce domaine,
// « Gérer » si la page ne sert qu'à modifier (authenticate.level = 'manage', étape 5)
const TeamGate: React.FC<{ domain: string; level?: 'view' | 'manage'; children?: React.ReactNode }> = ({ domain, level, children }) => {
  const { member, access, error } = useTeamAccess();
  if (!member || (level === 'manage' ? access?.[domain] === 'manage' : access?.[domain])) return <>{children}</>;
  if (!access && !error) return <Loader showText={false} />;
  return <AccessDeniedPage />;
};

const PrivateRoute: React.FC<{
  authProps: any;
  children?: React.ReactNode;
}> = ({ children, authProps }) => {
  const router = useRouter();
  const { token, permissions } = getAuthCredentials();
  const isUser = !!token;
  const hasPermission =
    Array.isArray(permissions) &&
    !!permissions.length &&
    hasAccess(authProps.permissions, permissions);
  React.useEffect(() => {
    if (!isUser) router.replace(Routes.login); // If not authenticated, force log in
  }, [isUser]);

  if (isUser && hasPermission) {
    return authProps.domain ? <TeamGate domain={authProps.domain} level={authProps.level}>{children}</TeamGate> : <>{children}</>;
  }
  if (isUser && !hasPermission) {
    return <AccessDeniedPage />;
  }
  // Session is being fetched, or no user.
  // If no user, useEffect() will redirect.
  return <Loader showText={false} />;
};

export default PrivateRoute;
