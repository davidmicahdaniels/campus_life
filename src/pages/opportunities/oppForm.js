import { OPPORTUNITY_TYPES } from '../../constants/enums';
export const oppFields = [
  { name: 'title', label: 'Title', required: true, min: 3, max: 140 },
  { name: 'opportunity_type', label: 'Type', type: 'select', options: OPPORTUNITY_TYPES, required: true, half: true },
  { name: 'organization', label: 'Organization', max: 120, half: true, mockOnly: true },
  { name: 'location', label: 'Location', max: 120, half: true, placeholder: 'Remote / Lagos', mockOnly: true },
  { name: 'deadline', label: 'Application deadline', type: 'date', half: true, hint: 'Leave empty if rolling.' },
  { name: 'application_url', label: 'Application link', type: 'url', required: true, placeholder: 'https://…' },
  { name: 'description', label: 'Description & eligibility', type: 'textarea', required: true, min: 10, max: 4000, rows: 6 },
];
