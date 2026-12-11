'use client';

// #48: admin-only Remove button on each material. It asks once, then hides the
// material (Material.hidden) instead of deleting it. The server action
// (removeMaterial) checks the admin role again, so the button alone grants nothing.

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from 'react-bootstrap';
import { Trash } from 'react-bootstrap-icons';
import { removeMaterial } from '@/lib/dbActions';

type RemoveMaterialButtonProps = {
  materialId: number;
};

const RemoveMaterialButton = ({ materialId }: RemoveMaterialButtonProps) => {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [message, setMessage] = useState('');

  const remove = async () => {
    setRemoving(true);
    setMessage('');
    try {
      const result = await removeMaterial(materialId);
      if (result.ok) {
        router.refresh();
      } else {
        setMessage(result.message);
        setRemoving(false);
      }
    } catch {
      setMessage('Something went wrong while removing the material.');
      setRemoving(false);
    }
  };

  if (!confirming) {
    return (
      <Button size="sm" variant="outline-danger" onClick={() => setConfirming(true)}>
        <Trash className="me-1" aria-hidden="true" />
        Remove
      </Button>
    );
  }

  return (
    <span className="d-inline-flex align-items-center flex-wrap gap-2" data-testid="remove-confirm">
      <span className="small">Hide this material from everyone?</span>
      <Button size="sm" variant="danger" onClick={remove} disabled={removing}>
        {removing ? 'Removing...' : 'Yes, remove'}
      </Button>
      <Button size="sm" variant="outline-secondary" onClick={() => setConfirming(false)} disabled={removing}>
        Cancel
      </Button>
      {message && <span className="text-danger small">{message}</span>}
    </span>
  );
};

export default RemoveMaterialButton;
