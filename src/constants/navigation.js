import { ADMIN_FEATURES } from '../pages/admin/contentFeatures';
import {
  LayoutDashboard, ShoppingBag, CalendarDays, Wrench, Building2, Users, GraduationCap, MessagesSquare, MapPin,
  UtensilsCrossed, Megaphone, Award, MessageCircle, Bell, Flag, Store, UserCircle, BadgeCheck, ShieldCheck, ScrollText,
  UserCog, FileCheck2, Settings, Handshake,
} from 'lucide-react';

/** User-side navigation. `roles` (optional) restricts visibility; `section` groups the sidebar. */
export const USER_NAV = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, section: 'Home', end: true },
  { to: '/announcements', label: 'Campus news', icon: Megaphone, section: 'Home' },
  { to: '/community', label: 'Community', icon: MessagesSquare, section: 'Home' },
  { to: '/events', label: 'Events', icon: CalendarDays, section: 'Discover' },
  { to: '/directory', label: 'Directory & Map', icon: MapPin, section: 'Discover' },
  { to: '/food-vendors', label: 'Food & Vendors', icon: UtensilsCrossed, section: 'Discover' },
  { to: '/opportunities', label: 'Opportunities', icon: Award, section: 'Discover' },
  { to: '/marketplace', label: 'Marketplace', icon: ShoppingBag, section: 'Trade & Services' },
  { to: '/services', label: 'Student Services', icon: Wrench, section: 'Trade & Services' },
  { to: '/businesses', label: 'Campus Businesses', icon: Store, section: 'Trade & Services' },
  { to: '/accommodation', label: 'Accommodation', icon: Building2, section: 'Living' },
  { to: '/roommates', label: 'Roommate Finder', icon: Users, section: 'Living' },
  { to: '/study-groups', label: 'Study Groups', icon: GraduationCap, section: 'Connect' },
  { to: '/organizations', label: 'Clubs & Organizations', icon: Handshake, section: 'Connect' },
  { to: '/messages', label: 'Messages', icon: MessageCircle, section: 'Connect', badge: 'messages' },
  { to: '/vendor-portal', label: 'Vendor Portal', icon: Store, section: 'My Space', roles: ['vendor', 'admin'], openToAll: true },
];

export const USER_MENU = [
  { to: '/profile', label: 'My profile', icon: UserCircle },
  { to: '/verification', label: 'Verification', icon: BadgeCheck },
  { to: '/notifications', label: 'Notifications', icon: Bell },
  { to: '/settings', label: 'Settings', icon: Settings },
];

/** Bottom bar shown on small screens. */
export const USER_TABS = [
  { to: '/dashboard', label: 'Home', icon: LayoutDashboard, end: true },
  { to: '/marketplace', label: 'Market', icon: ShoppingBag },
  { to: '/events', label: 'Events', icon: CalendarDays },
  { to: '/messages', label: 'Chats', icon: MessageCircle },
];

export const ADMIN_NAV = [
  { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true, section: 'Platform' },
  { to: '/admin/users', label: 'Users', icon: UserCog, section: 'Platform' },
  { to: '/admin/verifications', label: 'Verifications', icon: FileCheck2, section: 'Review' },
  { to: '/admin/reports', label: 'Reports', icon: Flag, section: 'Review' },
  { to: '/admin/moderation', label: 'Moderation log', icon: ScrollText, section: 'Review' },
  { to: '/admin/announcements', label: 'Campus news', icon: Megaphone, section: 'Content' },
  { to: '/admin/directory', label: 'Campus directory', icon: MapPin, section: 'Content' },
  ...ADMIN_FEATURES.map((f) => ({ to: `/admin/content/${f.key}`, label: f.label, icon: f.icon, section: 'Content' })),
];
export { ShieldCheck };
