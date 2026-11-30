import RatingStars from '@/components/RatingStars';

const ratings = [
    { course: 'ICS 314', instructor: 'Instructor A', rating: 5 },
    { course: 'ICS 311', instructor: 'Instructor C', rating: 4 },
];

const MyRatingsCard = () => (
    <section aria-labelledby="profile-ratings-heading">
        <ul className="profile-rating-list list-unstyled mb-0">
            {ratings.map((item) => (
                <li className="profile-rating-row" key={item.course}>
                    <div>
                        <h3 className="profile-rating-course mb-1">{item.course}</h3>
                        <p className="profile-rating-instructor mb-0">{item.instructor}</p>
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
    </section>
);

export default MyRatingsCard;
