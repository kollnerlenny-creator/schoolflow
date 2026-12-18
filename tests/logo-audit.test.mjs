import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  CONCEPTS,
  FONT_STYLES,
  BRAND_PALETTE,
  DISCOVERY_BRIEF,
  EQUITY_AUDIT,
  buildCirclePath,
  getLockupSymbolTransform,
  renderSymbolSvg,
  renderAppIconSvg,
  renderLockupSvg,
  auditSvgMarkup,
} from '../src/logo-concepts.js';

test('discovery brief, equity audit, and 3 bubble font styles are complete', () => {
  assert.ok(DISCOVERY_BRIEF.summary.length > 20);
  assert.ok(DISCOVERY_BRIEF.promise.length > 15);
  assert.equal(DISCOVERY_BRIEF.adjectives.length, 4);
  assert.ok(DISCOVERY_BRIEF.avoid.length >= 3);
  assert.equal(EQUITY_AUDIT.keep.length, 3);
  assert.equal(EQUITY_AUDIT.fix.length, 3);
  assert.equal(FONT_STYLES.length, 3);
  assert.equal(FONT_STYLES.filter((f) => f.recommended)[0].id, 'plump');
});

test('defines 4 bubble concepts (A, A2, A3, and S folded bookmark), each with an Easter Egg', () => {
  assert.equal(CONCEPTS.length, 4);
  assert.deepEqual(CONCEPTS.map((c) => c.id), ['A', 'A2', 'A3', 'S']);
  const recommended = CONCEPTS.filter((c) => c.recommended);
  assert.equal(recommended.length, 1);
  assert.equal(recommended[0].id, 'A');

  const markCategories = new Set(CONCEPTS.map((c) => c.markType.split('·')[0].trim()));
  assert.equal(markCategories.size, 4, 'Each concept must highlight a distinct structural angle');

  for (const concept of CONCEPTS) {
    assert.ok(concept.easterEgg && concept.easterEgg.length > 20, `${concept.id} must describe its Easter Egg`);
    const spec = concept.buildSymbol('color');
    assert.ok(spec.easterEggOverlay && spec.easterEggOverlay.includes('<path'), `${concept.id} must provide an Easter Egg overlay`);
  }
});

test('all symbols, App Icons, and all 3 bubble font lockups pass strict SVG craft rules', () => {
  const modes = ['color', 'color-dark', 'greyscale', 'mono-black', 'mono-white', 'mono-brand'];
  const appVariants = ['ios-mint', 'ios-dark', 'android-mint', 'android-dark'];

  for (const concept of CONCEPTS) {
    for (const mode of modes) {
      const sym = renderSymbolSvg(concept.id, mode);
      const symAudit = auditSvgMarkup(sym);
      assert.equal(symAudit.valid, true, `${concept.id} symbol (${mode}) failed: ${JSON.stringify(symAudit.findings)}`);
      assert.equal(symAudit.findings.length, 0, `${concept.id} symbol (${mode}) warnings: ${JSON.stringify(symAudit.findings)}`);
      assert.ok(symAudit.colorCount >= 1 && symAudit.colorCount <= 2);

      for (const fsSpec of FONT_STYLES) {
        const lockup = renderLockupSvg(concept.id, mode, fsSpec.id);
        const lockAudit = auditSvgMarkup(lockup);
        assert.equal(lockAudit.valid, true, `${concept.id} lockup (${mode}/${fsSpec.id}) failed: ${JSON.stringify(lockAudit.findings)}`);
        assert.equal(lockAudit.findings.length, 0, `${concept.id} lockup (${mode}/${fsSpec.id}) warnings: ${JSON.stringify(lockAudit.findings)}`);
        assert.ok(lockAudit.colorCount >= 1 && lockAudit.colorCount <= 2);
      }
    }

    for (const variant of appVariants) {
      const icon = renderAppIconSvg(concept.id, variant);
      const iconAudit = auditSvgMarkup(icon);
      assert.equal(iconAudit.valid, true, `${concept.id} app icon (${variant}) failed: ${JSON.stringify(iconAudit.findings)}`);
      assert.equal(iconAudit.findings.length, 0, `${concept.id} app icon (${variant}) warnings: ${JSON.stringify(iconAudit.findings)}`);
      assert.ok(iconAudit.colorCount >= 2 && iconAudit.colorCount <= 3);
    }
  }
});

