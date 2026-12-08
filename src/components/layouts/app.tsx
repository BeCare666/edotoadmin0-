import { SUPER_ADMIN } from '@/utils/constants';
import { isTeamMember } from '@/utils/team-access';
import dynamic from 'next/dynamic';

const AdminLayout = dynamic(() => import('@/components/layouts/admin'));
const OwnerLayout = dynamic(() => import('@/components/layouts/owner'));

export default function AppLayout({
  userPermissions,
  ...props
}: {
  userPermissions: string[];
}) {
  // Membre de l'équipe : même cadre que le super admin, menu limité à ses accès
  if (userPermissions?.includes(SUPER_ADMIN) || isTeamMember()) {
    return <AdminLayout {...props} />;
  }
  return <OwnerLayout {...props} />;
}
