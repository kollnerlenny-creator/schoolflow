export function clamp(val, min, max) {
    return Math.min(max, Math.max(min, val));
}

export function lerp(a, b, t) {
    return a + (b - a) * clamp(t, 0, 1);
}

export const TOUR_CHAPTERS = [
    {
        id: 'sync',
        code: '01',
        tag: 'LIVE-SYNC',
        title: 'Ein Konto. Handy und Laptop immer synchron.',
        body: 'Trage eine Note unterwegs in Sekunden ein — und sieh denselben Schnitt, alle Aufgaben und deinen Wochenplan sofort am Laptop.',
        macScreenIndex: 0,
        phoneScreenIndex: 0,
        caption: '01 / 04 · Echtzeit-Sync zwischen Smartphone und Laptop'
    },
    {
        id: 'wunschnote',
        code: '02',
        tag: 'FÄCHER & WUNSCHNOTE',
        title: 'Jede Gewichtung exakt. Zielnote vor der Klausur.',
        body: 'Schriftliche und mündliche Anteile sowie der LK-Faktor greifen halbjahresgenau. Der Wunschnoten-Rechner zeigt dir vorab, welche Punktzahl du brauchst.',
        macScreenIndex: 0,
        phoneScreenIndex: 2,
        caption: '02 / 04 · Fächergewichtung & Wunschnoten-Rechner'
    },
    {
        id: 'kalender',
        code: '03',
        tag: 'STUNDENPLAN & KALENDER',
        title: 'Termine, Wochenplan & Google Kalender vereint.',
        body: 'Behalte Hausaufgaben, Klausuren und die Schulferien aller 16 Bundesländer im Blick — inklusive 1-Klick-Sync in deinen Google Kalender.',
        macScreenIndex: 1,
        phoneScreenIndex: 3,
        caption: '03 / 04 · Stundenplan & Google-Kalender-Sync'
    },
    {
        id: 'abitur',
        code: '04',
        tag: 'ABITUR & PDF-EXPORT',
        title: '40 Kurse, Streichungen & Bestehens-Check ohne Excel.',
        body: 'Automatische Einbringungs-Logik für Block I, P1–P5 Simulation, Prüfung aller 5 Abitur-Kriterien und fertiger PDF-Notenspiegel per Klick.',
        macScreenIndex: 2,
        phoneScreenIndex: 4,
        caption: '04 / 04 · Abitur-Check & PDF-Notenspiegel'
    }
];

export function resolveTourChapter(progress) {
    const p = clamp(Number.isFinite(progress) ? progress : 0, 0, 1);
    let chapterIndex = 0;
    if (p < 0.25) chapterIndex = 0;
    else if (p < 0.50) chapterIndex = 1;
    else if (p < 0.75) chapterIndex = 2;
    else chapterIndex = 3;

    const chapter = TOUR_CHAPTERS[chapterIndex];
    let phoneScreenIndex = chapter.phoneScreenIndex;
    if (chapterIndex === 1 && p < 0.37) {
        phoneScreenIndex = 1;
    }

    return {
        chapterIndex,
        macScreenIndex: chapter.macScreenIndex,
        phoneScreenIndex,
        counterLabel: `Kapitel ${chapter.code} / 04`,
        caption: chapter.caption,
        chapter
    };
}

export function computeWordRevealOpacities(progress, wordCount, minOpacity = 0.28) {
    if (!Number.isFinite(wordCount) || wordCount <= 0) return [];
    const p = clamp(Number.isFinite(progress) ? progress : 0, 0, 1);
    const out = [];
    const span = 1 / wordCount;
    for (let i = 0; i < wordCount; i++) {
        const start = i * span * 0.72;
        const end = Math.min(1, start + span * 2.2);
        const local = end > start ? clamp((p - start) / (end - start), 0, 1) : 1;
        out.push(Number(lerp(minOpacity, 1, local).toFixed(3)));
    }
    return out;
}

