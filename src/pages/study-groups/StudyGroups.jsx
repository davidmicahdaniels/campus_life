import { GraduationCap } from 'lucide-react';
import CrudPage from '../../features/CrudPage';
import { GroupCard } from '../../features/cards';
import { studyGroupsApi } from '../../services/api';
import { groupFields } from './groupForm';
import { STUDY_STATUS } from '../../constants/enums';

export default function StudyGroups() {
  return (
    <CrudPage title="Study groups" subtitle="Learn together - join a group or start your own." icon={GraduationCap} api={studyGroupsApi} card={GroupCard} gridClass="grid gap-x-10 md:grid-cols-2" fields={groupFields}
      createLabel="Create a group" createdMsg="Study group created!" mineLabel="My groups" searchPlaceholder="Search by course or topic…" toInitial={() => ({ status: 'open', max_members: 12 })}
      emptyMine={{ title: 'You haven\'t joined any groups', message: 'Browse groups or create one for your course.' }}
      filters={[{ name: 'status', label: 'Status', options: STUDY_STATUS }]} />
  );
}
