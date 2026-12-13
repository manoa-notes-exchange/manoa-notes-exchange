import { redirect } from 'next/navigation';
import EditProfileForm from '@/components/EditProfileForm';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

const EditProfilePage = async () => {
  const session = await auth();

  if (!session?.user?.email) {
    redirect('/auth/signin?callbackUrl=/edit-profile');
  }

  const user = await prisma.user.findUnique({
    where: { email: session.user.email },
    select: {
      email: true,
      name: true,
      profileImageUrl: true,
      major: true,
    },
  });

  if (!user) {
    redirect('/auth/signin?callbackUrl=/edit-profile');
  }

  return <EditProfileForm {...user} />;
};

export default EditProfilePage;
