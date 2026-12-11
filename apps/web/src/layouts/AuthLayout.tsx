import type { ReactNode } from 'react';
import { CATEGORIES, CATEGORY_ORDER } from '@/lib/categories';
import { cn } from '@/lib/cn';
import { Logo } from './Logo';

/** Split screen: a brand panel on wide screens and the form card on the right. */
export function AuthLayout({ banner, children }: { banner?: ReactNode; children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      {banner}
      <div className="grid flex-1 grid-cols-1 lg:grid-cols-2">
        <aside className="hidden flex-col justify-between bg-gradient-to-br from-primary to-primary-hover p-12 text-on-primary lg:flex">
          <Logo inverted />
          <div className="flex max-w-lg flex-col gap-4">
            <p className="text-headline-lg text-balance">Book your next live experience</p>
            <p className="text-body-lg text-on-primary/90">
              Concerts, conferences, sports and theatre — seats confirmed instantly.
            </p>
            <ul className="flex flex-wrap gap-2 pt-2" aria-label="Categories">
              {CATEGORY_ORDER.map((category) => {
                const { label, Icon, text } = CATEGORIES[category];
                return (
                  <li
                    key={category}
                    className="inline-flex items-center gap-1 rounded-full bg-surface px-3 py-1 text-label-md text-on-surface"
                  >
                    <Icon className={cn('h-3.5 w-3.5', text)} aria-hidden="true" />
                    {label}
                  </li>
                );
              })}
            </ul>
          </div>
          <p className="text-body-sm text-on-primary/80">
            Live events across Mumbai, Delhi, Bengaluru, Hyderabad, Ahmedabad &amp; Kochi
          </p>
        </aside>
        <main className="flex flex-col items-center justify-center bg-background p-4 sm:p-8">
          <div className="mb-8 lg:hidden">
            <Logo />
          </div>
          <section className="flex w-full max-w-sm flex-col gap-8 rounded-xl border border-border bg-surface p-6 shadow-sm">
            {children}
          </section>
        </main>
      </div>
    </div>
  );
}
