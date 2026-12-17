// Checks the term files. Run: npm ci && npm run check
import fs from 'node:fs';
import { parse } from 'yaml';

const MAX = 160, errors = [], seen = new Map();
const PREFIX = { '01': 'M', '02': 'W', '03': 'S', '04': 'N', '05': 'P', '06': 'D', '07': 'T', '08': 'F' };
const BRANDS = /torx|pozidriv|phillips|nyloc|heli-?coil|nord-lock|tapcon|\btek\b|\bpem\b|domino|rivnut|robertson|\ballen\b|molly/i;
const UK = /mould|colour|centre\b|\bgrey|fibre|aluminium/i;

for (const f of fs.readdirSync('terms').filter((n) => n.endsWith('.yaml')).sort()) {
  const say = (id, msg) => errors.push(`terms/${f} ${id ?? ''}: ${msg}`);
  let doc;
  try { doc = parse(fs.readFileSync(`terms/${f}`, 'utf8')); } catch (e) { say('', `not valid YAML: ${e.message.split('\n')[0]}`); continue; }
  for (const t of (doc?.sections ?? []).flatMap((s) => s?.terms ?? [])) {
    if (!t || typeof t !== 'object') { say('', 'a term is empty'); continue; }
    const label = t.id ?? t.name;
    for (const k of Object.keys(t)) if (!['id', 'name', 'aka', 'definition'].includes(k)) say(label, `unknown field "${k}"`);
    for (const k of ['name', 'definition']) if (typeof t[k] !== 'string' || !t[k].trim()) say(label, `${k} is missing`);
    for (const k of ['name', 'aka', 'definition']) if (typeof t[k] === 'string' && /[<>"`\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2066-\u2069]/.test(t[k])) say(label, `${k} can't contain <, >, double quotes, backticks or hidden characters`);
    if (t.id) {
      if (!new RegExp(`^${PREFIX[f.slice(0, 2)]}-\\d{2}$`).test(t.id)) say(t.id, 'this id does not belong on this sheet');
      if (seen.has(t.id)) say(t.id, `id already used in ${seen.get(t.id)}`);
      seen.set(t.id, f);
    }
    if (typeof t.definition === 'string' && t.definition.length > MAX) say(label, `definition is ${t.definition.length} characters; the limit is ${MAX}`);
    if (typeof t.name === 'string' && BRANDS.test(t.name)) say(label, 'put brand names in aka, not name');
    for (const k of ['name', 'definition']) if (typeof t[k] === 'string' && UK.test(t[k])) say(label, `${k} uses UK spelling; put the UK form in aka`);
  }
}
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
console.log(`${seen.size} terms checked, no problems found`);
