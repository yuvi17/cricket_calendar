import React from 'react';
import { useNavigate } from 'react-router-dom';
import { formatTime, formatDate, toIST } from '../utils/dateUtils';
import { getTournamentInfo, isSculptorKnownTournament } from '../utils/tournamentUtils';
import { isIntraSquadMatch } from '../config/teamPairs';
import styles from './MatchCard.module.css';

const DEFAULT_TEAM_ID = '1698808';

/**
 * Determines if our team won, lost, or drew.
 */
function getMatchOutcome(match, teamId = DEFAULT_TEAM_ID) {
  if (match.status !== 'completed') return null;
  if (!match.winning_team_id) return 'draw';
  return String(match.winning_team_id) === String(teamId) ? 'won' : 'lost';
}

/**
 * For a paired-team match (e.g. Sculptors vs SONY where neither is Sculptor XI),
 * we show team_a as "our side" and team_b as opponent.
 * For normal matches, we show the primary team vs opponent.
 */
function getOurTeam(match, teamId = DEFAULT_TEAM_ID) {
  // If teamId is team_a, we are team_a
  if (String(match.team_a_id) === String(teamId)) {
    return { name: match.team_a, logo: match.team_a_logo };
  }
  // If teamId is team_b, we are team_b
  if (String(match.team_b_id) === String(teamId)) {
    return { name: match.team_b, logo: match.team_b_logo };
  }
  // Neither side is the primary team (paired team's external match) — show team_a as "our side"
  return { name: match.team_a, logo: match.team_a_logo };
}

function getOpponent(match, teamId = DEFAULT_TEAM_ID) {
  if (String(match.team_a_id) === String(teamId)) {
    return { name: match.team_b, logo: match.team_b_logo };
  }
  if (String(match.team_b_id) === String(teamId)) {
    return { name: match.team_a, logo: match.team_a_logo };
  }
  // Paired team's external match — show team_b as opponent
  return { name: match.team_b, logo: match.team_b_logo };
}

function getSculptorScore(match, teamId = DEFAULT_TEAM_ID) {
  const isTeamA = String(match.team_a_id) === String(teamId);
  const isTeamB = String(match.team_b_id) === String(teamId);
  if (isTeamA) return match.team_a_summary || null;
  if (isTeamB) return match.team_b_summary || null;
  // Paired external match — show team_a score
  return match.team_a_summary || null;
}

function getOpponentScore(match, teamId = DEFAULT_TEAM_ID) {
  const isTeamA = String(match.team_a_id) === String(teamId);
  const isTeamB = String(match.team_b_id) === String(teamId);
  if (isTeamA) return match.team_b_summary || null;
  if (isTeamB) return match.team_a_summary || null;
  // Paired external match — show team_b score
  return match.team_b_summary || null;
}

/**
 * Build a Google Maps search URL for a ground name.
 */
function mapsUrl(groundName) {
  return `https://www.google.com/maps/search/${encodeURIComponent(groundName)}`;
}

export default function MatchCard({ match, teamId }) {
  const navigate = useNavigate();
  const ourTeam = getOurTeam(match, teamId);
  const opponent = getOpponent(match, teamId);
  const outcome = getMatchOutcome(match, teamId);
  const sculptorScore = getSculptorScore(match, teamId);
  const opponentScore = getOpponentScore(match, teamId);
  const time = formatTime(match.match_start_time);
  const isUpcoming = match.status === 'upcoming';
  const isLive = match.status === 'live';

  // Time-of-day tag based on IST hour
  const istHour = toIST(match.match_start_time).getUTCHours();
  const isMorning = istHour < 12; // before noon = morning
  const tournament = getTournamentInfo(match);
  const isTournament =
    isSculptorKnownTournament(match) ||
    (!!tournament && String(teamId) !== '1698808');
  const isIntraSquad = isIntraSquadMatch(match);

  const outcomeClass = outcome
    ? styles[`outcome_${outcome}`]
    : isLive
    ? styles.outcome_live
    : '';

  return (
    <div
      className={`${styles.card} ${outcomeClass} ${isTournament ? styles.tournamentCard : ''} ${isIntraSquad ? styles.intraSquadCard : ''}`}
      onClick={() => navigate(`/match/${match.match_id}`)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => e.key === 'Enter' && navigate(`/match/${match.match_id}`)}
      aria-label={`Match: Sculptor XI vs ${opponent.name}`}
    >
      {/* Status badge */}
      <div className={styles.badgeRow}>
        {isIntraSquad && <span className={styles.badge_intrasquad}>⚡ Intra Squad</span>}
        {isTournament && <span className={styles.badge_tournament}>🏆 Tournament</span>}
        {isLive && <span className={styles.badge_live}>● LIVE</span>}
        {isUpcoming && <span className={styles.badge_upcoming}>Upcoming</span>}
        {outcome === 'won' && <span className={styles.badge_won}>Won</span>}
        {outcome === 'lost' && <span className={styles.badge_lost}>Lost</span>}
        {outcome === 'draw' && <span className={styles.badge_draw}>Draw</span>}
        {isMorning
          ? <span className={styles.badge_morning}>🌅 Morning</span>
          : <span className={styles.badge_afternoon}>☀️ Afternoon</span>
        }
        <span className={styles.time}>{time} IST</span>
      </div>

      {/* Teams row */}
      <div className={styles.teamsRow}>
        {/* Our team */}
        <div className={styles.team}>
          <img
            src={ourTeam.logo || 'https://media.cricheroes.in/default/teamintital/SX.png'}
            alt={ourTeam.name}
            className={styles.logo}
            onError={(e) => { e.target.style.display = 'none'; }}
          />
          {sculptorScore && <span className={styles.score}>{sculptorScore}</span>}
          <span className={styles.teamName}>{ourTeam.name}</span>
        </div>

        <span className={styles.vs}>vs</span>

        {/* Opponent */}
        <div className={`${styles.team} ${styles.teamRight}`}>
          <img
            src={opponent.logo}
            alt={opponent.name}
            className={styles.logo}
            onError={(e) => { e.target.style.display = 'none'; }}
          />
          {opponentScore && <span className={styles.score}>{opponentScore}</span>}
          <span className={styles.teamName}>{opponent.name}</span>
        </div>
      </div>

      {/* Match result */}
      {match.match_result && (
        <p className={styles.result}>{match.match_result}</p>
      )}

      {/* Tournament / ground */}
      <div className={styles.meta}>
        {(() => {
          // For Sculptor XI (known or unknown tournaments), never show the meta tag.
          // Only show it for other teams that have a tournament.
          if (String(teamId) === '1698808') return null;
          const tournament = getTournamentInfo(match);
          if (!tournament) return null;
          return tournament.url ? (
            <a
              className={`${styles.metaTag} ${styles.metaTagTournament}`}
              href={tournament.url}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
            >
              🏆 {tournament.name}
            </a>
          ) : (
            <span className={`${styles.metaTag} ${styles.metaTagTournament}`}>
              🏆 {tournament.name}
            </span>
          );
        })()}
        {match.ground_name && (
          <a
            className={`${styles.metaTag} ${styles.metaTagLink}`}
            href={mapsUrl(match.ground_name)}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
          >
            📍 {match.ground_name}
          </a>
        )}
        <span className={styles.metaTag}>{match.overs} overs</span>
      </div>
    </div>
  );
}
