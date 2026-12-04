import { Building2 } from 'lucide-react';
import CrudPage from '../../features/CrudPage';
import { AccommodationCard } from '../../features/cards';
import { accommodationApi } from '../../services/api';
import { accFields } from './accForm';
import { ROOM_TYPES } from '../../constants/enums';
import { policy } from '../../constants/policy';
import { money } from '../../utils/format';

export default function Accommodation() {
  return (
    <CrudPage title="Accommodation" subtitle="Hostels, self-contains and apartments near campus." icon={Building2} api={accommodationApi} card={AccommodationCard} fields={accFields}
      createLabel="List accommodation" canCreate={policy.canCreateAccommodation} createdMsg="Accommodation listed!" nearMe searchPlaceholder="Search by name or area…" mineLabel="My listings"
      toInitial={() => ({ available_rooms: 1 })}
      mapMarker={(a) => (a.latitude != null ? { id: a.id, position: [a.latitude, a.longitude], title: a.title, subtitle: money(a.rent) + ' / year' } : null)}
      filters={[{ name: 'room_type', label: 'Room type', options: ROOM_TYPES }, { name: 'min_rent', label: 'Min rent', type: 'number' }, { name: 'max_rent', label: 'Max rent', type: 'number' }, { name: 'available', label: 'Availability', options: [{ value: 'true', label: 'Available only' }], placeholder: 'Any availability' }]}
      sortOptions={[{ value: 'newest', label: 'Newest' }, { value: 'rent_asc', label: 'Rent: low to high' }, { value: 'rent_desc', label: 'Rent: high to low' }, { value: 'distance', label: 'Nearest' }]} />
  );
}