export const ABI_CHAPTERS = [
    {
        id: 'kurse',
        code: '01',
        tag: 'BLOCK I & II IM ÜBERBLICK',
        title: 'Alle 40 Halbjahreskurse automatisch gesammelt.',
        body: 'schooly führt deine 11/1 bis 12/2 Punkte zusammen, zählt Leistungskurse doppelt und trennt Block I sauber von den Prüfungen in Block II.',
        phoneScreenIndex: 0,
        caption: '01 / 04 · Abitur-Übersicht & Punktekonto'
    },
    {
        id: 'streichung',
        code: '02',
        tag: 'STREICHUNGEN & UNTERKURSE',
        title: 'Bestmögliche Einbringung auf einen Blick.',
        body: 'Pflichtkurse bleiben fest, schwächere Grundkurse werden automatisch geklammert — inklusive sofortiger Warnung bei Unterkursen unter 5 Punkten.',
        phoneScreenIndex: 1,
        caption: '02 / 04 · Kurs-Einbringung & Streichungs-Check'
    },
    {
        id: 'kriterien',
        code: '03',
        tag: 'P1–P5 SIMULATION',
        title: 'Alle 5 Bestehens-Kriterien live geprüft.',
        body: 'Simuliere deine Prüfungsergebnisse (P1–P5) vorab — vom 200-Punkte-Minimum in Block I über 100 Punkte in Block II bis zu deinem Gesamtschnitt.',
        phoneScreenIndex: 1,
        caption: '03 / 04 · 5 Bestehens-Kriterien & P1–P5 Simulation'
    },
    {
        id: 'pdf',
        code: '04',
        tag: 'PDF-EXPORT',
        title: 'Sauberer Notenspiegel mit einem Klick.',
        body: 'Erstelle jederzeit ein übersichtliches PDF mit allen Fächern, Punkten und deinem aktuellen Schnitt — ideal für Bewerbungen oder Praktika.',
        phoneScreenIndex: 2,
        caption: '04 / 04 · 1-Klick PDF-Notenspiegel Export'
    }
];

export function resolveAbiChapter(progress) {
    const p = clamp(Number.isFinite(progress) ? progress : 0, 0, 1);
    let chapterIndex = 0;
    if (p < 0.25) chapterIndex = 0;
    else if (p < 0.50) chapterIndex = 1;
    else if (p < 0.75) chapterIndex = 2;
    else chapterIndex = 3;

    const chapter = ABI_CHAPTERS[chapterIndex];
    return {
        chapterIndex,
        phoneScreenIndex: chapter.phoneScreenIndex,
        counterLabel: `Schritt ${chapter.code} / 04`,
        caption: chapter.caption,
        chapter
    };
}

export function dampValue(current, target, lambda, dt) {
    const safeDt = clamp(Number.isFinite(dt) ? dt : 0, 0, 0.1);
    const safeLambda = Math.max(0, Number.isFinite(lambda) ? lambda : 0);
    const factor = 1 - Math.exp(-safeLambda * safeDt);
    return current + (target - current) * factor;
}

export function smoothstep(edge0, edge1, x) {
    if (edge1 <= edge0) return x >= edge1 ? 1 : 0;
    const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
    return t * t * (3 - 2 * t);
}

export function computePixelRatio(rawDpr = 1, viewportWidth = 1440, isSoftwareGl = false) {
    if (isSoftwareGl) return 1;
    const safeDpr = Number.isFinite(rawDpr) && rawDpr > 0 ? rawDpr : 1;
    const cap = viewportWidth < 768 ? 1.5 : 2;
    return Math.min(safeDpr, cap);
}

export function computeResponsiveCamera({ width = 1440, height = 900 } = {}) {
    const safeW = Math.max(320, Number.isFinite(width) ? width : 1440);
    const safeH = Math.max(320, Number.isFinite(height) ? height : 900);
    const aspect = safeW / safeH;
    const isCompact = safeW < 1024;

    if (isCompact) {
        const pullBack = aspect < 0.65 ? 12.4 : 10.2;
        return {
            fov: 35,
            aspect,
            near: 0.1,
            far: 100,
            cameraZ: pullBack,
            isCompact: true
        };
    }

    // Narrow photographer lens (32 deg) with pull-back on narrower desktop windows
    const extraZ = clamp((1.55 - aspect) * 2.2, 0, 1.8);
    return {
        fov: 32,
        aspect,
        near: 0.1,
        far: 100,
        cameraZ: Number((8.15 + extraZ).toFixed(3)),
        isCompact: false
    };
}

