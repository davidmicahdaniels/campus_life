import { ShoppingBag, Wrench, BedDouble, CalendarDays, MessagesSquare, GraduationCap, Handshake, UtensilsCrossed, Award, Users } from 'lucide-react';
import { marketplaceApi, servicesApi, accommodationApi, eventsApi, communityApi, studyGroupsApi, organizationsApi, foodVendorsApi, opportunitiesApi, roommatesApi } from '../../services/api';

/** Every kind of content an administrator can look over. `view` builds the public page of one item, when it has one. */
export const ADMIN_FEATURES = [
  { key: 'marketplace', label: 'Marketplace', noun: 'listing', icon: ShoppingBag, api: marketplaceApi, view: (i) => `/marketplace/${i.id}` },
  { key: 'services', label: 'Student services', noun: 'service', icon: Wrench, api: servicesApi, view: (i) => `/services/${i.id}` },
  { key: 'accommodation', label: 'Accommodation', noun: 'listing', icon: BedDouble, api: accommodationApi, view: (i) => `/accommodation/${i.id}` },
  { key: 'events', label: 'Events', noun: 'event', icon: CalendarDays, api: eventsApi, view: (i) => `/events/${i.id}` },
  { key: 'community', label: 'Community posts', noun: 'post', icon: MessagesSquare, api: communityApi.posts, view: null },
  { key: 'study-groups', label: 'Study groups', noun: 'group', icon: GraduationCap, api: studyGroupsApi, view: (i) => `/study-groups/${i.id}` },
  { key: 'organizations', label: 'Clubs', noun: 'club', icon: Handshake, api: organizationsApi, view: (i) => `/organizations/${i.id}` },
  { key: 'food-vendors', label: 'Food vendors', noun: 'vendor', icon: UtensilsCrossed, api: foodVendorsApi, view: (i) => `/food-vendors/${i.id}` },
  { key: 'opportunities', label: 'Opportunities', noun: 'opportunity', icon: Award, api: opportunitiesApi, view: (i) => `/opportunities/${i.id}` },
  { key: 'roommates', label: 'Roommate requests', noun: 'request', icon: Users, api: roommatesApi, view: (i) => `/roommates/${i.id}` },
];
export const featureByKey = (key) => ADMIN_FEATURES.find((f) => f.key === key);
