import { STUDY_STATUS } from '../../constants/enums';
export const groupFields = [
  { name: 'name', label: 'Group name', required: true, min: 3, max: 100, placeholder: 'e.g. CSC 301 Algorithms Crew' },
  { name: 'subject', label: 'Subject / course', required: true, max: 100, half: true },
  { name: 'max_members', label: 'Max members', type: 'number', min: 2, max: 200, step: 1, default: 12, half: true, mockOnly: true },
  { name: 'schedule', label: 'Meeting schedule', max: 120, half: true, placeholder: 'Tue & Thu · 5pm', mockOnly: true },
  { name: 'meeting_place', label: 'Where you meet', max: 120, half: true, placeholder: 'Library, Room 3', mockOnly: true },
  { name: 'status', label: 'Membership', type: 'select', options: STUDY_STATUS, half: true, default: 'open', placeholder: undefined, hint: 'Close the group to stop new members from joining.' },
  { name: 'description', label: 'What will you study?', type: 'textarea', required: true, min: 10, max: 1500, rows: 4 },
];
