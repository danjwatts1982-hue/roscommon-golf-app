#!/usr/bin/env node
// Golden rounds: play the five scripted rounds and compare with the recorded answers.
//
//   node ops/golden-rounds/run.js              play all five, compare with expected/, PASS or FAIL
//   node ops/golden-rounds/run.js 2-score-only only the rounds whose id starts with this
//   node ops/golden-rounds/run.js --update     record the current answers as the new expected ones
//   node ops/golden-rounds/run.js --repeat 2   play each round twice and check both runs agree
//
// Exit code 0 means every round passed.
'use strict';
const fs = require('fs');
const path = require('path');
const {openBrowser, newPhone} = require('./harness');
const app = require('./app');

const ROUNDS_DIR = path.join(__dirname, 'rounds');
const EXPECTED_DIR = path.join(__dirname, 'expected');

const args = process.argv.slice(2);
const update = args.includes('--update');
const repeatAt = args.indexOf('--repeat');
const repeat = repeatAt >= 0 ? Math.max(1, Number(args[repeatAt + 1]) || 2) : 1;
const filters = args.filter((a, i) => !a.startsWith('--') && !(repeatAt >= 0 && i === repeatAt + 1));

// Saved map positions carry tiny floating-point noise; six decimal places is under a millimetre.
function tidy(value) {
  if (typeof value === 'number') return Number.isInteger(value) ? value : Number(value.toFixed(6));
  if (Array.isArray(value)) return value.map(tidy);
  if (value && typeof value === 'object') {
    const out = {};
    for (const key of Object.keys(value).sort()) out[key] = tidy(value[key]);
    return out;
  }
  return value;
}

// The short, readable part of the saved round: score, putts and shots for each hole played.
function scorecard(book) {
  return (book?.rounds || []).map(round => {
    const holes = Object.entries(round.state?.holes || {})
      .filter(([, h]) => h && (h.gross != null || (h.shots || []).length))
      .map(([n, h]) => ({
        hole: Number(n), gross: h.gross ?? null, putts: h.putts ?? null,
        puttsFt: h.puttDistancesFt ?? null,
        shots: (h.shots || []).map(s => [s.club || '-', s.lie || '-', s.penalty || 0].join(' '))
      }));
    return {
      mode: round.state?.mode ?? null, tracking: round.state?.tracking ?? null,
      finished: !!round.finishedAt, holesPlayed: holes.filter(h => h.gross != null).length,
      total: holes.reduce((t, h) => t + (h.gross || 0), 0), holes
    };
  });
}

async function playOne(env, round) {
  const phone = await newPhone(env);
  const checkpoints = [];
  const notes = {};
  const check = async label => {
    checkpoints.push({at: label, ...(await app.readings(phone.page))});
  };
  const note = (label, value) => { notes[label] = value; };
  let failure = null;
  try {
    await round.play({app, phone, base: env.base, check, note});
  } catch (e) {
    failure = String(e.message || e).split('\n')[0];
  }
  let book = null;
  try { book = await app.savedRounds(phone.page); } catch {}
  await phone.context.close();
  return tidy({
    round: round.id, title: round.title,
    scriptError: failure, pageErrors: phone.errors,
    checkpoints, notes, scorecard: scorecard(book), saved: book
  });
}

// Every place where two results differ, as readable paths.
function differences(a, b, at = '', out = []) {
  if (out.length > 40) return out;
  if (JSON.stringify(a) === JSON.stringify(b)) return out;
  if (a && b && typeof a === 'object' && typeof b === 'object' && Array.isArray(a) === Array.isArray(b)) {
    const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
    for (const k of keys) {
      const label = Array.isArray(a) && a[k]?.at ? a[k].at : k;
      differences(a[k], b[k], at ? at + ' › ' + label : label, out);
    }
    return out;
  }
  out.push(at + ': expected ' + JSON.stringify(a) + ', got ' + JSON.stringify(b));
  return out;
}

(async () => {
  const rounds = fs.readdirSync(ROUNDS_DIR).filter(f => f.endsWith('.js')).sort()
    .map(f => require(path.join(ROUNDS_DIR, f)))
    .filter(r => !filters.length || filters.some(f => r.id.startsWith(f)));
  if (!rounds.length) { console.error('No golden rounds match ' + filters.join(' ')); process.exit(2); }
  fs.mkdirSync(EXPECTED_DIR, {recursive: true});
  const env = await openBrowser();
  let failed = 0;
  try {
    for (const round of rounds) {
      const started = Date.now();
      const runs = [];
      for (let i = 0; i < repeat; i++) runs.push(await playOne(env, round));
      const result = runs[0];
      const problems = [];
      if (result.scriptError) problems.push('script stopped: ' + result.scriptError);
      for (let i = 1; i < runs.length; i++) {
        for (const d of differences(runs[0], runs[i])) problems.push('run ' + (i + 1) + ' differs from run 1 › ' + d);
      }
      const file = path.join(EXPECTED_DIR, round.id + '.json');
      if (update) {
        if (!problems.length) fs.writeFileSync(file, JSON.stringify(result, null, 2) + '\n');
      } else if (!fs.existsSync(file)) {
        problems.push('no expected answers yet (run with --update to record them)');
      } else {
        const expected = JSON.parse(fs.readFileSync(file, 'utf8'));
        for (const d of differences(expected, result)) problems.push(d);
      }
      const seconds = ((Date.now() - started) / 1000).toFixed(0);
      if (problems.length) {
        failed++;
        console.log('FAIL  ' + round.id + '  (' + seconds + 's)');
        for (const p of problems.slice(0, 40)) console.log('      - ' + p);
        const out = path.join(EXPECTED_DIR, '..', 'last-run');
        fs.mkdirSync(out, {recursive: true});
        fs.writeFileSync(path.join(out, round.id + '.json'), JSON.stringify(result, null, 2) + '\n');
      } else {
        console.log((update ? 'SAVED ' : 'PASS  ') + round.id + '  (' + seconds + 's)' + (repeat > 1 ? '  ' + repeat + ' runs agree' : ''));
      }
    }
  } finally {
    await env.close();
  }
  console.log(failed ? '\n' + failed + ' of ' + rounds.length + ' golden rounds FAILED' : '\nAll ' + rounds.length + ' golden rounds ' + (update ? 'recorded' : 'passed'));
  process.exit(failed ? 1 : 0);
})();
