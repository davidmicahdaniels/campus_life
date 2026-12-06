import { GENDER_PREF } from '../../constants/enums';
export const roommateFields = [
  { name: 'title', label: 'Headline', required: true, min: 5, max: 140, placeholder: 'e.g. Quiet 300L student looking for a roommate', mockOnly: true },
  { name: 'preferred_location', label: 'Preferred location', required: true, max: 160, half: true },
  { name: 'budget', label: 'Budget per year (₦)', type: 'number', min: 0, required: true, half: true },
  { name: 'move_in_date', label: 'Move-in date', type: 'date', required: true, half: true },
  { name: 'gender_preference', label: 'Roommate gender', type: 'select', options: GENDER_PREF, half: true, default: 'any', placeholder: undefined, mockOnly: true },
  { name: 'preferences', label: 'About you & what you\'re looking for', type: 'textarea', required: true, min: 10, max: 1500, rows: 5, placeholder: 'Habits, schedule, cleanliness, hobbies…' },
];
