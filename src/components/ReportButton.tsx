'use client';

// #48: lets a signed-in user report a material to the admins, once per material.
// Picking a reason is required. The server action (reportMaterial) checks the
// session, the reason and the one-report rule again, so the page can't skip them.

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button, Form } from 'react-bootstrap';
import { Flag, FlagFill } from 'react-bootstrap-icons';
import { reportMaterial } from '@/lib/dbActions';
import { REPORT_REASONS } from '@/lib/validationSchemas';

type ReportButtonProps = {
  materialId: number;
  materialTitle: string;
  alreadyReported: boolean;
};

const ReportButton = ({ materialId, materialTitle, alreadyReported }: ReportButtonProps) => {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [reported, setReported] = useState(alreadyReported);
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState('');

  const send = async () => {
    setSending(true);
    setMessage('');
    try {
      const result = await reportMaterial(materialId, reason);
      if (result.ok) {
        setReported(true);
        setOpen(false);
      } else if (result.signIn) {
        router.push('/auth/signin');
      } else {
        setMessage(result.message);
      }
    } finally {
      setSending(false);
    }
  };

  if (reported) {
    return (
      <span className="report-button ms-auto text-secondary small" data-testid="reported-note">
        <FlagFill className="me-1" aria-hidden="true" />
        Reported. An admin will review it.
      </span>
    );
  }

  if (!open) {
    return (
      <Button
        className="report-button ms-auto"
        variant="link"
        onClick={() => setOpen(true)}
        aria-label={`Report ${materialTitle}`}
      >
        <Flag className="me-1" aria-hidden="true" />
        Report
      </Button>
    );
  }

  return (
    <div className="w-100 mt-2" data-testid="report-form">
      <Form.Group controlId={`report-reason-${materialId}`}>
        <Form.Label className="small mb-1">Why are you reporting this?</Form.Label>
        <Form.Select
          size="sm"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
        >
          <option value="">Choose a reason</option>
          {REPORT_REASONS.map((r) => (
            <option key={r} value={r}>{r}</option>
          ))}
        </Form.Select>
      </Form.Group>
      {message && <div className="text-danger small mt-1">{message}</div>}
      <div className="d-flex gap-2 mt-2">
        <Button size="sm" variant="danger" onClick={send} disabled={!reason || sending}>
          {sending ? 'Sending...' : 'Send report'}
        </Button>
        <Button size="sm" variant="outline-secondary" onClick={() => setOpen(false)} disabled={sending}>
          Cancel
        </Button>
      </div>
    </div>
  );
};

export default ReportButton;
