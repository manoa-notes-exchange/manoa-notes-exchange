type RatingStarsProps = {
    rating: number;
};

const RatingStars = ({ rating }: RatingStarsProps) => {
    const fullStars = Math.floor(rating);
    const hasHalfStar = rating - fullStars >= 0.5;
    const emptyStars = 5 - fullStars - (hasHalfStar ? 1 : 0);

    return (
        <span
            className="stars"
            role="img"
            aria-label={`Rated ${rating.toFixed(1)} out of 5`}
        >
            {'★'.repeat(fullStars)}
            {hasHalfStar && <span className="halfStar">★</span>}
            <span className="emptyStars">{'☆'.repeat(emptyStars)}</span>
        </span>
    );
};

export default RatingStars;
