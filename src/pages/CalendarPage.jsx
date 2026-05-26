import React, { useEffect, useState, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import WeekRow from '../components/WeekRow';
import { buildCalendarWeeks } from '../utils/dateUtils';
import { fetchMatches, resolveTeamSlug, fetchMatchesForTeams } from '../services/cricHeroesApi';
import { getPairedTeamIds } from '../config/teamPairs';
import styles from './CalendarPage.module.css';

const DEFAULT_TEAM_ID = '1698808';
const DEFAULT_TEAM_SLUG = 'sculptor-xi';

function groupByMonth(weeks) {
  const groups = [];
  let currentMonth = null;
  let currentGroup = null;

  for (const week of weeks) {
    const [y, m] = week.satKey.split('-').map(Number);
    const months = ['January', 'February', 'March', 'April', 'May', 'June',
                    'July', 'August', 'September', 'October', 'November', 'December'];
    const label = `${months[m - 1]} ${y}`;
    if (label !== currentMonth) {
      currentMonth = label;
      currentGroup = { monthLabel: label, weeks: [] };
      groups.push(currentGroup);
    }
    currentGroup.weeks.push(week);
  }
  return groups;
}

export default function CalendarPage() {
  const { teamId: paramTeamId } = useParams();
  const teamId = paramTeamId || DEFAULT_TEAM_ID;

  // Check if this team is part of a pair (e.g. Sculptor XI + Sculptors)
  const pairedIds = getPairedTeamIds(teamId);
  const isPaired = pairedIds.length > 1;

  const [teamSlug, setTeamSlug] = useState(
    teamId === DEFAULT_TEAM_ID ? DEFAULT_TEAM_SLUG : null,
  );
  const [teamInfo, setTeamInfo] = useState(null);
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [nextPageUrl, setNextPageUrl] = useState(null);

  useEffect(() => {
    setMatches([]);
    setTeamInfo(null);
    setError(null);
    setLoading(true);
    setNextPageUrl(null);

    if (isPaired) {
      // Fetch all paired teams and merge their matches
      fetchMatchesForTeams(pairedIds)
        .then(({ matches: m, teamInfoMap }) => {
          setMatches(m);
          // Use the primary team's info for display
          const primaryInfo = teamInfoMap[Number(teamId)];
          if (primaryInfo) setTeamInfo(primaryInfo);
        })
        .catch((e) => setError(e.message))
        .finally(() => setLoading(false));
    } else if (teamId === DEFAULT_TEAM_ID) {
      // Default team — slug is known
      setTeamSlug(DEFAULT_TEAM_SLUG);
    } else {
      // Unknown team — resolve slug first
      resolveTeamSlug(teamId)
        .then(setTeamSlug)
        .catch((e) => {
          setError(e.message);
          setLoading(false);
        });
    }
  }, [teamId]);

  // For non-paired teams: fetch once slug is resolved
  useEffect(() => {
    if (isPaired || !teamSlug) return;
    setLoading(true);
    fetchMatches(teamId, teamSlug, 1)
      .then(({ matches: m, nextPage, teamInfo: ti }) => {
        setMatches(m);
        setNextPageUrl(nextPage || null);
        if (ti) setTeamInfo(ti);
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [teamId, teamSlug]);

  const loadMore = useCallback(() => {
    if (!nextPageUrl || loadingMore || !teamSlug) return;
    setLoadingMore(true);
    // next_page_url from CricHeroes is a full URL like https://cricheroes.com/_next/data/.../matches.json?...&page=2
    // We need to rewrite it to go through our proxy
    const proxied = nextPageUrl.replace('https://cricheroes.com', '/api/cricheroes');
    fetch(proxied)
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json();
      })
      .then((json) => {
        const matchesNode = json?.pageProps?.matches ?? {};
        const newMatches = matchesNode?.data ?? [];
        const nextPage = matchesNode?.next_page_url ?? null;
        setMatches((prev) => [...prev, ...newMatches]);
        setNextPageUrl(nextPage || null);
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoadingMore(false));
  }, [nextPageUrl, loadingMore, teamSlug]);

  const calendarWeeks = buildCalendarWeeks(matches);
  const monthGroups = groupByMonth(calendarWeeks);

  // Team display info — always use the primary team's name, never the pair label
  const displayName = teamInfo?.team_name ?? (teamId === DEFAULT_TEAM_ID ? 'Sculptor XI' : `Team ${teamId}`);
  const displayLogo = teamInfo?.logo ?? `https://media.cricheroes.in/default/teamintital/${displayName.slice(0, 2).toUpperCase()}.png`;
  const displayCity = teamInfo?.city_name ?? '';

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div className={styles.headerInner}>
          <img
            src={displayLogo}
            alt={displayName}
            className={styles.teamLogo}
            onError={(e) => { e.target.style.display = 'none'; }}
          />
          <div>
            <h1 className={styles.teamName}>{displayName}</h1>
            <p className={styles.subtitle}>
              Match Calendar{displayCity ? ` · ${displayCity}` : ''} · 30-over cricket
            </p>
          </div>
        </div>
      </header>

      <main className={styles.main}>
        {loading && (
          <div className={styles.center}>
            <div className={styles.spinner} />
            <p>Loading matches…</p>
          </div>
        )}

        {error && (
          <div className={styles.errorBox}>
            <p>⚠️ Failed to load matches: {error}</p>
            <button onClick={() => window.location.reload()}>Retry</button>
          </div>
        )}

        {!loading && !error && matches.length === 0 && (
          <p className={styles.center}>No matches found.</p>
        )}

        {!loading && !error && monthGroups.map((group) => (
          <section key={group.monthLabel} className={styles.monthSection}>
            <h2 className={styles.monthHeading}>{group.monthLabel}</h2>
            <div className={styles.weekList}>
              {group.weeks.map((week) => (
                <WeekRow
                  key={week.satKey}
                  satKey={week.satKey}
                  sunKey={week.sunKey}
                  satMatches={week.satMatches}
                  sunMatches={week.sunMatches}
                  weekdayMatches={week.weekdayMatches}
                  teamId={teamId}
                />
              ))}
            </div>
          </section>
        ))}

        {nextPageUrl && !loading && (
          <div className={styles.center}>
            <button
              className={styles.loadMoreBtn}
              onClick={loadMore}
              disabled={loadingMore}
            >
              {loadingMore ? 'Loading…' : 'Load more matches'}
            </button>
          </div>
        )}
      </main>
    </div>
  );
}
