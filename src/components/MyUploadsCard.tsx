'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Alert, Button, Form, Modal, Table } from 'react-bootstrap';
import RatingStars from '@/components/RatingStars';
import { editMaterial } from '@/lib/dbActions';

export interface ProfileUpload {
  id: number;
  title: string;
  type: string;
  link: string;
  description: string;
  courseCode: string;
  semester: string;
  rating: number | null;
}

interface MyUploadsCardProps {
  uploads: ProfileUpload[];
}

const MATERIAL_TYPES = ['Notes', 'Study guide', 'Practice problems', 'Cheat sheet'] as const;

const MyUploadsCard = ({
  uploads,
}: MyUploadsCardProps) => {
  const router = useRouter();
  const [editing, setEditing] = useState<ProfileUpload | null>(null);
  const [title, setTitle] = useState('');
  const [type, setType] = useState<string>('Notes');
  const [link, setLink] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const openEditModal = (upload: ProfileUpload) => {
    setEditing(upload);
    setTitle(upload.title);
    setType(
      MATERIAL_TYPES.includes(upload.type as (typeof MATERIAL_TYPES)[number])
        ? upload.type
        : 'Notes',
    );
    setLink(upload.link);
    setDescription(upload.description || '');
    setError(null);
  };

  const closeEditModal = () => {
    if (saving) return;
    setEditing(null);
    setError(null);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    setError(null);

    const result = await editMaterial(editing.id, {
      title,
      type,
      link,
      description,
    });

    setSaving(false);
    if (!result.ok) {
      setError(result.message);
      return;
    }

    setEditing(null);
    router.refresh();
  };

  return (
    <section aria-labelledby="profile-uploads-heading">
      <h2
        id="profile-uploads-heading"
        className="visually-hidden"
      >
        My uploads
      </h2>

      <div className="profile-uploads-table-wrap">
        {uploads.length === 0 ? (
          <p className="text-muted p-4 mb-0">
            You have not uploaded any materials yet.
          </p>
        ) : (
          <Table
            hover
            responsive
            className="profile-uploads-table align-middle mb-0"
          >
            <thead>
              <tr>
                <th scope="col">Title</th>
                <th scope="col">Course</th>
                <th scope="col">Semester</th>
                <th scope="col">Rating</th>
                <th scope="col" className="text-end">Actions</th>
              </tr>
            </thead>

            <tbody>
              {uploads.map((upload) => (
                <tr key={upload.id}>
                  <th
                    scope="row"
                    className="profile-upload-title"
                  >
                    <a
                      href={upload.link}
                      target="_blank"
                      rel="noreferrer"
                      className="text-success"
                    >
                      {upload.title}
                    </a>
                  </th>

                  <td>{upload.courseCode}</td>

                  <td>{upload.semester}</td>

                  <td>
                    {upload.rating === null ? (
                      <span className="text-muted">
                        Not rated
                      </span>
                    ) : (
                      <RatingStars rating={upload.rating} />
                    )}
                  </td>

                  <td className="text-end">
                    <Button
                      variant="outline-success"
                      size="sm"
                      onClick={() => openEditModal(upload)}
                    >
                      Edit
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </div>

      <Modal show={editing !== null} onHide={closeEditModal} centered>
        <Form onSubmit={handleSave}>
          <Modal.Header closeButton>
            <Modal.Title>Edit Material</Modal.Title>
          </Modal.Header>
          <Modal.Body>
            {error && <Alert variant="danger">{error}</Alert>}

            <Form.Group className="mb-3" controlId="edit-material-title">
              <Form.Label>Title</Form.Label>
              <Form.Control
                type="text"
                maxLength={100}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
            </Form.Group>

            <Form.Group className="mb-3" controlId="edit-material-type">
              <Form.Label>Type</Form.Label>
              <Form.Select
                value={type}
                onChange={(e) => setType(e.target.value)}
              >
                {MATERIAL_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </Form.Select>
            </Form.Group>

            <Form.Group className="mb-3" controlId="edit-material-link">
              <Form.Label>Link</Form.Label>
              <Form.Control
                type="url"
                value={link}
                onChange={(e) => setLink(e.target.value)}
                required
              />
            </Form.Group>

            <Form.Group className="mb-0" controlId="edit-material-description">
              <Form.Label>Description</Form.Label>
              <Form.Control
                as="textarea"
                rows={3}
                maxLength={500}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </Form.Group>
          </Modal.Body>
          <Modal.Footer>
            <Button variant="secondary" onClick={closeEditModal} disabled={saving}>
              Cancel
            </Button>
            <Button variant="success" type="submit" disabled={saving}>
              {saving ? 'Saving...' : 'Save changes'}
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>
    </section>
  );
};

export default MyUploadsCard;
