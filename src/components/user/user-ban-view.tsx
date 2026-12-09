import ConfirmationCard from '@/components/common/confirmation-card';
import {
  useModalAction,
  useModalState,
} from '@/components/ui/modal/modal.context';
import { useBlockUserMutation, useUnblockUserMutation } from '@/data/user';
import { useMutation, useQueryClient } from 'react-query';
import { toast } from 'react-toastify';
import { apiCall } from '@/components/campaign/campaign-api';
import { API_ENDPOINTS } from '@/data/client/api-endpoints';

const CustomerBanView = () => {
  const { mutate: blockUser, isLoading: loading } = useBlockUserMutation();
  const { mutate: unblockUser, isLoading: activeLoading } =
    useUnblockUserMutation();

  const { data } = useModalState();
  const { closeModal } = useModalAction();
  // Écran Clients (étape 6) : route réservée aux comptes clients, ouverte à l'équipe en « Gérer »
  const queryClient = useQueryClient();
  const { mutate: setCustomer, isLoading: customerLoading } = useMutation<any, Error, { id: any; block: boolean }>(
    ({ id, block }: { id: any; block: boolean }) => apiCall(`${API_ENDPOINTS.ADMIN_CUSTOMERS}/${id}/${block ? 'block' : 'unblock'}`, { method: 'PATCH' }),
    {
      onSuccess: (res: any) => { toast.success(res?.message ?? 'Fait.'); },
      onError: (e: any) => { toast.error(e?.message ?? 'Action impossible.'); },
      onSettled: () => { queryClient.invalidateQueries(API_ENDPOINTS.ADMIN_CUSTOMERS); },
    },
  );

  async function handleDelete() {
    if (data?.customer) {
      setCustomer({ id: data?.id, block: data?.type === 'ban' });
    } else if (data?.type === 'ban') {
      blockUser({ id: data?.id });
    } else {
      unblockUser({ id: data?.id });
    }
    closeModal();
  }

  return (
    <ConfirmationCard
      onCancel={closeModal}
      onDelete={handleDelete}
      deleteBtnText={data?.type === 'ban' ? 'Block' : 'Unblock'}
      title={data?.type === 'ban' ? 'Block Customer' : 'Unblock Customer'}
      description="Are you sure you want to block this customer?"
      deleteBtnLoading={loading || activeLoading || customerLoading}
    />
  );
};

export default CustomerBanView;
