import { Col, Container, Row } from 'react-bootstrap';

/** Privacy policy page explaining what user data is stored and why. */
const PrivacyPage = () => (
  <main>
    <Container>
      <Row className="justify-content-center">
        <Col md={8}>
          <div className="card shadow-sm">
            <div className="card-body p-4">
              <h1 className="mb-3">Privacy Policy</h1>
              <p className="text-muted">
                Manoa Notes Exchange is committed to keeping your data minimal and
                transparent. Here is everything we store and why:
              </p>

              <ul className="mt-3">
                <li className="mb-3">
                  <strong>Email Address:</strong> Used to create your account,
                  identify your profile, and let you sign in.
                </li>
                <li className="mb-3">
                  <strong>Hashed Password:</strong> Used to authenticate your
                  account securely. Your password is always hashed and never
                  stored in plain text.
                </li>
                <li className="mb-3">
                  <strong>Shared Links:</strong> The title, type, description and
                  link of each material you share, so other students can find it.
                  We store links only, never the files themselves.
                </li>
                <li className="mb-3">
                  <strong>Saved Courses and Bookmarks:</strong> The courses you save
                  and the materials you bookmark, so My Home can show them to you.
                </li>
                <li className="mb-3">
                  <strong>Profile Details:</strong> The name, major and profile picture
                  link you add on Edit Profile, shown on your Profile page.
                </li>
                <li className="mb-3">
                  <strong>Ratings:</strong> The star ratings you give courses and
                  materials, saved with your account so each person counts once and
                  your Profile can list them.
                </li>
                <li className="mb-3">
                  <strong>Reports:</strong> If you report a material, the reason and
                  your account are saved so an admin can review it.
                </li>
                <li className="mb-3">
                  <strong>Instructor Requests:</strong> If you check &quot;I teach at UH&quot;
                  when you sign up, that request is saved for an admin to review.
                </li>
                <li className="mb-3">
                  <strong>Instructor Notes:</strong> If an instructor marks a
                  material as outdated, their note and account are saved with it.
                </li>
              </ul>

              <p className="mt-4 mb-0">
                A sign-in cookie keeps you signed in between pages.
                {' '}
                <strong>Nothing else is collected or stored.</strong> We do not
                track you across other sites, sell your information, or store any
                additional personal data.
              </p>
            </div>
          </div>
        </Col>
      </Row>
    </Container>
  </main>
);

export default PrivacyPage;
