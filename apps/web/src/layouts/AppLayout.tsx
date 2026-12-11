import { Dialog, DialogBackdrop, DialogPanel, DialogTitle } from '@headlessui/react';
import { Menu, X } from 'lucide-react';
import { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router';
import { useAuth } from '@/auth/useAuth';
import { Button } from '@/components/ui/Button';
import { cn } from '@/lib/cn';
import { Logo } from './Logo';

const desktopLink = ({ isActive }: { isActive: boolean }) =>
  cn(
    'border-b-2 py-3 text-label-lg',
    isActive
      ? 'border-primary text-primary'
      : 'border-transparent text-on-surface-secondary hover:text-on-surface',
  );

const mobileLink = ({ isActive }: { isActive: boolean }) =>
  cn(
    'rounded-lg px-3 py-2 text-label-lg',
    isActive ? 'bg-primary-tint text-primary' : 'text-on-surface hover:bg-background',
  );

export function AppLayout() {
  const { user, isAdmin, signOut } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const links = [
    { to: '/', label: 'Events', end: true },
    { to: '/bookings', label: 'My bookings', end: false },
    ...(isAdmin ? [{ to: '/admin/events', label: 'Admin', end: false }] : []),
  ];

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-30 border-b border-border bg-surface">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-8">
            <Link to="/" aria-label="Event Booking home" className="rounded-lg">
              <Logo />
            </Link>
            <nav aria-label="Main" className="hidden items-center gap-4 md:flex">
              {links.map((link) => (
                <NavLink key={link.to} to={link.to} end={link.end} className={desktopLink}>
                  {link.label}
                </NavLink>
              ))}
            </nav>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden text-body-md text-on-surface sm:inline">{user?.name}</span>
            {isAdmin && (
              <span className="hidden rounded-full bg-primary-tint px-2 py-0.5 text-label-md text-primary sm:inline">
                Admin
              </span>
            )}
            <Button variant="ghost" className="hidden sm:inline-flex" onClick={signOut}>
              Log out
            </Button>
            <Button
              variant="secondary"
              size="icon"
              className="md:hidden"
              aria-label="Open menu"
              onClick={() => setMenuOpen(true)}
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </Button>
          </div>
        </div>
      </header>

      <Dialog open={menuOpen} onClose={setMenuOpen} className="relative z-50 md:hidden">
        <DialogBackdrop className="fixed inset-0 bg-on-surface/50" />
        <DialogPanel className="fixed inset-y-0 right-0 flex w-72 flex-col gap-6 bg-surface p-6 shadow-xl">
          <div className="flex items-center justify-between">
            <DialogTitle className="text-headline-sm">Menu</DialogTitle>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Close menu"
              onClick={() => setMenuOpen(false)}
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </Button>
          </div>
          <nav aria-label="Mobile" className="flex flex-col gap-1">
            {links.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.end}
                className={mobileLink}
                onClick={() => setMenuOpen(false)}
              >
                {link.label}
              </NavLink>
            ))}
          </nav>
          <div className="mt-auto flex flex-col gap-3 border-t border-border pt-4">
            <p className="text-body-md">
              {user?.name}
              {isAdmin && <span className="ml-2 text-label-md text-primary">Admin</span>}
            </p>
            <Button variant="secondary" onClick={signOut}>
              Log out
            </Button>
          </div>
        </DialogPanel>
      </Dialog>

      <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-8 px-4 py-8 sm:px-6">
        <Outlet />
      </main>
    </div>
  );
}
