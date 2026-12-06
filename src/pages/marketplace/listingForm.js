import { MARKETPLACE_CATEGORIES, LISTING_TYPES, CONDITIONS } from '../../constants/enums';
import { BUCKETS } from '../../services/supabase/storage';

export const listingFields = [
  { name: 'title', label: 'Title', required: true, min: 3, max: 120, placeholder: 'e.g. HP EliteBook Laptop' },
  { name: 'listing_type', label: 'Listing type', type: 'select', options: LISTING_TYPES, required: true, half: true, default: 'sale' },
  { name: 'category', label: 'Category', type: 'select', options: MARKETPLACE_CATEGORIES, required: true, half: true },
  { name: 'condition', label: 'Condition', type: 'select', options: CONDITIONS, required: true, half: true },
  { name: 'price', label: 'Price (₦)', type: 'number', min: 0, half: true, hidden: (v) => v.listing_type === 'exchange', required: (v) => v.listing_type !== 'exchange', hint: 'For rentals, enter the price per day.' },
  { name: 'description', label: 'Description', type: 'textarea', required: true, min: 10, max: 3000, rows: 5, placeholder: 'Describe the item, its condition, what\'s included…' },
  { name: 'images', label: 'Photos', type: 'images', bucket: BUCKETS.marketplace, maxImages: 6, hint: 'Up to 6 photos. The first one is the cover.' },
];
