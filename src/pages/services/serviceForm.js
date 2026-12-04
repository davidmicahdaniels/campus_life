import { SERVICE_CATEGORIES } from '../../constants/enums';
export const serviceFields = [
  { name: 'title', label: 'Service title', required: true, min: 3, max: 120, placeholder: 'e.g. Calculus tutoring for 100L' },
  { name: 'category', label: 'Category', type: 'select', options: SERVICE_CATEGORIES, required: true, half: true },
  { name: 'price', label: 'Starting price (₦)', type: 'number', min: 0, half: true, hint: 'Leave empty if negotiable.' },
  { name: 'description', label: 'What do you offer?', type: 'textarea', required: true, min: 10, max: 3000, rows: 5, placeholder: 'Describe your service, experience, turnaround time…' },
];
