/**
 * CricHeroes API service
 *
 * CricHeroes uses Next.js _next/data endpoints that need a build ID.
 * In dev: Vite proxy handles CORS + header injection (no Express needed).
 * In prod: Vercel rewrites proxy the requests server-side.
 *
 * All requests go through /api/cricheroes/... which maps to cricheroes.com/...
 */

const API_BASE = '/api/cricheroes';

// Cache the buildId with a TTL — CricHeroes deploys frequently so we refresh every 10 minutes
let cachedBuildId = null;
let buildIdCachedAt = 0;
const BUILD_ID_TTL_MS = 10 * 60 * 1000; // 10 minutes

/**
 * Discover the current Next.js build ID.
 *
 * Strategy: fetch /_next/static/{buildId}/_buildManifest.js by first
 * reading the buildId from the CricHeroes homepage HTML (a public page
 * that doesn't require auth or cookies). The homepage is much more
 * reliably accessible than team-specific pages.
 *
 * Fallback: try a known recent buildId from the _buildManifest discovery.
 */
async function getBuildId() {
  if (cachedBuildId && Date.now() - buildIdCachedAt < BUILD_ID_TTL_MS) return cachedBuildId;

  // Fetch the team page HTML — it contains the buildId in __NEXT_DATA__
  // The Vite proxy injects all required Cloudflare headers automatically.
  // We use the stable team slug URL (no buildId needed for this HTML fetch).
  const res = await fetch(
    `${API_BASE}/team-profile/1698808/sculptor-xi/matches.json?teamId=1698808&tabName=matches`,
    { headers: { accept: '*/*', 'x-nextjs-data': '1' }, cache: 'no-store' },
  );
  if (!res.ok) throw new Error(`Failed to discover buildId: ${res.status}`);

  // This returns HTML (the Next.js page) which embeds __NEXT_DATA__ with buildId
  const text = await res.text();

  const match = text.match(/"buildId"\s*:\s*"([^"]+)"/);
  if (!match) throw new Error('Could not find Next.js buildId');

  cachedBuildId = match[1];
  buildIdCachedAt = Date.now();
  return cachedBuildId;
}

/**
 * Derive a URL-friendly slug from team name.
 * CricHeroes uses lowercase hyphenated names, e.g. "Sculptor XI" → "sculptor-xi"
 */
function toSlug(name = '') {
  return name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
}

/**
 * Fetch a page of matches for a given team.
 *
 * @param {string|number} teamId
 * @param {string} teamSlug  - URL slug (e.g. "sculptor-xi")
 * @param {number} page
 * @returns {Promise<{ matches: object[], nextPage: string|null, teamInfo: object|null }>}
 */
export async function fetchMatches(teamId, teamSlug, page = 1) {
  const buildId = await getBuildId();

  const url =
    `${API_BASE}/_next/data/${buildId}/team-profile/${teamId}/${teamSlug}/matches.json` +
    `?teamId=${teamId}&tabName=matches&page=${page}`;

  const res = await fetch(url, { cache: 'no-store' });
  if (!res.ok) throw new Error(`Failed to fetch matches: ${res.status}`);
  const json = await res.json();

  const pp = json?.pageProps ?? {};
  const matchesNode = pp?.matches ?? {};
  const now = Date.now();

  const matches = (matchesNode?.data ?? []).filter((m) => {
    // Only show matches whose start time is in the future.
    // This applies to all statuses — no past games shown at all.
    const matchTime = new Date(m.match_start_time).getTime();
    return matchTime > now;
  });

  const nextPage = matchesNode?.next_page_url ?? null;

  // Team info lives under pageProps.teamDetails.data
  const teamInfo = pp?.teamDetails?.data ?? null;

  return { matches, nextPage, teamInfo };
}

/**
 * Fetch a single match. We get it from the scorecard page's _next/data,
 * falling back to searching the team's match list.
 *
 * @param {string|number} matchId
 * @param {string|number} teamId   - needed to find the buildId
 * @param {string} teamSlug
 */