export const SCENE_CHAPTER_KEYFRAMES = [
    {
        id: 'hero',
        t: 0.0,
        rigX: 1.48,
        rigY: 0.14,
        rigZ: 0.0,
        rigRotY: -0.22,
        rigRotX: 0.06,
        rigScale: 0.96,
        macPos: [0.36, 0.04, -0.42],
        macRot: [0.06, -0.14, 0.0],
        macScale: 1.0,
        phonePos: [-0.88, -0.06, 0.72],
        phoneRot: [-0.04, 0.34, -0.02],
        phoneScale: 0.98,
        macScreen: 'dashLaptop',
        phoneScreen: 'dashMobile',
        accentRot: 0.0
    },
    {
        id: 'wunschnote',
        t: 0.27,
        rigX: -1.34,
        rigY: -0.04,
        rigZ: 0.25,
        rigRotY: 0.26,
        rigRotX: 0.04,
        rigScale: 1.04,
        macPos: [-0.55, 0.14, -1.15],
        macRot: [0.08, 0.22, 0.0],
        macScale: 0.76,
        phonePos: [0.22, -0.04, 0.96],
        phoneRot: [-0.03, -0.24, 0.02],
        phoneScale: 1.18,
        macScreen: 'dashLaptop',
        phoneScreen: 'wunschnoteMobile',
        accentRot: 1.15
    },
    {
        id: 'kalender',
        t: 0.51,
        rigX: 1.36,
        rigY: -0.06,
        rigZ: 0.1,
        rigRotY: -0.28,
        rigRotX: 0.07,
        rigScale: 1.02,
        macPos: [-0.26, 0.06, -0.22],
        macRot: [0.05, 0.16, 0.0],
        macScale: 1.02,
        phonePos: [0.92, -0.16, 0.76],
        phoneRot: [-0.04, -0.32, 0.02],
        phoneScale: 0.98,
        macScreen: 'kalenderLaptop',
        phoneScreen: 'widgetsMobile',
        accentRot: 2.35
    },
    {
        id: 'abitur',
        t: 0.74,
        rigX: -1.32,
        rigY: -0.02,
        rigZ: 0.15,
        rigRotY: 0.24,
        rigRotX: 0.05,
        rigScale: 1.02,
        macPos: [0.34, 0.06, -0.24],
        macRot: [0.05, -0.18, 0.0],
        macScale: 1.02,
        phonePos: [-0.88, -0.16, 0.78],
        phoneRot: [-0.03, 0.34, -0.02],
        phoneScale: 1.0,
        macScreen: 'abiLaptop',
        phoneScreen: 'abiMobile',
        accentRot: 3.65
    },
    {
        id: 'cta',
        t: 1.0,
        rigX: 0.0,
        rigY: -1.65,
        rigZ: -2.1,
        rigRotY: 0.0,
        rigRotX: 0.16,
        rigScale: 0.76,
        macPos: [-0.42, 0.06, -0.2],
        macRot: [0.06, 0.12, 0.0],
        macScale: 0.96,
        phonePos: [0.76, -0.14, 0.65],
        phoneRot: [-0.04, -0.28, 0.02],
        phoneScale: 0.96,
        macScreen: 'dashLaptop',
        phoneScreen: 'dashMobile',
        accentRot: 4.8
    }
];

function lerpTuple3(a, b, t) {
    return [
        lerp(a[0], b[0], t),
        lerp(a[1], b[1], t),
        lerp(a[2], b[2], t)
    ];
}

