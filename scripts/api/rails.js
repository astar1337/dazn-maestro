// UI vs backend cross-check: fetch home rails from the API and expose the first
// rail's title (regex-escaped) as output.firstRailTitle for the flow to assert on.
var cfg = output.cfg;

function get(obj, path) {
  return String(path).split('.').reduce(function (acc, key) {
    return acc === undefined || acc === null ? acc : acc[key];
  }, obj);
}
function escapeRegex(s) {
  return String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

var res = http.get(cfg.apiBase + cfg.railsPath, {
  headers: { Authorization: 'Bearer ' + output.auth.token, Accept: 'application/json' }
});
if (res.status !== 200) {
  throw new Error('Rails API: HTTP ' + res.status);
}
// RAIL_TITLE_FIELD is a dot path to the first rail title, e.g. "rails.0.title"
var title = get(json(res.body), cfg.railTitleField);
if (!title) {
  throw new Error('Rails API: no title at RAIL_TITLE_FIELD "' + cfg.railTitleField + '"');
}
output.firstRailTitleRaw = String(title);
output.firstRailTitle = '(?i)' + escapeRegex(String(title).trim());
