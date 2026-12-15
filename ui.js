// Tiny helper for building page elements. Text is always added as text (never HTML),
// so names and announcements cannot inject code.
export function h(tag, props = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [key, value] of Object.entries(props || {})) {
    if (value === null || value === undefined || value === false) continue;
    if (key.startsWith('on')) el.addEventListener(key.slice(2), value);
    else if (key === 'class') el.className = value;
    else if (key === 'art') el.innerHTML = value; // only used with our own SVG art
    else el.setAttribute(key, value === true ? '' : value);
  }
  for (const kid of kids.flat()) {
    if (kid !== null && kid !== undefined && kid !== false) el.append(kid);
  }
  return el;
}

export function toast(message, bad = false) {
  const box = h('div', { class: 'toast' + (bad ? ' bad' : ''), role: 'status' }, message);
  document.body.append(box);
  setTimeout(() => box.remove(), 3200);
}

export function friendlyError(err) {
  const map = {
    'auth/email-already-in-use': 'That email already has an account. Try logging in.',
    'auth/invalid-email': 'That email address does not look right.',
    'auth/invalid-credential': 'Wrong email or password.',
    'auth/weak-password': 'Use a password with at least 6 characters.',
    'auth/too-many-requests': 'Too many tries. Wait a minute and try again.',
    'permission-denied': 'The game did not allow that.',
  };
  return map[err?.code] || err?.message || 'Something went wrong.';
}

// Wraps a button action: blocks double clicks and shows errors.
export const act = (fn) => async (event) => {
  event.preventDefault();
  const button = event.submitter || event.currentTarget;
  if (button.disabled) return;
  button.disabled = true;
  try { await fn(event); }
  catch (err) { console.error(err); toast(friendlyError(err), true); }
  finally { button.disabled = false; }
};
