'use client';

import { useActionState } from 'react';
import {
  Alert,
  Button,
  Card,
  Col,
  Container,
  Form,
  Row,
} from 'react-bootstrap';
import { updateProfile } from '@/lib/dbActions';

type EditProfileFormProps = {
  email: string;
  name: string | null;
  profileImageUrl: string | null;
  major: string | null;
};

const EditProfileForm = ({
  email,
  name,
  profileImageUrl,
  major,
}: EditProfileFormProps) => {
  const [state, formAction, isPending] = useActionState(updateProfile, { message: '' });

  return (
    <main className="flex-grow-1">
      <Container>
        <Row className="justify-content-center">
          <Col xs={12} md={10} lg={8}>
            <Card className="profile-card w-100 mx-auto">
              <Card.Header className="profile-card-header">
                <h1 className="h5 fw-semibold mb-0">
                  Edit Profile
                </h1>
              </Card.Header>

              <Card.Body className="p-4 p-md-5">
                <p className="text-secondary mb-4">
                  Update your profile details below.
                </p>

                {state.message && <Alert variant="danger" role="alert">{state.message}</Alert>}

                <Form action={formAction}>
                  <Form.Group
                    className="mb-3"
                    controlId="edit-profile-name"
                  >
                    <Form.Label>Name</Form.Label>

                    <Form.Control
                      type="text"
                      name="name"
                      defaultValue={name ?? ''}
                      autoComplete="name"
                      maxLength={80}
                      required
                    />
                  </Form.Group>

                  <Form.Group
                    className="mb-3"
                    controlId="edit-profile-picture"
                  >
                    <Form.Label>Profile picture URL</Form.Label>

                    <Form.Control
                      type="url"
                      name="profileImageUrl"
                      defaultValue={profileImageUrl ?? ''}
                      placeholder="https://example.com/your-photo.jpg"
                    />
                    <Form.Text>Use a public image URL. Leave blank to use the default avatar.</Form.Text>
                  </Form.Group>

                  <Form.Group
                    className="mb-4"
                    controlId="edit-profile-major"
                  >
                    <Form.Label>Major</Form.Label>

                    <Form.Control
                      type="text"
                      name="major"
                      defaultValue={major ?? ''}
                      maxLength={100}
                    />
                  </Form.Group>

                  <Form.Group className="mb-4" controlId="edit-profile-email">
                    <Form.Label>Email</Form.Label>
                    <Form.Control type="email" value={email} readOnly />
                    <Form.Text>Email cannot be changed here.</Form.Text>
                  </Form.Group>

                  <div className="d-flex justify-content-end gap-2">
                    <Button
                      type="button"
                      variant="outline-secondary"
                      href="/profile"
                    >
                      Cancel
                    </Button>

                    <Button type="submit" className="manoa-button" disabled={isPending}>
                      {isPending ? 'Saving...' : 'Save changes'}
                    </Button>
                  </div>
                </Form>
              </Card.Body>
            </Card>
          </Col>
        </Row>
      </Container>
    </main>
  );
};

export default EditProfileForm;
