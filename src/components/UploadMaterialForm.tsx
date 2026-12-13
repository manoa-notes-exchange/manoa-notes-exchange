'use client';

import { useSession } from 'next-auth/react';
import { useState } from 'react';
import { Button, Card, Col, Container, Form, Row } from 'react-bootstrap';
import { DefaultValues, useForm, useWatch } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import swal from 'sweetalert';
import { redirect } from 'next/navigation';
import { InferType } from 'yup';
import LoadingSpinner from '@/components/LoadingSpinner';
import { UploadMaterialSchema } from '@/lib/validationSchemas';
import { ALLOWED_SITES_TEXT } from '@/lib/allowedHosts';
import { addMaterial, addUploadInstructor } from '@/lib/dbActions';

type UploadMaterialData = InferType<typeof UploadMaterialSchema>;

/** One offering the form can save to: a course, a semester and an instructor (#25, #26). */
export type OfferingChoice = { id: number; course: string; semester: string; instructor: string };

const types = ['Notes', 'Study guide', 'Practice problems', 'Cheat sheet'];

const emptyForm: DefaultValues<UploadMaterialData> = {
  title: '',
  course: '',
  semester: '',
  offeringId: undefined,
  type: 'Notes',
  link: '',
  description: '',
  ownWork: false,
};

/** Sorts "Spring 2027" after "Fall 2026": by year, then Spring, Summer, Fall. Newest first. */
const termOrder: Record<string, number> = { Spring: 1, Summer: 2, Fall: 3 };
const semesterKey = (semester: string) => {
  const [term, year] = semester.split(' ');
  return Number(year) * 10 + (termOrder[term] ?? 0);
};

/**
 * The red message under a field (#26). It gets d-block when there's an error, so it shows on its own:
 * Safari and other WebKit browsers don't redraw Bootstrap's "input.is-invalid ~ message" rule.
 */
const FieldError = ({ message }: { message?: string }) => (
  <div className={`invalid-feedback${message ? ' d-block' : ''}`}>{message}</div>
);

