import AdminDashboard from '@/components/AdminDashboard';
import { adminProtectedPage } from '@/lib/page-protection';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

const AdminPage = async () => {
  const session = await auth();

  adminProtectedPage(
    session as {
      user: { email: string; id: string; name: string };
    } | null,
  );

  const [courses, instructors, users, openReports] = await Promise.all([
    prisma.course.findMany({
      select: {
        id: true,
        courseCode: true,
        courseName: true,
        // #56: each material's hidden flag, so the count matches the course page (removed
        // materials are hidden, not deleted) and Delete still only shows for truly empty courses.
        offerings: { select: { materials: { select: { hidden: true } } } },
      },
      orderBy: {
        courseCode: 'asc',
      },
    }),

    prisma.instructor.findMany({
      select: {
        id: true,
        name: true,
        userId: true,
        // #56: how many semesters each instructor teaches, so Delete only shows for unused names.
        _count: { select: { offerings: true } },
      },
      orderBy: {
        name: 'asc',
      },
    }),

    prisma.user.findMany({
      select: {
        id: true,
        email: true,
        role: true,
        instructorRequested: true,
        instructor: {
          select: {
            id: true,
            name: true,
          },
        },
      },
      orderBy: {
        email: 'asc',
      },
    }),

    // #48: open reports, newest first, with what the Reports tab needs to show.
    prisma.report.findMany({
      where: { status: 'OPEN' },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        reason: true,
        createdAt: true,
        user: { select: { email: true } },
        material: {
          select: {
            id: true,
            title: true,
            offering: { select: { course: { select: { id: true, courseCode: true } } } },
          },
        },
      },
    }),
  ]);

  // Only plain values go to the client component (dates become text).
  const reports = openReports.map((report) => ({
    id: report.id,
    reason: report.reason,
    reportedOn: report.createdAt.toLocaleDateString('en-US', { timeZone: 'Pacific/Honolulu' }),
    reportedBy: report.user.email,
    materialId: report.material.id,
    materialTitle: report.material.title,
    courseId: report.material.offering.course.id,
    courseCode: report.material.offering.course.courseCode,
  }));

  return (
    <main>
      <AdminDashboard
        courses={courses.map(({ offerings, ...course }) => ({
          ...course,
          materialCount: offerings.reduce((sum, offering) => sum + offering.materials.length, 0),
          removedCount: offerings.reduce(
            (sum, offering) => sum + offering.materials.filter((material) => material.hidden).length,
            0,
          ),
        }))}
        instructors={instructors.map(({ _count, ...instructor }) => ({
          ...instructor,
          offeringCount: _count.offerings,
        }))}
        users={users}
        reports={reports}
      />
    </main>
  );
};

export default AdminPage;
