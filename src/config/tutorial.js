/**
 * Tutorial lessons. Each step is a short drill: the coach feeds a ball (or the
 * player serves), and the step is passed after `need` reps that count.
 *
 * Events the drill reacts to (see game/tutorial.js):
 *   { kind: 'serve', q, early }                     player served; q = perfect | good | ok | weak
 *   { kind: 'shot', type, charge, hot, aimed, blocked } player hit the ball
 *   { kind: 'knocked' }                             an incoming super knocked the player over
 *   { kind: 'miss' }                                the ball got past the player
 *
 * `count(e, st)` says whether an event is a good rep (st is per-step scratch state);
 * `hint(e)` returns a nudge for an event that did not count.
 * `touch` is the instruction on phones, `keys` on a keyboard (falls back to touch).
 * `feed` is what the coach hits: normal, hot, high or super. `server: 'p'` = the player serves.
 * `atNet` starts the player near the net, `fullMeter` fills the super meter.
 * Nothing here touches the DOM or three.js, so it is unit-tested.
 */

/** The four pad shots, for the "try each shot" step. */
export const TUT_SHOTS = ['top', 'slice', 'lob', 'drop'];

const MISS = 'Missed it. Press a shot button as soon as the coach hits';

// prettier-ignore
export const TUT_STEPS = [
  {
    id: 'serve', title: 'Serve', server: 'p', need: 2,
    touch: 'Tap any shot button to toss the ball up. Tap again at the very top of the toss for a fast serve.',
    keys: 'Press J to toss the ball up. Press J again at the very top of the toss for a fast serve.',
    count: (e) => e.kind === 'serve' && (e.q === 'perfect' || e.q === 'good'),
    hint: (e) =>
      e.kind !== 'serve' ? '' : e.q === 'weak' ? 'Too slow! Tap again before the ball drops' : e.early ? 'A bit early. Wait for the top' : 'A bit late. Tap at the top',
  },
  {
    id: 'charge', title: 'Swing early', feed: 'normal', need: 2,
    touch: 'The coach feeds you a ball. Tap a shot button as soon as it leaves their racket: the longer it charges, the harder you hit.',
    keys: 'The coach feeds you a ball. Press J as soon as it leaves their racket: the longer it charges, the harder you hit.',
    count: (e) => e.kind === 'shot' && e.charge >= 0.45,
    hint: (e) => (e.kind === 'shot' ? 'You hit it! Press even earlier to charge it up' : e.kind === 'miss' ? MISS : ''),
  },
  {
    id: 'shots', title: 'Four shots', feed: 'normal', need: TUT_SHOTS.length,
    touch: 'Try every shot. TOP is fast, SLICE stays low, LOB goes high and deep, DROP lands short.',
    keys: 'Try every shot. J = TOP (fast), K = SLICE (low), U = LOB (high and deep), I = DROP (short).',
    count: (e, st) => {
      if (e.kind !== 'shot' || !TUT_SHOTS.includes(e.type) || st.tried.includes(e.type)) return false;
      st.tried.push(e.type);
      return true;
    },
    hint: (e) => (e.kind === 'shot' ? 'Now try a shot you have not used yet' : e.kind === 'miss' ? MISS : ''),
  },
  {
    id: 'aim', title: 'Aim', feed: 'normal', need: 2,
    touch: 'Put a thumb anywhere on the court and drag left or right. Keep holding it while you tap a shot to aim that way.',
    keys: 'Hold A or D (or the arrow keys) while you hit to aim left or right.',
    count: (e) => e.kind === 'shot' && e.aimed,
    hint: (e) => (e.kind === 'shot' ? 'Hold the stick sideways as you hit' : e.kind === 'miss' ? MISS : ''),
  },
  {
    id: 'hot', title: 'Hot spot', feed: 'hot', need: 1,
    touch: 'A weak ball leaves a glowing circle. Your player runs into it: tap the shot button that glows for a HOT SHOT.',
    keys: 'A weak ball leaves a glowing circle. Your player runs into it: press the shot that glows on the pad for a HOT SHOT.',
    count: (e) => e.kind === 'shot' && e.hot,
    hint: (e) => (e.kind === 'shot' ? 'Use the shot button that glows' : e.kind === 'miss' ? MISS : ''),
  },
  {
    id: 'smash', title: 'Smash', feed: 'high', need: 1, atNet: true,
    touch: 'You are up at the net. A star marks a high ball: tap any shot early and your player jumps for a SMASH.',
    keys: 'You are up at the net. A star marks a high ball: press any shot early and your player jumps for a SMASH.',
    count: (e) => e.kind === 'shot' && e.type === 'smash',
    hint: (e) => (e.kind === 'shot' ? 'Press earlier, while the ball is still high' : e.kind === 'miss' ? MISS : ''),
  },
  {
    id: 'super', title: 'Super shot', feed: 'normal', need: 1, fullMeter: true,
    touch: 'Good shots fill your meter. It is full: tap SUPER as the ball comes, then drag on their court to aim.',
    keys: 'Good shots fill your meter. It is full: press SPACE as the ball comes, then click on their court to aim.',
    count: (e) => e.kind === 'shot' && e.type === 'super',
    hint: (e) => (e.kind === 'shot' ? 'Tap SUPER first, while the ball comes to you' : e.kind === 'miss' ? MISS : ''),
  },
  {
    id: 'block', title: 'Block a super', feed: 'super', need: 1,
    touch: 'The coach fires a super! It knocks you over unless you are already charging. Tap a shot the moment it is hit.',
    keys: 'The coach fires a super! It knocks you over unless you are already charging. Press J the moment it is hit.',
    count: (e) => e.kind === 'shot' && e.blocked,
    hint: (e) => (e.kind === 'knocked' ? 'Knocked over! Press a shot even earlier' : e.kind === 'miss' ? MISS : ''),
  },
];

/** Fresh progress for step i. */
export const tutProgress = (i) => ({ i, n: 0, st: { tried: [] } });

/**
 * Apply an event to the progress. Returns 'done' (step passed), 'rep' (counted),
 * or a hint string ('' when there is nothing to say).
 */
export function tutApply(prog, e) {
  const step = TUT_STEPS[prog.i];
  if (!step || prog.n >= step.need) return '';
  if (step.count(e, prog.st)) {
    prog.n++;
    return prog.n >= step.need ? 'done' : 'rep';
  }
  return step.hint(e) || '';
}
