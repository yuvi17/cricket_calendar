/**
 * CricHeroes API service
 *
 * Strategy: fetch the team matches HTML page and extract match data from
 * the embedded __NEXT_DATA__ JSON. This avoids the _next/data JSON API
 * entirely (which requires a valid buildId and is Cloudflare-protected).
 *
 * All requests go through /api/cricheroes/... which maps to cricheroes.com/...
 * via the Vercel serverless proxy (api/cricheroes.js).
 */

import { getKnownSlug } from '../config/teamPairs';

const API_BASE = '/api/cricheroes';

/**
 * Derive a URL-friendly slug from team name.
 * CricHeroes uses lowercase hyphenated names, e.g. "Sculptor XI" → "sculptor-xi"
 */
function toSlug(name = '') {
  return name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
}

/**
 * Fetch the HTML for a team's matches page and extract the __NEXT_DATA__ JSON.
 * Returns the full pageProps object.
 */
async function fetchTeamPageProps(teamId, teamSlug) {
  const url = `${API_BASE}/team-profile/${teamId}/${teamSlug}/matches`;
  const res = await fetch(url, { cache: 'no-store' });
  if (!res.ok) throw new Error(`Failed to fetch team page: ${res.status}`);

  const html = await res.text();

  // Extract the JSON from <script id="__NEXT_DATA__" type="application/json">...</script>
  const match = html.match(/<script id="__NEXT_DATA__" type="application\/json">([\s\S]*?)<\/script>/);
  if (!match) throw new Error('Could not find __NEXT_DATA__ in page HTML');

  const data = JSON.parse(match[1]);
  return data?.props?.pageProps ?? {};
}

/**
 * Fetch a page of matches for a given team.
 *
 * @param {string|number} teamId
 * @param {string} teamSlug  - URL slug (e.g. "sculptor-xi")
 * @returns {Promise<{ matches: object[], teamInfo: object|null }>}
 */
export async function fetchMatches(teamId, teamSlug) {
  const pp = await fetchTeamPageProps(teamId, teamSlug);

  const matchesNode = pp?.matches ?? {};
  const now = Date.now();

  const matches = (matchesNode?.data ?? []).filter((m) => {
    // Only show matches whose start time is in the future.
    const matchTime = new Date(m.match_start_time).getTime();
    return matchTime > now;
  });

  // Team info lives under pageProps.teamDetails.data
  const teamInfo = pp?.teamDetails?.data ?? null;

  return { matches, teamInfo };
}

/**
 * Fetch a single match by ID.
 * Looks up the match in the team's match list from the HTML page.
 *
 * @param {string|number} matchId
 * @param {string|number} teamId
 * @param {string} teamSlug
 */
export async function fetchMatchById(matchId, teamId, teamSlug) {
  const pp = await fetchTeamPageProps(teamId, teamSlug);
  const allMatches = pp?.matches?.data ?? [];

  const found = allMatches.find((m) => String(m.match_id) === String(matchId));
  if (found) return found;

  throw new Error(`Match ${matchId} not found`);
}

/**
 * Resolve a team's URL slug by fetching their team page HTML.
 * Uses a placeholder slug — CricHeroes resolves by teamId and redirects/renders correctly.
 */
export async function resolveTeamSlug(teamId) {
  // Fetch the team profile root which redirects to the canonical slug URL.
  // We follow the redirect and read the slug from __NEXT_DATA__.
  const url = `${API_BASE}/team-profile/${teamId}/team/matches`;
  const res = await fetch(url, { cache: 'no-store' });
  if (!res.ok) throw new Error(`Could not load team ${teamId}: ${res.status}`);

  const html = await res.text();
  const match = html.match(/<script id="__NEXT_DATA__" type="application\/json">([\s\S]*?)<\/script>/);
  if (!match) throw new Error(`Could not find __NEXT_DATA__ for team ${teamId}`);

  const data = JSON.parse(match[1]);
  const pp = data?.props?.pageProps ?? {};

  const teamName =
    pp?.teamDetails?.data?.team_name ??
    pp?.matches?.data?.[0]?.team_a ??
    pp?.matches?.data?.[0]?.team_b;

  if (!teamName) throw new Error(`Could not resolve slug for team ${teamId}`);
  return toSlug(teamName);
}

/**
 * Fetch matches for multiple teams and merge them into one sorted list.
 *
 * @param {number[]} teamIds  - first element is the primary team
 * @returns {Promise<{ matches: object[], teamInfoMap: Record<number, object> }>}
 */
export async function fetchMatchesForTeams(teamIds) {
  const results = await Promise.all(
    teamIds.map(async (id) => {
      // Use known slug from config if available — avoids an extra HTTP round-trip
      // and prevents 403s when Cloudflare blocks slug-resolution requests.
      const slug = getKnownSlug(id) ?? (await resolveTeamSlug(id));
      return { id, ...(await fetchMatches(id, slug)) };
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

  // Sort ascending by match start time (soonest first)
  merged.sort((a, b) => new Date(a.match_start_time) - new Date(b.match_start_time));

  const teamInfoMap = {};
  results.forEach(({ id, teamInfo }) => {
    if (teamInfo) teamInfoMap[id] = teamInfo;
  });

  return { matches: merged, teamInfoMap };
}
