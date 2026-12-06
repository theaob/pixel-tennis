/** Umpire score calls. Pure: reads match state only, no DOM. */
import { G, ST } from './state.js';

/**
 * What the umpire says. With gw: the game (and match if over) winner.
 * Otherwise the score with the server's points first.
 */
export function scoreCall(gw, over) {
  if (gw) {
    const n = gw === 'p' ? ST.p.n : G.opp.n;
    return over ? 'Game, set and match, ' + n : 'Game, ' + n;
  }
  if (G.pp === 3 && G.op === 3) return 'Deuce. Deciding point';
  const N = ['Love', 'Fifteen', 'Thirty', 'Forty'];
  const a = G.gameServer === 'p' ? G.pp : G.op;
  const b = G.gameServer === 'p' ? G.op : G.pp;
  return a === b ? N[a] + '-all' : N[a] + '-' + N[b];
}
