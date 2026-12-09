'use client';

import { Tab, Tabs } from 'react-bootstrap';
import MyRatingsCard, {
  type ProfileRating,
} from '@/components/MyRatingsCard';
import MyUploadsCard, {
  type ProfileUpload,
} from '@/components/MyUploadsCard';

interface ProfileDashboardProps {
  uploads: ProfileUpload[];
  ratings: ProfileRating[];
}

const ProfileDashboard = ({
  uploads,
  ratings,
}: ProfileDashboardProps) => (
  <div className="profile-dashboard w-100 mx-auto">
    <Tabs
      id="profile-dashboard-tabs"
      defaultActiveKey="uploads"
      className="profile-dashboard-tabs"
    >
      <Tab eventKey="uploads" title="Uploads">
        <MyUploadsCard uploads={uploads} />
      </Tab>

      <Tab eventKey="ratings" title="Ratings">
        <MyRatingsCard ratings={ratings} />
      </Tab>
    </Tabs>
  </div>
);

export default ProfileDashboard;
