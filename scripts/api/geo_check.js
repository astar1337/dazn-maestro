// Region gate: asks a geo-IP service which country we exit from.
// Default is ipinfo.io (third party). Better: swap GEO_URL/GEO_FIELD for DAZN's own
// startup/region endpoint, since what matters is what DAZN thinks your region is.
var cfg = output.cfg;

function get(obj, path) {
  return String(path).split('.').reduce(function (acc, key) {
    return acc === undefined || acc === null ? acc : acc[key];
  }, obj);
}

var res = http.get(cfg.geoUrl, { headers: { Accept: 'application/json' } });
if (res.status !== 200) {
  throw new Error('Region gate: geo lookup failed, HTTP ' + res.status + ' from ' + cfg.geoUrl);
}
var country = String(get(json(res.body), cfg.geoField) || '').toUpperCase();
output.country = country;

if (country !== cfg.countryCode) {
  throw new Error('Region gate: exiting from "' + country + '", expected "' + cfg.countryCode + '". VPN/proxy down or wrong config. Stopping before UI steps.');
}
