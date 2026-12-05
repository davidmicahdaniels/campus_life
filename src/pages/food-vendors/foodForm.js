import { FOOD_CATEGORIES } from '../../constants/enums';
import { CONFIG } from '../../constants/config';
import { BUCKETS } from '../../services/supabase/storage';
export const foodFields = [
  { name: 'image_path', label: 'Cover photo', type: 'image', bucket: BUCKETS.vendors, mockOnly: true },
  { name: 'business_name', label: 'Business name', required: true, min: 2, max: 100, half: true },
  { name: 'category', label: 'Cuisine / category', type: 'select', options: FOOD_CATEGORIES, required: true, half: true, mockOnly: true },
  { name: 'phone', label: 'Phone / WhatsApp', type: 'tel', half: true, mockOnly: true },
  { name: 'price_range', label: 'Price range', type: 'select', half: true, options: ['₦', '₦–₦₦', '₦₦', '₦₦–₦₦₦', '₦₦₦'].map((v) => ({ value: v, label: v })), default: '₦–₦₦', placeholder: undefined, mockOnly: true },
  { name: 'location', label: 'Where to find you', required: true, max: 160, placeholder: 'Student Union Building, Stall 4' },
  { name: 'description', label: 'About your food', type: 'textarea', required: true, min: 10, max: 1500, rows: 4 },
  CONFIG.useMockApi
    ? { name: 'opening_hours', label: 'Opening hours', type: 'hours' }
    : { name: 'opening_hours', label: 'Opening hours', max: 300, placeholder: 'Mon–Fri 8am–6pm, Sat 10am–4pm' },
  { name: 'latitude', lngName: 'longitude', label: 'Pin on map', type: 'location' },
];
