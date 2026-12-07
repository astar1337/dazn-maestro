// Maps env vars (passed explicitly by subflows/bootstrap.yaml) into output.cfg.
// Every other script reads output.cfg, never env directly.
function v(x) {
  // Unset -e vars can arrive as undefined or as the literal "${NAME}"
  if (typeof x === 'undefined' || x === null) return '';
  var s = String(x);
  return s.indexOf('${') === 0 ? '' : s.trim();
}

output.cfg = {
  region: v(REGION).toLowerCase(),
  countryCode: v(COUNTRY_CODE).toUpperCase(),
  locale: v(LOCALE) || 'en_GB',
  regionGate: v(REGION_GATE).toLowerCase() !== 'off',
  geoUrl: v(GEO_URL) || 'https://ipinfo.io/json',
  geoField: v(GEO_FIELD) || 'country',
  email: v(DAZN_EMAIL),
  password: v(DAZN_PASSWORD),
  apiBase: v(API_BASE).replace(/\/$/, ''),
  authPath: v(AUTH_PATH),
  tokenField: v(TOKEN_FIELD),
  entitlementsPath: v(ENTITLEMENTS_PATH),
  entitledField: v(ENTITLED_FIELD),
  railsPath: v(RAILS_PATH),
  railTitleField: v(RAIL_TITLE_FIELD)
};

// API checks are optional until the private endpoints are captured and filled in.
output.cfg.apiEnabled = !!(output.cfg.apiBase && output.cfg.authPath && output.cfg.tokenField);

if (output.cfg.regionGate && !output.cfg.countryCode) {
  throw new Error('COUNTRY_CODE is empty but REGION_GATE is on. Set COUNTRY_CODE (ISO, e.g. DE, PL, GB) in env/' + output.cfg.region + '.env');
}
