import { CONFIG } from './config';
const REAL = !CONFIG.useMockApi;
// Single source of truth for enumerations shared by forms, filters, badges and the mock API.
const opts = (arr) => arr.map((v) => (typeof v === 'string' ? { value: v, label: v[0].toUpperCase() + v.slice(1).replace(/[_-]/g, ' ') } : v));

export const ROLES = { STUDENT: 'student', VENDOR: 'vendor', ORG_ADMIN: 'org_admin', ADMIN: 'admin' };
export const ROLE_LABELS = { student: 'Student', vendor: 'Vendor', org_admin: 'Organization admin', admin: 'Platform admin' };

export const ACCOUNT_STATUS = opts(['active', 'suspended', 'deleted']);
export const LEVELS = opts(['100', '200', '300', '400', '500', 'Postgraduate']).map((o) => ({ value: o.value, label: /^\d/.test(o.value) ? `${o.value} Level` : o.label }));

export const MARKETPLACE_CATEGORIES = opts(['Electronics', 'Books & Notes', 'Fashion', 'Furniture', 'Appliances', 'Beauty', 'Sports', 'Stationery', 'Other']);
export const LISTING_TYPES = opts(['sale', 'rent', 'exchange']);
export const CONDITIONS = opts(REAL ? [{ value: 'new', label: 'New' }, { value: 'used', label: 'Used' }] : [{ value: 'new', label: 'Brand new' }, { value: 'like_new', label: 'Like new' }, { value: 'used', label: 'Used' }, { value: 'fair', label: 'Fair' }]);
export const LISTING_STATUS = opts(REAL ? ['active', 'sold', 'archived', 'hidden'] : ['active', 'sold', 'rented', 'exchanged', 'hidden']);

export const SERVICE_CATEGORIES = opts(['Tutoring', 'Design & Creative', 'Tech & Coding', 'Writing & Editing', 'Photography', 'Hair & Beauty', 'Laundry & Cleaning', 'Repairs', 'Errands', 'Other']);

export const EVENT_STATUS = opts(['published', 'draft', 'cancelled']);
export const EVENT_CATEGORIES = opts(['Academic', 'Social', 'Career', 'Sports', 'Arts & Culture', 'Faith', 'Tech', 'Other']);

export const ROOM_TYPES = opts([{ value: 'single', label: 'Single room' }, { value: 'shared', label: 'Shared room' }, { value: 'self_contain', label: 'Self-contain' }, { value: 'apartment', label: 'Apartment' }, { value: 'hostel_bed', label: 'Hostel bed space' }]);
export const ACCOMMODATION_STATUS = opts(['available', 'full', 'hidden']);
export const ROOMMATE_STATUS = opts(['open', 'matched', 'closed']);
export const GENDER_PREF = opts([{ value: 'any', label: 'No preference' }, { value: 'male', label: 'Male' }, { value: 'female', label: 'Female' }]);

export const STUDY_STATUS = opts(['open', 'closed']);
export const OPPORTUNITY_TYPES = opts(REAL ? ['scholarship', 'internship', 'job', 'other'] : ['scholarship', 'internship', 'job', 'fellowship', 'grant', 'competition', 'volunteering', 'other']);

export const DIRECTORY_CATEGORIES = opts(['Lecture hall', 'Faculty / Department', 'Library', 'Hostel', 'Cafeteria', 'Sports', 'Health', 'Admin office', 'Worship', 'Bank / ATM', 'Other']);
export const VENDOR_CATEGORIES = opts(['Printing & Photocopy', 'Fashion', 'Electronics', 'Groceries', 'Beauty', 'Stationery', 'Logistics', 'Tech', 'Other']);
export const FOOD_CATEGORIES = opts(['Nigerian', 'Fast food', 'Snacks & Pastries', 'Drinks & Smoothies', 'Grills & BBQ', 'Vegetarian', 'Other']);

export const ANNOUNCEMENT_PRIORITY = opts(['low', 'normal', 'high', 'urgent']);
export const PUBLISH_STATUS = opts(['published', 'draft', 'archived']);

export const VERIFICATION_STATUS = opts(['pending', 'approved', 'rejected']);
export const ORG_ROLES = opts(['member', 'admin']);

export const NOTIFICATION_TYPES = [
  { value: 'announcement', label: 'Campus news', desc: 'News and official notices' },
  { value: 'event', label: 'Events & reminders', desc: 'Registrations and upcoming events' },
  { value: 'message', label: 'Messages', desc: 'New in-app messages' },
  { value: 'marketplace', label: 'Marketplace & services', desc: 'Activity on your listings' },
  { value: 'community', label: 'Community', desc: 'Likes and comments on your posts' },
  { value: 'study_group', label: 'Study groups', desc: 'Membership updates' },
  { value: 'organization', label: 'Organizations', desc: 'Club membership updates' },
  { value: 'opportunity', label: 'Opportunities', desc: 'Deadlines and new listings' },
  { value: 'verification', label: 'Verification', desc: 'Decisions on your documents' },
  { value: 'system', label: 'System', desc: 'Account and safety notices' },
];

export const REPORT_REASONS = opts(['spam', 'scam_or_fraud', 'harassment', 'inappropriate_content', 'misinformation', 'prohibited_item', 'impersonation', 'other']);
export const REPORT_STATUS = opts(['open', 'reviewing', 'resolved', 'dismissed']);
export const REPORT_CONTENT_TYPES = opts(['listing', 'service', 'event', 'accommodation', 'roommate', 'study_group', 'post', 'comment', 'user', 'message', 'organization', 'opportunity', 'food_vendor', { value: 'announcement', label: 'Campus news' }, { value: 'group_message', label: 'Group message' }]);
export const MODERATION_ACTIONS = [
  { value: 'hide_content', label: 'Hide content', desc: 'Hide it from everyone except its owner.' },
  { value: 'remove_content', label: 'Remove content', desc: 'Posts are marked removed; other content is deleted.' },
  { value: 'warn_user', label: 'Warn user', desc: 'Send the owner an official warning.' },
  { value: 'suspend_user', label: 'Suspend user', desc: 'Block the owner\'s account.' },
  { value: 'dismiss', label: 'Dismiss report', desc: 'No violation found.' },
];

export const labelOf = (list, value) => list.find((o) => o.value === value)?.label ?? (value ? String(value).replace(/[_-]/g, ' ').replace(/^\w/, (c) => c.toUpperCase()) : '-');

export const WEEKDAYS = [
  { key: 'mon', label: 'Monday' }, { key: 'tue', label: 'Tuesday' }, { key: 'wed', label: 'Wednesday' },
  { key: 'thu', label: 'Thursday' }, { key: 'fri', label: 'Friday' }, { key: 'sat', label: 'Saturday' }, { key: 'sun', label: 'Sunday' },
];
