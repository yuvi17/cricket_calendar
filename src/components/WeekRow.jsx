import React from 'react';
import DaySlot from './DaySlot';
import styles from './WeekRow.module.css';

/**
 * Renders a single week: optional weekday games (Mon–Fri), Saturday, Sunday.
 *
 * @param {object} props
 * @param {string} props.satKey  - 'YYYY-MM-DD' for Saturday
 * @param {string} props.sunKey  - 'YYYY-MM-DD' for Sunday
 * @param {Match[]} props.satMatches
 * @param {Match[]} props.sunMatches
 * @param {Array<{dateKey: string, matches: Match[]}>} props.weekdayMatches
 */
export default function WeekRow({ satKey, sunKey, satMatches, sunMatches, weekdayMatches, teamId }) {
  const hasWeekdays = weekdayMatches && weekdayMatches.length > 0;

  return (
    <div className={styles.week}>
      {/* Weekday games — only rendered if they exist */}
      {hasWeekdays && (
        <div className={styles.weekdaySection}>
          <div className={styles.weekdayLabel}>Weekday match{weekdayMatches.length > 1 ? 'es' : ''}</div>
          <div className={styles.weekdayGrid}>
            {weekdayMatches.map(({ dateKey, matches }) => (
              <DaySlot key={dateKey} dateKey={dateKey} matches={matches} isWeekday teamId={teamId} />
            ))}
          </div>
        </div>
      )}

      {/* Weekend pair */}
      <div className={styles.weekendGrid}>
        <DaySlot dateKey={satKey} matches={satMatches} teamId={teamId} />
        <DaySlot dateKey={sunKey} matches={sunMatches} teamId={teamId} />
      </div>
    </div>
  );
}
