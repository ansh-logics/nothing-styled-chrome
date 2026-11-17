#!/usr/bin/env node
// Static checks: manifest shape, referenced files exist, MV3 CSP-safe HTML,
// no remote scripts, every JS file parses, and every import resolves.
// Run: node scripts/check.mjs
import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { join, dirname, resolve, relative } from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const errors = [];
const ok = (msg) => console.log('  ok  ' + msg);
const fail = (msg) => { errors.push(msg); console.log('  FAIL ' + msg); };

// 1. manifest
let manifest;
try {
  manifest = JSON.parse(readFileSync(join(root, 'manifest.json'), 'utf8'));
  ok('manifest.json is valid JSON');
} catch (e) {
  fail('manifest.json: ' + e.message);
  process.exit(1);
}
manifest.manifest_version === 3 ? ok('manifest_version 3') : fail('manifest_version must be 3');
for (const k of ['name', 'version', 'description']) manifest[k] ? ok(`has ${k}`) : fail(`missing ${k}`);
/^\d+(\.\d+){0,3}$/.test(manifest.version) ? ok('version format') : fail('bad version format');
const newtab = manifest.chrome_url_overrides?.newtab;
newtab ? ok('chrome_url_overrides.newtab = ' + newtab) : fail('missing chrome_url_overrides.newtab');
const refs = [newtab, manifest.background?.service_worker, manifest.action?.default_popup, ...Object.values(manifest.icons || {}), ...Object.values(manifest.action?.default_icon || {})].filter(Boolean);
for (const r of refs) existsSync(join(root, r)) ? ok('exists: ' + r) : fail('missing file: ' + r);
const allowedPerms = new Set(['storage', 'favicon', 'scripting', 'activeTab']);
for (const p of manifest.permissions || []) allowedPerms.has(p) ? ok('permission: ' + p) : fail('unexpected permission: ' + p);

