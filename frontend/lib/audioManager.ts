const STREAM_BASE_URL =
  process.env.NEXT_PUBLIC_STREAM_URL ?? 'https://stream.hoperadio.fr/hoperadio';

export const STREAM_ORIGIN = (() => {
  try { return new URL(STREAM_BASE_URL).origin; } catch { return ''; }
})();

export function buildStreamUrl(url?: string | null): string {
  const base = url ?? STREAM_BASE_URL;
  return `${base}${base.includes('?') ? '&' : '?'}t=${Date.now()}`;
}

/**
 * Prépare l'élément audio pour la source à lire.
 * - Flux en direct : mode CORS anonyme + paramètre anti-cache (proxys mobiles).
 * - Fichier (podcast) : URL telle quelle et sans mode CORS, car les hébergeurs de
 *   MP3 (Castos, médiathèque WP…) n'envoient pas toujours Access-Control-Allow-Origin,
 *   ce qui ferait refuser la lecture par le navigateur.
 */
export function setAudioSource(audio: HTMLAudioElement, url: string | null, isFile: boolean): void {
  if (isFile && url) {
    audio.removeAttribute('crossorigin');
    audio.src = url;
    return;
  }
  audio.crossOrigin = 'anonymous';
  audio.src = buildStreamUrl(url);
}

let _audio: HTMLAudioElement | null = null;

export function getAudio(): HTMLAudioElement {
  if (!_audio) {
    _audio = new Audio();
    _audio.crossOrigin = 'anonymous';
    _audio.preload = 'none';
  }
  return _audio;
}

/**
 * Start buffering before the user clicks — call on hover / touchstart.
 * No-ops if already loading or playing.
 */
export function preWarm(): void {
  if (typeof window === 'undefined') return;
  const audio = getAudio();
  if (audio.getAttribute('src')) return;
  audio.src = buildStreamUrl();
  audio.load();
}

/**
 * Cancel a pre-warm if the user left without clicking.
 * No-ops if playback is active or meaningful data was received.
 */
export function cancelPreWarm(): void {
  const audio = _audio;
  if (!audio || !audio.paused) return;
  audio.src = '';
}
