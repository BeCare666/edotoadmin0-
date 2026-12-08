import React from 'react';
import { useRouter } from 'next/router';
import { getAuthCredentials, hasAccess } from './auth-utils';
import Loader from '@/components/ui/loader/loader';
import AccessDeniedPage from '@/components/common/access-denied';
import { Routes } from '@/config/routes';
import { useTeamAccess } from '@/utils/team-access';

// Page ouverte à l'équipe (authenticate.domain) : un membre doit avoir au moins « Voir » sur ce domaine
const TeamGate: React.FC<{ domain: string; children?: React.ReactNode }> = ({ domain, children }) => {
  const { member, access, error } = useTeamAccess();
  if (!member || access?.[domain]) return <>{children}</>;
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
    return authProps.domain ? <TeamGate domain={authProps.domain}>{children}</TeamGate> : <>{children}</>;
  }
  if (isUser && !hasPermission) {
    return <AccessDeniedPage />;
  }
  // Session is being fetched, or no user.
  // If no user, useEffect() will redirect.
  return <Loader showText={false} />;
};

export default PrivateRoute;
