'use client';

import { Tab, Tabs } from 'react-bootstrap';
import MyRatingsCard from '@/components/MyRatingsCard';
import MyUploadsCard from '@/components/MyUploadsCard';
import SavedMaterialsCard from '@/components/SavedMaterialsCard';

const ProfileDashboard = () => (
    <div className="profile-dashboard w-100 mx-auto">
        <Tabs
            id="profile-dashboard-tabs"
            defaultActiveKey="uploads"
            className="profile-dashboard-tabs"
        >
            <Tab eventKey="uploads" title="Uploads">
                <MyUploadsCard />
            </Tab>
            <Tab eventKey="saved" title="Saved">
                <SavedMaterialsCard />
            </Tab>
            <Tab eventKey="ratings" title="Ratings">
                <MyRatingsCard />
            </Tab>
        </Tabs>
    </div>
);

export default ProfileDashboard;