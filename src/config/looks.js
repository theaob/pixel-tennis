/**
 * What a player's model looks like beyond their colours: body build and kit.
 * Both come from the roster entry, so a new player gets a fitting body without extra data.
 * No three.js in here.
 */
import { TIMES } from './eras.js';

const DARK = 0x2a2a48;
const WHITE = 0xffffff;

/** Perceived brightness of a colour, 0..1. */
export const luma = (c) => (((c >> 16) & 255) * 0.3 + ((c >> 8) & 255) * 0.59 + (c & 255) * 0.11) / 255;

/** Body build from the stats: reach makes a player tall, power broad, speed lean. 1 = average. */
export function buildOf(r) {
  const { tall, wide } = r.look || {};
  if (tall && wide) return { tall, wide }; // your own player picks a build
  return {
    tall: 1 + ((r.rch || 1) - 1) * 0.35,
    wide: 1 + ((r.pow || 1) - 1) * 0.6 - ((r.spd || 1) - 1) * 0.25,
  };
}

/** Shirt patterns by era (config/eras.js ids); a player's look.kit wins. */
const KITS = { '70s': 'polo', '80s': 'chest', '90s': 'block', '00s': 'sides', '10s': 'yoke', now: 'hoop' };

/**
 * Kit of a player wearing a shirt of the given colour.
 * trim = second colour (collar, stripe, socks, shoes): the headband's, or one that stands out.
 */
export function kitOf(r, shirt = r.c) {
  const look = r.look || {};
  if (look.own) return { kit: look.kit, trim: look.trim, shorts: look.shorts };
  const light = luma(shirt) > 0.8;
  const era = r.era || 'now';
  let trim = look.trim ?? (r.band || r.cap || 0);
  if (!trim || Math.abs(luma(trim) - luma(shirt)) < 0.12) trim = light ? 0x3a6fd6 : WHITE;
  return {
    kit: look.kit || KITS[era],
    trim,
    // all white in the 70s, otherwise whatever separates the legs from the shirt
    shorts: look.shorts ?? (light && era !== '70s' ? DARK : WHITE),
  };
}

/** Racket head radius by racket era (config/data.js ERAS): small wooden heads to today's oversize. */
const HEADS = [0.165, 0.175, 0.2, 0.215, 0.215];
export const headOf = (racketEra) => HEADS[racketEra] ?? HEADS[4];
/** The same for the frames opponents use in a tour era. */
export const eraHead = (id) => [0.165, 0.2, 0.215][TIMES.findIndex((e) => e.id === id)] ?? 0.215;
