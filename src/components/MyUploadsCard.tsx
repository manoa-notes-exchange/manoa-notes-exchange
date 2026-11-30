import { Button, Table } from 'react-bootstrap';
import RatingStars from '@/components/RatingStars';

const uploads = [
    { title: 'Final exam study guide', course: 'ICS 314', semester: 'Fall 2026', rating: 4.5 },
    { title: 'Big-O cheat sheet', course: 'ICS 311', semester: 'Fall 2026', rating: 4 },
];

const MyUploadsCard = () => (
    <section aria-labelledby="profile-uploads-heading">
        <div className="profile-uploads-table-wrap">
            <Table hover responsive className="profile-uploads-table align-middle mb-0">
                <thead>
                    <tr>
                        <th scope="col">Title</th>
                        <th scope="col">Course</th>
                        <th scope="col">Semester</th>
                        <th scope="col">Rating</th>
                        <th scope="col">Actions</th>
                    </tr>
                </thead>
                <tbody>
                    {uploads.map((upload) => (
                        <tr key={upload.title}>
                            <th scope="row" className="profile-upload-title">
                                {upload.title}
                            </th>
                            <td>{upload.course}</td>
                            <td>{upload.semester}</td>
                            <td>
                                <RatingStars rating={upload.rating} />
                            </td>
                            <td>
                                <div className="d-flex gap-2">
                                    <Button type="button" variant="outline-success" size="sm">
                                        Edit
                                    </Button>
                                    <Button type="button" variant="outline-danger" size="sm">
                                        Delete
                                    </Button>
                                </div>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </Table>
        </div>
    </section>
);

export default MyUploadsCard;
