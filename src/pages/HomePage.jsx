import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import styles from './HomePage.module.css';

const SCULPTOR_TEAM_ID = '1698808';

export default function HomePage() {
  const navigate = useNavigate();
  const [teamId, setTeamId] = useState('');
  const [error, setError] = useState('');

  function handleSubmit(e) {
    e.preventDefault();
    const id = teamId.trim();
    if (!id) {
      setError('Please enter a team ID.');
      return;
    }
    if (!/^\d+$/.test(id)) {
      setError('Team ID should be a number.');
      return;
    }
    navigate(`/team/${id}`);
  }

  return (
    <div className={styles.page}>
      <div className={styles.card}>
        {/* Logo + title */}
        <div className={styles.hero}>
          <div className={styles.ballIcon}>🏏</div>
          <h1 className={styles.title}>Cricket Calendar</h1>
          <p className={styles.subtitle}>
            View any CricHeroes team's match schedule in a clean weekend-first calendar.
          </p>
        </div>

        {/* Team ID input */}
        <form className={styles.form} onSubmit={handleSubmit}>
          <label className={styles.label} htmlFor="teamId">
            Enter CricHeroes Team ID
          </label>
          <div className={styles.inputRow}>
            <input
              id="teamId"
              className={styles.input}
              type="text"
              inputMode="numeric"
              placeholder="e.g. 1698808"
              value={teamId}
              onChange={(e) => { setTeamId(e.target.value); setError(''); }}
              autoFocus
            />
            <button className={styles.goBtn} type="submit">
              View →
            </button>
          </div>
          {error && <p className={styles.error}>{error}</p>}
          <p className={styles.hint}>
            Find your team ID in the URL on{' '}
            <a href="https://cricheroes.com" target="_blank" rel="noopener noreferrer">
              cricheroes.com
            </a>
            {' '}— e.g. cricheroes.com/team-profile/<strong>1698808</strong>/…
          </p>
        </form>

        {/* Divider */}
        <div className={styles.divider}>
          <span>or</span>
        </div>

        {/* Sculptor XI shortcut */}
        <button
          className={styles.sculptorBtn}
          onClick={() => navigate(`/team/${SCULPTOR_TEAM_ID}`)}
        >
          <img
            src="https://media.cricheroes.in/default/teamintital/SX.png"
            alt="Sculptor XI"
            className={styles.sculptorLogo}
          />
          <div className={styles.sculptorText}>
            <span className={styles.sculptorName}>Sculptor XI</span>
            <span className={styles.sculptorMeta}>Bengaluru · Team #{SCULPTOR_TEAM_ID}</span>
          </div>
          <span className={styles.sculptorArrow}>→</span>
        </button>
      </div>
    </div>
  );
}