export async function fetchMatchById(matchId, teamId, teamSlug) {
  const buildId = await getBuildId();

  // Try the scorecard _next/data endpoint
  const scorecardUrl =
    `${API_BASE}/_next/data/${buildId}/match-detail/${matchId}/scorecard.json` +
    `?matchId=${matchId}&tabName=scorecard`;

  try {
    const res = await fetch(scorecardUrl);
    if (res.ok) {
      const json = await res.json();
      const detail =
        json?.pageProps?.matchDetails ??
        json?.pageProps?.matchDetail ??
        json?.pageProps?.data ??
        null;
      if (detail?.match_id) return detail;
    }
  } catch {
    // fall through to list search
  }

  // Fallback: find the match in the team's match list
  const { matches } = await fetchMatches(teamId, teamSlug, 1);
  const found = matches.find((m) => String(m.match_id) === String(matchId));
  if (found) return found;

  throw new Error(`Match ${matchId} not found`);
}

/**
 * Given only a team ID (no slug), fetch the team page to discover the slug
 * from the redirect or from the embedded JSON.
 *
 * CricHeroes team pages redirect: /team-profile/{id} → /team-profile/{id}/{slug}/matches
 * We read the slug from __NEXT_DATA__.
 */
/**
 * Resolve a team's URL slug by fetching page 1 of their matches JSON.
 * Strategy: fetch with a placeholder slug — CricHeroes uses teamId from
 * the query string, so the slug in the path doesn't matter.
 */
export async function resolveTeamSlug(teamId) {
  const buildId = await getBuildId();

  const url =
    `${API_BASE}/_next/data/${buildId}/team-profile/${teamId}/team/matches.json` +
    `?teamId=${teamId}&tabName=matches`;

  const res = await fetch(url);
  if (!res.ok) throw new Error(`Could not load team ${teamId}: ${res.status}`);
  const json = await res.json();

  const teamName =
    json?.pageProps?.teamDetails?.data?.team_name ??
    json?.pageProps?.matches?.data?.[0]?.team_a ??
    json?.pageProps?.matches?.data?.[0]?.team_b;

  if (!teamName) throw new Error(`Could not resolve slug for team ${teamId}`);
  return toSlug(teamName);
}

/**
 * Fetch matches for multiple teams and merge them into one sorted list.
 *
 * Rules:
 * - The PRIMARY team (first in the array) contributes ALL its matches
 *   (completed + upcoming), same as before.
 * - SECONDARY teams only contribute UPCOMING matches — past/completed
 *   games from secondary teams are not shown to avoid noise.
 * - Deduplicates by match_id (intra-squad games appear once).
 *
 * @param {number[]} teamIds  - first element is the primary team
 * @returns {Promise<{ matches: object[], teamInfoMap: Record<number, object> }>}
 */
export async function fetchMatchesForTeams(teamIds) {
  const [primaryId] = teamIds;

  const results = await Promise.all(
    teamIds.map(async (id) => {
      const slug = await resolveTeamSlug(id);
      return { id, ...(await fetchMatches(id, slug, 1)) };
    }),
  );

  // Merge and deduplicate — fetchMatches already filters to future-only matches
  const seen = new Set();
  const merged = [];

  for (const { matches } of results) {
    for (const m of matches) {
      if (seen.has(m.match_id)) continue;
      seen.add(m.match_id);
      merged.push(m);
    }
  }

  // Sort by match start time — most recent first for past, soonest first for upcoming
  merged.sort((a, b) => new Date(b.match_start_time) - new Date(a.match_start_time));

  const teamInfoMap = {};
  results.forEach(({ id, teamInfo }) => {
    if (teamInfo) teamInfoMap[id] = teamInfo;
  });

  return { matches: merged, teamInfoMap };
}