const UploadMaterialForm = ({
  offerings,
  canAddInstructor,
}: {
  offerings: OfferingChoice[];
  canAddInstructor: boolean;
}) => {
  const { status } = useSession();
  const [availableOfferings, setAvailableOfferings] = useState(offerings);
  const [showNewInstructor, setShowNewInstructor] = useState(false);
  const [newInstructorName, setNewInstructorName] = useState('');
  const [addingInstructor, setAddingInstructor] = useState(false);
  const {
    register,
    handleSubmit,
    reset,
    setValue,
    control,
    formState: { errors, isSubmitting },
  } = useForm<UploadMaterialData>({
    resolver: yupResolver(UploadMaterialSchema),
    defaultValues: emptyForm,
  });

  // The choices narrow each other (#26): a course shows only its semesters,
  // and a semester shows only the instructors teaching that course then.
  const course = useWatch({ control, name: 'course' });
  const semester = useWatch({ control, name: 'semester' });
  const courses = [...new Set(availableOfferings.map((o) => o.course))].sort();
  const semesters = [...new Set(availableOfferings.filter((o) => o.course === course).map((o) => o.semester))]
    .sort((a, b) => semesterKey(b) - semesterKey(a));
  const instructorChoices = availableOfferings
    .filter((o) => o.course === course && o.semester === semester)
    .sort((a, b) => a.instructor.localeCompare(b.instructor));

  if (status === 'loading') {
    return <LoadingSpinner />;
  }
  if (status === 'unauthenticated') {
    redirect('/auth/signin');
  }

  // Saves through the server action, which checks everything again (#26).
  const onSubmit = async (data: UploadMaterialData) => {
    const result = await addMaterial(data);
    if (result.ok) {
      await swal('Uploaded', 'Thanks for sharing! Your material has been saved.', 'success');
      reset(emptyForm);
    } else {
      await swal('Not saved', result.message, 'error');
    }
  };

  const handleAddInstructor = async () => {
    if (!course || !semester) {
      await swal('Choose a class', 'Choose a course and semester first.', 'error');
      return;
    }

    if (!newInstructorName.trim()) {
      await swal('Instructor required', 'Enter the instructor\'s name.', 'error');
      return;
    }

    setAddingInstructor(true);

    try {
      const result = await addUploadInstructor({
        courseCode: course,
        semester,
        instructorName: newInstructorName,
      });

      if (!result.ok) {
        await swal('Not added', result.message, 'error');
        return;
      }

      const newOffering = result.offering;

      setAvailableOfferings((current) => {
        const alreadyIncluded = current.some(
          (offering) => offering.id === newOffering.id,
        );
        return alreadyIncluded ? current : [...current, newOffering];
      });
      setValue('offeringId', newOffering.id, {
        shouldDirty: true,
        shouldValidate: true,
      });
      setNewInstructorName('');
      setShowNewInstructor(false);
      await swal(
        'Instructor added',
        `${newOffering.instructor} is now selected.`,
        'success',
      );
    } catch {
      await swal(
        'Not added',
        'Something went wrong while adding the instructor.',
        'error',
      );
    } finally {
      setAddingInstructor(false);
    }
  };

  return (
    <Container className="py-4">
      <Row className="justify-content-center">
        <Col md={10} lg={8}>
          <h1 className="mb-1">Upload Course Material</h1>
          <p className="text-muted mb-4">
            Share notes, study guides or practice problems for a UH M&#257;noa course. Link to a file you host
            somewhere else, such as Google Drive.
          </p>
          <Card>
            <Card.Body>
              <Form noValidate onSubmit={handleSubmit(onSubmit)}>
                <Form.Group className="mb-3" controlId="upload-title">
                  <Form.Label>Title</Form.Label>
                  <input
                    id="upload-title"
                    type="text"
                    placeholder="e.g. Midterm 1 review: JavaScript and ESLint"
                    {...register('title')}
                    className={`form-control ${errors.title ? 'is-invalid' : ''}`}
                  />
                  <FieldError message={errors.title?.message} />
                </Form.Group>

                <Row>
                  <Col md={4}>
                    <Form.Group className="mb-3" controlId="upload-course">
                      <Form.Label>Course</Form.Label>
                      <select
                        id="upload-course"
                        {...register('course', {
                          // A new course clears the semester and instructor picked for the old one.
                          onChange: () => {
                            setValue('semester', '');
                            setValue('offeringId', '' as unknown as number);
                          },
                        })}
                        className={`form-select ${errors.course ? 'is-invalid' : ''}`}
                      >
                        <option value="">Choose a course</option>
                        {courses.map((c) => (
                          <option key={c} value={c}>{c}</option>
                        ))}
                      </select>
                      <FieldError message={errors.course?.message} />
                    </Form.Group>
                  </Col>
                  <Col md={4}>
                    <Form.Group className="mb-3" controlId="upload-semester">
                      <Form.Label>Semester</Form.Label>
                      <select
                        id="upload-semester"
                        disabled={!course}
                        {...register('semester', {
                          // A new semester clears the instructor picked for the old one.
                          onChange: () => setValue('offeringId', '' as unknown as number),
                        })}
                        className={`form-select ${errors.semester ? 'is-invalid' : ''}`}
                      >
                        <option value="">{course ? 'Choose a semester' : 'Choose a course first'}</option>
                        {semesters.map((s) => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </select>
                      <FieldError message={errors.semester?.message} />
                    </Form.Group>
                  </Col>
                  <Col md={4}>
                    <Form.Group className="mb-3" controlId="upload-instructor">
                      <Form.Label>Instructor</Form.Label>
                      <select
                        id="upload-instructor"
                        disabled={!semester}
                        {...register('offeringId')}
                        className={`form-select ${errors.offeringId ? 'is-invalid' : ''}`}
                      >
                        <option value="">{semester ? 'Choose an instructor' : 'Choose a semester first'}</option>
                        {instructorChoices.map((o) => (
                          <option key={o.id} value={o.id}>{o.instructor}</option>
                        ))}
                      </select>
                      <FieldError message={errors.offeringId?.message} />
                      {canAddInstructor && semester && (
                        <div className="mt-2">
                          {!showNewInstructor ? (
                            <Button
                              type="button"
                              variant="outline-success"
                              size="sm"
                              onClick={() => setShowNewInstructor(true)}
                            >
                              + Add new instructor
                            </Button>
                          ) : (
                            <div className="d-flex flex-column gap-2">
                              <Form.Control
                                type="text"
                                value={newInstructorName}
                                placeholder="Instructor name"
                                maxLength={100}
                                onChange={(event) => {
                                  setNewInstructorName(event.target.value);
                                }}
                              />
                              <div className="d-flex gap-2">
                                <Button
                                  type="button"
                                  variant="success"
                                  size="sm"
                                  disabled={addingInstructor}
                                  onClick={handleAddInstructor}
                                >
                                  {addingInstructor ? 'Adding...' : 'Add instructor'}
                                </Button>
                                <Button
                                  type="button"
                                  variant="outline-secondary"
                                  size="sm"
                                  disabled={addingInstructor}
                                  onClick={() => {
                                    setNewInstructorName('');
                                    setShowNewInstructor(false);
                                  }}
                                >
                                  Cancel
                                </Button>
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </Form.Group>
                  </Col>
                </Row>

                <Row>
                  <Col md={6}>
                    <Form.Group className="mb-3" controlId="upload-type">
                      <Form.Label>Type</Form.Label>
                      <select
                        id="upload-type"
                        {...register('type')}
                        className={`form-select ${errors.type ? 'is-invalid' : ''}`}
                      >
                        {types.map((type) => (
                          <option key={type} value={type}>{type}</option>
                        ))}
                      </select>
                      <FieldError message={errors.type?.message} />
                    </Form.Group>
                  </Col>
                </Row>

                <Form.Group className="mb-3" controlId="upload-link">
                  <Form.Label>Link</Form.Label>
                  <input
                    id="upload-link"
                    type="url"
                    placeholder="https://"
                    {...register('link')}
                    className={`form-control ${errors.link ? 'is-invalid' : ''}`}
                  />
                  <FieldError message={errors.link?.message} />
                  <Form.Text>
                    Links from {ALLOWED_SITES_TEXT}. Make sure the link is shared so anyone with it can view.
                  </Form.Text>
                </Form.Group>

                <Form.Group className="mb-3" controlId="upload-description">
                  <Form.Label>Description (optional)</Form.Label>
                  <textarea
                    id="upload-description"
                    rows={4}
                    {...register('description')}
                    className={`form-control ${errors.description ? 'is-invalid' : ''}`}
                  />
                  <FieldError message={errors.description?.message} />
                </Form.Group>

                <div className="form-check mb-3">
                  <input
                    id="upload-own-work"
                    type="checkbox"
                    {...register('ownWork')}
                    className={`form-check-input ${errors.ownWork ? 'is-invalid' : ''}`}
                  />
                  <label className="form-check-label" htmlFor="upload-own-work">
                    This is my own work. It is not a copy of a real exam or textbook pages.
                  </label>
                  <FieldError message={errors.ownWork?.message} />
                </div>

                <Row className="pt-2">
                  <Col>
                    <Button type="submit" variant="success" disabled={isSubmitting}>
                      {isSubmitting ? 'Saving...' : 'Submit'}
                    </Button>
                  </Col>
                  <Col className="text-end">
                    <Button type="button" variant="outline-secondary" onClick={() => reset(emptyForm)}>
                      Reset
                    </Button>
                  </Col>
                </Row>
              </Form>
            </Card.Body>
          </Card>
        </Col>
      </Row>
    </Container>
  );
};

export default UploadMaterialForm;
