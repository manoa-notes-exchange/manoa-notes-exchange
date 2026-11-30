import { BookmarkCheck } from 'react-bootstrap-icons';

const savedMaterials = [
    {
        title: 'Git branching and pull request steps',
        course: 'ICS 314',
        semester: 'Fall 2026',
        type: 'Study guide',
    },
    {
        title: 'Big-O cheat sheet',
        course: 'ICS 311',
        semester: 'Fall 2026',
        type: 'Reference sheet',
    },
    {
        title: 'Lecture notes: SQL joins',
        course: 'ICS 321',
        semester: 'Fall 2026',
        type: 'Lecture notes',
    },
];

const SavedMaterialsCard = () => (
    <section aria-label="Saved course materials">
        <ul className="profile-rating-list profile-saved-list list-unstyled mb-0">
            {savedMaterials.map((material) => (
                <li className="profile-rating-row profile-saved-row" key={material.title}>
                    <div className="profile-saved-info">
                        <span className="profile-saved-icon" aria-hidden="true">
                            <BookmarkCheck />
                        </span>
                        <div className="profile-saved-copy">
                            <h2 className="profile-rating-course mb-1">
                                {material.title}
                            </h2>
                            <p className="profile-rating-instructor mb-0">
                                {material.course} <span aria-hidden="true">·</span> {material.semester}
                            </p>
                        </div>
                    </div>
                    <span className="profile-saved-type">
                        {material.type}
                    </span>
                </li>
            ))}
        </ul>
    </section>
);

export default SavedMaterialsCard;
