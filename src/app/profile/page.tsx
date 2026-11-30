

import { Row } from 'react-bootstrap'
import ProfileCard from "@/components/ProfileCard"
import ProfileDashboard from "@/components/ProfileDashboard"

/** A profile page is created for each user where they can modify their information. **/
const ProfilePage = () => (
    <main>
        <Row className="m-4">
            <ProfileCard/>
        </Row>
        <Row className="m-4">
            <ProfileDashboard />
        </Row>
    </main>
)

export default ProfilePage;
