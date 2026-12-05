import { VENDOR_CATEGORIES } from '../../constants/enums';
import { BUCKETS } from '../../services/supabase/storage';
export const bizFields = [
  { name: 'logo_path', label: 'Logo', type: 'image', bucket: BUCKETS.vendors, mockOnly: true },
  { name: 'business_name', label: 'Business name', required: true, min: 2, max: 100, half: true },
  { name: 'category', label: 'Category', type: 'select', options: VENDOR_CATEGORIES, required: true, half: true },
  { name: 'location', label: 'Location on campus', required: true, max: 160 },
  { name: 'phone', label: 'Phone / WhatsApp', type: 'tel', half: true },
  { name: 'email', label: 'Business email', type: 'email', half: true, max: 120 },
  { name: 'website', label: 'Website', type: 'url', max: 200 },
  { name: 'description', label: 'What does your business offer?', type: 'textarea', required: true, min: 10, max: 1500, rows: 4 },
];
