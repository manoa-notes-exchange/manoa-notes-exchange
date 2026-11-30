'use client';

import { useState } from 'react';
import { Button, Card, Col, Container, Form, Row } from 'react-bootstrap';

const EditProfile = () => {
    const [saved, setSaved] = useState(false);

    const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setSaved(true);
    };

    return (
        <main className="py-4 flex-grow-1">
            <Container>
                <Row className="justify-content-center">
                    <Col xs={12} md={10} lg={8}>
                        <Card className="profile-card w-100 mx-auto">
                            <Card.Header className="profile-card-header">
                                <h1 className="h5 fw-semibold mb-0">Edit Profile</h1>
                            </Card.Header>
                            <Card.Body className="p-4 p-md-5">
                                <p className="text-secondary mb-4">
                                    Update your profile details below.
                                </p>
                                {saved && (
                                    <div className="alert profile-edit-notice" role="status">
                                        This profile form is a template; your changes have not been saved.
                                    </div>
                                )}
                                <Form onSubmit={handleSubmit}>
                                    <Form.Group className="mb-3" controlId="edit-profile-name">
                                        <Form.Label>Name</Form.Label>
                                        <Form.Control
                                            type="text"
                                            name="name"
                                            defaultValue="John Doe"
                                            autoComplete="name"
                                            required
                                        />
                                    </Form.Group>
                                    <Form.Group className="mb-3" controlId="edit-profile-email">
                                        <Form.Label>Email</Form.Label>
                                        <Form.Control
                                            type="email"
                                            name="email"
                                            defaultValue="john@foo.com"
                                            autoComplete="email"
                                            required
                                        />
                                    </Form.Group>
                                    <Form.Group className="mb-4" controlId="edit-profile-major">
                                        <Form.Label>Major</Form.Label>
                                        <Form.Control
                                            type="text"
                                            name="major"
                                            defaultValue="Computer Science"
                                            required
                                        />
                                    </Form.Group>
                                    <div className="d-flex justify-content-end gap-2">
                                        <Button
                                            type="button"
                                            variant="outline-secondary"
                                            href="/profile"
                                        >
                                            Cancel
                                        </Button>
                                        <Button type="submit" className="manoa-button">
                                            Save changes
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

export default EditProfile;