/**
 * RUCKUS THE HONEY BADGER — Persistent Local Arcade High-Score Leaderboard
 */

const STORAGE_KEY = 'ruckus_arcade_leaderboard_v1';

const DEFAULT_SCORES = [
  { initials: 'W2V', score: 42500, stage: 3 },
  { initials: 'RCK', score: 31000, stage: 3 },
  { initials: 'VIP', score: 22400, stage: 2 },
  { initials: 'LOU', score: 14800, stage: 2 },
  { initials: 'RAT', score: 8500, stage: 1 },
];

export class Leaderboard {
  constructor() {
    this.entries = this._load();
  }

  _load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed.slice(0, 5);
      }
    } catch {
      // ignore storage errors
    }
    return DEFAULT_SCORES.map((e) => ({ ...e }));
  }

  _save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.entries.slice(0, 5)));
    } catch {
      // ignore storage errors
    }
  }

  getTopScores() {
    return this.entries.slice(0, 5);
  }

  isHighScore(score) {
    if (score <= 0) return false;
    return this.entries.length < 5 || score > this.entries[this.entries.length - 1].score;
  }

  addScore(initials, score, stage) {
    const clean = (initials || 'RCK').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 3) || 'RCK';
    this.entries.push({ initials: clean, score: Math.round(score), stage });
    this.entries.sort((a, b) => b.score - a.score);
    this.entries = this.entries.slice(0, 5);
    this._save();
  }
}
