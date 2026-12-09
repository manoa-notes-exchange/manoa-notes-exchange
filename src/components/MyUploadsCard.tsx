import { Table } from 'react-bootstrap';
import RatingStars from '@/components/RatingStars';

export interface ProfileUpload {
  id: number;
  title: string;
  link: string;
  courseCode: string;
  semester: string;
  rating: number | null;
}

interface MyUploadsCardProps {
  uploads: ProfileUpload[];
}

const MyUploadsCard = ({
  uploads,
}: MyUploadsCardProps) => (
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
              </tr>
            ))}
          </tbody>
        </Table>
      )}
    </div>
  </section>
);

export default MyUploadsCard;
