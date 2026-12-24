/**
 * Bridge to Google Play Games on Android (PlayGamesPlugin.java). On the web, and until the
 * Play Console ids are filled in (docs/PLAY_GAMES.md), PLAY.available stays false and every call
 * here does nothing: the game keeps its own achievements either way.
 */
import { Capacitor, registerPlugin } from '@capacitor/core';
import { ACHIEVEMENTS } from '../config/achievements.js';
import { progressOf, isEarned } from './achievements.js';
// the file Play Console's "Get resources" gives, also read by the Android build
import idsXml from '../../android/app/src/main/res/values/games-ids.xml?raw';

const native = registerPlugin('PlayGames');

export const PLAY = { available: false, connected: false };

/** Resource name Play Console gives an achievement: 'Off the Mark' -> 'achievement_off_the_mark'. */
export const resName = (n) => 'achievement_' + n.toLowerCase().replace(/[^a-z0-9]+/g, '_');

/** games-ids.xml -> { resource name: value }. */
export function parseIds(xml) {
  const out = {};
  const body = xml.replace(/<!--[\s\S]*?-->/g, '');
  for (const m of body.matchAll(/<string\s[^>]*name="([^"]+)"[^>]*>([^<]*)<\/string>/g)) out[m[1]] = m[2].trim();
  return out;
}

const IDS = parseIds(idsXml);

/**
 * What to tell Google Play, given what it was told before (sent: { id: value }):
 * { unlock: [google id], steps: [{ id, n }] }. Updates sent.
 */
export function pending(sent, ids) {
  const unlock = [];
  const steps = [];
  for (const a of ACHIEVEMENTS) {
    const id = ids[resName(a.n)];
    // running totals are reported as steps (Google unlocks them at the last one), the rest when earned
    const v = a.inc ? progressOf(a) : isEarned(a) ? 1 : 0;
    if (!id || v <= (sent[a.id] || 0)) continue;
    sent[a.id] = v;
    if (a.inc) steps.push({ id, n: v });
    else unlock.push(id);
  }
  return { unlock, steps };
}

let sent = {};

/** Send new progress to Google Play, which queues it itself while the phone is offline. */
export function syncPlay() {
  if (!PLAY.connected) return;
  const p = pending(sent, IDS);
  if (p.unlock.length || p.steps.length) native.sync(p).catch(() => (sent = {})); // all of it again next time
}

function setConnected(on) {
  if (on && !PLAY.connected) sent = {}; // maybe another account: send everything
  PLAY.connected = on;
  syncPlay();
}

/** Ask whether Google signed the player in, which it does by itself when the game starts. */
export async function initPlay() {
  if (!Capacitor.isNativePlatform()) return;
  try {
    const r = await native.status();
    PLAY.available = r.available;
    setConnected(r.connected);
  } catch {
    /* no Google Play on this phone */
  }
}

/** The player tapped "connect". Resolves to whether they are signed in now. */
export async function connectPlay() {
  try {
    setConnected((await native.signIn()).connected);
  } catch {
    setConnected(false);
  }
  return PLAY.connected;
}

/** Open Google Play's own achievements screen. Resolves to false if it could not be shown. */
export async function openPlay() {
  syncPlay();
  try {
    await native.showAchievements();
    return true;
  } catch {
    return false;
  }
}
