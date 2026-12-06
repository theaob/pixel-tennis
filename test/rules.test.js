import { describe, it, expect, beforeEach } from 'vitest';
import { G, ST } from '../src/game/state.js';
import { scoreCall } from '../src/game/scoring.js';
import { challengeIndexFor, streakReward, oppFor, dayString } from '../src/core/save.js';
import { CHALLENGES, TOUR } from '../src/config/data.js';

describe('scoreCall', () => {
  beforeEach(() => {
    Object.assign(G, { pp: 0, op: 0, gameServer: 'p', opp: TOUR[0] });
  });
  it("calls the server's score first", () => {
    G.pp = 1;
    G.op = 2;
    expect(scoreCall()).toBe('Fifteen-Thirty');
    G.gameServer = 'o';
    expect(scoreCall()).toBe('Thirty-Fifteen');
  });
  it('calls level scores and deuce', () => {
    G.pp = G.op = 2;
    expect(scoreCall()).toBe('Thirty-all');
    G.pp = G.op = 3;
    expect(scoreCall()).toBe('Deuce. Deciding point');
  });
  it('calls games and the match', () => {
    expect(scoreCall('p', false)).toBe('Game, ' + ST.p.n);
    expect(scoreCall('o', true)).toBe('Game, set and match, ' + TOUR[0].n);
  });
});

describe('progress helpers', () => {
  it('picks the same challenge for the same day', () => {
    const i = challengeIndexFor('2026-12-06');
    expect(i).toBe(challengeIndexFor('2026-12-06'));
    expect(CHALLENGES[i]).toBeDefined();
  });
  it('caps the streak reward', () => {
    expect(streakReward(1)).toBe(20);
    expect(streakReward(30)).toBe(140);
  });
  it('numbers opponents on later laps', () => {
    expect(oppFor(0).full).toBe(TOUR[0].n);
    expect(oppFor(TOUR.length).full).toBe(TOUR[0].n + ' II');
  });
  it('formats days as YYYY-MM-DD', () => {
    expect(dayString(new Date(2026, 0, 5))).toBe('2026-01-05');
  });
});
