'use client';

import { Button, Card } from 'react-bootstrap';
import Image from 'react-bootstrap/Image';
import {
  PencilSquare,
  PersonCircle,
} from 'react-bootstrap-icons';

type ProfileRole = 'USER' | 'INSTRUCTOR' | 'ADMIN';

interface ProfileCardProps {
  email: string;
  name: string | null;
  role: ProfileRole;
  profileImageUrl: string | null;
  major: string | null;
}

const ProfileCard = ({
  email,
  name,
  role,
  profileImageUrl,
  major,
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
          <div className="d-flex align-items-center gap-3 flex-grow-1">
            <div className="profile-card-avatar">
              {profileImageUrl ? (
                <Image
                  src={profileImageUrl}
                  alt={`${name || 'User'}'s profile picture`}
                />
              ) : (
                <PersonCircle size={72} aria-hidden="true" />
              )}
            </div>

            <div className="flex-grow-1">
              <span className="badge profile-student-badge px-3 py-2 mb-2">
                {roleLabel}
              </span>

              <h2 className="h3 fw-bold mb-1">
                {name || 'Name not set'}
              </h2>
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

        <div className="profile-card-details row g-3 mt-4">
          <div className="col-12 col-md-6">
            <div className="profile-card-detail h-100">
              <div className="profile-card-detail-label">Email</div>
              <a className="profile-card-email" href={`mailto:${email}`}>
                {email}
              </a>
            </div>
          </div>
          <div className="col-12 col-md-6">
            <div className="profile-card-detail h-100">
              <div className="profile-card-detail-label">Major</div>
              <div className="profile-card-detail-value">{major || 'Not specified'}</div>
            </div>
          </div>
        </div>
      </Card.Body>
    </Card>
  );
};

export default ProfileCard;
