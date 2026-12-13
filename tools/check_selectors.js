#!/usr/bin/env node
// Static check that every ${output.sel.X} / ${output.id.X} used in a target's YAML is defined.
//
// Runs the target's real strings.js + selectors.js in a sandbox, once per language block
// and per platform, so it also catches a key added to the "en" block but not to "de"/"pl"
// (the "No strings for locale" / "Text matching regex: undefined" failures).
// Also compiles every text selector as a regex.
//
//   node tools/check_selectors.js demo
//   node tools/check_selectors.js dazn
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const target = process.argv[2];
if (!target) { console.error('usage: check_selectors.js <target>'); process.exit(2); }
const root = path.join(__dirname, '..');
const tdir = path.join(root, 'targets', target);
const stringsSrc = fs.readFileSync(path.join(tdir, 'scripts', 'strings.js'), 'utf8');
const selectorsSrc = fs.readFileSync(path.join(tdir, 'scripts', 'selectors.js'), 'utf8');

// Every ${output.sel.x} / ${output.id.x} used in this target's YAML and the shared subflows
function yamlFiles(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(e => {
    const p = path.join(dir, e.name);
    return e.isDirectory() ? yamlFiles(p) : /\.ya?ml$/.test(e.name) ? [p] : [];
  });
}
const used = { sel: new Map(), id: new Map() };
for (const f of [...yamlFiles(tdir), ...yamlFiles(path.join(root, 'subflows'))]) {
  const text = fs.readFileSync(f, 'utf8');
  for (const m of text.matchAll(/output\.(sel|id)\.([A-Za-z0-9_]+)/g)) {
    const map = used[m[1]];
    if (!map.has(m[2])) map.set(m[2], path.relative(root, f));
  }
}

// Language blocks defined in strings.js
function run(lang, platform) {
  const ctx = { output: { cfg: { locale: lang } }, maestro: { platform } };
  vm.createContext(ctx);
  vm.runInContext(stringsSrc, ctx);
  vm.runInContext(selectorsSrc, ctx);
  return ctx;
}
const probe = { output: { cfg: { locale: 'en' } }, maestro: { platform: 'android' } };
vm.createContext(probe);
try { vm.runInContext(stringsSrc, probe); } catch (e) {
  console.log(`${target}: strings.js does not run: ${e.message} (see the JS syntax check)`);
  process.exit(1);
}
const langs = Object.keys(probe.STRINGS || {});

const problems = [];
// Platforms the target has ids for (a target with no iOS ids yet is not an error)
const platforms = ['android', 'ios'];
for (const lang of langs) {
  for (const platform of platforms) {
    let ctx;
    try { ctx = run(lang, platform); } catch (e) {
      problems.push(`[${lang}/${platform}] strings.js/selectors.js threw: ${e.message}`);
      continue;
    }
    const sel = ctx.output.sel || {};
    for (const [k, file] of used.sel) {
      if (sel[k] === undefined) problems.push(`[${lang}] output.sel.${k} is not defined (used in ${file})`);
    }
    for (const [k, v] of Object.entries(sel)) {
      try { new RegExp(String(v).replace(/^\(\?i\)/, '')); } catch (e) {
        problems.push(`[${lang}] output.sel.${k} is not a valid regex: ${e.message}`);
      }
    }
    const ids = ctx.output.id || {};
    if (Object.keys(ids).length === 0) continue; // no ids for this platform yet
    for (const [k, file] of used.id) {
      if (ids[k] === undefined) problems.push(`[${platform}] output.id.${k} is not defined (used in ${file})`);
    }
  }
}

const uniq = [...new Set(problems)];
console.log(`${target}: ${used.sel.size} text + ${used.id.size} id selectors used, ` +
  `languages ${langs.join('/')}: ${uniq.length} problem(s)`);
uniq.forEach(p => console.log('  ' + p));
process.exit(uniq.length ? 1 : 0);
