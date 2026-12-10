import type { Metadata } from 'next';
import Link from 'next/link';
import './globals.css';

export const metadata: Metadata = {
  title: 'Kagua · AI auditor for recycling claims',
  description: "Five AI agents check waste-collection claims under Kenya's Extended Producer Responsibility rules before anyone gets paid.",
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="en">
      <body>
        <a className="skip" href="#main">Skip to content</a>
        <nav aria-label="Main">
          <Link href="/" className="brand">Kagua</Link>
          <Link href="/audit">Audit a claim</Link>
          <Link href="/review">Review queue</Link>
          <Link href="/producer">Producer view</Link>
          <Link href="/docs">API</Link>
        </nav>
        <main id="main">{children}</main>
        <footer>
          Sample data only: collectors, facilities and weights are invented. Photos from Wikimedia Commons, see{' '}
          <a href="https://github.com/LelG20/Kagua/blob/main/CREDITS.md">credits</a>. MIT licensed.
        </footer>
      </body>
    </html>
  );
}