test('all concept color lockups use orange #cf6500 (light) and #f59614 (dark) for the two o glyphs', () => {
  for (const id of ['A', 'A2', 'A3', 'S']) {
    const lightLockup = renderLockupSvg(id, 'color', 'plump');
    assert.match(lightLockup, /#cf6500/i);
    assert.match(lightLockup, /#21543a/i);

    const darkLockup = renderLockupSvg(id, 'color-dark', 'plump');
    assert.match(darkLockup, /#f59614/i);
    assert.match(darkLockup, /#ffffff/i);
  }
});

test('lockup symbols align optically on the same horizontal axis as the wordmark midline', () => {
  const wordmarkMidlineY = 46 + 1.52 * 51.6; // ~124.43
  const localOpticalCentroids = { A: 132.4, A2: 143.9, A3: 128.0, S: 128.0 };
  for (const [id, centroidY] of Object.entries(localOpticalCentroids)) {
    const tr = getLockupSymbolTransform(id);
    const m = tr.match(/translate\(([-.\d]+),\s*([-.\d]+)\)\s*scale\(([-.\d]+)\)/);
    assert.ok(m, `${id} transform must parse cleanly: ${tr}`);
    const ty = Number(m[2]);
    const scale = Number(m[3]);
    const mappedCentroidY = ty + scale * centroidY;
    assert.ok(
      Math.abs(mappedCentroidY - wordmarkMidlineY) <= 3.0,
      `${id} optical Y center ${mappedCentroidY.toFixed(2)} must stay within 3u of wordmark midline ${wordmarkMidlineY.toFixed(2)}`
    );
  }

  // Exported SVG assets must stay in sync with renderLockupSvg('A2', mode, 'bouncy')
  const fileModePairs = [
    ['public/assets/schooly_logo.svg', 'color'],
    ['public/assets/schooly_logo_light.svg', 'color-dark'],
    ['public/assets/schooly_logo_mono_black.svg', 'mono-black'],
    ['public/assets/schooly_logo_mono_white.svg', 'mono-white'],
  ];
  for (const [relPath, mode] of fileModePairs) {
    const abs = path.resolve(process.cwd(), relPath);
    if (fs.existsSync(abs)) {
      const content = fs.readFileSync(abs, 'utf8').trim();
      assert.equal(content, renderLockupSvg('A2', mode, 'bouncy'), `${relPath} out of sync`);
    }
  }
});

test('A, A2, and A3 monochrome symbols use true evenodd cutouts for eyes and checkmark smile', () => {
  for (const id of ['A', 'A2', 'A3']) {
    for (const mode of ['mono-black', 'mono-white']) {
      const sym = renderSymbolSvg(id, mode);
      assert.match(sym, /fill-rule="evenodd"/);
    }
  }
});

test('geometric circle primitive generates 4 smooth cubic segments', () => {
  const circle = buildCirclePath(128, 128, 24);
  assert.ok(circle.startsWith('M ') && circle.endsWith('Z'));
  assert.equal((circle.match(/C /g) || []).length, 4);
  assert.equal(BRAND_PALETTE.forest, '#21543a');
  assert.equal(BRAND_PALETTE.mint, '#e1efd4');
});

test('standalone public/logo-preview.html renders A, A2, A3, S, Type Studio, orange oo toggle, and App-Icons', () => {
  const htmlPath = path.resolve(process.cwd(), 'public/logo-preview.html');
  assert.equal(fs.existsSync(htmlPath), true);
  const html = fs.readFileSync(htmlPath, 'utf8');
  assert.match(html, /Pralle Schooly-Bubble/);
  assert.match(html, /Bouncy „:\)“-Bubble/);
  assert.match(html, /Soft Rounded Modern/);
  assert.match(html, /„oo“ in Orange/);
  assert.match(html, /Bubble-Notiz :\)/);
  assert.match(html, /Bubble-Stapel :\)/);
  assert.match(html, /Bubble-Bento :\)/);
  assert.match(html, /Bubble-S Lesezeichen/);
  assert.match(html, /data-concept="A2"/);
  assert.match(html, /data-concept="A3"/);
  assert.match(html, /data-concept="S"/);
  assert.match(html, /App-Icons/);
  assert.match(html, /Bestandsanalyse/);
  assert.doesNotMatch(html, /<text[\s>]/i);
});
