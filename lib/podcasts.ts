import { fetchGraphQL }          from '@/lib/wordpress';
import { wpTags }                from '@/lib/revalidateTags';
import { GET_PODCASTS }          from '@/graphql/podcasts';
import type { GetPodcastsData, PodcastNode } from '@/graphql/podcasts';

export interface PodcastEpisode {
  id:            string;
  title:         string;
  description:   string;
  imageUrl:      string;
  audioUrl:      string;
  pubDate:       string;
  duration:      string;
  emissionSlug:  string | null;
  emissionTitle: string | null;
}

/** Nombre max de podcasts récupérés en une requête. */
const PODCASTS_LIMIT = 100;

const NAMED_ENTITIES: Record<string, string> = {
  amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ',
  hellip: '…', rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“', ndash: '–', mdash: '—',
};

/** Retire les balises HTML et décode les entités renvoyées par WordPress. */
function toPlainText(html: string | null | undefined): string {
  if (!html) return '';
  return html
    .replace(/<[^>]*>/g, ' ')
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g,         (_, dec) => String.fromCodePoint(Number(dec)))
    .replace(/&([a-z]+);/gi,      (m, name) => NAMED_ENTITIES[name.toLowerCase()] ?? m)
    .replace(/\s+/g, ' ')
    .trim();
}

function truncateToFirstSentence(text: string): string {
  const firstPeriod = text.indexOf('.');
  return firstPeriod === -1 ? text : text.slice(0, firstPeriod + 1);
}

/** Formate un nombre de secondes au format d'affichage "mn:ss". */
export function formatSeconds(totalSeconds: number): string {
  const safeSeconds = Math.max(0, Math.floor(totalSeconds));
  const minutes = Math.floor(safeSeconds / 60);
  const seconds = safeSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

/**
 * Convertit une durée saisie dans WordPress en secondes. Formats acceptés :
 * secondes brutes ("2700"), "mm:ss", "hh:mm:ss", "1h30", "1h 30min", "45 min".
 */
export function parseDurationToSeconds(duration: string): number {
  const value = duration?.trim().toLowerCase();
  if (!value) return 0;

  if (/^\d+(:\d+){0,2}$/.test(value)) {
    const parts = value.split(':').map(Number);
    if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
    if (parts.length === 2) return parts[0] * 60 + parts[1];
    return parts[0];
  }

  const hours   = /(\d+)\s*h/.exec(value);
  const minutes = /(\d+)\s*(?:min|mn|m)(?![a-z])/.exec(value) ?? /h\s*(\d+)/.exec(value);
  const seconds = /(\d+)\s*(?:s|sec)(?![a-z])/.exec(value);
  return (
    (hours   ? Number(hours[1])   * 3600 : 0) +
    (minutes ? Number(minutes[1]) * 60   : 0) +
    (seconds ? Number(seconds[1])        : 0)
  );
}

/** Normalise une durée vers le format d'affichage "mn:ss". */
export function formatDuration(duration: string): string {
  if (!duration) return '';
  return formatSeconds(parseDurationToSeconds(duration));
}

function toEpisode(node: PodcastNode): PodcastEpisode | null {
  // Un podcast sans audio n'est pas écoutable : on ne l'affiche pas.
  if (!node.podcastAudioUrl) return null;

  // Le CPT podcast ne supporte pas l'extrait : la description vient du contenu.
  const description = toPlainText(node.content);

  return {
    id:            String(node.databaseId),
    title:         toPlainText(node.title),
    description:   truncateToFirstSentence(description),
    imageUrl:      node.featuredImage?.node?.sourceUrl ?? node.podcastEmission?.imageUrl ?? '',
    audioUrl:      node.podcastAudioUrl,
    pubDate:       node.podcastDateEnregistrement ?? node.date ?? '',
    duration:      node.podcastDuree ?? '',
    emissionSlug:  node.podcastEmission?.slug ?? null,
    emissionTitle: node.podcastEmission?.title ? toPlainText(node.podcastEmission.title) : null,
  };
}

/**
 * Récupère les podcasts publiés dans WordPress (CPT `podcast`), du plus récent
 * au plus ancien. Retourne `null` si WordPress est injoignable.
 */
export async function fetchPodcasts(): Promise<PodcastEpisode[] | null> {
  try {
    const data = await fetchGraphQL<GetPodcastsData>(
      GET_PODCASTS,
      { first: PODCASTS_LIMIT },
      { next: { revalidate: 60, tags: [wpTags.podcasts] } },
    );
    return (data.podcasts?.nodes ?? [])
      .map(toEpisode)
      .filter((episode): episode is PodcastEpisode => episode !== null);
  } catch (err) {
    console.error('[podcasts] échec de la récupération des podcasts WordPress :', err);
    return null;
  }
}

/** Filtre les podcasts rattachés à une émission (champ ACF `emission` du podcast). */
export function getEpisodesForEmission(episodes: PodcastEpisode[], slug: string): PodcastEpisode[] {
  return episodes.filter((episode) => episode.emissionSlug === slug);
}
