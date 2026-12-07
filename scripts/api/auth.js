// API login -> output.auth.token
// DAZN's API is private. Capture the real login request (Charles / mitmproxy),
// then ADAPT the request body below and set AUTH_PATH + TOKEN_FIELD in env.
// This is a separate session from the app's own login; watch DAZN's
// concurrent-device limit on the test account.
var cfg = output.cfg;

function get(obj, path) {
  return String(path).split('.').reduce(function (acc, key) {
    return acc === undefined || acc === null ? acc : acc[key];
  }, obj);
}

var res = http.post(cfg.apiBase + cfg.authPath, {
  headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
  // ADAPT: field names must match the captured request
  body: JSON.stringify({ email: cfg.email, password: cfg.password })
});

if (res.status !== 200) {
  throw new Error('API login failed: HTTP ' + res.status + ' at ' + cfg.authPath);
}
var token = get(json(res.body), cfg.tokenField);
if (!token) {
  throw new Error('API login: no token at TOKEN_FIELD "' + cfg.tokenField + '"');
}
output.auth = { token: token };
