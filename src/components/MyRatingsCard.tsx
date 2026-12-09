import Link from 'next/link';
import { Badge } from 'react-bootstrap';
import RatingStars from '@/components/RatingStars';

export interface ProfileRating {
  id: string;
  kind: 'Course' | 'Material';
  title: string;
  details: string;
  rating: number;
  href: string;
}

interface MyRatingsCardProps {
  ratings: ProfileRating[];
}

const MyRatingsCard = ({
  ratings,
}: MyRatingsCardProps) => (
  <section aria-labelledby="profile-ratings-heading">
    <h2
      id="profile-ratings-heading"
      className="visually-hidden"
    >
      My ratings
    </h2>

    {ratings.length === 0 ? (
      <p className="text-muted p-4 mb-0">
        You have not rated any courses or materials yet.
      </p>
    ) : (
      <ul className="profile-rating-list list-unstyled mb-0">
        {ratings.map((item) => (
          <li
            className="profile-rating-row"
            key={item.id}
          >
            <div>
              <div className="d-flex align-items-center gap-2 mb-1">
                <Link
                  href={item.href}
                  className="profile-rating-course text-success"
                >
                  {item.title}
                </Link>

                <Badge bg="secondary">
                  {item.kind}
                </Badge>
              </div>

              <p className="profile-rating-instructor mb-0">
                {item.details}
              </p>
            </div>

            <div className="profile-rating-score">
              <RatingStars rating={item.rating} />

              <span className="profile-rating-value">
                {item.rating} / 5
              </span>
            </div>
          </li>
        ))}
      </ul>
    )}
  </section>
);

export default MyRatingsCard;
