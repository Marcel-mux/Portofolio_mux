'use client';

import { useState, useEffect, useRef, useSyncExternalStore } from 'react';
import { flushSync } from 'react-dom';
import Image from 'next/image';
import { AnimatePresence, motion, MotionConfig, useScroll, useSpring } from 'framer-motion';
import {
  Sun,
  Moon,
  ArrowUpRight,
  Terminal,
  Cpu,
  MessageSquare,
  Code2,
  Check,
  Copy,
  Download,
  AtSign,
  Globe,
  Palette,
  X,
  ZoomIn,
} from 'lucide-react';
import {
  translations,
  projectItems,
  liveServices,
  meshNodes,
  cloudFleetNodes,
  cronJobs,
  experienceItems,
  stackRows,
  type Lang,
  type TabKey,
  type InfraTabKey,
  type ProjectItem,
} from '../data/translations';

type Scheme = 'dark' | 'light';
type PaletteKey = 'original' | 'lime' | 'blush' | 'lagoon' | 'neon' | 'ember' | 'horizon' | 'ultraviolet';
type CronFilterKey = 'all' | 'active' | 'agent' | 'paused';
type SectionId = 'projects' | 'infra' | 'background' | 'contact';

const PALETTES: {
  id: PaletteKey;
  name: string;
  tag: string;
  stops: [string, string, string, string];
  bg: { light: string; dark: string };
}[] = [
  { id: 'original', name: 'Original', tag: 'Classic', stops: ['#08090A', '#0E1013', '#0066FF', '#F5F6F8'], bg: { light: '#ffffff', dark: '#08090a' } },
  { id: 'lime', name: 'Lime', tag: 'Marble', stops: ['#0B0B0B', '#1C2A06', '#C9F31D', '#F6FFD9'], bg: { light: '#f6ffd9', dark: '#0b0b0b' } },
  { id: 'blush', name: 'Blush', tag: 'Grain', stops: ['#4250D8', '#4096E4', '#CDD7E0', '#FDA5F0'], bg: { light: '#f3f6fc', dark: '#0b0e1e' } },
  { id: 'lagoon', name: 'Lagoon', tag: 'Marble', stops: ['#03045E', '#0077B6', '#00B4D8', '#CAF0F8'], bg: { light: '#ebfafd', dark: '#03061a' } },
  { id: 'neon', name: 'Neon', tag: 'Mesh', stops: ['#0A0A12', '#7C3AED', '#EC4899', '#22D3EE'], bg: { light: '#f6f4ff', dark: '#0a0a12' } },
  { id: 'ember', name: 'Ember', tag: 'Liquid', stops: ['#5A0104', '#FE0102', '#FD9503', '#FDE9D6'], bg: { light: '#fde9d6', dark: '#140404' } },
  { id: 'horizon', name: 'Horizon', tag: 'Liquid', stops: ['#0A0D14', '#0C3A78', '#2F8FD8', '#EFC794'], bg: { light: '#fbf3e8', dark: '#0a0d14' } },
  { id: 'ultraviolet', name: 'Ultraviolet', tag: 'Liquid', stops: ['#1C023E', '#6307AD', '#8327EA', '#E551C2'], bg: { light: '#faf2ff', dark: '#100224' } },
];

const THEME_EVENT = 'portfolio-theme-change';
const LANG_EVENT = 'portfolio-lang-change';
const PALETTE_EVENT = 'portfolio-palette-change';

const memoryStore: {
  schemeOverride: Scheme | null | undefined;
  lang: Lang | null;
  palette: PaletteKey | null;
} = {
  schemeOverride: undefined,
  lang: null,
  palette: null,
};

function isValidPalette(v: string | null): v is PaletteKey {
  return PALETTES.some((p) => p.id === v);
}

function getStoredPalette(): PaletteKey {
  if (memoryStore.palette) return memoryStore.palette;
  if (typeof window === 'undefined') return 'lime';
  try {
    const val = localStorage.getItem('portfolio-palette');
    return isValidPalette(val) ? val : 'lime';
  } catch {
    return 'lime';
  }
}

function setStoredPalette(next: PaletteKey): void {
  memoryStore.palette = next;
  try {
    localStorage.setItem('portfolio-palette', next);
  } catch {}
  document.documentElement.setAttribute('data-palette', next);
  window.dispatchEvent(new Event(PALETTE_EVENT));
}

function subscribePalette(onStoreChange: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const handleStorage = (e: StorageEvent) => {
    if (e.key === null || e.key === 'portfolio-palette') {
      memoryStore.palette = null;
      onStoreChange();
    }
  };
  window.addEventListener('storage', handleStorage);
  window.addEventListener(PALETTE_EVENT, onStoreChange);
  return () => {
    window.removeEventListener('storage', handleStorage);
    window.removeEventListener(PALETTE_EVENT, onStoreChange);
  };
}

function getStoredOverride(): Scheme | null {
  try {
    const val = localStorage.getItem('color-scheme');
    return val === 'dark' || val === 'light' ? val : null;
  } catch {
    return memoryStore.schemeOverride === undefined ? null : memoryStore.schemeOverride;
  }
}

function setStoredScheme(nextOverride: Scheme | null, target: Scheme): void {
  memoryStore.schemeOverride = nextOverride;
  try {
    if (nextOverride) {
      localStorage.setItem('color-scheme', nextOverride);
    } else {
      localStorage.removeItem('color-scheme');
    }
  } catch {}
  applySchemeToDom(nextOverride, target);
  window.dispatchEvent(new Event(THEME_EVENT));
}

function getSystemScheme(): Scheme {
  if (typeof window === 'undefined') return 'dark';
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function getThemeSnapshot(): Scheme {
  return getStoredOverride() ?? getSystemScheme();
}

function getThemeServerSnapshot(): Scheme {
  return 'dark';
}

function subscribeTheme(onStoreChange: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const mq = window.matchMedia('(prefers-color-scheme: dark)');
  const onStorage = (e: StorageEvent) => {
    if (e.key === null || e.key === 'color-scheme') onStoreChange();
  };
  mq.addEventListener('change', onStoreChange);
  window.addEventListener('storage', onStorage);
  window.addEventListener(THEME_EVENT, onStoreChange);
  return () => {
    mq.removeEventListener('change', onStoreChange);
    window.removeEventListener('storage', onStorage);
    window.removeEventListener(THEME_EVENT, onStoreChange);
  };
}

function getLangSnapshot(): Lang {
  try {
    const val = localStorage.getItem('portfolio-lang');
    if (val === 'id' || val === 'en') return val;
  } catch {
    if (memoryStore.lang) return memoryStore.lang;
  }
  return 'id';
}

function setStoredLang(next: Lang): void {
  memoryStore.lang = next;
  try {
    localStorage.setItem('portfolio-lang', next);
  } catch {}
  document.documentElement.lang = next;
  window.dispatchEvent(new Event(LANG_EVENT));
}

function getLangServerSnapshot(): Lang {
  return 'id';
}

function subscribeLang(onStoreChange: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const onStorage = (e: StorageEvent) => {
    if (e.key === null || e.key === 'portfolio-lang') onStoreChange();
  };
  window.addEventListener('storage', onStorage);
  window.addEventListener(LANG_EVENT, onStoreChange);
  return () => {
    window.removeEventListener('storage', onStorage);
    window.removeEventListener(LANG_EVENT, onStoreChange);
  };
}

function applySchemeToDom(override: Scheme | null, resolved: Scheme): void {
  const meta = document.querySelector('meta[name="color-scheme"]');
  if (meta) {
    meta.setAttribute('content', override ?? 'light dark');
  }
  const root = document.documentElement;
  root.classList.toggle('dark', resolved === 'dark');
  root.classList.toggle('light', resolved === 'light');
}

function applyThemeColorMeta(palette: PaletteKey, resolved: Scheme): void {
  const meta = document.querySelector('meta[name="theme-color"]');
  if (!meta) return;
  const pal = PALETTES.find((p) => p.id === palette) ?? PALETTES[0];
  meta.setAttribute('content', pal.bg[resolved]);
}

type ViewTransitionDoc = Document & {
  startViewTransition?: (callback: () => void) => { finished: Promise<void> };
};

function runThemeTransition(originEl: HTMLElement | null, update: () => void): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    update();
    return;
  }

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const doc = document as ViewTransitionDoc;

  if (!reducedMotion && typeof doc.startViewTransition === 'function') {
    const rect = originEl?.getBoundingClientRect();
    const x = rect ? rect.left + rect.width / 2 : window.innerWidth / 2;
    const y = rect ? rect.top + rect.height / 2 : 32;
    const maxRadius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y)
    );
    const root = document.documentElement;
    root.style.setProperty('--vt-x', `${x}px`);
    root.style.setProperty('--vt-y', `${y}px`);
    root.style.setProperty('--vt-r', `${maxRadius}px`);
    root.classList.add('vt-active');

    const vt = doc.startViewTransition(() => {
      flushSync(update);
    });
    vt.finished
      .catch(() => {})
      .finally(() => {
        root.classList.remove('vt-active');
      });
    return;
  }

  if (!reducedMotion) {
    const root = document.documentElement;
    root.classList.add('theme-transitioning');
    update();
    window.setTimeout(() => {
      root.classList.remove('theme-transitioning');
    }, 550);
    return;
  }

  update();
}

