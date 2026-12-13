'use client'

import { useState } from 'react';
import type { FormEvent } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { Button, Card, Col, Container, Form, InputGroup, Row } from 'react-bootstrap';
import { CloudArrowUp, Search, Star } from 'react-bootstrap-icons';
import { findCourseIdByCode } from '@/lib/dbActions';

/** The Home page. */
const Home = () => {
  const { data: session } = useSession();
  const router = useRouter();
  const [courseCode, setCourseCode] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [courseNotFound, setCourseNotFound] = useState(false);

  const handleCourseSearch = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSearching(true);
    setCourseNotFound(false);

    try {
      const courseId = await findCourseIdByCode(courseCode);
      if (courseId === null) {
        setCourseNotFound(true);
        return;
      }

      router.push(`/courses/${courseId}`);
    } catch (error) {
      console.error('Unable to search for course.', error);
      window.alert('Course search is temporarily unavailable. Please try again.');
    } finally {
      setIsSearching(false);
    }
  };

  return (
    <main className="landing-page">
    <section className="landing-hero">
      <Container>
        <Row className="align-items-center gy-4">
          <Col lg={6} className="landing-hero-copy">
            {session?.user ? (
              <>
                <h1>Welcome to </h1>
                <h1>Mānoa Notes Exchange!</h1>
                <p>Your courses and saved materials are waiting for you.</p>
                <Button variant="light" href="/home">Go to My Home Page</Button>
              </>
            ) : (
              <>
                <h1>Study materials for your UH Mānoa courses, shared by students</h1>
                <p>
                  Notes, study guides and practice problems sorted by course, semester and instructor.
                  Free to read. Sign in to upload, rate, and save.
                </p>
                <div className="d-flex flex-wrap gap-2">
                  <Button variant="light" href="/auth/signin">Sign in</Button>
                  <Button variant="outline-light" href="/auth/signup">Sign up</Button>
                </div>
              </>
            )}
          </Col>
          <Col lg={6}>
            <h2 className="landing-search-prompt">
              Enter a course to find your next study resource.
            </h2>
            <Card className="landing-search-card border-0 shadow-sm">
              <Card.Body>
                <Form onSubmit={handleCourseSearch}>
                  <Form.Label htmlFor="course-search" className="small mb-1">
                    Department and number
                  </Form.Label>
                  <InputGroup hasValidation>
                    <Form.Control
                      id="course-search"
                      type="search"
                      placeholder="e.g. ICS 314"
                      aria-label="Search by department and course number"
                      aria-describedby={courseNotFound ? 'course-search-error' : undefined}
                      value={courseCode}
                      isInvalid={courseNotFound}
                      onChange={(event) => {
                        setCourseCode(event.currentTarget.value);
                        setCourseNotFound(false);
                      }}
                    />
                    <Button className="landing-search-button" type="submit" disabled={isSearching}>
                      <Search aria-hidden="true" /> Search
                    </Button>
                  </InputGroup>
                  {courseNotFound && (
                    <div
                      id="course-search-error"
                      className="invalid-feedback d-block mt-2"
                      role="alert"
                    >
                      Course does not exist or has not been added to the site yet
                    </div>
                  )}
                </Form>
              </Card.Body>
            </Card>
          </Col>
        </Row>
      </Container>
    </section>

    <section className="landing-how-it-works">
      <Container>
        <h2 className="landing-section-heading text-center">How it works</h2>
        <Row className="gy-4">
          <Col md={4}>
            <div className="landing-step-card text-center">
              <div className="landing-step-icon-wrap">
                <Search size={36} className="landing-step-icon" aria-hidden="true" />
              </div>
              <h3>Find</h3>
              <p>Search by department and number, then filter by semester and instructor.</p>
            </div>
          </Col>
          <Col md={4}>
            <div className="landing-step-card text-center">
              <div className="landing-step-icon-wrap">
                <CloudArrowUp size={36} className="landing-step-icon" aria-hidden="true" />
              </div>
              <h3>Share</h3>
              <p>Upload your notes and guides so the next class starts ahead.</p>
            </div>
          </Col>
          <Col md={4}>
            <div className="landing-step-card text-center">
              <div className="landing-step-icon-wrap">
                <Star size={36} className="landing-step-icon" aria-hidden="true" />
              </div>
              <h3>Rate</h3>
              <p>Rate courses and instructors, and see what others thought before you register.</p>
            </div>
          </Col>
        </Row>
      </Container>
    </section>

    <section className="landing-community">
      <Container>
        <div className="landing-community-panel">
          <Row className="align-items-center gy-4">
            <Col md={6}>
              <h2>Kept clean by students</h2>
              <p>
                Anyone can report a material that looks like a copied exam, textbook pages or spam.
                Admins review every report before anything is removed.
              </p>
            </Col>
          </Row>
        </div>
      </Container>
    </section>
    </main>
  );
};

export default Home;
