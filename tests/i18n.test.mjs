import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { dictionaries, translate } from "../components/i18n/messages.js";

function walk(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (["node_modules", ".next", ".git"].includes(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(full));
    else if (/\.(js|jsx|mjs|ts|tsx)$/.test(entry.name)) out.push(full);
  }
  return out;
}

test("all referenced t() and <Translate> keys exist in en, az, and ru dictionaries", () => {
  const keys = new Set();
  const files = [...walk("app"), ...walk("components"), ...walk("lib")];
  const re1 = /\bt\(\s*["']([^"']+)["']/g;
  const re2 = /<Translate[^>]+id=["']([^"']+)["']/g;
  const re3 = /(?:label|titleKey|descKey|title|description|buildNote)\s*:\s*["']((?:nav|admin|game|news|portfolio|service)\.[^"']+)["']/g;

  for (const f of files) {
    const txt = fs.readFileSync(f, "utf8");
    for (const m of txt.matchAll(re1)) keys.add(m[1]);
    for (const m of txt.matchAll(re2)) keys.add(m[1]);
    for (const m of txt.matchAll(re3)) keys.add(m[1]);
  }

  for (const locale of ["en", "az", "ru"]) {
    const missing = [...keys].filter((k) => !(k in dictionaries[locale]) || !dictionaries[locale][k]);
    assert.deepEqual(missing, [], `Missing keys in ${locale}`);
  }
});

test("en, az, and ru dictionaries maintain full key parity", () => {
  const enKeys = Object.keys(dictionaries.en);
  for (const locale of ["az", "ru"]) {
    const missing = enKeys.filter((k) => !(k in dictionaries[locale]) || !dictionaries[locale][k]);
    assert.deepEqual(missing, [], `Missing EN parity keys in ${locale}`);
  }
  assert.equal(translate("az", "nav.devlogs"), "Devloglar");
  assert.equal(translate("az", "nav.tierLists"), "Tier Siyahıları");
});
