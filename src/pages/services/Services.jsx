import { Wrench } from 'lucide-react';
import CrudPage from '../../features/CrudPage';
import { ServiceCard } from '../../features/cards';
import { servicesApi } from '../../services/api';
import { serviceFields } from './serviceForm';
import { SERVICE_CATEGORIES } from '../../constants/enums';
import { policy } from '../../constants/policy';

export default function Services() {
  return (
    <CrudPage title="Student services" subtitle="Hire talented students for tutoring, design, repairs and more." icon={Wrench} api={servicesApi} card={ServiceCard} gridClass="grid gap-x-10 md:grid-cols-2" fields={serviceFields}
      createLabel="Offer a service" canCreate={policy.canCreateService} createdMsg="Your service is live!" searchPlaceholder="Search tutoring, design, repairs…" mineLabel="My services"
      emptyMine={{ title: 'You\'re not offering any services', message: 'Turn your skills into income - post your first service.' }}
      filters={[{ name: 'category', label: 'Category', options: SERVICE_CATEGORIES }, { name: 'max_price', label: 'Max price', type: 'number' }]}
      sortOptions={[{ value: 'newest', label: 'Newest' }, { value: 'price_asc', label: 'Price: low to high' }, { value: 'price_desc', label: 'Price: high to low' }]} />
  );
}
