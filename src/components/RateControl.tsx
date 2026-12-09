'use client';

// #47: one star control for both course ratings and material ratings.
// Shows the average and how many ratings there are, plus five buttons to rate.
// Saving goes through rateCourse / rateMaterial in src/lib/dbActions.ts, which
// check the session on the server. Signed-out visitors are sent to Sign in.

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { rateCourse, rateMaterial } from '@/lib/dbActions';
import RatingStars from '@/components/RatingStars';

type RateControlProps = {
  kind: 'course' | 'material';
  id: number; // the course id or the material id
  average: number;
  count: number;
  yourStars: number | null; // this viewer's rating, or null if they haven't rated
};

const RateControl = ({ kind, id, average, count, yourStars }: RateControlProps) => {
  const router = useRouter();
  const [current, setCurrent] = useState({ average, count, yours: yourStars });
  const [message, setMessage] = useState('');
  const [isPending, startTransition] = useTransition();

  const rate = (stars: number) => {
    setMessage('');
    startTransition(async () => {
      const result = kind === 'course' ? await rateCourse(id, stars) : await rateMaterial(id, stars);
      if (result.ok) {
        setCurrent({ average: result.average, count: result.count, yours: result.stars });
      } else if (result.signIn) {
        router.push('/auth/signin');
      } else {
        setMessage(result.message);
      }
    });
  };

  const label = kind === 'course' ? 'this course' : 'this material';

  return (
    <div className="rate-control" data-testid={`rate-${kind}`}>
      <div className="d-flex align-items-center flex-wrap gap-2">
        {current.count > 0 ? (
          <>
            <RatingStars rating={current.average} />
            <span className="text-secondary small">
              {current.average.toFixed(1)}
              {' · '}
              {current.count}
              {current.count === 1 ? ' rating' : ' ratings'}
            </span>
          </>
        ) : (
          <span className="text-secondary small">No ratings yet</span>
        )}
      </div>

      <div className="d-flex align-items-center flex-wrap gap-1 mt-1" role="group" aria-label={`Rate ${label}`}>
        <span className="small me-1">{current.yours ? 'Your rating:' : 'Rate:'}</span>
        {[1, 2, 3, 4, 5].map((stars) => (
          <button
            key={stars}
            type="button"
            className="btn btn-link p-0 rate-star"
            onClick={() => rate(stars)}
            disabled={isPending}
            aria-label={`Rate ${label} ${stars} out of 5`}
            aria-pressed={current.yours === stars}
          >
            {current.yours !== null && stars <= current.yours ? '★' : '☆'}
          </button>
        ))}
      </div>

      {message && <div className="text-danger small mt-1" role="status">{message}</div>}
    </div>
  );
};

export default RateControl;
