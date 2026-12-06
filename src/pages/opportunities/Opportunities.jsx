import { Award } from 'lucide-react';
import CrudPage from '../../features/CrudPage';
import { OpportunityCard } from '../../features/cards';
import { opportunitiesApi } from '../../services/api';
import { oppFields } from './oppForm';
import { OPPORTUNITY_TYPES } from '../../constants/enums';
import { policy } from '../../constants/policy';

export default function Opportunities() {
  return (
    <CrudPage title="Opportunities" subtitle="Scholarships, internships, fellowships and more." icon={Award} api={opportunitiesApi} card={OpportunityCard} fields={oppFields} gridClass="grid gap-4 lg:grid-cols-2"
      createLabel="Post an opportunity" canCreate={policy.canCreateOpportunity} createdMsg="Opportunity published!" searchPlaceholder="Search scholarships, internships…" mineLabel="Posted by me"
      emptyMine={{ title: 'You haven\'t posted any opportunities', message: 'Share a scholarship, internship or job with your campus.' }}
      filters={[{ name: 'opportunity_type', label: 'Type', options: OPPORTUNITY_TYPES }, { name: 'open', label: 'Status', options: [{ value: 'true', label: 'Open now' }, { value: 'false', label: 'Closed' }], placeholder: 'Any status' }]}
      sortOptions={[{ value: 'deadline', label: 'Closing soonest' }, { value: 'newest', label: 'Newest' }]} />
  );
}
