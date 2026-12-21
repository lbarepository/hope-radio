// ─── Types ────────────────────────────────────────────────────────────────────

export interface PodcastNode {
  databaseId:                number;
  title:                     string | null;
  excerpt:                   string | null;
  content:                   string | null;
  date:                      string | null;
  featuredImage:             { node: { sourceUrl: string | null } | null } | null;
  podcastAudioUrl:           string | null;
  podcastDuree:              string | null;
  podcastDateEnregistrement: string | null;
  podcastEmission:           { slug: string | null; title: string | null; imageUrl: string | null } | null;
}

export interface GetPodcastsData {
  podcasts: { nodes: PodcastNode[] };
}

// ─── Queries ──────────────────────────────────────────────────────────────────

export const GET_PODCASTS = `
  query GetPodcasts($first: Int!) {
    podcasts(
      first: $first
      where: { status: PUBLISH, orderby: { field: DATE, order: DESC } }
    ) {
      nodes {
        databaseId
        title
        excerpt
        content
        date
        featuredImage { node { sourceUrl } }
        podcastAudioUrl
        podcastDuree
        podcastDateEnregistrement
        podcastEmission { slug title imageUrl }
      }
    }
  }
`;
