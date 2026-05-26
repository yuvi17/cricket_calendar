import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { formatDate, formatTime } from '../utils/dateUtils';
import { fetchMatchById } from '../services/cricHeroesApi';
import styles from './MatchDetailPage.module.css';

const DEFAULT_TEAM_ID = '1698808';
const DEFAULT_TEAM_SLUG = 'sculptor-xi';

function mapsUrl(groundName) {
  return `https://www.google.com/maps/search/${encodeURIComponent(groundName)}`;
}

function getOpponent(match, teamId = DEFAULT_TEAM_ID) {
  if (String(match.team_a_id) === String(teamId)) {
    return { name: match.team_b, logo: match.team_b_logo };
  }
  return { name: match.team_a, logo: match.team_a_logo };
}

function getOutcome(match, teamId = DEFAULT_TEAM_ID) {
  if (match.status !== 'completed') return null;
  if (!match.winning_team_id) return 'draw';
  return String(match.winning_team_id) === String(teamId) ? 'won' : 'lost';
}

export default function MatchDetailPage() {
  const { matchId } = useParams();
  const navigate = useNavigate();

  // teamId can be passed as a query param for non-default teams
  const searchParams = new URLSearchParams(window.location.search);
  const teamId = searchParams.get('teamId') || DEFAULT_TEAM_ID;
  const teamSlug = searchParams.get('teamSlug') || DEFAULT_TEAM_SLUG;

  const [match, setMatch] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    setLoading(true);
    fetchMatchById(matchId, teamId, teamSlug)
      .then(setMatch)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [matchId, teamId, teamSlug]);

  if (loading) {
    return (
      <div className={styles.page}>
        <div className={styles.center}>
          <div className={styles.spinner} />
          <p>Loading match details…</p>
        </div>
      </div>
    );
  }

  if (error || !match) {
    return (
      <div className={styles.page}>
        <div className={styles.errorBox}>
          <p>⚠️ {error || 'Match not found'}</p>
          <button onClick={() => navigate(-1)}>← Go back</button>
        </div>
      </div>
    );
  }

  const opponent = getOpponent(match, teamId);
  const outcome = getOutcome(match, teamId);
  const isTeamA = String(match.team_a_id) === String(teamId);
  const ourTeamName = isTeamA ? match.team_a : match.team_b;
  const ourLogo = isTeamA ? match.team_a_logo : match.team_b_logo;
  const sculptorScore = isTeamA ? match.team_a_summary : match.team_b_summary;
  const opponentScore = isTeamA ? match.team_b_summary : match.team_a_summary;

  const outcomeColor =
    outcome === 'won' ? '#22c55e' :
    outcome === 'lost' ? '#ef4444' :
    outcome === 'draw' ? '#f59e0b' : '#3b82f6';

  const outcomeLabel =
    outcome === 'won' ? 'Won' :
    outcome === 'lost' ? 'Lost' :
    outcome === 'draw' ? 'Draw' :
    match.status === 'live' ? '● Live' : 'Upcoming';

  return (
    <div className={styles.page}>
      {/* Back nav */}
      <div className={styles.nav}>
        <button className={styles.backBtn} onClick={() => navigate(-1)}>
          ← Calendar
        </button>
      </div>

      {/* Hero card */}
      <div className={styles.hero} style={{ '--accent': outcomeColor }}>
        <div className={styles.heroBadge} style={{ background: outcomeColor }}>
          {outcomeLabel}
        </div>

        <p className={styles.heroMeta}>
          {formatDate(match.match_start_time)} · {formatTime(match.match_start_time)} IST
        </p>

        {/* Scorecard */}
        <div className={styles.scoreRow}>
          {/* Our team */}
          <div className={styles.teamBlock}>
            <img
              src={ourLogo || `https://media.cricheroes.in/default/teamintital/SX.png`}
              alt={ourTeamName}
              className={styles.heroLogo}
              onError={(e) => { e.target.style.display = 'none'; }}
            />
            <span className={styles.heroTeamName}>{ourTeamName}</span>
            {sculptorScore && <span className={styles.heroScore}>{sculptorScore}</span>}
          </div>

          <div className={styles.vsBlock}>
            <span className={styles.vsText}>vs</span>
          </div>

          {/* Opponent */}
          <div className={`${styles.teamBlock} ${styles.teamBlockRight}`}>
            <img
              src={opponent.logo}
              alt={opponent.name}
              className={styles.heroLogo}
              onError={(e) => { e.target.style.display = 'none'; }}
            />
            <span className={styles.heroTeamName}>{opponent.name}</span>
            {opponentScore && <span className={styles.heroScore}>{opponentScore}</span>}
          </div>
        </div>

        {/* Result */}
        {match.match_result && (
          <p className={styles.resultText}>{match.match_result}</p>
        )}
      </div>

      {/* Details grid */}
      <div className={styles.detailsGrid}>
        <InfoCard label="Format" value={`${match.overs} overs · ${match.match_type || 'Limited overs'}`} />
        {match.ball_type && <InfoCard label="Ball type" value={match.ball_type} />}
        {match.ground_name && (
          <InfoCard
            label="Ground"
            value={match.ground_name}
            href={mapsUrl(match.ground_name)}
          />
        )}
        {match.city_name && <InfoCard label="City" value={match.city_name} />}
        {match.tournament_name && <InfoCard label="Tournament" value={match.tournament_name} />}
        {match.tournament_round_name && <InfoCard label="Round" value={match.tournament_round_name} />}
        {match.toss_details && <InfoCard label="Toss" value={match.toss_details} />}
      </div>

      {/* CricHeroes scorecard link */}
      <div className={styles.externalLink}>
        <a
          href={`https://cricheroes.com/match-detail/${matchId}/scorecard`}
          target="_blank"
          rel="noopener noreferrer"
          className={styles.cricHeroesBtn}
        >
          View full scorecard on CricHeroes ↗
        </a>
      </div>
    </div>
  );
}

function InfoCard({ label, value, href }) {
  return (
    <div className={styles.infoCard}>
      <span className={styles.infoLabel}>{label}</span>
      {href ? (
        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className={`${styles.infoValue} ${styles.infoValueLink}`}
        >
          📍 {value}
        </a>
      ) : (
        <span className={styles.infoValue}>{value}</span>
      )}
    </div>
  );
}
