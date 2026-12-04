import { Store } from 'lucide-react';
import { PageHeader } from '../../components/common/Feedback';
import ResourceList, { FilterBar } from '../../components/common/ResourceList';
import Button from '../../components/common/Button';
import { BusinessCard } from '../../features/cards';
import { vendorsApi } from '../../services/api';
import { useListParams } from '../../hooks/useListParams';
import { useDocumentTitle } from '../../hooks/useApi';
import { useAuth } from '../../context/AuthContext';
import { VENDOR_CATEGORIES } from '../../constants/enums';

export default function Businesses() {
  useDocumentTitle('Campus businesses'); const { hasRole } = useAuth();
  const [params, setParams] = useListParams({});
  return (
    <>
      <PageHeader title="Campus businesses" subtitle="Shops and services run by students and local vendors." actions={<Button to="/vendor-portal" variant="secondary" icon={Store}>{hasRole('vendor') ? 'Vendor portal' : 'List my business'}</Button>} />
      <FilterBar params={params} setParams={setParams} searchPlaceholder="Search businesses…" filters={[{ name: 'category', label: 'Category', options: VENDOR_CATEGORIES }, { name: 'verified', label: 'Verification', options: [{ value: 'true', label: 'Verified only' }], placeholder: 'Any' }]} />
      <ResourceList fetcher={vendorsApi.list} params={params} setParams={setParams} gridClass="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" renderItem={(v) => <BusinessCard key={v.id} item={v} />} empty={{ icon: Store, title: 'No businesses listed yet', message: 'Vendors can create a profile from the vendor portal.' }} />
    </>
  );
}
