'use client';

import { useMemo, useState } from 'react';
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
import {
  BoxArrowUpRight,
  ExclamationTriangleFill,
} from 'react-bootstrap-icons';
import BookmarkButton from '@/components/BookmarkButton';
import RatingStars from '@/components/RatingStars';
import MarkOutdatedButton from '@/components/MarkOutdatedButton';
import RateControl from '@/components/RateControl';
import ReportButton from '@/components/ReportButton';
import RemoveMaterialButton from '@/components/RemoveMaterialButton';

export type CourseDetailMaterial = {
  id: number;
  title: string;
  type: string;
  link: string;
  description: string;
  outdatedNote: string | null;
  semester: string;
  instructor: string;
  linkLabel: string;
  bookmarked: boolean;
  canManage: boolean;
  canRemove: boolean;
  reported: boolean;
  ratingAverage: number;
  ratingCount: number;
  yourRating: number | null;
};

type CourseDetailProps = {
  courseId: number;
  courseCode: string;
  courseName: string;
  courseRating: {
    average: number;
    count: number;
    yours: number | null;
  };
  materials: CourseDetailMaterial[];
  instructors: string[];
  types: string[];
  offeredIn: {
    semester: string;
    instructors: string[];
  }[];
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
  const [selectedInstructor, setSelectedInstructor] = useState('');
  const [selectedType, setSelectedType] = useState('');
  const [selectedSemester, setSelectedSemester] = useState('');
  const [ratingSort, setRatingSort] = useState('');

  const filteredMaterials = useMemo(() => {
    const matchingMaterials = materials.filter((material) => (
      (!selectedInstructor || material.instructor === selectedInstructor)
      && (!selectedType || material.type === selectedType)
      && (!selectedSemester || material.semester === selectedSemester)
    ));

    if (ratingSort === 'highest') {
      return [...matchingMaterials].sort(
        (first, second) => second.ratingAverage - first.ratingAverage,
      );
    }

    if (ratingSort === 'lowest') {
      return [...matchingMaterials].sort(
        (first, second) => first.ratingAverage - second.ratingAverage,
      );
    }

    if (ratingSort === 'most-ratings') {
      return [...matchingMaterials].sort(
        (first, second) => second.ratingCount - first.ratingCount,
      );
    }

    return matchingMaterials;
  }, [
    materials,
    selectedInstructor,
    selectedType,
    selectedSemester,
    ratingSort,
  ]);

  const filtersAreActive = Boolean(
    selectedInstructor
    || selectedType
    || selectedSemester
    || ratingSort,
  );

  const clearFilters = () => {
    setSelectedInstructor('');
    setSelectedType('');
    setSelectedSemester('');
    setRatingSort('');
  };

  return (
    <Container className="course-page py-4">
      <Breadcrumb>
        <Breadcrumb.Item href="/search">
          Search Courses
        </Breadcrumb.Item>

        <Breadcrumb.Item active>
          {courseCode}
        </Breadcrumb.Item>
      </Breadcrumb>

      <Row className="g-4">
        <Col lg={8}>
          <h1 className="course-title">
            {courseCode}
            {': '}
            {courseName}
          </h1>

          <div className="mb-4 d-flex align-items-center gap-2">
            {courseRating.count > 0 ? (
              <>
                <RatingStars rating={courseRating.average} />

                <span className="text-secondary">
                  {courseRating.average.toFixed(1)}
                  {' course rating · '}
                  {courseRating.count}
                  {courseRating.count === 1
                    ? ' rating'
                    : ' ratings'}
                </span>
              </>
            ) : (
              <span className="text-secondary">
                No course ratings yet
              </span>
            )}
          </div>

          <Row className="g-2 mb-2">
            <Col sm={6} lg={3}>
              <Form.Group controlId="material-instructor-filter">
                <Form.Label>
                  Instructor
                </Form.Label>

                <Form.Select
                  value={selectedInstructor}
                  onChange={(event) => {
                    setSelectedInstructor(event.target.value);
                  }}
                >
                  <option value="">
                    All instructors
                  </option>

                  {instructors.map((name) => (
                    <option key={name} value={name}>
                      {name}
                    </option>
                  ))}
                </Form.Select>
              </Form.Group>
            </Col>

            <Col sm={6} lg={3}>
              <Form.Group controlId="material-type-filter">
                <Form.Label>
                  Type
                </Form.Label>

                <Form.Select
                  value={selectedType}
                  onChange={(event) => {
                    setSelectedType(event.target.value);
                  }}
                >
                  <option value="">
                    All types
                  </option>

                  {types.map((type) => (
                    <option key={type} value={type}>
                      {type}
                    </option>
                  ))}
                </Form.Select>
              </Form.Group>
            </Col>

            <Col sm={6} lg={3}>
              <Form.Group controlId="material-semester-filter">
                <Form.Label>
                  Semester
                </Form.Label>

                <Form.Select
                  value={selectedSemester}
                  onChange={(event) => {
                    setSelectedSemester(event.target.value);
                  }}
                >
                  <option value="">
                    All semesters
                  </option>

                  {offeredIn.map((row) => (
                    <option
                      key={row.semester}
                      value={row.semester}
                    >
                      {row.semester}
                    </option>
                  ))}
                </Form.Select>
              </Form.Group>
            </Col>

            <Col sm={6} lg={3}>
              <Form.Group controlId="material-rating-sort">
                <Form.Label>
                  Sort by rating
                </Form.Label>

                <Form.Select
                  value={ratingSort}
                  onChange={(event) => {
                    setRatingSort(event.target.value);
                  }}
                >
                  <option value="">
                    Default order
                  </option>

                  <option value="highest">
                    Highest rated
                  </option>

                  <option value="lowest">
                    Lowest rated
                  </option>

                  <option value="most-ratings">
                    Most ratings
                  </option>
                </Form.Select>
              </Form.Group>
            </Col>
          </Row>

          <div className="d-flex justify-content-between align-items-center mb-3">
            <span className="text-secondary small">
              Showing {filteredMaterials.length} of {materials.length}
              {' '}
              {materials.length === 1 ? 'material' : 'materials'}
            </span>

            {filtersAreActive && (
              <Button
                type="button"
                variant="outline-secondary"
                size="sm"
                onClick={clearFilters}
              >
                Clear filters
              </Button>
            )}
          </div>

          {materials.length === 0 ? (
            <Card className="resource-card mb-3">
              <Card.Body>
                {offeredIn.length === 0 ? (
                  // #56: Upload only lists courses with a semester (offering), so
                  // inviting an upload here would lead to a course that isn't in the menu.
                  <Card.Text>
                    No semesters have been added for
                    {' '}
                    {courseCode}
                    {' '}
                    yet, so materials can&apos;t be shared here. Check back soon.
                  </Card.Text>
                ) : (
                  <>
                    <Card.Text>
                      No materials yet for
                      {' '}
                      {courseCode}
                      . Be the first to share one.
                    </Card.Text>

                    <Button
                      className="manoa-button"
                      href="/upload"
                    >
                      Upload a material
                    </Button>
                  </>
                )}
              </Card.Body>
            </Card>
          ) : filteredMaterials.length === 0 ? (
            <Card className="resource-card mb-3">
              <Card.Body>
                <Card.Text>
                  No materials match the selected filters.
                </Card.Text>

                <Button
                  type="button"
                  variant="outline-success"
                  onClick={clearFilters}
                >
                  Clear filters
                </Button>
              </Card.Body>
            </Card>
          ) : (
            filteredMaterials.map((material) => (
              <Card
                className="resource-card mb-3"
                data-testid="material-card"
                key={material.id}
              >
                <Card.Body>
                  <div className="d-flex justify-content-between align-items-start">
                    <div>
                      <Card.Title className="resource-title fw-bold">
                        {material.title}
                      </Card.Title>

                      <Card.Text className="text-secondary mb-1">
                        {material.semester}
                        {' · '}
                        {material.instructor}
                      </Card.Text>

                      <Card.Text className="mb-1">
                        <a
                          className="resource-link"
                          href={material.link}
                          target="_blank"
                          rel="noopener noreferrer nofollow"
                          aria-label={`${material.linkLabel}: ${material.title} (opens in a new tab)`}
                        >
                          {material.linkLabel}

                          <BoxArrowUpRight
                            className="ms-1"
                            aria-hidden="true"
                          />
                        </a>
                      </Card.Text>

                      {material.description && (
                        <Card.Text className="mb-1">
                          {material.description}
                        </Card.Text>
                      )}

                      {material.outdatedNote && (
                        <div
                          className="alert alert-warning small py-1 px-2 mt-2 mb-0"
                          role="note"
                        >
                          <ExclamationTriangleFill
                            className="me-1"
                            aria-hidden="true"
                          />

                          <strong>Outdated:</strong>
                          {' '}
                          {material.outdatedNote}
                        </div>
                      )}
                    </div>

                    <Badge className="resource-badge">
                      {material.type}
                    </Badge>
                  </div>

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
                    <BookmarkButton
                      materialId={material.id}
                      initialBookmarked={material.bookmarked}
                    />

                    {material.canRemove && (
                      <RemoveMaterialButton materialId={material.id} />
                    )}

                    <ReportButton
                      materialId={material.id}
                      materialTitle={material.title}
                      alreadyReported={material.reported}
                    />
                  </div>

                  {material.canManage && (
                    <MarkOutdatedButton
                      materialId={material.id}
                      outdatedNote={material.outdatedNote}
                    />
                  )}
                </Card.Body>
              </Card>
            ))
          )}
        </Col>

        <Col lg={4}>
          <Card className="sidebar-card mb-3">
            <Card.Header>
              <strong>Instructors</strong>
            </Card.Header>

            <Card.Body className="p-0">
              {instructors.length === 0 ? (
                <div className="sidebar-row text-secondary">
                  No instructors listed yet
                </div>
              ) : (
                instructors.map((name) => (
                  <div className="sidebar-row" key={name}>
                    <span>{name}</span>
                  </div>
                ))
              )}
            </Card.Body>
          </Card>

          <Card className="sidebar-card mb-3">
            <Card.Header>
              <strong>Offered in</strong>
            </Card.Header>

            <Card.Body className="p-0">
              {offeredIn.map((row) => (
                <div
                  className="sidebar-row justify-content-start"
                  key={row.semester}
                >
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
