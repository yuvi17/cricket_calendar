/**
 * Tournament utilities.
 *
 * CricHeroes tournament URLs follow the pattern:
 *   /tournament/{id}/{slug}/matches/...
 *
 * The API doesn't return the slug, so we derive it from the tournament name
 * using the same slugification CricHeroes uses, with known overrides for
 * Sculptor XI's tournaments.
 */

// Known tournament slugs for Sculptor XI — taken directly from CricHeroes URLs.
// Format: { [tournament_id]: slug }
const KNOWN_SLUGS = {
  1709960: 'bk-arena-cup-iv',
  1780416: 'mario-turner-faceoff-5',
  1845149: 'tdr-super-cup-9.0',
};

// Set of tournament IDs that are part of Sculptor XI's master list.
// Matches from these tournaments get the purple card + badge treatment
// but do NOT show the bottom meta link tag (redundant for the home team).
const SCULPTOR_KNOWN_IDS = new Set(Object.keys(KNOWN_SLUGS).map(Number));

/**
 * Returns true if this match belongs to one of Sculptor XI's known tournaments.
 */
export function isSculptorKnownTournament(match) {
  return SCULPTOR_KNOWN_IDS.has(Number(match.tournament_id));
}

/**
 * Convert a tournament name to a URL slug.
 * Mirrors CricHeroes' slugification: lowercase, spaces → hyphens, strip special chars.
 */
function slugify(name = '') {
  return name
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9.\-]/g, '')
    .replace(/-+/g, '-');
}

/**
 * Returns the CricHeroes tournament page URL for a match, or null if no tournament.
 *
 * @param {object} match - match object from the API
 * @returns {string|null}
 */
export function getTournamentUrl(match) {
  const id = match.tournament_id;
  if (!id) return null;

  const slug =
    KNOWN_SLUGS[id] ??
    match.tournament_slug ??
    slugify(match.tournament_name);

  if (!slug) return null;

  return `https://cricheroes.com/tournament/${id}/${slug}/matches/past-matches`;
}

/**
 * Returns tournament display info for a match, or null if no tournament.
 *
 * @param {object} match
 * @returns {{ name: string, url: string } | null}
 */
export function getTournamentInfo(match) {
  const name = match.tournament_name?.trim();
  if (!name || !match.tournament_id) return null;

  const url = getTournamentUrl(match);
  return { name, url };
}
