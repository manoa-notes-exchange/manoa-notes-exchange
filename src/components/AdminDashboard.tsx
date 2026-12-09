'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Alert,
  Badge,
  Button,
  Card,
  Col,
  Container,
  Form,
  Row,
  Tab,
  Table,
  Tabs,
} from 'react-bootstrap';
import { ValidationError } from 'yup';
import {
  addCourse,
  addOffering,
  dismissInstructorRequest,
  makeInstructor,
} from '@/lib/dbActions';
import { AddCourseSchema } from '@/lib/validationSchemas';

interface ReportItem {
  id: number;
  material: string;
  course: string;
  reportedBy: string;
  reason: string;
  status: 'Open' | 'Resolved';
}

interface CourseOption {
  id: number;
  courseCode: string;
  courseName: string;
}

interface InstructorOption {
  id: number;
  name: string;
  userId: number | null;
}

interface UserOption {
  id: number;
  email: string;
  role: 'USER' | 'INSTRUCTOR' | 'ADMIN';
  instructorRequested: boolean;
  instructor: {
    id: number;
    name: string;
  } | null;
}

interface AdminDashboardProps {
  courses: CourseOption[];
  instructors: InstructorOption[];
  users: UserOption[];
}

const NEW_INSTRUCTOR_OPTION = '__new__';

const sampleReports: ReportItem[] = [
  {
    id: 1,
    material: 'Final exam answers',
    course: 'ICS 211',
    reportedBy: 'student456',
    reason: 'Looks like a real exam',
    status: 'Open',
  },
  {
    id: 2,
    material: 'Chapter 3 scan',
    course: 'MATH 307',
    reportedBy: 'student789',
    reason: 'Copied textbook pages',
    status: 'Open',
  },
  {
    id: 3,
    material: 'Git notes',
    course: 'ICS 314',
    reportedBy: 'student321',
    reason: 'Spam or off-topic',
    status: 'Open',
  },
];

