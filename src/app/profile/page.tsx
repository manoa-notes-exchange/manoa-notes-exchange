import { redirect } from 'next/navigation';
import { Col, Container, Row } from 'react-bootstrap';
import ProfileCard from '@/components/ProfileCard';
import ProfileDashboard from '@/components/ProfileDashboard';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

/** Displays the signed-in user's profile. */
const ProfilePage = async () => {
  const session = await auth();
  const email = session?.user?.email;

  if (!email) {
    redirect('/auth/signin?callbackUrl=/profile');
  }

  const user = await prisma.user.findUnique({
    where: {
      email,
    },
    select: {
      email: true,
      name: true,
      profileImageUrl: true,
      major: true,
      role: true,
      materials: {
        // Removed (hidden) materials don't show here either (#48, #56).
        where: { hidden: false },
        orderBy: {
          createdAt: 'desc',
        },
        select: {
          id: true,
          title: true,
          type: true,
          link: true,
          description: true,
          offering: {
            select: {
              semester: true,
              course: {
                select: {
                  id: true,
                  courseCode: true,
                },
              },
            },
          },
          ratings: {
            select: {
              stars: true,
            },
          },
        },
      },
      materialRatings: {
        // Ratings of removed (hidden) materials are kept but not listed (#56).
        where: { material: { hidden: false } },
        orderBy: {
          updatedAt: 'desc',
        },
        select: {
          id: true,
          stars: true,
          updatedAt: true,
          material: {
            select: {
              title: true,
              offering: {
                select: {
                  semester: true,
                  course: {
                    select: {
                      id: true,
                      courseCode: true,
                    },
                  },
                },
              },
            },
          },
        },
      },
      courseRatings: {
        orderBy: {
          updatedAt: 'desc',
        },
        select: {
          id: true,
          stars: true,
          updatedAt: true,
          course: {
            select: {
              id: true,
              courseCode: true,
              courseName: true,
            },
          },
        },
      },
    },
  });

  if (!user) {
    redirect('/auth/signin');
  }

  const uploads = user.materials.map((material) => {
    const ratingTotal = material.ratings.reduce(
      (total, rating) => total + rating.stars,
      0,
    );

    const averageRating = material.ratings.length > 0
      ? ratingTotal / material.ratings.length
      : null;

    return {
      id: material.id,
      title: material.title,
      type: material.type,
      link: material.link,
      description: material.description,
      courseCode: material.offering.course.courseCode,
      semester: material.offering.semester,
      rating: averageRating,
    };
  });

  const materialRatings = user.materialRatings.map((rating) => ({
    id: `material-${rating.id}`,
    kind: 'Material' as const,
    title: rating.material.title,
    details: [
      rating.material.offering.course.courseCode,
      rating.material.offering.semester,
    ].join(' · '),
    rating: rating.stars,
    href: `/courses/${rating.material.offering.course.id}`,
    updatedAt: rating.updatedAt,
  }));

  const courseRatings = user.courseRatings.map((rating) => ({
    id: `course-${rating.id}`,
    kind: 'Course' as const,
    title: rating.course.courseCode,
    details: rating.course.courseName,
    rating: rating.stars,
    href: `/courses/${rating.course.id}`,
    updatedAt: rating.updatedAt,
  }));

  const ratings = [
    ...materialRatings,
    ...courseRatings,
  ]
    .sort(
      (first, second) => (
        second.updatedAt.getTime() - first.updatedAt.getTime()
      ),
    )
    .map((item) => ({
        id: item.id,
        kind: item.kind,
        title: item.title,
        details: item.details,
        rating: item.rating,
        href: item.href,
    }));

  return (
    <main>
      <Container>
        <Row className="justify-content-center mb-4">
          <Col xs={12}>
            <ProfileCard
              email={user.email}
              name={user.name}
              role={user.role}
              profileImageUrl={user.profileImageUrl}
              major={user.major}
            />
          </Col>
        </Row>

        <Row className="justify-content-center">
          <Col xs={12}>
            <ProfileDashboard
              uploads={uploads}
              ratings={ratings}
            />
          </Col>
        </Row>
      </Container>
    </main>
  );
};

export default ProfilePage;
