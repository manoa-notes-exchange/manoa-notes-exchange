import { redirect } from 'next/navigation';
import EditProfileForm from '@/components/EditProfileForm';
import { auth } from '@/lib/auth';

const EditProfilePage = async () => {
  const session = await auth();

  if (!session?.user?.email) {
    redirect('/auth/signin?callbackUrl=/edit-profile');
  }

  return <EditProfileForm />;
};

export default EditProfilePage;
