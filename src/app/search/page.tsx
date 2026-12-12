import { prisma } from '@/lib/prisma';
import { auth } from '@/lib/auth';
import CourseCard from '@/components/CourseCard';
import CourseSearchForm from '@/components/CourseSearchForm';
import { Alert, Col, Container, Row } from 'react-bootstrap';

type SearchParams = {
  department?: string | string[];
  courseNumber?: string | string[];
  semester?: string | string[];
  sort?: string | string[];
};

const firstValue = (value: string | string[] | undefined) => (
  Array.isArray(value) ? value[0] : value
);

const courseDepartment = (courseCode: string) => courseCode.trim().split(/\s+/)[0] ?? '';

const courseNumber = (courseCode: string) => courseCode.trim().split(/\s+/).slice(1).join(' ');

// Puts semesters in calendar order: "Spring 2027" comes after "Fall 2026",
// even though it sorts first alphabetically. Unknown terms go last in a year.
const TERM_ORDER = ['Spring', 'Summer', 'Fall'];
const semesterKey = (semester: string) => {
  const [term = '', year = '0'] = semester.split(' ');
  const termIndex = TERM_ORDER.indexOf(term);
  return Number(year) * 10 + (termIndex === -1 ? TERM_ORDER.length : termIndex);
};
const sortSemesters = (semesters: string[]) => [...semesters].sort((a, b) => semesterKey(a) - semesterKey(b));

const Search = async ({ searchParams }: { searchParams: Promise<SearchParams> }) => {
  const [params, courses, session, ratingTotals] = await Promise.all([
    searchParams,
    // Semesters come from offerings since #25. `select` names only the
    // columns Search needs, so Course's old `instructor` and `semester`
    // lists can be dropped later without breaking this page.
    prisma.course.findMany({
      orderBy: { id: 'asc' },
      select: {
        id: true,
        courseCode: true,
        courseName: true,
        offerings: { select: { semester: true } },
      },
    }),
    auth(),
    // #47: real course ratings (average + count per course) instead of the fixed seed number.
    prisma.courseRating.groupBy({
      by: ['courseId'],
      _avg: { stars: true },
      _count: { _all: true },
    }),
  ]);
  const ratingOf = new Map<number, { average: number; count: number }>(ratingTotals.map((row) => [
    row.courseId,
    { average: row._avg.stars ?? 0, count: row._count._all },
  ]));
  const savedCourses = session?.user?.email
    ? await prisma.user.findUnique({
      where: { email: session.user.email },
      select: { saved: { select: { courseCode: true } } },
    })
    : null;
  const savedCourseCodes = new Set(savedCourses?.saved.map((course) => course.courseCode) ?? []);
  const semestersOf = (course: (typeof courses)[number]) => sortSemesters(
    [...new Set(course.offerings.map((offering) => offering.semester))],
  );
  const departments = [...new Set(courses.map((course) => courseDepartment(course.courseCode)))].sort();
  const departmentParam = firstValue(params.department);
  // Opens on "All departments" (#56). It used to pick the first department
  // alphabetically, which hid ICS once a course like ENG 100 was added.
  const department = departmentParam ?? '';
  const selectedCourseNumber = firstValue(params.courseNumber)?.trim() ?? '';
  const semester = firstValue(params.semester) ?? '';
  const sort = firstValue(params.sort) ?? '';
  const semesters = sortSemesters([...new Set(courses.flatMap(semestersOf))]);

  const filteredCourses = courses.filter((course) => (
    (department === '' || courseDepartment(course.courseCode) === department)
      && (selectedCourseNumber === ''
        || courseNumber(course.courseCode).toLowerCase().includes(selectedCourseNumber.toLowerCase()))
      && (semester === '' || semestersOf(course).includes(semester))
  ));
  const sortedCourses = [...filteredCourses].sort((first, second) => {
    const firstRating = ratingOf.get(first.id)?.average ?? 0;
    const secondRating = ratingOf.get(second.id)?.average ?? 0;
    const firstRatingCount = ratingOf.get(first.id)?.count ?? 0;
    const secondRatingCount = ratingOf.get(second.id)?.count ?? 0;

    if (sort === 'code-desc' || sort === 'course-code-desc') {
      return second.courseCode.localeCompare(first.courseCode, undefined, { numeric: true });
    }
    if (sort === 'name' || sort === 'course-name') {
      return first.courseName.localeCompare(second.courseName);
    }
    if (sort === 'name-desc' || sort === 'course-name-desc') {
      return second.courseName.localeCompare(first.courseName);
    }
    if (sort === 'highest') {
      return secondRating - firstRating
        || first.courseCode.localeCompare(second.courseCode, undefined, { numeric: true });
    }
    if (sort === 'lowest') {
      return firstRating - secondRating
        || first.courseCode.localeCompare(second.courseCode, undefined, { numeric: true });
    }
    if (sort === 'most-ratings') {
      return secondRatingCount - firstRatingCount
        || first.courseCode.localeCompare(second.courseCode, undefined, { numeric: true });
    }
    return first.courseCode.localeCompare(second.courseCode, undefined, { numeric: true });
  });

  return (
    <main>
      <Container className='my-4'>
        <h1 className='my-3'>Search Courses</h1>

        <CourseSearchForm
          departments={departments}
          department={department}
          courseNumber={selectedCourseNumber}
          semesters={semesters}
          semester={semester}
          sort={sort}
        />

        <p className='my-3' aria-live="polite">
          Showing {filteredCourses.length}{department ? ` ${department}` : ''} {filteredCourses.length === 1 ? 'course' : 'courses'}
        </p>

        {sortedCourses.length > 0 ? (
          <Row xs={1} md={2} lg={3} className="g-3">
            {sortedCourses.map((course) => (
              <Col key={course.id}>
                <CourseCard
                  courseId={course.id}
                  courseCode={course.courseCode}
                  courseName={course.courseName}
                  rating={ratingOf.get(course.id)?.average ?? 0}
                  ratingCount={ratingOf.get(course.id)?.count ?? 0}
                  semesters={semestersOf(course)}
                  isSaved={savedCourseCodes.has(course.courseCode)}
                />
              </Col>
            ))}
          </Row>
        ) : (
          <Alert variant="light" className="border text-center text-muted">
            No courses match those filters. Try a different department, number, or semester.
          </Alert>
        )}
      </Container>
    </main>
  );
};

export default Search;
