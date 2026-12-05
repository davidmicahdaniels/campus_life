import { CONFIG } from '../../constants/config';
import { UtensilsCrossed } from 'lucide-react';
import CrudPage from '../../features/CrudPage';
import { FoodVendorCard } from '../../features/cards';
import { foodVendorsApi } from '../../services/api';
import { foodFields } from './foodForm';
import { FOOD_CATEGORIES } from '../../constants/enums';
import { policy } from '../../constants/policy';

export default function FoodVendors() {
  return (
    <CrudPage title="Food & vendors" subtitle="Discover where to eat around campus." icon={UtensilsCrossed} api={foodVendorsApi} card={FoodVendorCard} fields={foodFields} nearMe
      mapMarker={(v) => (v.latitude != null ? { id: v.id, position: [v.latitude, v.longitude], title: v.business_name, subtitle: v.is_open_now ? 'Open now' : 'Closed' } : null)}
      mineFetcher={(q, user) => foodVendorsApi.list({ ...q, owner_id: user.id })} mineLabel="My food business"
      createLabel="Add my food business" canCreate={policy.canCreateFoodVendor} createdMsg="Your food business is live!" searchPlaceholder="Search jollof, suya, smoothies…"
      toInitial={() => ({ price_range: '₦–₦₦', opening_hours: CONFIG.useMockApi ? {} : '' })}
      emptyMine={{ title: 'No food business yet', message: 'Vendors can list their stall so hungry students can find them.' }}
      filters={[{ name: 'category', label: 'Cuisine', options: FOOD_CATEGORIES }, { name: 'open_now', label: 'Availability', options: [{ value: 'true', label: 'Open now' }], placeholder: 'Any time' }]} />
  );
}