// 1a. bundled fonts + web-accessible resources
for (const f of ['Doto.ttf', 'SpaceGrotesk.ttf', 'SpaceMono-Regular.ttf', 'SpaceMono-Bold.ttf', 'OFL-Doto.txt', 'OFL-SpaceGrotesk.txt', 'OFL-SpaceMono.txt']) {
  existsSync(join(root, 'fonts', f)) ? ok('font: ' + f) : fail('missing fonts/' + f);
}
for (const war of manifest.web_accessible_resources || []) {
  for (const r of war.resources || []) {
    const dir = r.endsWith('/*') ? r.slice(0, -2) : r;
    existsSync(join(root, dir)) ? ok('web accessible: ' + r) : fail('web accessible resource missing: ' + r);
  }
}
for (const [css, re] of [['css/nothing.css', /url\("(\.\.\/fonts\/[^"]+)"\)/g]]) {
  for (const [, u] of readFileSync(join(root, css), 'utf8').matchAll(re)) {
    existsSync(resolve(root, 'css', u)) || fail(`${css}: font not found ${u}`);
  }
}
for (const [, f] of readFileSync(join(root, 'everywhere/youtube.js'), 'utf8').matchAll(/url\('([^']+\.ttf)'\)/g)) {
  existsSync(join(root, 'fonts', f)) || fail(`youtube.js: font not found ${f}`);
}

// split a selector list on top-level commas only (not inside :is()/:not())
function splitTop(sel) {
  const out = [];
  let depth = 0, cur = '';
  for (const ch of sel) {
    if (ch === '(') depth++;
    if (ch === ')') depth--;
    if (ch === ',' && depth === 0) { out.push(cur.trim()); cur = ''; } else cur += ch;
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}

// 1c. registered page scripts: files exist, skins are scoped, fonts reachable
{
  const ctl = readFileSync(join(root, 'everywhere/control.js'), 'utf8');
  for (const [, f] of ctl.matchAll(/'(everywhere\/[^'$]+\.(?:js|css))'/g)) existsSync(join(root, f)) ? ok('script file: ' + f) : fail('control.js references missing ' + f);
  const ids = [...ctl.matchAll(/^\s{2}(\w+): \['https/gm)].map((m) => m[1]);
  for (const id of ids) {
    const f = join(root, 'everywhere/skins', id + '.css');
    if (!existsSync(f)) { fail('missing skin css: ' + id); continue; }
    const css = readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    const selectors = [...css.matchAll(/(^|})\s*([^{}@]+)\{/g)].map((m) => m[2].trim()).filter(Boolean);
    const bad = selectors.flatMap((sel) => splitTop(sel)).filter((x) => x && !/^html\.ht-skin-/.test(x) && !/^(from|to|\d+%)$/.test(x));
    bad.length ? fail(`skins/${id}.css: unscoped selector(s): ${bad.slice(0, 3).join(' | ')}`) : ok(`skins/${id}.css scoped (${selectors.length} rules)`);
    if (/url\(\s*['"]?https?:/.test(css)) fail(`skins/${id}.css: remote url()`);
  }
  const war = (manifest.web_accessible_resources || []).flatMap((w) => w.matches || []);
  const skinMatches = [...ctl.matchAll(/'(https:\/\/[^']+)'/g)].map((m) => m[1]);
  for (const m of skinMatches) {
    const origin = m.replace(/^(https:\/\/[^/]+).*$/, '$1/*');
    war.includes(origin) || fail('fonts not web-accessible for ' + origin);
  }
}

// 1b. the two browser themes
for (const t of ['nothing-dark', 'nothing-light']) {
  const dir = join(root, 'themes', t);
  try {
    const tm = JSON.parse(readFileSync(join(dir, 'manifest.json'), 'utf8'));
    tm.manifest_version === 3 && tm.theme ? ok(`theme ${t}: valid`) : fail(`theme ${t}: needs manifest_version 3 and a theme key`);
    const imgs = [...Object.values(tm.theme?.images || {}), ...Object.values(tm.icons || {})];
    for (const i of imgs) existsSync(join(dir, i)) || fail(`theme ${t}: missing ${i}`);
    for (const [k, v] of Object.entries(tm.theme?.colors || {})) {
      if (!Array.isArray(v) || v.length < 3 || v.some((n) => typeof n !== 'number')) fail(`theme ${t}: bad colour ${k}`);
    }
  } catch (e) {
    fail(`theme ${t}: ${e.message}`);
  }
}

// 2. HTML: no inline scripts or inline event handlers (MV3 CSP), local assets only
const html = readFileSync(join(root, newtab), 'utf8');
for (const page of [manifest.action?.default_popup].filter(Boolean)) {
  const ph = readFileSync(join(root, page), 'utf8');
  for (const [, attrs, body] of ph.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
    if (body.trim()) fail(`${page}: inline <script> body`);
    const src = attrs.match(/src="([^"]+)"/)?.[1];
    if (src && !existsSync(join(root, dirname(page), src))) fail(`${page}: missing ${src}`);
  }
  /\son[a-z]+\s*=/i.test(ph) ? fail(`${page}: inline event handler`) : ok(`${page}: CSP-safe`);
}
const scripts = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)];
for (const [, attrs, body] of scripts) {
  if (body.trim()) fail('inline <script> body found (blocked by MV3 CSP)');
  const src = attrs.match(/src="([^"]+)"/)?.[1];
  if (!src) continue;
  if (/^(https?:)?\/\//.test(src)) fail('remote script: ' + src);
  else existsSync(join(root, src)) ? ok('script exists: ' + src) : fail('missing script: ' + src);
}
for (const [, href] of html.matchAll(/<link[^>]+href="([^"]+)"/gi)) {
  if (/^(https?:)?\/\//.test(href)) fail('remote stylesheet: ' + href);
  else existsSync(join(root, href)) ? ok('stylesheet exists: ' + href) : fail('missing stylesheet: ' + href);
}
/\son[a-z]+\s*=/i.test(html) ? fail('inline event handler attribute in HTML') : ok('no inline event handlers in HTML');

// 3. JS: parse each file, resolve relative imports, look for risky patterns
const walk = (d) => readdirSync(d).flatMap((f) => {
  const p = join(d, f);
  return statSync(p).isDirectory() ? walk(p) : [p];
});
const jsFiles = [...walk(join(root, 'js')), ...walk(join(root, 'everywhere')), join(root, 'background.js')].filter((f) => f.endsWith('.js'));
for (const f of jsFiles) {
  const rel = relative(root, f);
  const src = readFileSync(f, 'utf8');
  const isModule = /^\s*(import|export)\s/m.test(src);
  try {
    if (isModule) execFileSync(process.execPath, ['--input-type=module', '--check'], { input: src, stdio: ['pipe', 'pipe', 'pipe'] });
    else execFileSync(process.execPath, ['--check', f], { stdio: 'pipe' });
    ok('parses: ' + rel);
  } catch (e) {
    fail(`syntax error in ${rel}: ${String(e.stderr || e.message).split('\n').slice(0, 5).join(' ')}`);
  }
  for (const [, spec] of src.matchAll(/(?:import|from)\s+['"]([^'"]+)['"]/g)) {
    if (!spec.startsWith('.')) { fail(`${rel}: non-relative import "${spec}"`); continue; }
    existsSync(resolve(dirname(f), spec)) || fail(`${rel}: import not found "${spec}"`);
  }
  // named imports must be exported by the target
  for (const [, names, spec] of src.matchAll(/import\s*\{([^}]+)\}\s*from\s*['"](\.[^'"]+)['"]/g)) {
    const target = resolve(dirname(f), spec);
    if (!existsSync(target)) continue;
    const tsrc = readFileSync(target, 'utf8');
    for (const raw of names.split(',')) {
      const name = raw.trim().split(/\s+as\s+/)[0];
      if (!name) continue;
      const safe = name.replace(/[$]/g, '\\$');
      const re = new RegExp(`export\\s+(async\\s+)?(function|const|let|class)\\s+${safe}(?![\\w$])`);
      re.test(tsrc) || fail(`${rel}: "${name}" is not exported by ${spec}`);
    }
  }
  if (/\beval\s*\(|new Function\s*\(/.test(src)) fail(`${rel}: eval/new Function is blocked by MV3 CSP`);
  if (/<script[^>]+src=["']https?:/i.test(src)) fail(`${rel}: injects a remote script`);
  if (/\son(error|load|click)\s*=\s*["']/i.test(src)) fail(`${rel}: inline event handler in a template string`);
}

// 4. every element id the JS looks up exists in the HTML or is created by a widget template
const allJs = jsFiles.map((f) => readFileSync(f, 'utf8')).join('\n');
const allHtml = html + [manifest.action?.default_popup].filter(Boolean).map((p) => readFileSync(join(root, p), 'utf8')).join('');
const idsInHtml = new Set([...allHtml.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]));
const idsInJsTemplates = new Set([...allJs.matchAll(/\bid="([^"$]+)"/g)].map((m) => m[1]));
const looked = new Set([...allJs.matchAll(/\$\(\s*['"`]#([\w-]+)['"`]/g)].map((m) => m[1]));
for (const id of looked) {
  idsInHtml.has(id) || idsInJsTemplates.has(id) ? null : fail(`#${id} is looked up in JS but never defined`);
}
ok(`${looked.size} element ids looked up, all defined`);

console.log(errors.length ? `\n${errors.length} problem(s) found.` : '\nAll static checks passed.');
process.exit(errors.length ? 1 : 0);
