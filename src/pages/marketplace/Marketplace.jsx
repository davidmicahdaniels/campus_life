import { ShoppingBag } from 'lucide-react';
import CrudPage from '../../features/CrudPage';
import { ListingCard } from '../../features/cards';
import { marketplaceApi } from '../../services/api';
import { listingFields } from './listingForm';
import { MARKETPLACE_CATEGORIES, LISTING_TYPES, CONDITIONS } from '../../constants/enums';
import { policy } from '../../constants/policy';

export default function Marketplace() {
  return (
    <CrudPage title="Marketplace" subtitle="Buy, sell, rent and exchange with students on campus." icon={ShoppingBag} api={marketplaceApi} card={ListingCard} fields={listingFields}
      createLabel="Sell or rent an item" canCreate={policy.canCreateListing} gridClass="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-4" limit={12} searchPlaceholder="Search laptops, books, furniture…"
      toInitial={() => ({ listing_type: 'sale' })} createdMsg="Listing published! 🎉"
      emptyMine={{ title: 'No listings yet', message: 'Got something to sell, rent or swap? List it in under a minute.' }}
      filters={[{ name: 'category', label: 'Category', options: MARKETPLACE_CATEGORIES }, { name: 'listing_type', label: 'Type', options: LISTING_TYPES }, { name: 'condition', label: 'Condition', options: CONDITIONS }, { name: 'min_price', label: 'Min price', type: 'number' }, { name: 'max_price', label: 'Max price', type: 'number' }]}
      sortOptions={[{ value: 'newest', label: 'Newest' }, { value: 'price_asc', label: 'Price: low to high' }, { value: 'price_desc', label: 'Price: high to low' }]} />
  );
}
