'use client';

import { Button, Card } from 'react-bootstrap';
import {
  PencilSquare,
  PersonCircle,
} from 'react-bootstrap-icons';

type ProfileRole = 'USER' | 'INSTRUCTOR' | 'ADMIN';

interface ProfileCardProps {
  email: string;
  role: ProfileRole;
  instructorName: string | null;
}

const ProfileCard = ({
  email,
  role,
  instructorName,
}: ProfileCardProps) => {
  const roleLabel = role === 'USER' ? 'Student' : (
    role.charAt(0) + role.slice(1).toLowerCase()
  );

  return (
    <Card className="profile-card w-100 mx-auto">
      <Card.Header className="profile-card-header">
        <h1 className="h5 fw-semibold mb-0">
          My Profile
        </h1>
      </Card.Header>

      <Card.Body className="p-4 p-md-5">
        <div className="d-flex flex-column flex-md-row align-items-md-start gap-4">
          <div className="d-flex align-items-start gap-3 flex-grow-1">
            <PersonCircle
              className="text-success"
              size={72}
              aria-hidden="true"
            />

            <div className="flex-grow-1">
              <span className="badge profile-student-badge px-3 py-2 mb-2">
                {roleLabel}
              </span>

              <h2 className="h3 fw-bold mb-1">
                {instructorName ?? email}
              </h2>

              {instructorName && (
                <a
                  className="profile-card-email"
                  href={`mailto:${email}`}
                >
                  {email}
                </a>
              )}
            </div>
          </div>

          <Button
            type="button"
            variant="outline-success"
            className="profile-edit-button text-nowrap"
            href="/edit-profile"
          >
            <PencilSquare
              className="me-2"
              aria-hidden="true"
            />
            Edit profile
          </Button>
        </div>
      </Card.Body>
    </Card>
  );
};

export default ProfileCard;
