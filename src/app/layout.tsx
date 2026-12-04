import type { Metadata } from 'next';
import { Space_Grotesk, IBM_Plex_Sans, JetBrains_Mono } from 'next/font/google';
import './globals.css';

const spaceGrotesk = Space_Grotesk({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--font-display',
  display: 'swap',
});

const ibmPlexSans = IBM_Plex_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-sans',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500'],
  variable: '--font-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  metadataBase: new URL('https://marcelt.is-a.dev'),
  alternates: {
    canonical: '/',
  },
  title: 'Marcelino M. Turangan: AI Systems, Web/PWA & Linux Ops',
  description:
    'Portofolio Marcelino M. Turangan: agen AI otonom (Hermes Cockpit, Antigravity Discord Gateway, WA/TG bots), aplikasi Web/PWA, dan armada Linux ARM64 di Nusantara (IKN).',
  openGraph: {
    type: 'website',
    url: 'https://marcelt.is-a.dev',
    title: 'Marcelino M. Turangan: AI Systems, Web/PWA & Linux Ops',
    description:
      'Agen AI otonom, aplikasi Web/PWA, dan infrastruktur Linux self-hosted ARM64 berjalan 24/7 di Nusantara (IKN).',
    images: [
      {
        url: '/projects/system-architecture.png',
        alt: 'Arsitektur Sistem Hybrid Marcelino M. Turangan',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Marcelino M. Turangan: AI Systems, Web/PWA & Linux Ops',
    description:
      'Agen AI otonom, aplikasi Web/PWA, dan infrastruktur Linux self-hosted ARM64.',
    images: ['/projects/system-architecture.png'],
  },
};

const themeInitScript = `
(function() {
  try {
    var stored = localStorage.getItem('color-scheme');
    var meta = document.querySelector('meta[name="color-scheme"]');
    var valid = stored === 'dark' || stored === 'light' ? stored : null;
    if (meta) meta.setAttribute('content', valid || 'light dark');
    var isDark = valid ? valid === 'dark' : window.matchMedia('(prefers-color-scheme: dark)').matches;
    document.documentElement.classList.toggle('dark', isDark);
    document.documentElement.classList.toggle('light', !isDark);
    var pal = localStorage.getItem('portfolio-palette');
    var allowed = ['original','lime','blush','lagoon','neon','ember','horizon','ultraviolet'];
    var activePal = pal && allowed.indexOf(pal) !== -1 ? pal : 'lime';
    document.documentElement.setAttribute('data-palette', activePal);
    var bgMap = {
      original: ['#ffffff', '#08090a'],
      lime: ['#f6ffd9', '#0b0b0b'],
      blush: ['#f3f6fc', '#0b0e1e'],
      lagoon: ['#ebfafd', '#03061a'],
      neon: ['#f6f4ff', '#0a0a12'],
      ember: ['#fde9d6', '#140404'],
      horizon: ['#fbf3e8', '#0a0d14'],
      ultraviolet: ['#faf2ff', '#100224']
    };
    var themeMeta = document.querySelector('meta[name="theme-color"]');
    if (themeMeta && bgMap[activePal]) {
      themeMeta.setAttribute('content', bgMap[activePal][isDark ? 1 : 0]);
    }
  } catch (e) {}
})();
`;

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="id" data-type="software" className="scroll-smooth" suppressHydrationWarning>
      <head>
        <meta name="color-scheme" content="light dark" />
        <meta name="theme-color" content="#0b0b0b" />
        <meta name="page-type" content="software" />
        <meta name="site-kind" content="software" />
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body
        className={`${spaceGrotesk.variable} ${ibmPlexSans.variable} ${jetbrainsMono.variable} font-sans text-base min-h-screen selection:bg-p-accent/30`}
      >
        {children}
      </body>
    </html>
  );
}