const AdminDashboard: React.FC<AdminDashboardProps> = ({
  courses,
  instructors,
  users,
}) => {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<string>('reports');
  const [courseList, setCourseList] = useState<CourseOption[]>(courses);
  const [newCourseCode, setNewCourseCode] = useState<string>('');
  const [newCourseName, setNewCourseName] = useState<string>('');
  const [courseFeedback, setCourseFeedback] = useState<{
    variant: 'success' | 'danger';
    message: string;
  } | null>(null);
  const [addingCourse, setAddingCourse] = useState<boolean>(false);

  const [courseId, setCourseId] = useState<string>(
    courses[0] ? String(courses[0].id) : '',
  );
  const [selectedInstructor, setSelectedInstructor] = useState<string>(
    instructors[0] ? String(instructors[0].id) : NEW_INSTRUCTOR_OPTION,
  );
  const [newInstructorName, setNewInstructorName] = useState<string>('');
  const [semester, setSemester] = useState<string>('Spring');
  const [year, setYear] = useState<string>('2027');
  const [feedback, setFeedback] = useState<{
    variant: 'success' | 'danger';
    message: string;
  } | null>(null);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [selectedInstructorByUser, setSelectedInstructorByUser] = useState<
    Record<number, string>
  >({});
  const [promotingUserId, setPromotingUserId] = useState<number | null>(null);
  const [dismissingUserId, setDismissingUserId] = useState<number | null>(null);
  const [userFeedback, setUserFeedback] = useState<{
    variant: 'success' | 'danger';
    message: string;
  } | null>(null);

  const isAddingNewInstructor = selectedInstructor === NEW_INSTRUCTOR_OPTION;

  const handleAddCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    setCourseFeedback(null);

    let validated;
    try {
      validated = await AddCourseSchema.validate({
        code: newCourseCode,
        name: newCourseName,
      });
    } catch (error) {
      if (error instanceof ValidationError) {
        setCourseFeedback({ variant: 'danger', message: error.message });
        return;
      }
      throw error;
    }

    setAddingCourse(true);
    try {
      const result = await addCourse(validated);

      if (!result.ok) {
        setCourseFeedback({ variant: 'danger', message: result.message });
      } else {
        setCourseList((prev) => [...prev, result.course].sort((a, b) => a.courseCode.localeCompare(b.courseCode)));
        setCourseId(String(result.course.id));
        setNewCourseCode('');
        setNewCourseName('');
        setCourseFeedback({
          variant: 'success',
          message: `Added ${result.course.courseCode} (${result.course.courseName}).`,
        });
        router.refresh();
      }
    } catch {
      setCourseFeedback({
        variant: 'danger',
        message: 'Something went wrong while adding the course.',
      });
    } finally {
      setAddingCourse(false);
    }
  };

  const handleAddOffering = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setSubmitting(true);

    try {
      const result = await addOffering({
        courseId: Number(courseId),
        instructorId: isAddingNewInstructor ? undefined : Number(selectedInstructor),
        newInstructorName: isAddingNewInstructor ? newInstructorName : undefined,
        semester,
        year,
      });

      if (!result.ok) {
        setFeedback({ variant: 'danger', message: result.message });
      } else {
        setFeedback({
          variant: 'success',
          message: `Added offering for ${semester} ${year.trim()}.`,
        });
        setNewInstructorName('');
        router.refresh();
      }
    } catch {
      setFeedback({
        variant: 'danger',
        message: 'Something went wrong while adding the offering.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleMakeInstructor = async (userId: number) => {
    const instructorId = Number(selectedInstructorByUser[userId]);

    if (!instructorId) {
      setUserFeedback({
        variant: 'danger',
        message: 'Please select an instructor.',
      });
      return;
    }

    setUserFeedback(null);
    setPromotingUserId(userId);

    try {
      const result = await makeInstructor(userId, instructorId);

      if (!result.ok) {
        setUserFeedback({
          variant: 'danger',
          message: result.message,
        });
      } else {
        setUserFeedback({
          variant: 'success',
          message: 'The account is now connected to the instructor.',
        });

        setSelectedInstructorByUser((current) => ({
          ...current,
          [userId]: '',
        }));

        router.refresh();
      }
    } catch {
      setUserFeedback({
        variant: 'danger',
        message: 'Something went wrong while updating the account.',
      });
    } finally {
      setPromotingUserId(null);
    }
  };

  const handleDismissRequest = async (userId: number) => {
    setUserFeedback(null);
    setDismissingUserId(userId);

    try {
      const result = await dismissInstructorRequest(userId);

      if (!result.ok) {
        setUserFeedback({
          variant: 'danger',
          message: result.message,
        });
      } else {
        setUserFeedback({
          variant: 'success',
          message: 'The instructor request was dismissed.',
        });

        router.refresh();
      }
    } catch {
      setUserFeedback({
        variant: 'danger',
        message: 'Something went wrong while dismissing the request.',
      });
    } finally {
      setDismissingUserId(null);
    }
  };

  return (
    <Container className="py-4">
      <h1 className="mb-3 fw-semibold">Admin</h1>

      <Tabs
        id="admin-tabs"
        activeKey={activeTab}
        onSelect={(k) => setActiveTab(k || 'reports')}
        className="mb-3"
      >
        <Tab
          eventKey="reports"
          title={(
            <span>
              Reports{' '}
              <Badge bg="danger" pill>
                {sampleReports.length}
              </Badge>
            </span>
          )}
        >
          <Table responsive hover className="align-middle mb-2">
            <thead>
              <tr>
                <th>Material</th>
                <th>Course</th>
                <th>Reported by</th>
                <th>Reason</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {sampleReports.map((report) => (
                <tr key={report.id}>
                  <td>
                    <a
                      href={`#report-${report.id}`}
                      className="text-success text-decoration-underline"
                    >
                      {report.material}
                    </a>
                  </td>
                  <td>{report.course}</td>
                  <td>{report.reportedBy}</td>
                  <td>{report.reason}</td>
                  <td>
                    <Badge bg="warning" text="dark" className="px-2 py-1">
                      {report.status}
                    </Badge>
                  </td>
                  <td>
                    <div className="d-flex gap-2">
                      <Button variant="outline-success" size="sm">
                        Keep
                      </Button>
                      <Button variant="danger" size="sm">
                        Remove
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>

          <p className="text-muted small mb-4">
            Reported materials, newest first
          </p>
        </Tab>

        <Tab eventKey="courses" title="Courses and semesters">
          <Card className="mt-3 shadow-sm">
            <Card.Header className="bg-light fw-semibold">
              Add a course
            </Card.Header>

            <Card.Body>
              {courseFeedback && (
                <Alert
                  variant={courseFeedback.variant}
                  dismissible
                  onClose={() => setCourseFeedback(null)}
                >
                  {courseFeedback.message}
                </Alert>
              )}

              <Form onSubmit={handleAddCourse}>
                <Row className="g-3 align-items-end">
                  <Col xs={12} md={4}>
                    <Form.Group controlId="newCourseCode">
                      <Form.Label>Course code</Form.Label>
                      <Form.Control
                        type="text"
                        placeholder="e.g. ENG 100"
                        value={newCourseCode}
                        onChange={(e) => setNewCourseCode(e.target.value)}
                        required
                      />
                    </Form.Group>
                  </Col>

                  <Col xs={12} md={6}>
                    <Form.Group controlId="newCourseName">
                      <Form.Label>Course name</Form.Label>
                      <Form.Control
                        type="text"
                        placeholder="e.g. Composition I"
                        value={newCourseName}
                        onChange={(e) => setNewCourseName(e.target.value)}
                        required
                      />
                    </Form.Group>
                  </Col>

                  <Col xs={12} md={2}>
                    <Button
                      type="submit"
                      variant="success"
                      className="w-100"
                      disabled={addingCourse}
                    >
                      {addingCourse ? 'Adding...' : 'Add course'}
                    </Button>
                  </Col>
                </Row>
              </Form>
            </Card.Body>
          </Card>

          <Table responsive hover size="sm" className="align-middle mt-4">
            <thead>
              <tr>
                <th>Course code</th>
                <th>Course name</th>
              </tr>
            </thead>
            <tbody>
              {courseList.map((course) => (
                <tr key={course.id}>
                  <td className="fw-semibold">{course.courseCode}</td>
                  <td>{course.courseName}</td>
                </tr>
              ))}
            </tbody>
          </Table>
        </Tab>

        <Tab eventKey="users" title="Users">
          <p className="text-muted pt-3">
            Connect registered accounts to existing instructors.
          </p>

          {userFeedback && (
            <Alert
              variant={userFeedback.variant}
              dismissible
              onClose={() => setUserFeedback(null)}
            >
              {userFeedback.message}
            </Alert>
          )}

          <Table responsive hover className="align-middle">
            <thead>
              <tr>
                <th>Email</th>
                <th>Role</th>
                <th>Instructor request</th>
                <th>Linked instructor</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>
              {users.map((user) => {
                const availableInstructors = instructors.filter(
                  (instructor) => (
                    instructor.userId === null
                    || instructor.userId === user.id
                  ),
                );

                return (
                  <tr key={user.id}>
                    <td>{user.email}</td>

                    <td>
                      {user.role === 'USER' ? 'Student' : user.role}
                    </td>

                    <td>
                      {user.instructorRequested ? (
                        <Badge bg="warning" text="dark">
                          Pending
                        </Badge>
                      ) : (
                        <span className="text-muted">
                          None
                        </span>
                      )}
                    </td>

                    <td>
                      {user.instructor?.name ?? 'None'}
                    </td>

                    <td>
                      {user.role === 'USER' ? (
                        <div className="d-flex flex-column flex-md-row gap-2">
                          <Form.Select
                            aria-label={`Select instructor for ${user.email}`}
                            value={selectedInstructorByUser[user.id] ?? ''}
                            onChange={(e) => {
                              setSelectedInstructorByUser((current) => ({
                                ...current,
                                [user.id]: e.target.value,
                              }));
                            }}
                          >
                            <option value="">
                              Select instructor
                            </option>

                            {availableInstructors.map((instructor) => (
                              <option
                                key={instructor.id}
                                value={instructor.id}
                              >
                                {instructor.name}
                              </option>
                            ))}
                          </Form.Select>

                          <Button
                            type="button"
                            variant="success"
                            disabled={
                              promotingUserId === user.id
                              || dismissingUserId === user.id
                              || !selectedInstructorByUser[user.id]
                            }
                            onClick={() => handleMakeInstructor(user.id)}
                          >
                            {promotingUserId === user.id
                              ? 'Updating...'
                              : 'Make instructor'}
                          </Button>

                          {user.instructorRequested && (
                            <Button
                              type="button"
                              variant="outline-secondary"
                              disabled={
                                dismissingUserId === user.id
                                || promotingUserId === user.id
                              }
                              onClick={() => handleDismissRequest(user.id)}
                            >
                              {dismissingUserId === user.id
                                ? 'Dismissing...'
                                : 'Dismiss'}
                            </Button>
                          )}
                        </div>
                      ) : (
                        <span className="text-muted">
                          {user.role === 'INSTRUCTOR'
                            ? 'Already assigned'
                            : 'Admin account'}
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </Table>
        </Tab>
      </Tabs>

      <Card className="mt-4 shadow-sm">
        <Card.Header className="bg-light fw-semibold">
          Add a semester offering
        </Card.Header>

        <Card.Body>
          {feedback && (
            <Alert
              variant={feedback.variant}
              dismissible
              onClose={() => setFeedback(null)}
            >
              {feedback.message}
            </Alert>
          )}

          <Form onSubmit={handleAddOffering}>
            <Row className="g-3 align-items-end">
              <Col xs={12} md={3}>
                <Form.Group controlId="offeringCourse">
                  <Form.Label>Course</Form.Label>

                  <Form.Select
                    value={courseId}
                    onChange={(e) => setCourseId(e.target.value)}
                  >
                    {courseList.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.courseCode}
                      </option>
                    ))}
                  </Form.Select>
                </Form.Group>
              </Col>

              <Col xs={12} md={3}>
                <Form.Group controlId="offeringInstructor">
                  <Form.Label>Instructor</Form.Label>

                  <Form.Select
                    value={selectedInstructor}
                    onChange={(e) => setSelectedInstructor(e.target.value)}
                  >
                    {instructors.map((inst) => (
                      <option key={inst.id} value={inst.id}>
                        {inst.name}
                      </option>
                    ))}

                    <option value={NEW_INSTRUCTOR_OPTION}>
                      + Add new instructor...
                    </option>
                  </Form.Select>
                </Form.Group>
              </Col>

              {isAddingNewInstructor && (
                <Col xs={12} md={3}>
                  <Form.Group controlId="offeringNewInstructor">
                    <Form.Label>New instructor name</Form.Label>

                    <Form.Control
                      type="text"
                      placeholder="e.g. Cam Moore"
                      value={newInstructorName}
                      onChange={(e) => setNewInstructorName(e.target.value)}
                      required
                    />
                  </Form.Group>
                </Col>
              )}

              <Col xs={12} md={2}>
                <Form.Group controlId="offeringSemester">
                  <Form.Label>Semester</Form.Label>

                  <Form.Select
                    value={semester}
                    onChange={(e) => setSemester(e.target.value)}
                  >
                    <option value="Spring">Spring</option>
                    <option value="Fall">Fall</option>
                    <option value="Summer">Summer</option>
                  </Form.Select>
                </Form.Group>
              </Col>

              <Col xs={12} md={2}>
                <Form.Group controlId="offeringYear">
                  <Form.Label>Year</Form.Label>

                  <Form.Control
                    type="text"
                    value={year}
                    onChange={(e) => setYear(e.target.value)}
                  />
                </Form.Group>
              </Col>

              <Col xs={12} md={2}>
                <Button
                  type="submit"
                  variant="success"
                  className="w-100"
                  disabled={submitting}
                >
                  {submitting ? 'Adding...' : 'Add offering'}
                </Button>
              </Col>
            </Row>
          </Form>
        </Card.Body>
      </Card>
    </Container>
  );
};

export default AdminDashboard;
