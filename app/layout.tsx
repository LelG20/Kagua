import type { Metadata } from 'next';
import { JetBrains_Mono, Manrope } from 'next/font/google';
import Link from 'next/link';
import { CursorGlow } from '@/components/CursorGlow';
import { Reveal } from '@/components/Reveal';
import './globals.css';

const sans = Manrope({ subsets: ['latin'], variable: '--font-sans' });
const mono = JetBrains_Mono({ subsets: ['latin'], variable: '--font-mono' });

export const metadata: Metadata = {
  title: 'Kagua · AI auditor for recycling claims',
  description: "Five AI agents inspect waste-collection claims under Kenya's Extended Producer Responsibility rules before anyone gets paid.",
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="en" className={`${sans.variable} ${mono.variable}`}>
      <body>
        <CursorGlow />
        <Reveal />
        <a className="skip" href="#main">Skip to content</a>
        <header className="topbar">
          <nav aria-label="Main">
            <Link href="/" className="brand"><span className="brand-mark" aria-hidden="true" />Kagua</Link>
            <Link href="/review">Review queue</Link>
            <Link href="/producer">Producer view</Link>
            <Link href="/docs">API</Link>
            <Link href="/audit" className="nav-cta">Audit a claim</Link>
          </nav>
        </header>
        <main id="main">{children}</main>
        <footer>
          <p>
            <strong>Kagua</strong> means <em>inspect</em> in Kiswahili. Sample data only: collectors, facilities and weights are invented.
            Photos from Wikimedia Commons, see <a href="https://github.com/LelG20/Kagua/blob/main/CREDITS.md">credits</a>. MIT licensed.
          </p>
        </footer>
      </body>
    </html>
  );
}
