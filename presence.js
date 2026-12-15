// Who is in a world right now. Uses Firebase Realtime Database because it is
// built for fast updates, and removes players automatically when they disconnect.
// Only positions and a chat line number are shared here. Names come from each
// player's own record, so nobody can pretend to be someone else.
import { rtdb, rtRef, rtSet, rtUpdate, rtRemove, onValue, onDisconnect, rtTime } from './firebase.js';

export function joinWorld(worldId, uid, start, onPlayers, onError) {
  if (!rtdb) return { offline: true, move() {}, say() {}, busy() {}, leave() {} };
  const mine = rtRef(rtdb, `world/${worldId}/${uid}`);
  const state = { x: Math.round(start.x), y: Math.round(start.y), busy: false };
  let offset = 0, gone = false;
  const send = (changes) => {
    Object.assign(state, changes);
    if (!gone) rtUpdate(mine, { ...changes, t: rtTime() }).catch(onError);
  };
  const stops = [
    onValue(rtRef(rtdb, '.info/serverTimeOffset'), (s) => { offset = s.val() || 0; }),
    onValue(rtRef(rtdb, '.info/connected'), async (s) => {
      if (!s.val() || gone) return;
      try {
        await onDisconnect(mine).remove();
        await rtSet(mine, { ...state, t: rtTime() });
      } catch (err) { onError(err); }
    }),
    onValue(rtRef(rtdb, `world/${worldId}`), (s) => {
      const now = Date.now() + offset;
      const others = Object.entries(s.val() || {})
        .filter(([id, p]) => id !== uid && typeof p.x === 'number' && now - p.t < 90000);
      onPlayers(others, now);
    }, onError),
  ];
  const beat = setInterval(() => send({}), 30000);
  return {
    move: (x, y) => send({ x: Math.round(x), y: Math.round(y) }),
    say: (line) => send({ say: line, sayAt: Date.now() + offset }),
    busy: (busy) => send({ busy }),
    leave() {
      gone = true;
      clearInterval(beat);
      stops.forEach((stop) => stop());
      rtRemove(mine).catch(console.error);
    },
  };
}
