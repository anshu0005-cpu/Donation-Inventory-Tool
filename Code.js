/**
 * Code.gs - Backend ka main darwaza.
 * Frontend har request yahin bhejta hai: { action: 'login', token: '...', data: {...} }
 * "action" ka naam 'addDonor' ho to function ka naam api_addDonor hona chahiye.
 * Naya feature jodne ke liye bas api_xxx function likho - yahan kuch badalna nahi padega.
 */

const PUBLIC_ACTIONS = ['login'];     // inke liye login token zaroori nahi
const SESSION_SECONDS = 21600;        // 6 ghante

function doGet() {
  return HtmlService
    .createHtmlOutputFromFile('Index')
    .setTitle('Donate & Track')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}
function doPost(e) {
  let req;
  try {
    req = JSON.parse(e.postData.contents);
  } catch (err) {
    return jsonOut({ ok: false, error: 'Galat request format.' });
  }
  return jsonOut(handleRequest(req));
}

function handleRequest(req) {
  try {
    const action = String(req.action || '');
    const fn = globalThis['api_' + action];
    if (!/^[a-zA-Z]+$/.test(action) || typeof fn !== 'function') {
      return { ok: false, error: 'Unknown action: ' + action };
    }

    let user = null;
    if (PUBLIC_ACTIONS.indexOf(action) === -1) {
      user = getSessionUser(req.token);
      if (!user) return { ok: false, code: 'AUTH', error: 'Session expire ho gaya. Dobara login karo.' };
    }

    // Lock: ek time par ek hi request chalegi, isse IDs aur stock kabhi gadbad nahi honge
    const lock = LockService.getScriptLock();
    lock.waitLock(20000);
    try {
      return { ok: true, data: fn(req.data || {}, user, req.token) };
    } finally {
      lock.releaseLock();
    }
  } catch (err) {
    return { ok: false, error: err.message };
  }
}

function jsonOut(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

// ---------- Login / Logout ----------
function api_login(data) {
  required(data, ['username', 'password']);
  const name = String(data.username).trim().toLowerCase();
  const cache = CacheService.getScriptCache();
  const failKey = 'fail_' + name;
  const fails = Number(cache.get(failKey) || 0);

  if (fails >= 5) throw new Error('Bahut zyada galat koshishein. 10 minute baad try karo.');

  const user = readAll('Users').find(function (u) { return u.Username.toLowerCase() === name; });
  if (!user || user.PasswordHash !== hashPassword(data.password)) {
    cache.put(failKey, String(fails + 1), 600);
    throw new Error('Username ya password galat hai.');
  }

  cache.remove(failKey);
  const token = Utilities.getUuid() + Utilities.getUuid();
  cache.put('sess_' + token, user.Username, SESSION_SECONDS);
  return { token: token, username: user.Username, role: user.Role };
}

function getSessionUser(token) {
  return token ? CacheService.getScriptCache().get('sess_' + token) : null;
}

function api_logout(data, user, token) {
  CacheService.getScriptCache().remove('sess_' + token);
  return 'Logout ho gaya.';
}

function api_ping(data, user) {
  return { user: user, time: new Date().toISOString() };
}