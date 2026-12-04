import { Handshake } from 'lucide-react';
import CrudPage from '../../features/CrudPage';
import { OrgCard } from '../../features/cards';
import { organizationsApi } from '../../services/api';
import { orgFields } from './orgForm';
import { policy } from '../../constants/policy';

export default function Organizations() {
  return (
    <CrudPage title="Clubs & organizations" subtitle="Find your people — join clubs and societies on campus." icon={Handshake} api={organizationsApi} card={OrgCard} fields={orgFields} gridClass="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
      createLabel="Start an organization" canCreate={policy.canCreateOrganization} createdMsg="Organization created!" mineLabel="My organizations" searchPlaceholder="Search clubs and societies…"
      emptyMine={{ title: 'You haven’t joined any organizations', message: 'Browse clubs and join the ones that fit your interests.' }} />
  );
}
