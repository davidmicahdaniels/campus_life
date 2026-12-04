/** Where a notification / report target should navigate to. */
export function notificationLink(n) {
  const id = n.reference_id;
  switch (n.reference_type || n.type) {
    case 'announcement': return id ? `/announcements/${id}` : '/announcements';
    case 'event': return id ? `/events/${id}` : '/events';
    case 'conversation': case 'message': return id ? `/messages/${id}` : '/messages';
    case 'post': case 'community': return '/community';
    case 'opportunity': return id ? `/opportunities/${id}` : '/opportunities';
    case 'study_group': return id ? `/study-groups/${id}` : '/study-groups';
    case 'organization': return id ? `/organizations/${id}` : '/organizations';
    case 'verification': return '/verification';
    default: return null;
  }
}
export const contentLink = (type, id) => ({
  listing: `/marketplace/${id}`, service: `/services/${id}`, event: `/events/${id}`, accommodation: `/accommodation/${id}`, roommate: `/roommates/${id}`,
  study_group: `/study-groups/${id}`, organization: `/organizations/${id}`, opportunity: `/opportunities/${id}`, food_vendor: `/food-vendors/${id}`, user: `/students/${id}`, post: '/community',
}[type] || null);
