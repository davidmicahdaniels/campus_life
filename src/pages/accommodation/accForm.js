import { ROOM_TYPES } from '../../constants/enums';
import { BUCKETS } from '../../services/supabase/storage';
export const accFields = [
  { name: 'title', label: 'Listing title', required: true, min: 3, max: 140, placeholder: 'e.g. Self-contain near the main gate' },
  { name: 'room_type', label: 'Room type', type: 'select', options: ROOM_TYPES, required: true, half: true },
  { name: 'rent', label: 'Rent per year (₦)', type: 'number', min: 0, required: true, half: true },
  { name: 'available_rooms', label: 'Rooms available', type: 'number', min: 0, step: 1, required: true, half: true, default: 1 },
  { name: 'address', label: 'Address', required: true, max: 200, half: true },
  { name: 'description', label: 'Description', type: 'textarea', required: true, min: 10, max: 3000, rows: 5 },
  { name: 'amenities', label: 'Amenities', type: 'tags', placeholder: 'Water, security, Wi-Fi… press Enter', hint: 'Add each amenity and press Enter.', mockOnly: true },
  { name: 'latitude', lngName: 'longitude', label: 'Location on map', type: 'location' },
  { name: 'images', label: 'Photos', type: 'images', bucket: BUCKETS.accommodation, maxImages: 6 },
];
