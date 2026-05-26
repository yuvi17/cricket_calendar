/**
 * Paired team configuration.
 *
 * When any team in a pair is searched, all teams in the pair are fetched
 * and their matches are merged into a single calendar view.
 *
 * Format: array of { ids: number[], label: string }
 * - ids: all team IDs in the group
 * - label: display name for the combined view
 */
export const TEAM_PAIRS = [
  {
    ids: [1698808, 10423812],
    label: 'Sculptor XI + Sculptors',
    // Known slugs keyed by team ID — avoids an extra HTTP round-trip to resolve them
    slugs: {
      1698808: 'sculptor-xi',
      10423812: 'sculptors',
    },
  },
];

/**
 * Given a teamId, return all team IDs that should be fetched together.
 * Returns [teamId] if no pair is found (just the single team).
 *
 * @param {string|number} teamId
 * @returns {number[]}
 */
export function getPairedTeamIds(teamId) {
  const id = Number(teamId);
  const pair = TEAM_PAIRS.find((p) => p.ids.includes(id));
  return pair ? pair.ids : [id];
}

/**
 * Return the known URL slug for a team ID, or null if not configured.
 *
 * @param {string|number} teamId
 * @returns {string|null}
 */
export function getKnownSlug(teamId) {
  const id = Number(teamId);
  for (const pair of TEAM_PAIRS) {
    if (pair.slugs && pair.slugs[id]) return pair.slugs[id];
  }
  return null;
}

/**
 * Returns true if this match is an intra-squad game —
 * i.e. both team_a_id and team_b_id are in the same paired group.
 *
 * @param {object} match
 * @returns {boolean}
 */
export function isIntraSquadMatch(match) {
  const aId = Number(match.team_a_id);
  const bId = Number(match.team_b_id);
  return TEAM_PAIRS.some(
    (p) => p.ids.includes(aId) && p.ids.includes(bId),
  );
}
