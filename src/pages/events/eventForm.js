import { EVENT_CATEGORIES } from '../../constants/enums';
import { BUCKETS } from '../../services/supabase/storage';

export const eventFields = [
  { name: 'title', label: 'Event title', required: true, min: 3, max: 140 },
  { name: 'category', label: 'Category', type: 'select', options: EVENT_CATEGORIES, half: true, mockOnly: true },
  { name: 'venue', label: 'Venue', required: true, max: 160, half: true },
  { name: 'start_date', label: 'Starts', type: 'datetime', required: true, half: true },
  { name: 'end_date', label: 'Ends', type: 'datetime', required: true, half: true, validate: (v, all) => (all.start_date && v && new Date(v) <= new Date(all.start_date) ? 'End date must be after the start date' : '') },
  { name: 'capacity', label: 'Capacity', type: 'number', min: 1, half: true, hint: 'Leave empty for unlimited spots.' },
  { name: 'status', label: 'Visibility', type: 'select', half: true, options: [{ value: 'published', label: 'Published (open for registration)' }, { value: 'draft', label: 'Draft (only you can see it)' }, { value: 'cancelled', label: 'Cancelled' }], default: 'published' },
  { name: 'description', label: 'Description', type: 'textarea', required: true, min: 10, max: 4000, rows: 5 },
  { name: 'image_path', label: 'Cover image', type: 'image', bucket: BUCKETS.events, mockOnly: true },
];
