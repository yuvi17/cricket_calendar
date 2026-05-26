/**
 * Date utility helpers for the cricket calendar.
 * Dates from CricHeroes are in UTC; matches are played in Bangalore (IST = UTC+5:30).
 */

/** Convert a UTC ISO string to a local IST Date object */
export function toIST(utcString) {
  const date = new Date(utcString);
  // IST offset: +5:30 = 330 minutes
  const istOffset = 330 * 60 * 1000;
  return new Date(date.getTime() + istOffset);
}

/** Returns 'YYYY-MM-DD' key in IST for grouping */
export function toDateKey(utcString) {
  const ist = toIST(utcString);
  const y = ist.getUTCFullYear();
  const m = String(ist.getUTCMonth() + 1).padStart(2, '0');
  const d = String(ist.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Returns day-of-week (0=Sun, 6=Sat) in IST */
export function getDayOfWeek(utcString) {
  return toIST(utcString).getUTCDay();
}

export function isSaturday(utcString) {
  return getDayOfWeek(utcString) === 6;
}

export function isSunday(utcString) {
  return getDayOfWeek(utcString) === 0;
}

export function isWeekend(utcString) {
  const d = getDayOfWeek(utcString);
  return d === 0 || d === 6;
}

/** Format IST time as "7:00 AM" */
export function formatTime(utcString) {
  const ist = toIST(utcString);
  let h = ist.getUTCHours();
  const m = String(ist.getUTCMinutes()).padStart(2, '0');
  const ampm = h >= 12 ? 'PM' : 'AM';
  h = h % 12 || 12;
  return `${h}:${m} ${ampm}`;
}

/** Format as "Sat, 24 May 2026" */
export function formatDate(utcString) {
  const ist = toIST(utcString);
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
                  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${days[ist.getUTCDay()]}, ${ist.getUTCDate()} ${months[ist.getUTCMonth()]} ${ist.getUTCFullYear()}`;
}

/** Format as "May 2026" for month headings */
export function formatMonthYear(utcString) {
  const ist = toIST(utcString);
  const months = ['January', 'February', 'March', 'April', 'May', 'June',
                  'July', 'August', 'September', 'October', 'November', 'December'];
  return `${months[ist.getUTCMonth()]} ${ist.getUTCFullYear()}`;
}

/**
 * Given a list of matches, build a list of "weekend slots" spanning from the
 * first match's Saturday to the last match's Sunday, showing every Saturday
 * and Sunday even if empty, plus any weekday matches.
 *
 * Returns an array of WeekendGroup:
 *   { weekLabel, satKey, sunKey, satMatches, sunMatches, weekdayMatches }
 */
export function buildCalendarWeeks(matches) {
  if (!matches.length) return [];

  // Group matches by IST date key
  const byDate = {};
  for (const match of matches) {
    const key = toDateKey(match.match_start_time);
    if (!byDate[key]) byDate[key] = [];
    byDate[key].push(match);
  }

  // Find the earliest and latest match dates in IST
  const allKeys = Object.keys(byDate).sort();
  const firstDate = keyToISTDate(allKeys[0]);
  const lastDate = keyToISTDate(allKeys[allKeys.length - 1]);

  // Roll back firstDate to Saturday of that week
  const startSat = getSaturdayOfWeek(firstDate);
  // Roll forward lastDate to Sunday of that week
  const endSun = getSundayOfWeek(lastDate);

  const weeks = [];
  let current = new Date(startSat);

  while (current <= endSun) {
    const satDate = new Date(current);
    const sunDate = new Date(current);
    sunDate.setUTCDate(sunDate.getUTCDate() + 1);

    const satKey = dateToKey(satDate);
    const sunKey = dateToKey(sunDate);

    // Collect any weekday matches in Mon–Fri of this week (Mon after prev Sun to Fri before Sat)
    const weekdayMatches = [];
    // Mon = satDate - 6, Tue = satDate - 5, ... Fri = satDate - 2  (of NEXT week's Mon would be sat+2)
    // Actually the week here is Sat–Sun pair; weekdays between prev Sun and this Sat
    // We define "this week's weekdays" as Mon–Fri BEFORE this Saturday
    for (let offset = -5; offset <= -1; offset++) {
      const wd = new Date(satDate);
      wd.setUTCDate(wd.getUTCDate() + offset);
      const wdKey = dateToKey(wd);
      if (byDate[wdKey]) {
        weekdayMatches.push({ dateKey: wdKey, matches: byDate[wdKey] });
      }
    }

    weeks.push({
      weekLabel: `${formatDateFromKey(satKey)} – ${formatDateFromKey(sunKey)}`,
      satKey,
      sunKey,
      satMatches: byDate[satKey] || [],
      sunMatches: byDate[sunKey] || [],
      weekdayMatches,
    });

    // Advance to next Saturday
    current.setUTCDate(current.getUTCDate() + 7);
  }

  return weeks;
}

// ── helpers ──────────────────────────────────────────────────────────────────

function keyToISTDate(key) {
  // key = 'YYYY-MM-DD', treat as UTC midnight for arithmetic
  const [y, m, d] = key.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

function dateToKey(date) {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getSaturdayOfWeek(date) {
  // day: 0=Sun,1=Mon,...,6=Sat
  const day = date.getUTCDay();
  const diff = day === 6 ? 0 : day === 0 ? -1 : -(day + 1); // go back to Saturday
  const sat = new Date(date);
  sat.setUTCDate(date.getUTCDate() + diff);
  return sat;
}

function getSundayOfWeek(date) {
  const day = date.getUTCDay();
  const diff = day === 0 ? 0 : 7 - day; // go forward to Sunday
  const sun = new Date(date);
  sun.setUTCDate(date.getUTCDate() + diff);
  return sun;
}

function formatDateFromKey(key) {
  const [y, m, d] = key.split('-').map(Number);
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
                  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const date = new Date(Date.UTC(y, m - 1, d));
  return `${days[date.getUTCDay()]} ${d} ${months[m - 1]}`;
}
