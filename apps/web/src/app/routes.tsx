import type { RouteObject } from 'react-router';
import { RedirectIfSignedIn, RequireAdmin, RequireAuth } from '@/auth/guards';
import { AppLayout } from '@/layouts/AppLayout';
import { AdminEventsPage } from '@/pages/admin/AdminEventsPage';
import { EventsPage } from '@/pages/EventsPage';
import { LoginPage } from '@/pages/LoginPage';
import { MyBookingsPage } from '@/pages/MyBookingsPage';
import { NotFoundPage } from '@/pages/NotFoundPage';
import { RegisterPage } from '@/pages/RegisterPage';

export const routes: RouteObject[] = [
  {
    path: '/login',
    element: (
      <RedirectIfSignedIn>
        <LoginPage />
      </RedirectIfSignedIn>
    ),
  },
  {
    path: '/register',
    element: (
      <RedirectIfSignedIn>
        <RegisterPage />
      </RedirectIfSignedIn>
    ),
  },
  {
    element: (
      <RequireAuth>
        <AppLayout />
      </RequireAuth>
    ),
    children: [
      { index: true, element: <EventsPage /> },
      { path: 'bookings', element: <MyBookingsPage /> },
      {
        path: 'admin/events',
        element: (
          <RequireAdmin>
            <AdminEventsPage />
          </RequireAdmin>
        ),
      },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
];
