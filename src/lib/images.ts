import type React from 'react';

export const APP_IMAGES = {
  heroProfessionals: '/assets/images/african_professionals_hero_1785214482092.webp',
  heroOfficeTeam: '/assets/images/cameroon_office_team_1797261938820.webp',
  heroDoualaMeeting: '/assets/images/douala_pme_meeting_1797261940103.webp',
  logo: '/assets/images/mboko_jobs_logo_1785221201633.webp',
  emblemLogo: '/assets/images/mboko_jobs_emblem_logo_1788854670367.webp',
  romaricPortrait: '/assets/images/romaric_portrait_1785319242446.webp',
  thomasPortrait: '/assets/images/thomas_portrait_1785319258090.webp',
} as const;

export const APP_IMAGES_JPG_FALLBACK: Record<string, string> = {
  [APP_IMAGES.heroProfessionals]: '/assets/images/african_professionals_hero_1785214482092.jpg',
  [APP_IMAGES.heroOfficeTeam]: '/assets/images/cameroon_office_team_1797261938820.jpg',
  [APP_IMAGES.heroDoualaMeeting]: '/assets/images/douala_pme_meeting_1797261940103.jpg',
  [APP_IMAGES.logo]: '/assets/images/mboko_jobs_logo_1785221201633.jpg',
  [APP_IMAGES.emblemLogo]: '/assets/images/mboko_jobs_emblem_logo_1788854670367.jpg',
  [APP_IMAGES.romaricPortrait]: '/assets/images/romaric_portrait_1785319242446.jpg',
  [APP_IMAGES.thomasPortrait]: '/assets/images/thomas_portrait_1785319258090.jpg',
};

/**
 * Converts local /assets/images/*.jpg URLs to their ultra-lightweight .webp counterpart
 * when available, while leaving external or already-webp URLs untouched.
 */
export function resolveOptimizedImage(src?: string, fallback: string = APP_IMAGES.heroOfficeTeam): string {
  if (!src || src.includes('unsplash.com')) return fallback;
  if (src.startsWith('/assets/images/') && src.endsWith('.jpg')) {
    const webpCandidate = src.replace(/\.jpg$/i, '.webp');
    if (webpCandidate in APP_IMAGES_JPG_FALLBACK) {
      return webpCandidate;
    }
  }
  return src;
}

/**
 * Safe image onError fallback handler that downgrades .webp -> .jpg or uses a guaranteed local fallback.
 */
export function handleImageFallback(
  e: React.SyntheticEvent<HTMLImageElement>,
  fallback: string = APP_IMAGES.heroOfficeTeam
): void {
  const img = e.currentTarget;
  if (img.dataset.fallbackApplied === 'final') return;

  const currentSrc = img.getAttribute('src') || '';
  if (img.dataset.fallbackApplied !== 'jpg' && currentSrc in APP_IMAGES_JPG_FALLBACK) {
    img.dataset.fallbackApplied = 'jpg';
    img.src = APP_IMAGES_JPG_FALLBACK[currentSrc];
    return;
  }

  img.dataset.fallbackApplied = 'final';
  img.src = APP_IMAGES_JPG_FALLBACK[fallback] || fallback;
}

let heroPreloadStarted = false;

/**
 * Preloads and decodes hero background images & core logos in memory immediately
 * so transitions and first hero render happen with zero network/decode delay.
 */
export function preloadCriticalImages(): void {
  if (heroPreloadStarted || typeof window === 'undefined') return;
  heroPreloadStarted = true;

  const urls = [
    APP_IMAGES.heroProfessionals,
    APP_IMAGES.heroOfficeTeam,
    APP_IMAGES.heroDoualaMeeting,
    APP_IMAGES.logo,
    APP_IMAGES.emblemLogo,
  ];

  urls.forEach((url) => {
    const img = new Image();
    img.decoding = 'async';
    img.src = url;
    if (typeof img.decode === 'function') {
      img.decode().catch(() => {});
    }
  });
}
