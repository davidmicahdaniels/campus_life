import { Newspaper } from 'lucide-react';
import CrudPage from '../../features/CrudPage';
import { NewsCard } from '../../features/cards';
import { announcementsApi } from '../../services/api';
import { newsFields } from './newsForm';
import { policy } from '../../constants/policy';

export default function Announcements() {
  return (
    <CrudPage title="Campus news" subtitle="Stories and notices from students and the administration." icon={Newspaper} api={announcementsApi} card={NewsCard} fields={newsFields}
      gridClass="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" createLabel="Post news" canCreate={policy.canPostNews} createdMsg="Submitted. It goes live once an admin approves it." mineLabel="My news"
      emptyMine={{ title: 'You have not posted any news', message: 'Share something happening on campus with a headline and a picture. An admin checks it before it goes live.' }} />
  );
}