const CARD_EASE = [0.16, 1, 0.3, 1] as const;

function FadeWords({
  text,
  className = '',
  baseDelay = 0,
  step = 0.055,
}: {
  text: string;
  className?: string;
  baseDelay?: number;
  step?: number;
}) {
  const words = text.trim().split(/\s+/);
  return (
    <span className={className}>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {words.map((word, idx) => (
          <motion.span
            key={`${word}-${idx}`}
            initial={{ opacity: 0, y: 10 }}
            whileInView={{
              opacity: 1,
              y: 0,
              transition: {
                duration: 0.65,
                delay: baseDelay + idx * step,
                ease: CARD_EASE,
              },
            }}
            viewport={{ once: false, amount: 'some' }}
            className="inline-block"
          >
            {word}
            {idx < words.length - 1 ? '\u00A0' : ''}
          </motion.span>
        ))}
      </span>
    </span>
  );
}

function BrandMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className={className}
      xmlns="http://www.w3.org/2000/svg"
    >
      <rect
        width="64"
        height="64"
        rx="14"
        className="fill-[#F4F6FA] dark:fill-[#0E1116]"
      />
      <rect
        x="0.75"
        y="0.75"
        width="62.5"
        height="62.5"
        rx="13.25"
        strokeWidth="1.5"
        className="stroke-black/15 dark:stroke-white/15"
      />
      <path
        d="M11 43V21L21 33L31 21V43"
        strokeWidth="4.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="stroke-[#111214] dark:stroke-[#F5F6F8]"
      />
      <path
        d="M31 21H53"
        strokeWidth="4.6"
        strokeLinecap="round"
        className="stroke-[#111214] dark:stroke-[#F5F6F8]"
      />
      <path
        d="M44 21V43"
        strokeWidth="4.6"
        strokeLinecap="round"
        className="stroke-[#111214] dark:stroke-[#F5F6F8]"
      />
      <circle
        cx="31"
        cy="21"
        r="3.6"
        strokeWidth="1.2"
        className="stroke-[#F4F6FA] dark:stroke-[#0E1116]"
        style={{ fill: 'var(--p-accent)', opacity: 0.78 }}
      />
      <circle
        cx="53"
        cy="21"
        r="3.7"
        style={{ fill: 'var(--p-accent)' }}
      />
    </svg>
  );
}

