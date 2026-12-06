/**
 * Section 20 of the architecture document lists product rules that are still to be confirmed.
 * The frontend gates UI with these helpers (the Express API remains the source of truth and
 * must enforce the same rules). Change them here once the team agrees.
 */
import { ROLES } from './enums';
import { CONFIG } from './config';

// API reference §25.1: for now any active student may create events, services, food vendors, accommodation, opportunities and organizations.
const OPEN = !CONFIG.useMockApi;

const has = (user, ...roles) => roles.some((r) => user?.roles?.includes(r));
const isAdmin = (u) => has(u, ROLES.ADMIN);
const isVerified = (u) => u?.verification_status === 'approved' || isAdmin(u);

export const policy = {
  isAdmin,
  isVerified,
  // #10 - events: verified students, organization admins, vendors and admins may create events.
  canCreateEvent: (u) => (OPEN ? !!u : false) || isVerified(u) || has(u, ROLES.ORG_ADMIN, ROLES.VENDOR),
  // #11 - services / accommodation / roommates / marketplace: any signed-in student.
  // Campus news: any signed-in student can post once the real server is connected.
  canPostNews: (u) => OPEN && !!u,
  canCreateService: (u) => !!u,
  canCreateAccommodation: (u) => !!u,
  canCreateListing: (u) => !!u,
  // #11 - food vendors need a vendor role; opportunities need an organization admin, vendor or admin.
  canCreateFoodVendor: (u) => (OPEN && !!u) || has(u, ROLES.VENDOR, ROLES.ADMIN),
  canCreateOpportunity: (u) => (OPEN && !!u) || has(u, ROLES.ORG_ADMIN, ROLES.VENDOR, ROLES.ADMIN) || isVerified(u),
  canCreateOrganization: (u) => (OPEN && !!u) || isVerified(u),
  // Messaging is one-to-one in the first release (#12).
  groupConversations: false,
};
