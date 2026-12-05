import { BUCKETS } from '../../services/supabase/storage';
export const orgFields = [
  { name: 'logo_path', label: 'Logo', type: 'image', bucket: BUCKETS.organizations },
  { name: 'name', label: 'Name', required: true, min: 3, max: 100, half: true },
  { name: 'category', label: 'Category', max: 60, half: true, placeholder: 'Technology, Arts, Sports…', mockOnly: true },
  { name: 'description', label: 'About', type: 'textarea', required: true, min: 10, max: 2000, rows: 5 },
];
