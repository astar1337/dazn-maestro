// Precondition: the test account is entitled to watch.
// Fails with a test-data message, so a lapsed subscription isn't reported as an app bug.
var cfg = output.cfg;

function get(obj, path) {
  return String(path).split('.').reduce(function (acc, key) {
    return acc === undefined || acc === null ? acc : acc[key];
  }, obj);
}

var res = http.get(cfg.apiBase + cfg.entitlementsPath, {
  headers: { Authorization: 'Bearer ' + output.auth.token, Accept: 'application/json' }
});
if (res.status !== 200) {
  throw new Error('Entitlements API: HTTP ' + res.status);
}
var value = get(json(res.body), cfg.entitledField);
var entitled = Array.isArray(value) ? value.length > 0 : !!value;
output.entitled = entitled;

if (!entitled) {
  throw new Error('TEST DATA: account ' + cfg.email + ' is not entitled (ENTITLED_FIELD "' + cfg.entitledField + '"). Fix the account, not the app.');
}