function ProjectMedia({
  project,
  lang,
  onZoom,
}: {
  project: ProjectItem;
  lang: Lang;
  onZoom: (img: { src: string; alt: string }) => void;
}) {
  const [mediaIdx, setMediaIdx] = useState<0 | 1>(0);

  if (project.mediaLayout === 'portrait-pair') {
    return (
      <div className="w-full lg:w-[376px] shrink-0 grid grid-cols-2 gap-2.5">
        {[
          { src: project.image, alt: project.title[lang] },
          { src: project.imageSecondary, alt: `${project.title[lang]} Detail` },
        ].map((media) => (
          <button
            key={media.src}
            type="button"
            onClick={() => onZoom(media)}
            aria-label={`Zoom ${media.alt}`}
            className="relative aspect-[9/20] w-full rounded-lg overflow-hidden border border-black/15 dark:border-white/15 bg-[#0b0d10] group/img cursor-zoom-in focus:outline-none"
          >
            <Image
              src={media.src}
              alt={media.alt}
              fill
              loading="eager"
              sizes="(max-width: 1024px) 46vw, 184px"
              className="object-contain group-hover/img:scale-[1.03] transition-transform duration-300"
            />
            <span className="absolute bottom-2 right-2 p-1.5 rounded-md bg-black/75 text-white border border-white/15 opacity-85 sm:opacity-0 sm:group-hover/img:opacity-100 transition-opacity">
              <ZoomIn size={13} aria-hidden="true" />
            </span>
          </button>
        ))}
      </div>
    );
  }

  if (project.mediaLayout === 'square-pair') {
    const items = [
      {
        src: project.image,
        alt: project.title[lang],
        label: project.imageLabels?.[0][lang],
      },
      {
        src: project.imageSecondary,
        alt: `${project.title[lang]} Detail`,
        label: project.imageLabels?.[1][lang],
      },
    ];
    return (
      <div className="w-full lg:w-[376px] shrink-0 grid grid-cols-2 gap-2.5">
        {items.map((media) => (
          <button
            key={media.src}
            type="button"
            onClick={() => onZoom({ src: media.src, alt: media.alt })}
            aria-label={`Zoom ${media.alt}`}
            className="relative aspect-square w-full rounded-lg overflow-hidden border border-black/15 dark:border-white/15 bg-[#0b0d10] group/img cursor-zoom-in focus:outline-none"
          >
            <Image
              src={media.src}
              alt={media.alt}
              fill
              sizes="(max-width: 1024px) 46vw, 184px"
              className="object-cover group-hover/img:scale-[1.03] transition-transform duration-300"
            />
            {media.label && (
              <span className="absolute top-2 left-2 px-2 py-0.5 rounded bg-black/75 text-[11px] font-mono text-white/90 border border-white/10">
                {media.label}
              </span>
            )}
            <span className="absolute bottom-2 right-2 p-1.5 rounded-md bg-black/75 text-white border border-white/15 opacity-85 sm:opacity-0 sm:group-hover/img:opacity-100 transition-opacity">
              <ZoomIn size={13} aria-hidden="true" />
            </span>
          </button>
        ))}
      </div>
    );
  }

  const activeSrc = mediaIdx === 0 ? project.image : project.imageSecondary;
  const activeLabel =
    mediaIdx === 0
      ? project.imageLabels?.[0][lang] ?? 'View 1'
      : project.imageLabels?.[1][lang] ?? 'View 2';
  const activeAlt = `${project.title[lang]} — ${activeLabel}`;
  const isPhotoSlide = activeSrc.endsWith('.jpg');

  return (
    <div className="w-full lg:w-[376px] shrink-0 space-y-2">
      <button
        type="button"
        onClick={() => onZoom({ src: activeSrc, alt: activeAlt })}
        aria-label={`Zoom ${activeAlt}`}
        className="relative aspect-[4/3] w-full rounded-lg overflow-hidden border border-black/15 dark:border-white/15 bg-[#0b0d10] group/img cursor-zoom-in block focus:outline-none"
      >
        <Image
          src={activeSrc}
          alt={activeAlt}
          fill
          loading="eager"
          sizes="(max-width: 1024px) 92vw, 376px"
          className={`${
            isPhotoSlide ? 'object-cover object-center' : 'object-contain p-1'
          } group-hover/img:scale-[1.02] transition-transform duration-300`}
        />
        <span className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1.5 px-2 py-1 rounded-md bg-black/80 text-white text-[11px] font-mono border border-white/15 opacity-90 sm:opacity-0 sm:group-hover/img:opacity-100 transition-opacity">
          <ZoomIn size={12} aria-hidden="true" />
          <span>Zoom</span>
        </span>
      </button>

      <div
        role="group"
        aria-label={`${project.title[lang]} views`}
        className="grid grid-cols-2 gap-1.5 p-1 rounded-lg bg-black/[0.04] dark:bg-white/[0.04] border border-black/[0.08] dark:border-white/[0.1]"
      >
        {([0, 1] as const).map((idx) => {
          const label =
            idx === 0
              ? project.imageLabels?.[0][lang] ?? '01'
              : project.imageLabels?.[1][lang] ?? '02';
          const selected = mediaIdx === idx;
          return (
            <button
              key={idx}
              type="button"
              aria-pressed={selected}
              onClick={() => setMediaIdx(idx)}
              className={`min-h-[34px] px-2.5 py-1 rounded-md text-[12px] font-mono transition-colors ${
                selected
                  ? 'bg-p-btn-bg text-p-btn-ink font-semibold'
                  : 'text-p-text/70 hover:text-p-text'
              }`}
            >
              {label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default function Home() {
  const resolvedTheme = useSyncExternalStore(
    subscribeTheme,
    getThemeSnapshot,
    getThemeServerSnapshot
  );
  const lang = useSyncExternalStore(subscribeLang, getLangSnapshot, getLangServerSnapshot);
  const palette = useSyncExternalStore<PaletteKey>(subscribePalette, getStoredPalette, () => 'lime');
  const [paletteMenuOpen, setPaletteMenuOpen] = useState(false);
  const paletteMenuRef = useRef<HTMLDivElement | null>(null);
  const [activeTab, setActiveTab] = useState<TabKey>('all');
  const [infraTab, setInfraTab] = useState<InfraTabKey>('fleet');
  const [cronFilter, setCronFilter] = useState<CronFilterKey>('all');
  const [activeSection, setActiveSection] = useState<SectionId | null>(null);
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [lightboxImage, setLightboxImage] = useState<{ src: string; alt: string } | null>(null);

  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const dialogContentRef = useRef<HTMLDivElement | null>(null);
  const pressedOutsideRef = useRef(false);
  const spotlightRef = useRef<HTMLDivElement | null>(null);

  const { scrollYProgress } = useScroll();
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 110,
    damping: 28,
    restDelta: 0.001,
  });

  useEffect(() => {
    let rafId = 0;
    let nextX = 0;
    let nextY = 0;
    const handlePointerMove = (e: PointerEvent) => {
      nextX = e.clientX;
      nextY = e.clientY;
      if (rafId) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        const el = spotlightRef.current;
        if (el) {
          el.style.setProperty('--mx', `${nextX}px`);
          el.style.setProperty('--my', `${nextY}px`);
        }
      });
    };
    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  useEffect(() => {
    applySchemeToDom(getStoredOverride(), resolvedTheme);
    applyThemeColorMeta(palette, resolvedTheme);
  }, [resolvedTheme, palette]);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  useEffect(() => {
    const ids: SectionId[] = ['projects', 'infra', 'background', 'contact'];
    const els = ids.map((id) => document.getElementById(id)).filter((el): el is HTMLElement => Boolean(el));
    if (els.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible.length > 0) {
          setActiveSection(visible[0].target.id as SectionId);
        } else if (window.scrollY < 300) {
          setActiveSection(null);
        }
      },
      { rootMargin: '-20% 0px -60% 0px', threshold: 0 }
    );

    els.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (lightboxImage) {
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [lightboxImage]);

  const isOutsideDialogContent = (e: React.PointerEvent<HTMLDialogElement>): boolean => {
    const content = dialogContentRef.current;
    if (!content) return true;
    const r = content.getBoundingClientRect();
    return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
  };

  const toggleTheme = (e: React.MouseEvent<HTMLButtonElement>) => {
    const system = getSystemScheme();
    const target: Scheme = resolvedTheme === 'dark' ? 'light' : 'dark';
    const nextOverride: Scheme | null = target === system ? null : target;
    runThemeTransition(e.currentTarget, () => {
      setStoredScheme(nextOverride, target);
      applyThemeColorMeta(palette, target);
    });
  };

  const toggleLang = () => {
    const next: Lang = lang === 'id' ? 'en' : 'id';
    setStoredLang(next);
  };

  const copyEmail = async () => {
    const email = 'marcelturangan2@gmail.com';
    let copied = false;
    try {
      await navigator.clipboard.writeText(email);
      copied = true;
    } catch {
      try {
        const textarea = document.createElement('textarea');
        textarea.value = email;
        textarea.setAttribute('readonly', '');
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        copied = document.execCommand('copy');
        document.body.removeChild(textarea);
      } catch {
        copied = false;
      }
    }
    if (copied) {
      setCopiedEmail(true);
      setTimeout(() => setCopiedEmail(false), 2000);
    }
  };

  const t = translations[lang];

  const activeCronCount = cronJobs.filter((j) => j.status === 'active').length;
  const pausedCronCount = cronJobs.filter((j) => j.status === 'paused').length;
  const agentCronCount = cronJobs.filter((j) => j.mode === 'agent').length;

  const filteredProjects =
    activeTab === 'all' ? projectItems : projectItems.filter((p) => p.categories.includes(activeTab));

  const filteredCrons = cronJobs.filter((job) => {
    if (cronFilter === 'active') return job.status === 'active';
    if (cronFilter === 'paused') return job.status === 'paused';
    if (cronFilter === 'agent') return job.mode === 'agent';
    return true;
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-palette', palette);
  }, [palette]);

  useEffect(() => {
    if (!paletteMenuOpen) return;
    const handleOutside = (e: PointerEvent) => {
      if (paletteMenuRef.current && !paletteMenuRef.current.contains(e.target as Node)) {
        setPaletteMenuOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPaletteMenuOpen(false);
    };
    window.addEventListener('pointerdown', handleOutside);
    window.addEventListener('keydown', handleKey);
    return () => {
      window.removeEventListener('pointerdown', handleOutside);
      window.removeEventListener('keydown', handleKey);
    };
  }, [paletteMenuOpen]);

  const selectPalette = (next: PaletteKey, e: React.MouseEvent<HTMLButtonElement>) => {
    if (next === palette) {
      setPaletteMenuOpen(false);
      return;
    }
    runThemeTransition(e.currentTarget, () => {
      setStoredPalette(next);
      applyThemeColorMeta(next, resolvedTheme);
      setPaletteMenuOpen(false);
    });
  };

  const activePaletteObj = PALETTES.find((p) => p.id === palette) ?? PALETTES[0];

  const btnPrimaryClass =
    'btn-shimmer inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-lg text-sm font-semibold bg-p-btn-bg text-p-btn-ink hover:opacity-95 transition-all duration-200 hover:-translate-y-0.5 hover:scale-[1.02] active:translate-y-px active:scale-[0.97] shadow-sm';

  const btnSecondaryClass =
    'inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 rounded-lg text-sm font-medium bg-p-text/[0.05] backdrop-blur-md border border-p-text/15 text-p-text hover:border-p-accent hover:bg-p-text/[0.09] transition-all duration-200 hover:-translate-y-0.5 hover:scale-[1.02] active:translate-y-px active:scale-[0.97]';

  const navItems: { id: SectionId; href: string; label: string }[] = [
    { id: 'projects', href: '#projects', label: t.nav.projects },
    { id: 'infra', href: '#infra', label: t.nav.infra },
    { id: 'background', href: '#background', label: t.nav.experience },
    { id: 'contact', href: '#contact', label: t.nav.contact },
  ];

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative min-h-screen overflow-x-clip text-p-text transition-colors duration-200">
        {/* Dynamic 4-Stop Marble + 3 Floating Orbs + Cursor Spotlight + Dither Ambient Backdrop */}
        <div className="fixed -inset-[18%] -z-30 lime-marble-bg pointer-events-none" aria-hidden="true" />
        <div
          className="fixed -top-24 -right-24 w-[500px] h-[500px] rounded-full blur-[110px] marble-orb-a -z-20 pointer-events-none"
          aria-hidden="true"
        />
        <div
          className="fixed bottom-[-120px] -left-24 w-[480px] h-[480px] rounded-full blur-[110px] marble-orb-b -z-20 pointer-events-none"
          aria-hidden="true"
        />
        <div
          className="fixed top-[42%] left-[55%] w-[380px] h-[380px] rounded-full blur-[120px] opacity-75 marble-orb-c -z-20 pointer-events-none"
          aria-hidden="true"
        />
        <div
          ref={spotlightRef}
          className="fixed inset-0 -z-20 cursor-spotlight pointer-events-none"
          aria-hidden="true"
        />
        <div className="fixed inset-0 -z-10 lime-dither-overlay pointer-events-none" aria-hidden="true" />

        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:px-4 focus:py-2 focus:rounded-lg focus:bg-p-btn-bg focus:text-p-btn-ink focus:text-sm focus:font-semibold focus:shadow-lg"
        >
          {t.hero.skipToContent}
        </a>

        {/* Frosted Glass Navbar + Scroll Progress Hairline */}
        <header className="glass-nav sticky top-0 z-50 border-b">
          <motion.div
            style={{ scaleX: smoothProgress }}
            className="absolute bottom-0 left-0 right-0 h-[2px] origin-left bg-p-accent pointer-events-none"
            aria-hidden="true"
          />
          <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
            <a href="#" className="flex items-center gap-3 min-w-0 group">
              <motion.span
                whileHover={{ rotate: -8, scale: 1.08 }}
                transition={{ type: 'spring', stiffness: 360, damping: 18 }}
                className="shrink-0 inline-flex"
              >
                <BrandMark className="w-9 h-9" />
              </motion.span>
              <div className="min-w-0">
                <span className="font-display font-semibold text-sm tracking-tight block truncate text-p-text group-hover:text-p-accent transition-colors">
                  Marcelino M. Turangan
                </span>
                <span className="text-[12.5px] sm:text-[13px] text-p-text/65 font-mono block -mt-0.5 truncate">
                  <span className="sm:hidden">{t.hero.locationShort}</span>
                  <span className="hidden sm:inline">{t.hero.location}</span>
                </span>
              </div>
            </a>

            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <nav aria-label="Primary" className="hidden md:flex items-center gap-5 text-sm font-medium">
                {navItems.map((item) => {
                  const isActive = activeSection === item.id;
                  return (
                    <a
                      key={item.id}
                      href={item.href}
                      className={`relative py-1 transition-colors ${
                        isActive
                          ? 'text-p-accent font-semibold'
                          : 'text-p-text/75 hover:text-p-text'
                      }`}
                    >
                      {item.label}
                      {isActive && (
                        <motion.span
                          layoutId="nav-active-underline"
                          transition={{ type: 'spring', stiffness: 240, damping: 30 }}
                          className="absolute left-0 right-0 -bottom-0.5 h-[2px] rounded-full bg-p-accent"
                          aria-hidden="true"
                        />
                      )}
                    </a>
                  );
                })}
              </nav>

              <span
                className="hidden md:block w-px h-4 bg-p-text/15 mx-1.5"
                aria-hidden="true"
              />

              {/* 7-Palette Folder Paper Theme Picker */}
              <div ref={paletteMenuRef} className="relative">
                <button
                  type="button"
                  onClick={() => setPaletteMenuOpen((v) => !v)}
                  aria-expanded={paletteMenuOpen}
                  aria-haspopup="menu"
                  aria-label={t.nav.themePickerAria}
                  title={`${t.nav.themePickerAria}: ${activePaletteObj.name}`}
                  className="min-h-[40px] px-2.5 py-1.5 rounded-md bg-p-text/[0.05] border border-p-text/15 text-[13px] font-mono font-medium hover:border-p-accent transition-all duration-150 active:scale-[0.985] inline-flex items-center gap-1.5"
                >
                  <Palette size={14} aria-hidden="true" />
                  <span
                    className="w-2.5 h-2.5 rounded-full border border-p-text/25 shrink-0"
                    style={{ background: activePaletteObj.stops[2] }}
                    aria-hidden="true"
                  />
                  <span className="hidden lg:inline">{activePaletteObj.name}</span>
                </button>

                <AnimatePresence>
                  {paletteMenuOpen && (
                    <motion.div
                      role="menu"
                      aria-label={t.nav.themeMenuAria}
                      initial={{ opacity: 0, y: 8, scale: 0.96 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 6, scale: 0.97 }}
                      transition={{ duration: 0.22, ease: CARD_EASE }}
                      className="bg-p-bg/95 backdrop-blur-xl absolute right-0 mt-2 w-60 rounded-xl border border-p-text/15 p-2 z-[70] shadow-2xl"
                    >
                      <div className="px-2 py-1.5 text-[11px] font-mono uppercase tracking-wider text-p-text/60 flex items-center justify-between">
                        <span>{t.nav.themeMenuTitle}</span>
                        <span>{`${PALETTES.length} ${t.nav.themesUnit}`}</span>
                      </div>
                      <div className="space-y-1">
                        {PALETTES.map((p) => {
                          const isSelected = palette === p.id;
                          return (
                            <button
                              key={p.id}
                              type="button"
                              role="menuitemradio"
                              aria-checked={isSelected}
                              onClick={(e) => selectPalette(p.id, e)}
                              className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-left transition-colors ${
                                isSelected
                                  ? 'bg-p-text/10 font-semibold'
                                  : 'hover:bg-p-text/[0.06]'
                              }`}
                            >
                              <div className="min-w-0">
                                <div className="text-[13px] font-display leading-tight flex items-center gap-1.5">
                                  <span>{p.name}</span>
                                  {isSelected && (
                                    <Check size={13} className="text-p-accent shrink-0" aria-hidden="true" />
                                  )}
                                </div>
                                <div className="text-[10.5px] font-mono text-p-text/60 uppercase">{p.tag}</div>
                              </div>
                              <div className="flex items-center gap-1 shrink-0" aria-hidden="true">
                                {p.stops.map((hex) => (
                                  <span
                                    key={hex}
                                    className="w-3.5 h-3.5 rounded-[4px] border border-p-text/15"
                                    style={{ backgroundColor: hex }}
                                  />
                                ))}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <button
                type="button"
                onClick={toggleLang}
                title={t.nav.switchLang}
                aria-label={t.nav.switchLang}
                className="min-h-[40px] px-2.5 py-1.5 rounded-md bg-p-text/[0.05] border border-p-text/15 text-[13px] font-mono font-medium hover:border-p-accent transition-all duration-150 active:scale-[0.985] inline-flex items-center gap-1.5"
              >
                <Globe size={14} aria-hidden="true" />
                <span>{lang === 'id' ? 'EN' : 'ID'}</span>
              </button>

              <button
                type="button"
                onClick={toggleTheme}
                aria-label={resolvedTheme === 'dark' ? t.nav.switchToLight : t.nav.switchToDark}
                className="min-h-[40px] min-w-[40px] p-2 rounded-md bg-p-text/[0.05] border border-p-text/15 hover:border-p-accent transition-all duration-150 active:scale-[0.985] inline-flex items-center justify-center"
              >
                <Sun size={16} className="hidden dark:block" aria-hidden="true" />
                <Moon size={16} className="block dark:hidden" aria-hidden="true" />
              </button>

              <a
                href="https://wa.me/628979360724?text=Halo%20Marcelino,%20saya%20tertarik%20dengan%20portofolio%20Anda"
                target="_blank"
                rel="noopener noreferrer"
                className="hidden sm:inline-flex items-center justify-center gap-1.5 min-h-[40px] text-sm font-semibold px-3.5 py-1.5 rounded-md bg-p-btn-bg text-p-btn-ink hover:opacity-90 transition-all duration-150 hover:-translate-y-px active:translate-y-px active:scale-[0.985]"
              >
                <MessageSquare size={14} aria-hidden="true" />
                <span>{t.nav.hireMe}</span>
              </a>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="max-w-6xl mx-auto px-4 sm:px-6 pt-6 sm:pt-10 lg:pt-12 pb-16 sm:pb-20">
          {/* Hero Section — immediately visible on SSR/first-paint for fast LCP */}
          <section className="mb-16 sm:mb-20">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-[12.5px] sm:text-[13px] font-mono bg-p-text/[0.05] backdrop-blur-md border border-p-text/15 text-p-text/85 mb-5 sm:mb-6">
              <span className="relative flex h-2 w-2 shrink-0" aria-hidden="true">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-p-accent opacity-60" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-p-accent" />
              </span>
              <span>{t.hero.badge}</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-7 lg:gap-10 items-center mb-8 sm:mb-10">
              <div className="md:col-span-8">
                <h1
                  id="main-content"
                  tabIndex={-1}
                  className="font-display text-[32px] sm:text-5xl lg:text-[50px] font-semibold tracking-[-0.035em] leading-[1.1] mb-4 sm:mb-5"
                >
                  {t.hero.titlePart1}
                  <span className="text-p-text/65">
                    {t.hero.titlePart2}
                    <span className="whitespace-nowrap">{t.hero.titlePart3}</span>
                  </span>
                </h1>
                <p className="text-base sm:text-[17px] text-p-text/80 leading-relaxed max-w-2xl mb-6">
                  {t.hero.description}
                </p>

                {/* Max 2 Primary Hero Buttons */}
                <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-3 mb-4 sm:mb-5">
                  <a
                    href="/CV_Marcelino_M_Turangan.pdf"
                    download="CV_Marcelino_M_Turangan.pdf"
                    className={btnPrimaryClass}
                  >
                    <Download size={16} aria-hidden="true" />
                    <span>{t.hero.downloadCv}</span>
                  </a>
                  <a
                    href="https://wa.me/628979360724?text=Halo%20Marcelino,%20saya%20tertarik%20dengan%20portofolio%20Anda"
                    target="_blank"
                    rel="noopener noreferrer"
                    className={btnSecondaryClass}
                  >
                    <MessageSquare size={16} aria-hidden="true" />
                    <span>{t.hero.whatsapp}</span>
                    <ArrowUpRight size={14} className="opacity-60 hidden sm:inline" aria-hidden="true" />
                  </a>
                </div>

                {/* Secondary Plain Text Links */}
                <div className="flex flex-wrap items-center gap-x-4 sm:gap-x-5 gap-y-1 text-[13px] sm:text-sm font-mono text-p-text/75">
                  <button
                    type="button"
                    onClick={copyEmail}
                    aria-label={t.contact.copyEmail}
                    className="inline-flex items-center gap-1.5 min-h-[40px] hover:text-p-accent hover:underline underline-offset-4 transition-colors"
                  >
                    {copiedEmail ? (
                      <Check size={14} className="text-p-accent" aria-hidden="true" />
                    ) : (
                      <Copy size={14} aria-hidden="true" />
                    )}
                    <span>{copiedEmail ? t.hero.emailCopied : t.hero.copyEmail}</span>
                  </button>
                  <a
                    href="https://github.com/Marcel-mux"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 min-h-[40px] hover:text-p-accent hover:underline underline-offset-4 transition-colors"
                  >
                    <Code2 size={14} aria-hidden="true" />
                    <span>{t.hero.github}</span>
                    <ArrowUpRight size={13} className="opacity-60" aria-hidden="true" />
                  </a>
                  <a
                    href="https://www.threads.net/@marcelt_0"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 min-h-[40px] hover:text-p-accent hover:underline underline-offset-4 transition-colors"
                  >
                    <AtSign size={14} aria-hidden="true" />
                    <span>{t.hero.threads}</span>
                    <ArrowUpRight size={13} className="opacity-60" aria-hidden="true" />
                  </a>
                </div>
              </div>

              {/* Profile Photo Card with breathing palette aura + gentle levitation */}
              <div className="md:col-span-4 relative max-w-[270px] md:max-w-[320px] w-full mx-auto md:ml-auto md:mr-0 group">
                <div className="float-slow relative">
                  <div
                    className="aura-breathe absolute -inset-3 rounded-2xl bg-gradient-to-tr from-p-accent/35 via-p-btn-bg/30 to-transparent blur-2xl -z-10"
                    aria-hidden="true"
                  />
                  <div className="relative aspect-[9/10] w-full rounded-xl overflow-hidden border border-p-accent/35 bg-p-bg shadow-xl">
                    <Image
                      src="/projects/profile.jpg"
                      alt="Marcelino M. Turangan"
                      fill
                      sizes="(max-width: 768px) 270px, 320px"
                      preload
                      className="object-cover object-center group-hover:scale-[1.05] transition-transform duration-500"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Single-line Hairline Metadata Strip */}
            <div className="pt-4 border-t border-p-text/10 grid grid-cols-2 gap-x-4 gap-y-2 sm:flex sm:flex-wrap sm:items-center sm:gap-x-4 sm:gap-y-2 text-[13px] font-mono text-p-text/75">
              {t.hero.metaStrip.map((item, idx) => (
                <motion.span
                  key={item}
                  whileHover={{ y: -2, transition: { duration: 0.16, delay: 0, ease: CARD_EASE } }}
                  transition={{ duration: 0.16, delay: 0, ease: CARD_EASE }}
                  className="inline-flex items-center gap-3 cursor-default"
                >
                  {idx > 0 && (
                    <span className="hidden sm:inline opacity-35" aria-hidden="true">
                      ·
                    </span>
                  )}
                  <span>{item}</span>
                </motion.span>
              ))}
            </div>
          </section>

          {/* 01 / Projects Section */}
          <section id="projects" className="mb-20 sm:mb-24">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-7 pb-4 border-b border-p-text/10">
              <div>
                <motion.span
                  initial={{ opacity: 0 }}
                  whileInView={{ opacity: 1 }}
                  viewport={{ once: false, amount: 'some' }}
                  transition={{ duration: 0.45 }}
                  className="text-[13px] font-mono uppercase tracking-wider text-p-accent block mb-1.5"
                >
                  {t.projects.sectionPre}
                </motion.span>
                <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-[-0.025em]">
                  <FadeWords text={t.projects.sectionTitle} />
                </h2>
              </div>

              {/* Filter Buttons */}
              <div
                role="group"
                aria-label={t.projects.filterAria}
                className="grid grid-cols-2 sm:inline-flex p-1 rounded-lg bg-p-text/[0.04] backdrop-blur-md border border-p-text/15 text-[13px] font-medium w-full sm:w-auto gap-1"
              >
                {(
                  [
                    { key: 'all', label: t.projects.tabs.all },
                    { key: 'ai', label: t.projects.tabs.ai },
                    { key: 'web', label: t.projects.tabs.web },
                    { key: 'linux', label: t.projects.tabs.linux },
                  ] as const
                ).map((tab) => {
                  const isSelected = activeTab === tab.key;
                  return (
                    <button
                      key={tab.key}
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => setActiveTab(tab.key)}
                      className={`relative min-h-[38px] px-3 py-1.5 rounded-md transition-colors duration-150 active:scale-[0.985] text-[13px] font-mono whitespace-nowrap ${
                        isSelected
                          ? 'text-p-btn-ink font-semibold'
                          : 'text-p-text/75 hover:text-p-text'
                      }`}
                    >
                      {isSelected && (
                        <motion.span
                          layoutId="project-filter-pill"
                          transition={{ type: 'spring', stiffness: 240, damping: 30 }}
                          className="absolute inset-0 rounded-md bg-p-btn-bg shadow-sm -z-10"
                          aria-hidden="true"
                        />
                      )}
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Project Rows — cards glide in from alternating sides with soft blur once on scroll */}
            <div className="space-y-6">
              <AnimatePresence mode="popLayout">
                {filteredProjects.map((project, idx) => {
                  const fromX = idx % 2 === 0 ? -52 : 52;
                  return (
                  <motion.article
                    key={project.id}
                    layout
                    initial={{ opacity: 0, x: fromX, filter: 'blur(10px)', scale: 0.96 }}
                    whileInView={{
                      opacity: 1,
                      x: 0,
                      filter: 'blur(0px)',
                      scale: 1,
                      transition: { duration: 0.8, ease: CARD_EASE },
                    }}
                    viewport={{ once: false, amount: 'some' }}
                    exit={{
                      opacity: 0,
                      x: fromX / 2,
                      filter: 'blur(8px)',
                      scale: 0.98,
                      transition: { duration: 0.28, ease: CARD_EASE },
                    }}
                    whileHover={{ y: -5, scale: 1.008, transition: { duration: 0.18, delay: 0, ease: CARD_EASE } }}
                    transition={{ duration: 0.18, delay: 0, ease: CARD_EASE }}
                    className="glass-card glass-sheen rounded-xl p-4 sm:p-6 lg:p-7 border border-p-text/15 hover:border-p-accent/50 transition-colors duration-200 group"
                  >
                    {/* Mobile Header (shown above media on < lg so user sees title immediately) */}
                    <div className="lg:hidden mb-4">
                      <div className="text-[12.5px] font-mono tracking-wide text-p-accent uppercase mb-1">
                        {project.tag[lang]}
                      </div>
                      <h3 className="font-display text-xl font-semibold tracking-tight">
                        {project.title[lang]}
                      </h3>
                    </div>

                    <div className="flex flex-col lg:flex-row gap-6 lg:gap-8 items-start">
                      <ProjectMedia
                        project={project}
                        lang={lang}
                        onZoom={(img) => setLightboxImage(img)}
                      />

                      {/* Content with subtle staggered fade-in */}
                      <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        whileInView={{
                          opacity: 1,
                          y: 0,
                          transition: { duration: 0.65, delay: 0.14, ease: CARD_EASE },
                        }}
                        viewport={{ once: false, amount: 'some' }}
                        className="w-full flex-1 min-w-0"
                      >
                        <div className="hidden lg:block">
                          <div className="text-[13px] font-mono tracking-wide text-p-accent uppercase mb-1.5">
                            {project.tag[lang]}
                          </div>

                          <h3 className="font-display text-2xl font-semibold tracking-tight mb-2.5">
                            {project.title[lang]}
                          </h3>
                        </div>

                        <p className="text-base text-p-text/80 leading-relaxed mb-4">
                          {project.desc[lang]}
                        </p>

                        <div className="py-2.5 border-y border-p-text/10 text-[13.5px] font-medium text-p-text/80 mb-4">
                          {project.metrics[lang]}
                        </div>

                        <div className="flex flex-wrap gap-1.5 mb-5">
                          {project.chips.map((chip, cIdx) => (
                            <motion.span
                              key={chip}
                              initial={{ opacity: 0, scale: 0.88, y: 6 }}
                              whileInView={{
                                opacity: 1,
                                scale: 1,
                                y: 0,
                                transition: { duration: 0.42, delay: 0.08 + cIdx * 0.05, ease: CARD_EASE },
                              }}
                              viewport={{ once: false, amount: 'some' }}
                              whileHover={{ y: -2, scale: 1.06, transition: { duration: 0.16, delay: 0, ease: CARD_EASE } }}
                              transition={{ duration: 0.16, delay: 0, ease: CARD_EASE }}
                              className="text-[12.5px] font-mono px-2 py-0.5 rounded bg-p-text/[0.05] border border-p-text/10 text-p-text/85 cursor-default"
                            >
                              {chip}
                            </motion.span>
                          ))}
                        </div>

                        <div className="flex flex-wrap gap-3">
                          <a
                            href={project.github}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={btnPrimaryClass}
                          >
                            <Code2 size={15} aria-hidden="true" />
                            <span>{t.projects.viewCode}</span>
                            <ArrowUpRight size={14} className="opacity-70" aria-hidden="true" />
                          </a>
                          {project.live && (
                            <a
                              href={project.live}
                              target="_blank"
                              rel="noopener noreferrer"
                              className={btnSecondaryClass}
                            >
                              <span>{t.projects.livePreview}</span>
                              <ArrowUpRight size={14} className="opacity-70" aria-hidden="true" />
                            </a>
                          )}
                        </div>
                      </motion.div>
                    </div>
                  </motion.article>
                  );
                })}
              </AnimatePresence>
            </div>
          </section>

          {/* 02 / Ops Console & Infrastructure */}
          <section id="infra" className="mb-20 sm:mb-24">
            <div className="mb-7">
              <motion.span
                initial={{ opacity: 0 }}
                whileInView={{ opacity: 1 }}
                viewport={{ once: false, amount: 'some' }}
                transition={{ duration: 0.45 }}
                className="text-[13px] font-mono uppercase tracking-wider text-p-accent block mb-1.5"
              >
                {t.infra.sectionPre}
              </motion.span>
              <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-[-0.025em] mb-2">
                <FadeWords text={t.infra.sectionTitle} />
              </h2>
              <motion.p
                initial={{ opacity: 0, y: 8 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: false, amount: 'some' }}
                transition={{ duration: 0.5, delay: 0.14, ease: CARD_EASE }}
                className="text-base text-p-text/75 max-w-2xl leading-relaxed"
              >
                {t.infra.sectionDesc}
              </motion.p>
            </div>

            {/* Unified Ops Console Panel */}
            <motion.div
              initial={{ opacity: 0, x: -40, filter: 'blur(8px)', scale: 0.98 }}
              whileInView={{
                opacity: 1,
                x: 0,
                filter: 'blur(0px)',
                scale: 1,
                transition: { duration: 0.72, ease: CARD_EASE },
              }}
              viewport={{ once: false, amount: 'some' }}
              className="glass-card rounded-xl border border-p-text/15 overflow-hidden"
            >
              {/* Top Console Status Bar */}
              <div className="px-4 sm:px-5 py-3 border-b border-p-text/10 bg-p-text/[0.03] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 text-[13px] font-mono">
                  <span className="relative flex h-2 w-2 shrink-0" aria-hidden="true">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-p-accent opacity-70" />
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-p-accent" />
                  </span>
                  <span className="text-p-text font-medium">{t.infra.consoleHost}</span>
                </div>
                <div className="text-[13px] font-mono text-p-text/70 tabular-nums">
                  {t.infra.consoleSummary}
                </div>
              </div>

              {/* Console Navigation Tabs */}
              <div
                role="tablist"
                aria-label="Infrastructure views"
                className="flex flex-wrap border-b border-p-text/10 bg-p-bg/40 px-2 sm:px-4 gap-1 max-w-full"
              >
                {(
                  [
                    { key: 'fleet', label: `${t.infra.tabs.fleet} (${cloudFleetNodes.length})` },
                    { key: 'services', label: `${t.infra.tabs.services} (${liveServices.length})` },
                    { key: 'mesh', label: `${t.infra.tabs.mesh} (${meshNodes.length})` },
                    { key: 'cron', label: `${t.infra.tabs.cron} (${cronJobs.length})` },
                    { key: 'gateway', label: t.infra.tabs.gateway },
                  ] as const
                ).map((tab) => {
                  const active = infraTab === tab.key;
                  return (
                    <button
                      key={tab.key}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setInfraTab(tab.key)}
                      className={`relative min-h-[44px] px-3 sm:px-3.5 py-2.5 text-[13px] font-mono whitespace-nowrap transition-colors ${
                        active
                          ? 'text-p-accent font-semibold'
                          : 'text-p-text/65 hover:text-p-text'
                      }`}
                    >
                      {tab.label}
                      {active && (
                        <motion.span
                          layoutId="infra-tab-underline"
                          transition={{ type: 'spring', stiffness: 240, damping: 30 }}
                          className="absolute bottom-0 left-0 right-0 h-[2px] bg-p-accent"
                          aria-hidden="true"
                        />
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Console Tab Content — smooth slide + deblur transition on tab change */}
              <div role="tabpanel" className="p-0 overflow-hidden">
                <AnimatePresence mode="wait" initial={false}>
                  <motion.div
                    key={infraTab}
                    initial={{ opacity: 0, x: 20, filter: 'blur(6px)' }}
                    animate={{ opacity: 1, x: 0, filter: 'blur(0px)' }}
                    exit={{ opacity: 0, x: -20, filter: 'blur(6px)' }}
                    transition={{ duration: 0.35, ease: CARD_EASE }}
                  >
                {infraTab === 'fleet' && (
                  <div className="divide-y divide-p-text/10">
                    <div className="hidden md:grid md:grid-cols-[minmax(190px,1.1fr)_minmax(250px,1.45fr)_minmax(260px,1.65fr)_135px] gap-4 px-5 py-2.5 text-[13px] font-mono font-medium text-p-text/65 bg-p-text/[0.025]">
                      <div>{t.infra.headers.node}</div>
                      <div>{t.infra.headers.spec}</div>
                      <div>{t.infra.headers.role}</div>
                      <div className="text-right">{t.infra.headers.status}</div>
                    </div>
                    {cloudFleetNodes.map((node) => {
                      const specChunks = node.spec.split(' · ');
                      return (
                        <div
                          key={node.id}
                          className="grid grid-cols-1 md:grid-cols-[minmax(190px,1.1fr)_minmax(250px,1.45fr)_minmax(260px,1.65fr)_135px] gap-2 md:gap-4 px-4 sm:px-5 py-3.5 items-start hover:bg-p-text/[0.03] transition-colors"
                        >
                          <div className="min-w-0">
                            <div className="text-sm font-medium text-p-text">
                              {node.name}
                            </div>
                            <div className="text-[13px] font-mono text-p-text/60 mt-0.5">
                              {node.provider}
                            </div>
                          </div>
                          <div className="min-w-0">
                            <div className="text-[13px] font-mono text-p-text/85 tabular-nums flex flex-wrap gap-x-1.5 gap-y-0.5">
                              {specChunks.map((chunk, i) => (
                                <span key={chunk} className="whitespace-nowrap">
                                  {i > 0 && (
                                    <span className="text-p-text/35 mr-1.5" aria-hidden="true">
                                      ·
                                    </span>
                                  )}
                                  {chunk}
                                </span>
                              ))}
                            </div>
                            <div className="text-[13px] font-mono text-p-text/60 mt-1">
                              {node.os}
                            </div>
                          </div>
                          <div className="text-sm text-p-text/75 leading-relaxed">
                            {node.role[lang]}
                          </div>
                          <div className="md:text-right">
                            <span
                              className={`text-[12.5px] font-mono px-2.5 py-0.5 rounded inline-flex items-center gap-1.5 whitespace-nowrap ${
                                node.statusType === 'online'
                                  ? 'bg-emerald-500/12 text-emerald-800 dark:text-emerald-300 border border-emerald-500/25'
                                  : node.statusType === 'watchdog'
                                    ? 'bg-p-accent/15 text-p-accent border border-p-accent/30'
                                    : node.statusType === 'autowake'
                                      ? 'bg-amber-500/15 text-amber-900 dark:text-amber-200 border border-amber-500/30'
                                      : 'bg-p-text/[0.06] text-p-text/75 border border-p-text/15'
                              }`}
                            >
                              <span
                                className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                                  node.statusType === 'online'
                                    ? 'bg-emerald-500'
                                    : node.statusType === 'watchdog'
                                      ? 'bg-p-accent'
                                      : node.statusType === 'autowake'
                                        ? 'bg-amber-500'
                                        : 'bg-p-text/45'
                                }`}
                                aria-hidden="true"
                              />
                              {node.statusLabel[lang]}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {infraTab === 'services' && (
                  <div className="divide-y divide-p-text/10">
                    <div className="hidden sm:grid sm:grid-cols-12 gap-4 px-5 py-2.5 text-[13px] font-mono font-medium text-p-text/65 bg-p-text/[0.025]">
                      <div className="col-span-4">{t.infra.headers.service}</div>
                      <div className="col-span-6">{t.infra.headers.desc}</div>
                      <div className="col-span-2 text-right">{t.infra.headers.bind}</div>
                    </div>
                    {liveServices.map((s) => (
                      <div
                        key={s.name}
                        className="grid grid-cols-1 sm:grid-cols-12 gap-1.5 sm:gap-4 px-4 sm:px-5 py-3 items-start hover:bg-p-text/[0.03] transition-colors"
                      >
                        <div className="sm:col-span-4 font-mono text-[13px] text-p-text flex items-center gap-2 min-w-0">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" aria-hidden="true" />
                          <span className="truncate">{s.name}</span>
                        </div>
                        <div className="sm:col-span-6 text-sm text-p-text/75">{s.desc[lang]}</div>
                        <div className="sm:col-span-2 sm:text-right">
                          <span className="font-mono text-[13px] px-2 py-0.5 rounded bg-p-text/[0.05] border border-p-text/10 text-p-text/75 tabular-nums">
                            {s.port}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {infraTab === 'mesh' && (
                  <div>
                    <div className="divide-y divide-p-text/10">
                      <div className="hidden sm:grid sm:grid-cols-12 gap-4 px-5 py-2.5 text-[13px] font-mono font-medium text-p-text/65 bg-p-text/[0.025]">
                        <div className="col-span-3">{t.infra.headers.host}</div>
                        <div className="col-span-5">{t.infra.headers.hardware}</div>
                        <div className="col-span-4">{t.infra.headers.role}</div>
                      </div>
                      {meshNodes.map((n) => (
                        <div
                          key={n.host}
                          className="grid grid-cols-1 sm:grid-cols-12 gap-1 sm:gap-4 px-4 sm:px-5 py-3 items-start hover:bg-p-text/[0.03] transition-colors"
                        >
                          <div className="sm:col-span-3 flex items-center gap-2 font-mono text-[13px] text-p-text">
                            <span
                              aria-hidden="true"
                              className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                                n.status === 'online'
                                  ? 'bg-emerald-500'
                                  : n.status === 'edge'
                                    ? 'bg-amber-500/80'
                                    : 'bg-p-text/40'
                              }`}
                            />
                            {n.host}
                          </div>
                          <div className="sm:col-span-5 text-[13px] font-mono text-p-text/70">{n.spec}</div>
                          <div className="sm:col-span-4 text-sm text-p-text/75">{n.role[lang]}</div>
                        </div>
                      ))}
                    </div>
                    <div className="px-4 sm:px-5 py-3 border-t border-p-text/10 bg-p-text/[0.025] flex items-center gap-2 text-[13px] font-mono text-p-text/70">
                      <Terminal size={14} aria-hidden="true" />
                      <span>{t.infra.cronSummary}</span>
                    </div>
                  </div>
                )}

                {infraTab === 'cron' && (
                  <div>
                    {/* Quick Cronjob Filter Bar */}
                    <div className="px-4 sm:px-5 py-2.5 border-b border-p-text/10 bg-p-text/[0.02] flex flex-wrap items-center gap-1.5">
                      {(
                        [
                          { key: 'all', label: `${t.infra.cronFilters.all} (${cronJobs.length})` },
                          { key: 'active', label: `${t.infra.cronFilters.active} (${activeCronCount})` },
                          { key: 'agent', label: `${t.infra.cronFilters.agent} (${agentCronCount})` },
                          { key: 'paused', label: `${t.infra.cronFilters.paused} (${pausedCronCount})` },
                        ] as const
                      ).map((f) => {
                        const selected = cronFilter === f.key;
                        return (
                          <button
                            key={f.key}
                            type="button"
                            aria-pressed={selected}
                            onClick={() => setCronFilter(f.key)}
                            className={`min-h-[32px] px-2.5 py-1 rounded-md text-[12px] font-mono transition-colors ${
                              selected
                                ? 'bg-p-btn-bg text-p-btn-ink font-semibold'
                                : 'bg-p-text/[0.05] text-p-text/75 hover:text-p-text border border-p-text/10'
                            }`}
                          >
                            {f.label}
                          </button>
                        );
                      })}
                    </div>

                    <div className="divide-y divide-p-text/10">
                      <div className="hidden md:grid md:grid-cols-[minmax(250px,1.45fr)_125px_minmax(280px,1.8fr)_155px] gap-4 px-5 py-2.5 text-[13px] font-mono font-medium text-p-text/65 bg-p-text/[0.025]">
                        <div>{t.infra.headers.job}</div>
                        <div>{t.infra.headers.schedule}</div>
                        <div>{t.infra.headers.desc}</div>
                        <div className="text-right">{t.infra.headers.target}</div>
                      </div>
                      {filteredCrons.map((job) => (
                        <div
                          key={job.id}
                          className="grid grid-cols-1 md:grid-cols-[minmax(250px,1.45fr)_125px_minmax(280px,1.8fr)_155px] gap-2 md:gap-4 px-4 sm:px-5 py-3 items-start hover:bg-p-text/[0.03] transition-colors"
                        >
                          <div className="min-w-0">
                            <div className="flex items-start gap-2 text-sm font-medium text-p-text">
                              <span
                                aria-hidden="true"
                                className={`w-1.5 h-1.5 rounded-full shrink-0 mt-1.5 ${
                                  job.status === 'active' ? 'bg-emerald-500' : 'bg-amber-500'
                                }`}
                              />
                              <span>{job.name[lang]}</span>
                            </div>
                            <div className="pl-3.5 mt-1">
                              <span
                                className={`text-[11.5px] font-mono px-1.5 py-0.5 rounded inline-block ${
                                  job.mode === 'agent'
                                    ? 'bg-p-accent/15 text-p-accent border border-p-accent/30'
                                    : 'bg-p-text/[0.05] text-p-text/65 border border-p-text/10'
                                }`}
                              >
                                {job.mode === 'agent' ? 'AI Agent' : 'Script · No-Token'}
                              </span>
                            </div>
                          </div>
                          <div>
                            <span className="font-mono text-[13px] px-2 py-0.5 rounded bg-p-text/[0.05] border border-p-text/10 text-p-text/85 tabular-nums inline-block whitespace-nowrap">
                              {job.schedule}
                            </span>
                          </div>
                          <div className="text-sm text-p-text/75 leading-relaxed">
                            {job.desc[lang]}
                          </div>
                          <div className="md:text-right flex flex-wrap md:flex-col md:items-end gap-1.5">
                            <span className="text-[12.5px] font-mono text-p-text/65">
                              {job.target}
                            </span>
                            <span
                              className={`text-[12px] font-mono px-2 py-0.5 rounded inline-flex items-center ${
                                job.status === 'active'
                                  ? 'bg-emerald-500/15 text-emerald-900 dark:text-emerald-200 border border-emerald-500/30'
                                  : 'bg-amber-500/15 text-amber-900 dark:text-amber-200 border border-amber-500/30'
                              }`}
                            >
                              {job.status === 'active' ? 'Active' : 'Paused'}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                    <div className="px-4 sm:px-5 py-3 border-t border-p-text/10 bg-p-text/[0.025] flex items-center gap-2 text-[13px] font-mono text-p-text/70">
                      <Terminal size={14} aria-hidden="true" />
                      <span>
                        {`${activeCronCount} ${lang === 'id' ? 'aktif' : 'active'} · ${pausedCronCount} paused · ${t.infra.cronFooterSuffix}`}
                      </span>
                    </div>
                  </div>
                )}

                {infraTab === 'gateway' && (
                  <div className="p-5 sm:p-6">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
                      <div className="flex items-center gap-2">
                        <Cpu size={16} className="text-p-accent" aria-hidden="true" />
                        <h3 className="text-base font-medium">{t.infra.aiGatewayTitle}</h3>
                      </div>
                      <span className="text-[13px] font-mono text-p-text/70">
                        {t.infra.aiGatewayDesc}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {[
                        'Antigravity OAuth ×8',
                        'OpenAI-Compatible ×7',
                        'CodeBuddy ×2',
                        'Qoder ×2',
                        'Cloudflare AI',
                        'OpenRouter',
                        'TokenHarbor',
                        'Combos: MODELSPAN · Hydrogen · 3.8F_GG · Bansos_men · Argon',
                      ].map((textTag, idx) => (
                        <motion.span
                          key={textTag}
                          initial={{ opacity: 0, scale: 0.9, y: 6 }}
                          animate={{
                            opacity: 1,
                            scale: 1,
                            y: 0,
                            transition: { duration: 0.28, delay: idx * 0.035, ease: CARD_EASE },
                          }}
                          whileHover={{ y: -2, scale: 1.04, transition: { duration: 0.16, delay: 0, ease: CARD_EASE } }}
                          transition={{ duration: 0.16, delay: 0, ease: CARD_EASE }}
                          className="text-[13px] font-mono px-2.5 py-1 rounded bg-p-text/[0.05] border border-p-text/15 text-p-text/85 cursor-default"
                        >
                          {textTag}
                        </motion.span>
                      ))}
                    </div>
                  </div>
                )}
                  </motion.div>
                </AnimatePresence>
              </div>
            </motion.div>
          </section>

          {/* 03 / Background & Core Stack Matrix */}
          <section id="background" className="mb-16 sm:mb-20">
            <div className="mb-8 pb-4 border-b border-p-text/10">
              <motion.span
                initial={{ opacity: 0 }}
                whileInView={{ opacity: 1 }}
                viewport={{ once: false, amount: 'some' }}
                transition={{ duration: 0.45 }}
                className="text-[13px] font-mono uppercase tracking-wider text-p-accent block mb-1.5"
              >
                {t.experience.sectionPre}
              </motion.span>
              <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-[-0.025em]">
                <FadeWords text={t.experience.sectionTitle} />
              </h2>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 mb-12">
              <div className="lg:col-span-8">
                <div className="divide-y divide-p-text/10">
                  {experienceItems.map((exp, idx) => (
                    <motion.div
                      key={exp.role}
                      initial={{ opacity: 0, x: -32, filter: 'blur(8px)' }}
                      whileInView={{
                        opacity: 1,
                        x: 0,
                        filter: 'blur(0px)',
                        transition: { duration: 0.72, delay: idx * 0.12, ease: CARD_EASE },
                      }}
                      viewport={{ once: false, amount: 'some' }}
                      className={idx === 0 ? 'pb-6' : 'pt-6'}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1 mb-1">
                        <h3 className="font-display text-lg font-semibold tracking-tight">{exp.role}</h3>
                        <span className="text-[13px] font-mono text-p-text/65">
                          {exp.period[lang]}
                        </span>
                      </div>
                      <div className="text-[13px] font-mono text-p-text/65 mb-2.5">
                        {exp.org}
                      </div>
                      <p className="text-base text-p-text/80 leading-relaxed">
                        {exp.summary[lang]}
                      </p>
                    </motion.div>
                  ))}
                </div>
              </div>

              {/* Education & ATS CV Sidebar Card */}
              <motion.div
                initial={{ opacity: 0, x: 40, filter: 'blur(8px)', scale: 0.97 }}
                whileInView={{
                  opacity: 1,
                  x: 0,
                  filter: 'blur(0px)',
                  scale: 1,
                  transition: { duration: 0.75, ease: CARD_EASE },
                }}
                viewport={{ once: false, amount: 'some' }}
                className="lg:col-span-4"
              >
                <div className="float-subtle glass-card glass-sheen rounded-xl border border-p-text/15 p-6 flex flex-col justify-between gap-5">
                  <div>
                    <div className="text-[12.5px] font-mono uppercase tracking-wider text-p-accent mb-1.5">
                      {t.experience.educationTitle}
                    </div>
                    <div className="font-display text-lg font-semibold text-p-text">
                      {t.experience.school}
                    </div>
                    <div className="text-sm text-p-text/70 mt-1">
                      {t.experience.schoolDetail}
                    </div>
                  </div>

                  <div className="pt-4 border-t border-p-text/10">
                    <div className="text-sm text-p-text/70 mb-3">{t.experience.cvPrompt}</div>
                    <a
                      href="/CV_Marcelino_M_Turangan.pdf"
                      download="CV_Marcelino_M_Turangan.pdf"
                      className={`w-full ${btnSecondaryClass}`}
                    >
                      <Download size={15} aria-hidden="true" />
                      <span>{t.experience.downloadFullCv}</span>
                    </a>
                  </div>
                </div>
              </motion.div>
            </div>

            {/* Full-Width Compact Stack Spec Matrix */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: false, amount: 'some' }}
              transition={{ duration: 0.5, ease: CARD_EASE }}
            >
              <h3 className="font-display text-lg sm:text-xl font-semibold tracking-tight mb-4">
                {t.experience.stackTitle}
              </h3>
              <div className="divide-y divide-p-text/10 border-t border-p-text/10">
                {stackRows.map((row, rIdx) => (
                  <motion.div
                    key={row.area.en}
                    initial={{ opacity: 0, x: -28, filter: 'blur(6px)' }}
                    whileInView={{
                      opacity: 1,
                      x: 0,
                      filter: 'blur(0px)',
                      transition: { duration: 0.65, delay: rIdx * 0.1, ease: CARD_EASE },
                    }}
                    viewport={{ once: false, amount: 'some' }}
                    className="py-3.5 flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-6"
                  >
                    <div className="sm:w-48 shrink-0 text-[13px] font-mono font-medium text-p-text/90">
                      {row.area[lang]}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {row.items.map((item, iIdx) => (
                        <motion.span
                          key={item}
                          initial={{ opacity: 0, scale: 0.88, y: 6 }}
                          whileInView={{
                            opacity: 1,
                            scale: 1,
                            y: 0,
                            transition: { duration: 0.42, delay: iIdx * 0.045, ease: CARD_EASE },
                          }}
                          viewport={{ once: false, amount: 'some' }}
                          whileHover={{ y: -3, scale: 1.06, transition: { duration: 0.16, delay: 0, ease: CARD_EASE } }}
                          transition={{ duration: 0.16, delay: 0, ease: CARD_EASE }}
                          className="text-[13px] font-mono px-2.5 py-0.5 rounded bg-p-text/[0.05] border border-p-text/10 text-p-text/85 cursor-default"
                        >
                          {item}
                        </motion.span>
                      ))}
                    </div>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          </section>

          {/* 04 / Editorial Split Contact */}
          <section
            id="contact"
            className="py-12 sm:py-14 border-t border-p-text/10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start"
          >
            <div className="lg:col-span-7">
              <motion.span
                initial={{ opacity: 0 }}
                whileInView={{ opacity: 1 }}
                viewport={{ once: false, amount: 'some' }}
                transition={{ duration: 0.45 }}
                className="text-[13px] font-mono uppercase tracking-wider text-p-accent block mb-2"
              >
                {t.contact.sectionPre}
              </motion.span>
              <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-[-0.025em] mb-3">
                <FadeWords text={t.contact.title} />
              </h2>
              <motion.p
                initial={{ opacity: 0, y: 8 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: false, amount: 'some' }}
                transition={{ duration: 0.5, delay: 0.14, ease: CARD_EASE }}
                className="text-base text-p-text/80 leading-relaxed max-w-xl"
              >
                {t.contact.description}
              </motion.p>
            </div>

            <div className="lg:col-span-5 flex flex-col gap-2.5 lg:items-stretch">
              <motion.a
                initial={{ opacity: 0, x: 36, filter: 'blur(8px)' }}
                whileInView={{
                  opacity: 1,
                  x: 0,
                  filter: 'blur(0px)',
                  transition: { duration: 0.68, delay: 0.05, ease: CARD_EASE },
                }}
                viewport={{ once: false, amount: 'some' }}
                href="https://wa.me/628979360724?text=Halo%20Marcelino,%20saya%20tertarik%20bekerjasama%20untuk%20proyek"
                target="_blank"
                rel="noopener noreferrer"
                className={`${btnPrimaryClass} justify-between`}
              >
                <span className="inline-flex items-center gap-2">
                  <MessageSquare size={16} aria-hidden="true" />
                  <span>{t.contact.chatWa}</span>
                </span>
                <ArrowUpRight size={15} className="opacity-75" aria-hidden="true" />
              </motion.a>

              <motion.button
                initial={{ opacity: 0, x: 36, filter: 'blur(8px)' }}
                whileInView={{
                  opacity: 1,
                  x: 0,
                  filter: 'blur(0px)',
                  transition: { duration: 0.68, delay: 0.15, ease: CARD_EASE },
                }}
                viewport={{ once: false, amount: 'some' }}
                type="button"
                onClick={copyEmail}
                className={`${btnSecondaryClass} justify-between`}
              >
                <span className="inline-flex items-center gap-2 min-w-0 truncate">
                  {copiedEmail ? (
                    <Check size={16} className="text-p-accent shrink-0" aria-hidden="true" />
                  ) : (
                    <Copy size={16} className="shrink-0" aria-hidden="true" />
                  )}
                  <span className="truncate">{copiedEmail ? t.contact.emailCopied : t.contact.copyEmail}</span>
                </span>
              </motion.button>
              <span aria-live="polite" className="sr-only">
                {copiedEmail ? t.contact.emailAriaCopied : ''}
              </span>

              <motion.a
                initial={{ opacity: 0, x: 36, filter: 'blur(8px)' }}
                whileInView={{
                  opacity: 1,
                  x: 0,
                  filter: 'blur(0px)',
                  transition: { duration: 0.68, delay: 0.25, ease: CARD_EASE },
                }}
                viewport={{ once: false, amount: 'some' }}
                href="/CV_Marcelino_M_Turangan.pdf"
                download="CV_Marcelino_M_Turangan.pdf"
                className={`${btnSecondaryClass} justify-between`}
              >
                <span className="inline-flex items-center gap-2">
                  <Download size={16} aria-hidden="true" />
                  <span>{t.contact.downloadCv}</span>
                </span>
              </motion.a>
            </div>
          </section>

          {/* Footer */}
          <motion.footer
            initial={{ opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: false, amount: 'some' }}
            transition={{ duration: 0.6, ease: CARD_EASE }}
            className="pt-8 border-t border-p-text/10 flex flex-col sm:flex-row items-center justify-between text-[13px] text-p-text/70 gap-4"
          >
            <div className="flex items-center gap-3">
              <BrandMark className="w-7 h-7 shrink-0" />
              <span>{t.footer.copyright}</span>
            </div>
            <div className="flex items-center gap-4 font-mono">
              <a
                href="https://github.com/Marcel-mux"
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[44px] inline-flex items-center hover:text-p-text hover:underline underline-offset-4 transition-colors"
              >
                GitHub
              </a>
              <span aria-hidden="true">·</span>
              <a
                href="https://www.threads.net/@marcelt_0"
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[44px] inline-flex items-center hover:text-p-text hover:underline underline-offset-4 transition-colors"
              >
                Threads
              </a>
              <span aria-hidden="true">·</span>
              <a
                href="/CV_Marcelino_M_Turangan.pdf"
                download="CV_Marcelino_M_Turangan.pdf"
                className="min-h-[44px] inline-flex items-center hover:text-p-text hover:underline underline-offset-4 transition-colors"
              >
                CV (PDF)
              </a>
            </div>
          </motion.footer>
        </main>

        {/* Native <dialog> Image Lightbox Modal */}
        <dialog
          ref={dialogRef}
          aria-label={lightboxImage?.alt ?? 'Image preview'}
          onClose={() => setLightboxImage(null)}
          onPointerDown={(e) => {
            pressedOutsideRef.current = isOutsideDialogContent(e);
          }}
          onPointerUp={(e) => {
            if (pressedOutsideRef.current && isOutsideDialogContent(e)) {
              setLightboxImage(null);
            }
          }}
          className="bg-transparent p-4 sm:p-8 max-w-none max-h-none w-full h-full m-0 open:flex items-center justify-center"
        >
          {lightboxImage && (
            <div ref={dialogContentRef} className="relative w-full max-w-5xl h-[85vh]">
              <button
                type="button"
                autoFocus
                onClick={() => setLightboxImage(null)}
                aria-label="Close image preview"
                className="fixed top-4 right-4 z-[110] p-3 rounded-full bg-white/10 hover:bg-white/20 text-white border border-white/20 transition-colors"
              >
                <X size={20} aria-hidden="true" />
              </button>
              <Image
                src={lightboxImage.src}
                alt={lightboxImage.alt}
                fill
                sizes="95vw"
                className="object-contain"
              />
            </div>
          )}
        </dialog>
      </div>
    </MotionConfig>
  );
}
