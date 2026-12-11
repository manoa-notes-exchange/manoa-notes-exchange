'use client';

// #56: admin list of instructors on the Courses and semesters tab. Rename fixes
// a typo everywhere the name shows. Delete only appears for a name that teaches
// no semesters and isn't connected to an account. The server checks both again.

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Alert, Button, Form, Table } from 'react-bootstrap';
import { deleteInstructor, renameInstructor } from '@/lib/dbActions';

type InstructorRow = {
  id: number;
  name: string;
  userId: number | null;
  offeringCount: number;
};

type InstructorListEditorProps = {
  instructors: InstructorRow[];
};

const InstructorListEditor = ({ instructors }: InstructorListEditorProps) => {
  const router = useRouter();
  const [editingId, setEditingId] = useState<number | null>(null);
  const [draft, setDraft] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ variant: 'success' | 'danger'; message: string } | null>(null);

  const save = async (instructor: InstructorRow) => {
    setBusy(true);
    setFeedback(null);
    try {
      const result = await renameInstructor(instructor.id, draft);
      if (result.ok) {
        setFeedback({ variant: 'success', message: `Renamed ${instructor.name} to ${draft.trim()}.` });
        setEditingId(null);
        router.refresh();
      } else {
        setFeedback({ variant: 'danger', message: result.message });
      }
    } catch {
      setFeedback({ variant: 'danger', message: 'Something went wrong while renaming the instructor.' });
    } finally {
      setBusy(false);
    }
  };

  const remove = async (instructor: InstructorRow) => {
    setBusy(true);
    setFeedback(null);
    try {
      const result = await deleteInstructor(instructor.id);
      if (result.ok) {
        setFeedback({ variant: 'success', message: `Deleted ${instructor.name}.` });
        router.refresh();
      } else {
        setFeedback({ variant: 'danger', message: result.message });
      }
    } catch {
      setFeedback({ variant: 'danger', message: 'Something went wrong while deleting the instructor.' });
    } finally {
      setBusy(false);
      setConfirmDeleteId(null);
    }
  };

  return (
    <section aria-labelledby="admin-instructors-heading" className="mt-4">
      <h2 id="admin-instructors-heading" className="h5 fw-semibold">Instructors</h2>

      {feedback && (
        <Alert variant={feedback.variant} dismissible onClose={() => setFeedback(null)}>
          {feedback.message}
        </Alert>
      )}

      <Table responsive hover size="sm" className="align-middle">
        <thead>
          <tr>
            <th>Name</th>
            <th>Semesters</th>
            <th aria-label="Actions" />
          </tr>
        </thead>
        <tbody>
          {instructors.map((instructor) => (
            <tr key={instructor.id}>
              <td>
                {editingId === instructor.id ? (
                  <Form.Control
                    size="sm"
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    aria-label={`New name for ${instructor.name}`}
                  />
                ) : instructor.name}
              </td>
              <td>{instructor.offeringCount}</td>
              <td className="text-end">
                {editingId === instructor.id && (
                  <span className="d-inline-flex gap-2">
                    <Button size="sm" variant="success" disabled={busy} onClick={() => save(instructor)}>
                      {busy ? 'Saving...' : 'Save'}
                    </Button>
                    <Button size="sm" variant="outline-secondary" disabled={busy} onClick={() => setEditingId(null)}>
                      Cancel
                    </Button>
                  </span>
                )}
                {editingId !== instructor.id && confirmDeleteId === instructor.id && (
                  <span className="d-inline-flex align-items-center gap-2">
                    <span className="small">Delete {instructor.name}?</span>
                    <Button size="sm" variant="danger" disabled={busy} onClick={() => remove(instructor)}>
                      {busy ? 'Deleting...' : 'Yes, delete'}
                    </Button>
                    <Button size="sm" variant="outline-secondary" disabled={busy} onClick={() => setConfirmDeleteId(null)}>
                      Cancel
                    </Button>
                  </span>
                )}
                {editingId !== instructor.id && confirmDeleteId !== instructor.id && (
                  <span className="d-inline-flex gap-2">
                    <Button
                      size="sm"
                      variant="outline-secondary"
                      aria-label={`Rename ${instructor.name}`}
                      onClick={() => {
                        setEditingId(instructor.id);
                        setDraft(instructor.name);
                        setConfirmDeleteId(null);
                      }}
                    >
                      Rename
                    </Button>
                    {instructor.offeringCount === 0 && instructor.userId === null && (
                      <Button
                        size="sm"
                        variant="outline-danger"
                        aria-label={`Delete ${instructor.name}`}
                        onClick={() => setConfirmDeleteId(instructor.id)}
                      >
                        Delete
                      </Button>
                    )}
                  </span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </Table>
    </section>
  );
};

export default InstructorListEditor;
