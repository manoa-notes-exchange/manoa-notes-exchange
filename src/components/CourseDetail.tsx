'use client';

// #32: the course page's layout, kept from the M1 sample page.
// The page (src/app/courses/[id]/page.tsx) reads the database on the server
// and hands this component plain data, the same way Search hands data to CourseCard.
// Ratings are real since #47 (RateControl). Filters and Report get wired up in M3 (#51, #48).

import {
  Badge,
  Breadcrumb,
  Button,
  Card,
  Col,
  Container,
  Form,
  Row,
} from 'react-bootstrap';
import { BoxArrowUpRight, ExclamationTriangleFill, Flag } from 'react-bootstrap-icons';
import BookmarkButton from '@/components/BookmarkButton';
import RatingStars from '@/components/RatingStars';
import MarkOutdatedButton from '@/components/MarkOutdatedButton';
import RateControl from '@/components/RateControl';

export type CourseDetailMaterial = {
  id: number;
  title: string;
  type: string;
  link: string;
  description: string;
  outdatedNote: string | null;
  semester: string;
  instructor: string;
  linkLabel: string; // #47: e.g. "Open in Google Docs", built from the link
  bookmarked: boolean;
  canManage: boolean; // #38: this viewer may mark it outdated
  ratingAverage: number; // #47: average stars, 0 when nobody has rated it
  ratingCount: number;
  yourRating: number | null; // #47: this viewer's stars, null if they haven't rated
};

type CourseDetailProps = {
  courseId: number;
  courseCode: string;
  courseName: string;
  courseRating: { average: number; count: number; yours: number | null }; // #47
  materials: CourseDetailMaterial[];
  instructors: string[];
  types: string[];
  offeredIn: { semester: string; instructors: string[] }[];
};