export function resolveSceneChoreography(
    progress = 0,
    { isCompact = false, reducedMotion = false, focusMode = 'duo' } = {}
) {
    const p = clamp(Number.isFinite(progress) ? progress : 0, 0, 1);
    const frames = SCENE_CHAPTER_KEYFRAMES;

    let left = frames[0];
    let right = frames[frames.length - 1];
    for (let i = 0; i < frames.length - 1; i++) {
        if (p >= frames[i].t && p <= frames[i + 1].t) {
            left = frames[i];
            right = frames[i + 1];
            break;
        }
    }

    const span = right.t - left.t;
    const rawLocal = span > 0 ? (p - left.t) / span : 0;
    const easedLocal = reducedMotion ? (rawLocal >= 0.5 ? 1 : 0) : smoothstep(0, 1, rawLocal);
    const dominant = rawLocal >= 0.5 ? right : left;

    let rigX = lerp(left.rigX, right.rigX, easedLocal);
    let rigY = lerp(left.rigY, right.rigY, easedLocal);
    let rigZ = lerp(left.rigZ, right.rigZ, easedLocal);
    let rigRotY = lerp(left.rigRotY, right.rigRotY, easedLocal);
    let rigRotX = lerp(left.rigRotX, right.rigRotX, easedLocal);
    let rigScale = lerp(left.rigScale, right.rigScale, easedLocal);

    let macPos = lerpTuple3(left.macPos, right.macPos, easedLocal);
    let macRot = lerpTuple3(left.macRot, right.macRot, easedLocal);
    let macScale = lerp(left.macScale, right.macScale, easedLocal);

    let phonePos = lerpTuple3(left.phonePos, right.phonePos, easedLocal);
    let phoneRot = lerpTuple3(left.phoneRot, right.phoneRot, easedLocal);
    let phoneScale = lerp(left.phoneScale, right.phoneScale, easedLocal);

    if (focusMode === 'phone') {
        macScale *= 0.60;
        macPos = [macPos[0] - 0.55, macPos[1] + 0.18, macPos[2] - 1.2];
        phonePos = [0.0, 0.16, 0.95];
        phoneRot = [-0.03, -0.18, 0.01];
        phoneScale *= 1.12;
    } else if (focusMode === 'laptop') {
        phoneScale *= 0.62;
        phonePos = [phonePos[0] + 0.55, phonePos[1] - 0.06, phonePos[2] - 1.1];
        macPos = [0.0, 0.12, 0.35];
        macRot = [0.06, -0.16, 0.0];
        macScale *= 1.10;
    } else if (focusMode === 'profile') {
        rigRotY += 0.62;
        rigRotX += 0.06;
    }

    if (isCompact) {
        // Center horizontally in portrait slots so hardware frames cleanly without clipping
        rigX = 0;
        rigZ = Math.min(rigZ, 0.0);
        rigScale *= 0.80;
        if (dominant.id === 'wunschnote') {
            phonePos = [0.0, 0.0, 0.88];
            macScale *= 0.72;
        }
    }

    if (reducedMotion) {
        rigRotY *= 0.35;
        rigRotX *= 0.35;
    }

    const activeChapterIndex = frames.findIndex((f) => f.id === dominant.id);

    return {
        activeChapterId: dominant.id,
        activeChapterIndex,
        rigX,
        rigY,
        rigZ,
        rigRotY,
        rigRotX,
        rigScale,
        macPos,
        macRot,
        macScale,
        phonePos,
        phoneRot,
        phoneScale,
        macScreen: dominant.macScreen,
        phoneScreen: dominant.phoneScreen,
        accentRot: lerp(left.accentRot, right.accentRot, easedLocal)
    };
}

export function computeSlotWorldY({
    rectTop = 0,
    rectHeight = 360,
    viewportHeight = 844,
    cameraZ = 10.8,
    fovDeg = 35
} = {}) {
    const safeVh = Math.max(1, viewportHeight);
    const slotCenterPx = rectTop + rectHeight * 0.5;
    const ndcY = 1 - (slotCenterPx / safeVh) * 2;
    const halfWorldH = Math.tan((fovDeg * Math.PI) / 360) * cameraZ;
    return ndcY * halfWorldH;
}


