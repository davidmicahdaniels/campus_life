import { lazy, Suspense } from 'react';
import { Routes, Route, Navigate, Outlet } from 'react-router-dom';
import { CONFIG } from '../constants/config';
import { RequireAuth, RequireAdmin, GuestOnly, RequireRole } from './guards';
import UserLayout from '../components/layout/UserLayout';
import AdminLayout from '../components/layout/AdminLayout';
import { PageSkeleton } from '../components/loaders/Skeletons';
import NotFound from '../pages/NotFound';
import Landing from '../pages/landing/Landing';
import Login from '../pages/auth/Login';
import Register from '../pages/auth/Register';

const L = (f) => lazy(f);
const AdminLogin = L(() => import('../pages/auth/AdminLogin'));
const ForgotPassword = L(() => import('../pages/auth/ForgotPassword'));
const ResetPassword = L(() => import('../pages/auth/ResetPassword'));
const VerifyEmail = L(() => import('../pages/auth/VerifyEmail'));
const Onboarding = L(() => import('../pages/auth/Onboarding'));
const Dashboard = L(() => import('../pages/dashboard/Dashboard'));
const Profile = L(() => import('../pages/profile/Profile'));
const PublicProfile = L(() => import('../pages/profile/PublicProfile'));
const Settings = L(() => import('../pages/profile/Settings'));
const Verification = L(() => import('../pages/verification/Verification'));
const Marketplace = L(() => import('../pages/marketplace/Marketplace'));
const ListingDetail = L(() => import('../pages/marketplace/ListingDetail'));
const Events = L(() => import('../pages/events/Events'));
const EventDetail = L(() => import('../pages/events/EventDetail'));
const Services = L(() => import('../pages/services/Services'));
const ServiceDetail = L(() => import('../pages/services/ServiceDetail'));
const Accommodation = L(() => import('../pages/accommodation/Accommodation'));
const AccommodationDetail = L(() => import('../pages/accommodation/AccommodationDetail'));
const Roommates = L(() => import('../pages/roommates/Roommates'));
const RoommateDetail = L(() => import('../pages/roommates/RoommateDetail'));
const StudyGroups = L(() => import('../pages/study-groups/StudyGroups'));
const StudyGroupDetail = L(() => import('../pages/study-groups/StudyGroupDetail'));
const Community = L(() => import('../pages/community/Community'));
const Directory = L(() => import('../pages/directory/Directory'));
const FoodVendors = L(() => import('../pages/food-vendors/FoodVendors'));
const FoodVendorDetail = L(() => import('../pages/food-vendors/FoodVendorDetail'));
const Announcements = L(() => import('../pages/announcements/Announcements'));
const AnnouncementDetail = L(() => import('../pages/announcements/AnnouncementDetail'));
const Opportunities = L(() => import('../pages/opportunities/Opportunities'));
const OpportunityDetail = L(() => import('../pages/opportunities/OpportunityDetail'));
const Messages = L(() => import('../pages/messages/Messages'));
const Notifications = L(() => import('../pages/notifications/Notifications'));
const Organizations = L(() => import('../pages/organizations/Organizations'));
const OrganizationDetail = L(() => import('../pages/organizations/OrganizationDetail'));
const Businesses = L(() => import('../pages/vendor-portal/Businesses'));
const BusinessDetail = L(() => import('../pages/vendor-portal/BusinessDetail'));
const VendorPortal = L(() => import('../pages/vendor-portal/VendorPortal'));
const AdminDashboard = L(() => import('../pages/admin/AdminDashboard'));
const AdminUsers = L(() => import('../pages/admin/AdminUsers'));
const AdminVerifications = L(() => import('../pages/admin/AdminVerifications'));
const AdminReports = L(() => import('../pages/admin/AdminReports'));
const AdminModeration = L(() => import('../pages/admin/AdminModeration'));
const AdminAnnouncements = L(() => import('../pages/admin/AdminAnnouncements'));
const AdminDirectory = L(() => import('../pages/admin/AdminDirectory'));
const AdminContent = L(() => import('../pages/admin/AdminContent'));

export default function AppRoutes() {
  return (
    <Suspense fallback={<div className="p-8"><PageSkeleton /></div>}>
      <Routes>
        <Route path="/" element={<Landing />} />
        {/* public / guest */}
        <Route element={<GuestOnly />}>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/admin/login" element={<AdminLogin />} />
        </Route>
        <Route path="/verify-email" element={<VerifyEmail />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route element={<RequireAuth allowNoProfile />}><Route path="/onboarding" element={<Onboarding />} /></Route>

        {/* student / vendor / organization side */}
        <Route element={<RequireAuth />}>
          <Route element={<UserLayout />}>
            <Route path="dashboard" element={<Dashboard />} />
            <Route path="profile" element={<Profile />} />
            <Route path="students/:id" element={<PublicProfile />} />
            <Route path="settings" element={<Settings />} />
            <Route path="verification" element={<Verification />} />
            <Route path="marketplace" element={<Marketplace />} />
            <Route path="marketplace/:id" element={<ListingDetail />} />
            <Route path="events" element={<Events />} />
            <Route path="events/:id" element={<EventDetail />} />
            <Route path="services" element={<Services />} />
            <Route path="services/:id" element={<ServiceDetail />} />
            <Route path="accommodation" element={<Accommodation />} />
            <Route path="accommodation/:id" element={<AccommodationDetail />} />
            <Route path="roommates" element={<Roommates />} />
            <Route path="roommates/:id" element={<RoommateDetail />} />
            <Route path="study-groups" element={<StudyGroups />} />
            <Route path="study-groups/:id" element={<StudyGroupDetail />} />
            <Route path="community" element={<Community />} />
            <Route path="directory" element={<Directory />} />
            <Route path="food-vendors" element={<FoodVendors />} />
            <Route path="food-vendors/:id" element={<FoodVendorDetail />} />
            <Route path="announcements" element={<Announcements />} />
            <Route path="announcements/:id" element={<AnnouncementDetail />} />
            <Route path="opportunities" element={<Opportunities />} />
            <Route path="opportunities/:id" element={<OpportunityDetail />} />
            <Route path="messages" element={<Messages />} />
            <Route path="messages/:id" element={<Messages />} />
            <Route path="notifications" element={<Notifications />} />
            <Route path="organizations" element={<Organizations />} />
            <Route path="organizations/:id" element={<OrganizationDetail />} />
            <Route path="businesses" element={<Businesses />} />
            <Route path="businesses/:id" element={<BusinessDetail />} />
            <Route element={CONFIG.useMockApi ? <RequireRole roles={['vendor', 'admin']} /> : <Outlet />}><Route path="vendor-portal" element={<VendorPortal />} /></Route>
          </Route>
        </Route>

        {/* administrator side */}
        <Route element={<RequireAdmin />}>
          <Route path="admin" element={<AdminLayout />}>
            <Route index element={<AdminDashboard />} />
            <Route path="users" element={<AdminUsers />} />
            <Route path="verifications" element={<AdminVerifications />} />
            <Route path="reports" element={<AdminReports />} />
            <Route path="moderation" element={<AdminModeration />} />
            <Route path="announcements" element={<AdminAnnouncements />} />
            <Route path="directory" element={<AdminDirectory />} />
            <Route path="content/:feature" element={<AdminContent />} />
          </Route>
        </Route>

        <Route path="/home" element={<Navigate to="/dashboard" replace />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Suspense>
  );
}
