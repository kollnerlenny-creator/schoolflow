import test from 'node:test';
import assert from 'node:assert/strict';
import {
    clamp,
    lerp,
    dampValue,
    computePixelRatio,
    computeResponsiveCamera,
    resolveSceneChoreography,
    computeSlotWorldY,
    resolveTourChapter,
    resolveAbiChapter,
    computeWordRevealOpacities
} from '../public/landing-engine.mjs';

test('clamp & lerp constrain values accurately', () => {
    assert.equal(clamp(-5, 0, 1), 0);
    assert.equal(clamp(1.5, 0, 1), 1);
    assert.equal(clamp(0.42, 0, 1), 0.42);
    assert.equal(lerp(10, 20, 0.5), 15);
    assert.equal(lerp(10, 20, 2), 20);
});

test('dampValue provides frame-rate-independent convergence', () => {
    const oneStep60 = dampValue(0, 10, 4, 1 / 60);
    const twoSteps120 = dampValue(dampValue(0, 10, 4, 1 / 120), 10, 4, 1 / 120);
    assert.ok(Math.abs(oneStep60 - twoSteps120) < 1e-6);
    assert.equal(dampValue(3, 10, 4, 0), 3);
});

test('computePixelRatio caps at 1 for software WebGL, 1.5 mobile, 2 desktop', () => {
    assert.equal(computePixelRatio(3, 1440, true), 1);
    assert.equal(computePixelRatio(3, 390, false), 1.5);
    assert.equal(computePixelRatio(3, 1440, false), 2);
    assert.equal(computePixelRatio(1.25, 1440, false), 1.25);
});

test('computeResponsiveCamera returns narrow photographer lens and portrait pullback', () => {
    const desktop = computeResponsiveCamera({ width: 1440, height: 900 });
    assert.equal(desktop.isCompact, false);
    assert.equal(desktop.fov, 32);
    assert.equal(desktop.near, 0.1);
    assert.ok(desktop.cameraZ >= 8 && desktop.cameraZ <= 9);

    const mobile = computeResponsiveCamera({ width: 390, height: 844 });
    assert.equal(mobile.isCompact, true);
    assert.equal(mobile.fov, 35);
    assert.ok(mobile.cameraZ > desktop.cameraZ);
});

test('resolveSceneChoreography smoothly transitions chapters, focus modes, and compact framing', () => {
    const hero = resolveSceneChoreography(0);
    assert.equal(hero.activeChapterId, 'hero');
    assert.ok(hero.rigX > 1.0);
    assert.equal(hero.macScreen, 'dashLaptop');
    assert.equal(hero.phoneScreen, 'dashMobile');

    const wunschnote = resolveSceneChoreography(0.27);
    assert.equal(wunschnote.activeChapterId, 'wunschnote');
    assert.ok(wunschnote.rigX < -1.0);
    assert.equal(wunschnote.phoneScreen, 'wunschnoteMobile');
    assert.ok(wunschnote.phoneScale > hero.phoneScale);

    const kalender = resolveSceneChoreography(0.51);
    assert.equal(kalender.activeChapterId, 'kalender');
    assert.equal(kalender.macScreen, 'kalenderLaptop');
    assert.equal(kalender.phoneScreen, 'widgetsMobile');

    const abitur = resolveSceneChoreography(0.74);
    assert.equal(abitur.activeChapterId, 'abitur');
    assert.equal(abitur.macScreen, 'abiLaptop');
    assert.equal(abitur.phoneScreen, 'abiMobile');

    const compact = resolveSceneChoreography(0.51, { isCompact: true });
    assert.equal(compact.rigX, 0);

    const phoneFocus = resolveSceneChoreography(0, { focusMode: 'phone' });
    assert.ok(phoneFocus.phoneScale > hero.phoneScale);
    assert.ok(phoneFocus.macScale < hero.macScale);
});

test('computeSlotWorldY maps viewport center to 0 and top/bottom symmetrically', () => {
    const centerY = computeSlotWorldY({ rectTop: 222, rectHeight: 400, viewportHeight: 844, cameraZ: 10, fovDeg: 35 });
    assert.ok(Math.abs(centerY) < 1e-5);
    const upperY = computeSlotWorldY({ rectTop: 0, rectHeight: 200, viewportHeight: 800, cameraZ: 10, fovDeg: 35 });
    const lowerY = computeSlotWorldY({ rectTop: 600, rectHeight: 200, viewportHeight: 800, cameraZ: 10, fovDeg: 35 });
    assert.ok(upperY > 0);
    assert.ok(Math.abs(upperY + lowerY) < 1e-5);
});

test('resolveTourChapter transitions smoothly across all 4 chapters', () => {
    const s0 = resolveTourChapter(0.05);
    assert.equal(s0.chapterIndex, 0);
    assert.equal(s0.macScreenIndex, 0);
    assert.equal(s0.phoneScreenIndex, 0);

    const s1a = resolveTourChapter(0.30);
    assert.equal(s1a.chapterIndex, 1);
    assert.equal(s1a.phoneScreenIndex, 1);

    const s1b = resolveTourChapter(0.44);
    assert.equal(s1b.chapterIndex, 1);
    assert.equal(s1b.phoneScreenIndex, 2);

    const s2 = resolveTourChapter(0.62);
    assert.equal(s2.chapterIndex, 2);
    assert.equal(s2.macScreenIndex, 1);
    assert.equal(s2.phoneScreenIndex, 3);

    const s3 = resolveTourChapter(0.95);
    assert.equal(s3.chapterIndex, 3);
    assert.equal(s3.macScreenIndex, 2);
    assert.equal(s3.phoneScreenIndex, 4);
});

test('resolveAbiChapter transitions smoothly across all 4 Abitur steps', () => {
    const a0 = resolveAbiChapter(0.08);
    assert.equal(a0.chapterIndex, 0);
    assert.equal(a0.phoneScreenIndex, 0);
    assert.equal(a0.counterLabel, 'Schritt 01 / 04');

    const a1 = resolveAbiChapter(0.35);
    assert.equal(a1.chapterIndex, 1);
    assert.equal(a1.phoneScreenIndex, 1);

    const a2 = resolveAbiChapter(0.60);
    assert.equal(a2.chapterIndex, 2);
    assert.equal(a2.phoneScreenIndex, 1);

    const a3 = resolveAbiChapter(0.90);
    assert.equal(a3.chapterIndex, 3);
    assert.equal(a3.phoneScreenIndex, 2);
    assert.equal(a3.counterLabel, 'Schritt 04 / 04');
});

test('computeWordRevealOpacities progresses monotonically from min to 1', () => {
    const start = computeWordRevealOpacities(0, 10, 0.28);
    const mid = computeWordRevealOpacities(0.5, 10, 0.28);
    const end = computeWordRevealOpacities(1, 10, 0.28);

    assert.equal(start.length, 10);
    assert.equal(start[0], 0.28);
    assert.ok(mid[0] > mid[9]);
    assert.ok(end.every((v) => v === 1));
});

