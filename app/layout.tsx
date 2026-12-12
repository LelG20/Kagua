import type { Metadata } from 'next';
import { Fraunces, Inter, JetBrains_Mono } from 'next/font/google';
import Link from 'next/link';
import './globals.css';

const display = Fraunces({ subsets: ['latin'], variable: '--font-display', axes: ['opsz'] });
const sans = Inter({ subsets: ['latin'], variable: '--font-sans' });
const mono = JetBrains_Mono({ subsets: ['latin'], variable: '--font-mono' });

export const metadata: Metadata = {
  title: 'Kagua · AI auditor for recycling claims',
  description: "Five AI agents inspect waste-collection claims under Kenya's Extended Producer Responsibility rules before anyone gets paid.",
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="en" className={`${display.variable} ${sans.variable} ${mono.variable}`}>
      <body>
        <a className="skip" href="#main">Skip to content</a>
        <header className="topbar">
          <nav aria-label="Main">
            <Link href="/" className="brand"><span className="brand-mark" aria-hidden="true" />Kagua</Link>
            <Link href="/audit">Audit a claim</Link>
            <Link href="/review">Review queue</Link>
            <Link href="/producer">Producer view</Link>
            <Link href="/docs">API</Link>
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