const CourseDetail = ({
  courseId,
  courseCode,
  courseName,
  courseRating,
  materials,
  instructors,
  types,
  offeredIn,
}: CourseDetailProps) => {
  return (
    <Container className="course-page py-4">
      <Breadcrumb>
        <Breadcrumb.Item href="/search">Search Courses</Breadcrumb.Item>
        <Breadcrumb.Item active>{courseCode}</Breadcrumb.Item>
      </Breadcrumb>

      <Row className="g-4">
        <Col lg={8}>
          <h1 className="course-title">
            {courseCode}
            {': '}
            {courseName}
          </h1>

          {/* #47: the real course average from students' ratings (rated in the sidebar). */}
          <div className="mb-4 d-flex align-items-center gap-2">
            {courseRating.count > 0 ? (
              <>
                <RatingStars rating={courseRating.average} />
                <span className="text-secondary">
                  {courseRating.average.toFixed(1)}
                  {' course rating · '}
                  {courseRating.count}
                  {courseRating.count === 1 ? ' rating' : ' ratings'}
                </span>
              </>
            ) : (
              <span className="text-secondary">No course ratings yet</span>
            )}
          </div>

          {/* Filters show real choices; making them filter comes in M3 (#33). */}
          <Row className="g-2 mb-3">
            <Col md={4}>
              <Form.Group>
                <Form.Label>Instructor</Form.Label>
                <Form.Select>
                  <option>All instructors</option>
                  {instructors.map((name) => <option key={name}>{name}</option>)}
                </Form.Select>
              </Form.Group>
            </Col>
            <Col md={4}>
              <Form.Group>
                <Form.Label>Type</Form.Label>
                <Form.Select>
                  <option>All types</option>
                  {types.map((type) => <option key={type}>{type}</option>)}
                </Form.Select>
              </Form.Group>
            </Col>
            <Col md={4}>
              <Form.Group>
                <Form.Label>Semester</Form.Label>
                <Form.Select>
                  <option>All semesters</option>
                  {offeredIn.map((row) => <option key={row.semester}>{row.semester}</option>)}
                </Form.Select>
              </Form.Group>
            </Col>
          </Row>

          {materials.length === 0 ? (
            <Card className="resource-card mb-3">
              <Card.Body>
                <Card.Text>
                  No materials yet for
                  {' '}
                  {courseCode}
                  . Be the first to share one.
                </Card.Text>
                <Button className="manoa-button" href="/upload">Upload a material</Button>
              </Card.Body>
            </Card>
          ) : materials.map((material) => (
            <Card className="resource-card mb-3" data-testid="material-card" key={material.id}>
              <Card.Body>
                <div className="d-flex justify-content-between align-items-start">
                  <div>
                    {/* #47: the title on its own line, with the link under it. */}
                    <Card.Title className="resource-title fw-bold">{material.title}</Card.Title>
                    <Card.Text className="text-secondary mb-1">
                      {material.semester}
                      {' · '}
                      {material.instructor}
                    </Card.Text>
                    <Card.Text className="mb-1">
                      {/* Opens in a new tab and passes nothing back to our page (#26 safety). */}
                      <a
                        className="resource-link"
                        href={material.link}
                        target="_blank"
                        rel="noopener noreferrer nofollow"
                        aria-label={`${material.linkLabel}: ${material.title} (opens in a new tab)`}
                      >
                        {material.linkLabel}
                        <BoxArrowUpRight className="ms-1" aria-hidden="true" />
                      </a>
                    </Card.Text>
                    {material.description && (
                      <Card.Text className="mb-1">{material.description}</Card.Text>
                    )}
                    {/* Set by an instructor or admin (#35). */}
                    {material.outdatedNote && (
                      <div className="alert alert-warning small py-1 px-2 mt-2 mb-0" role="note">
                        <ExclamationTriangleFill className="me-1" aria-hidden="true" />
                        <strong>Outdated:</strong>
                        {' '}
                        {material.outdatedNote}
                      </div>
                    )}
                  </div>
                  <Badge className="resource-badge">{material.type}</Badge>
                </div>

                {/* #47: rate this material 1 to 5; the average updates right away. */}
                <div className="mt-3">
                  <RateControl
                    kind="material"
                    id={material.id}
                    average={material.ratingAverage}
                    count={material.ratingCount}
                    yourStars={material.yourRating}
                  />
                </div>

                <div className="d-flex align-items-center flex-wrap gap-2 mt-3">
                  {/* Real material id, so bookmarks land on My Home (#36). */}
                  <BookmarkButton
                    materialId={material.id}
                    initialBookmarked={material.bookmarked}
                  />
                  <Button className="report-button ms-auto" variant="link">
                    <Flag className="me-1" />
                    Report
                  </Button>
                </div>

                {/* #38: only the offering's instructor and admins see this. */}
                {material.canManage && (
                  <MarkOutdatedButton materialId={material.id} outdatedNote={material.outdatedNote} />
                )}
              </Card.Body>
            </Card>
          ))}
        </Col>

        <Col lg={4}>
          <Card className="sidebar-card mb-3">
            <Card.Header>
              <strong>Instructors</strong>
            </Card.Header>
            <Card.Body className="p-0">
              {instructors.length === 0 ? (
                <div className="sidebar-row text-secondary">No instructors listed yet</div>
              ) : instructors.map((name) => (
                <div className="sidebar-row" key={name}>
                  <span>{name}</span>
                </div>
              ))}
            </Card.Body>
          </Card>

          <Card className="sidebar-card mb-3">
            <Card.Header>
              <strong>Offered in</strong>
            </Card.Header>
            <Card.Body className="p-0">
              {offeredIn.map((row) => (
                <div className="sidebar-row justify-content-start" key={row.semester}>
                  {row.semester}
                  <span className="text-secondary ms-1">
                    (
                    {row.instructors.join(', ')}
                    )
                  </span>
                </div>
              ))}
            </Card.Body>
          </Card>

          {/* #47: students rate the course itself. No instructor ratings,
              per the professor's M2 feedback (they end up all 1s and 5s). */}
          <Card className="sidebar-card">
            <Card.Header>
              <strong>Rate this course</strong>
            </Card.Header>
            <Card.Body>
              <RateControl
                kind="course"
                id={courseId}
                average={courseRating.average}
                count={courseRating.count}
                yourStars={courseRating.yours}
              />
            </Card.Body>
          </Card>
        </Col>
      </Row>
    </Container>
  );
};

export default CourseDetail;
