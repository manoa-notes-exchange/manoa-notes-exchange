'use client';

import { Button, Card, Image } from 'react-bootstrap';
import { useSession } from 'next-auth/react';
import { PencilSquare } from 'react-bootstrap-icons';

const ProfileCard = () => {
    const { data: session } = useSession();
    const email = session?.user?.email;

    return (
        <Card className="profile-card w-100 mx-auto">
            <Card.Header className="profile-card-header">
                <h1 className="h5 fw-semibold mb-0">My Profile</h1>
            </Card.Header>
            <Card.Body className="p-4 p-md-5">
                <div className="d-flex flex-column flex-md-row align-items-md-start gap-4">
                    <div className="d-flex align-items-start gap-3 flex-grow-1">
                        <div className="profile-card-avatar" aria-hidden="true">
                            <Image src="https://img.magnific.com/free-photo/close-up-portrait-curly-handsome-european-male_176532-8133.jpg?semt=ais_hybrid&w=740&q=80" alt="John Doe" />
                        </div>
                        <div className="flex-grow-1">
                            <span className="badge profile-student-badge px-3 py-2 mb-2">
                                Student
                            </span>
                            <h2 className="h3 fw-bold mb-1">John Doe</h2>
                            <a className="profile-card-email" href={`mailto:${email}`}>
                                {email}
                            </a>
                        </div>
                    </div>
                    <Button
                        type="button"
                        variant="outline-success"
                        className="profile-edit-button text-nowrap"
                        href="/edit-profile"
                    >
                        <PencilSquare className="me-2" aria-hidden="true" />
                        Edit profile
                    </Button>
                </div>
                <div className="profile-card-details row g-0 mt-4 pt-4">
                    <div className="profile-card-detail col-6">
                        <div className="profile-card-detail-label">Major</div>
                        <div className="fw-semibold">Computer Science</div>
                    </div>
                    <div className="profile-card-detail col-6">
                        <div className="profile-card-detail-label">Joined</div>
                        <div className="fw-semibold">Fall 2026</div>
                    </div>
                </div>
            </Card.Body>
        </Card>
    );
};

export default ProfileCard;
