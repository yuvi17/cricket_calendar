import React from 'react';
import MatchCard from './MatchCard';
import styles from './DaySlot.module.css';

const DAY_LABELS = {
  0: 'Sunday',
  1: 'Monday',
  2: 'Tuesday',
  3: 'Wednesday',
  4: 'Thursday',
  5: 'Friday',
  6: 'Saturday',
};

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
                     'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function parseDateKey(key) {
  const [y, m, d] = key.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  return { day: date.getUTCDay(), date: d, month: MONTH_NAMES[m - 1], year: y };
}

/**
 * A single day cell — Saturday or Sunday (or a weekday if there's a game).
 * When empty (weekend with no games), shows an empty placeholder.
 */
export default function DaySlot({ dateKey, matches = [], isWeekday = false, teamId }) {
  const { day, date, month, year } = parseDateKey(dateKey);
  const dayLabel = DAY_LABELS[day];
  const isEmpty = matches.length === 0;

  const today = new Date();
  const todayKey = [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, '0'),
    String(today.getDate()).padStart(2, '0'),
  ].join('-');
  const isToday = dateKey === todayKey;

  return (
    <div
      className={[
        styles.slot,
        isEmpty ? styles.empty : styles.hasMatches,
        isWeekday ? styles.weekday : styles.weekend,
        isToday ? styles.today : '',
      ].join(' ')}
    >
      {/* Date header */}
      <div className={styles.header}>
        <div className={styles.dateCircle} data-today={isToday}>
          <span className={styles.dayNum}>{date}</span>
        </div>
        <div className={styles.dateInfo}>
          <span className={styles.dayName}>{dayLabel}</span>
          <span className={styles.monthYear}>{month} {year}</span>
        </div>
        {isEmpty && (
          <span className={styles.emptyLabel}>No game</span>
        )}
      </div>

      {/* Match cards */}
      {!isEmpty && (
        <div className={styles.matches}>
          {matches.map((match) => (
            <MatchCard key={match.match_id} match={match} teamId={teamId} />
          ))}
        </div>
      )}
    </div>
  );
}
