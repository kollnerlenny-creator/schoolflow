/**
 * src/logo-concepts.js
 * Refined brand identity concepts for schooly, built with the complete logo-design-skill
 * pipeline: Equity Audit (redesign.md), distinct Mark Types, pure mathematical Bézier geometry,
 * App Icon suite, and custom Bubble Typography with vibrant orange "oo" accent.
 */

export const BRAND_PALETTE = {
  forest: '#21543a',
  forestDark: '#0c2618',
  mint: '#e1efd4',
  amber: '#cf6500',
  amberBright: '#f59614',
  cream: '#f7f3eb',
  creamCard: '#fbf9f4',
  ink: '#171a16',
  white: '#ffffff',
  grayDark: '#3f3f3f',
  grayMid: '#8a8a8a',
  grayLight: '#d8d8d8',
};

export const DISCOVERY_BRIEF = {
  summary:
    'schooly bündelt Notizen, gewichtete Noten, Wunschnote, Stundenplan, Aufgaben und Abitur-Check — im vertrauten freundlichen Bubble-Charakter für Klasse 5 bis 13.',
  promise: 'Lernen & Schulalltag ohne Stress: notiert, abgehakt und mit einem Lächeln auf dem Homescreen.',
  audience: 'Schülerinnen und Schüler (11–19 Jahre) — greifbar auf iOS/Android App-Icon, Browser-Tab, Dark-Mode & Laptop.',
  adjectives: ['Bubbly', 'Schul-nah', 'Freundlich', 'Markant'],
  avoid: ['Steife Business-Kästchen', 'Zerbrechliche Mini-Konturen', 'Verlust der „sch:)y“-Wiedererkennung'],
  paletteRationale:
    'Tannengrün (#21543a) und strahlendes Schooly-Orange (#cf6500, ≥3:1 Kontrast auf Mint #e1efd4 & Weiß) für Eselsohr und die beiden „oo“.',
};

export const EQUITY_AUDIT = {
  keep: [
    'Weiche, pralle Bubble-Formensprache (freundlich & nahbar)',
    'Tannengrün (#21543a) + warmes Orange (#cf6500) für Akzente und die beiden „oo“',
    'Das ikonische „:)“-Lächeln & optimistische Grundgefühl',
  ],
  fix: [
    'Dünne braune Umrandungen und Glanzstriche entfernen (verschwimmen bei 16–32 px)',
    'Klare Verbindung zu Schule, Notizen & Bestnoten im App-Icon ergänzen',
    'Pralle, harmonische Bubble-Schriftart passend zur Weichheit des Notiz-Icons',
  ],
};

export const FONT_STYLES = [
  {
    id: 'plump',
    recommended: true,
    name: 'Pralle Schooly-Bubble',
    note: 'Extra-weiche, kuschelige Kurven (~21 u Strichstärke), geschwungenes „l“ und strahlend orangene „oo“ — passend zum Bubble-Notizblatt.',
  },
  {
    id: 'bouncy',
    recommended: false,
    name: 'Bouncy „:)“-Bubble',
    note: 'Tanzende Grundlinie bei den orangenen „oo“ mit leicht versetzten Blick-Punzen als heimliches Augenzwinkern zum Eselsohr.',
  },
  {
    id: 'modern',
    recommended: false,
    name: 'Soft Rounded Modern',
    note: 'Etwas schlankere, aufgeräumtere Bubble-Grotesk mit orangenen „oo“ für ruhige, hochskalierte Überschriften.',
  },
];

/**
 * Generates a circle/oval as 4 cubic Bézier extrema segments.
 */
export function buildCirclePath(cx, cy, r, ccw = false, ry = r) {
  const kx = Number((r * 0.5523).toFixed(2));
  const ky = Number((ry * 0.5523).toFixed(2));
  const fmt = (n) => Number(n.toFixed(2));
  if (!ccw) {
    return [
      `M ${fmt(cx)} ${fmt(cy - ry)}`,
      `C ${fmt(cx + kx)} ${fmt(cy - ry)}, ${fmt(cx + r)} ${fmt(cy - ky)}, ${fmt(cx + r)} ${fmt(cy)}`,
      `C ${fmt(cx + r)} ${fmt(cy + ky)}, ${fmt(cx + kx)} ${fmt(cy + ry)}, ${fmt(cx)} ${fmt(cy + ry)}`,
      `C ${fmt(cx - kx)} ${fmt(cy + ry)}, ${fmt(cx - r)} ${fmt(cy + ky)}, ${fmt(cx - r)} ${fmt(cy)}`,
      `C ${fmt(cx - r)} ${fmt(cy - ky)}, ${fmt(cx - kx)} ${fmt(cy - ry)}, ${fmt(cx)} ${fmt(cy - ry)}`,
      'Z',
    ].join(' ');
  }
  return [
    `M ${fmt(cx)} ${fmt(cy - ry)}`,
    `C ${fmt(cx - kx)} ${fmt(cy - ry)}, ${fmt(cx - r)} ${fmt(cy - ky)}, ${fmt(cx - r)} ${fmt(cy)}`,
    `C ${fmt(cx - r)} ${fmt(cy + ky)}, ${fmt(cx - kx)} ${fmt(cy + ry)}, ${fmt(cx)} ${fmt(cy + ry)}`,
    `C ${fmt(cx + kx)} ${fmt(cy + ry)}, ${fmt(cx + r)} ${fmt(cy + ky)}, ${fmt(cx + r)} ${fmt(cy)}`,
    `C ${fmt(cx + r)} ${fmt(cy - ky)}, ${fmt(cx + kx)} ${fmt(cy - ry)}, ${fmt(cx)} ${fmt(cy - ry)}`,
    'Z',
  ].join(' ');
}

/**
 * Custom Bubble "schooly" wordmark paths in 3 distinct craft styles,
 * keeping "sch" + "ly" in primaryColor and the two "oo" in accentColor (orange).
 */
export function getWordmarkParts(
  style = 'plump',
  primaryColor = BRAND_PALETTE.forest,
  accentColor = BRAND_PALETTE.amber
) {
  if (style === 'modern') {
    const s =
      'M 46.5 34.5 C 49.0 38.5, 43.0 43.0, 37.5 39.5 C 34.0 37.2, 30.0 35.8, 26.0 35.8 C 21.5 35.8, 19.2 37.3, 19.2 39.4 C 19.2 42.0, 22.8 43.2, 30.5 44.5 C 43.5 46.7, 51.0 51.5, 51.0 61.5 C 51.0 71.8, 41.2 78.0, 27.0 78.0 C 15.5 78.0, 7.2 73.2, 4.5 65.8 C 2.8 61.2, 7.8 56.5, 13.0 58.8 C 16.5 60.4, 20.5 65.8, 27.2 65.8 C 32.8 65.8, 35.6 64.0, 35.6 61.5 C 35.6 58.6, 32.0 57.2, 23.8 55.6 C 11.2 53.2, 4.0 48.5, 4.0 39.2 C 4.0 29.8, 13.0 24.0, 26.2 24.0 C 36.4 24.0, 43.6 28.0, 46.5 34.5 Z';
    const c =
      'M 103.5 33.5 C 107.2 38.0, 102.5 44.5, 96.5 42.0 C 92.5 40.3, 88.5 37.2, 83.0 37.2 C 75.5 37.2, 70.8 42.6, 70.8 51.0 C 70.8 59.4, 75.5 64.8, 83.0 64.8 C 88.8 64.8, 92.8 61.8, 96.8 60.0 C 102.8 57.4, 107.4 64.0, 103.5 68.5 C 98.2 74.6, 90.2 78.0, 81.8 78.0 C 66.0 78.0, 56.0 66.8, 56.0 51.0 C 56.0 35.2, 66.0 24.0, 81.8 24.0 C 90.2 24.0, 98.2 27.4, 103.5 33.5 Z';
    const h =
      'M 122 6 C 126.4 6, 130 9.6, 130 14 V 30.8 C 134.2 26.2, 140.4 24.0, 147.6 24.0 C 160.2 24.0, 168.0 32.4, 168.0 46.5 V 69.5 C 168.0 73.9, 164.4 77.5, 160.0 77.5 C 155.6 77.5, 152.0 73.9, 152.0 69.5 V 47.2 C 152.0 40.5, 147.8 37.0, 141.6 37.0 C 134.5 37.0, 130.0 42.2, 130.0 50.0 V 69.5 C 130.0 73.9, 126.4 77.5, 122.0 77.5 C 117.6 77.5, 114.0 73.9, 114.0 69.5 V 14 C 114.0 9.6, 117.6 6, 122 6 Z';
    const o1 = `${buildCirclePath(202, 51, 27, false, 27)} ${buildCirclePath(202, 51, 9.5, true, 10.5)}`;
    const o2 = `${buildCirclePath(262, 51, 27, false, 27)} ${buildCirclePath(262, 51, 9.5, true, 10.5)}`;
    const l =
      'M 304 6 C 308.4 6, 312 9.6, 312 14 V 69.5 C 312 73.9, 308.4 77.5, 304 77.5 C 299.6 77.5, 296 73.9, 296 69.5 V 14 C 296 9.6, 299.6 6, 304 6 Z';
    const y =
      'M 326 24.5 C 330.4 24.5, 334 28.1, 334 32.5 V 52.5 C 334 59.5, 338.8 63.5, 346.5 63.5 C 354.2 63.5, 359.0 59.5, 359.0 52.5 V 32.5 C 359.0 28.1, 362.6 24.5, 367.0 24.5 C 371.4 24.5, 375.0 28.1, 375.0 32.5 V 67.0 C 375.0 87.5, 362.0 98.0, 342.0 98.0 C 333.5 98.0, 326.5 95.8, 321.5 91.5 C 318.2 88.6, 318.0 83.6, 321.0 80.5 C 324.0 77.4, 328.8 77.6, 332.2 80.2 C 335.2 82.6, 338.8 83.8, 343.0 83.8 C 353.0 83.8, 359.0 78.2, 359.0 68.5 V 67.0 C 354.5 72.5, 347.8 75.5, 340.5 75.5 C 327.0 75.5, 318.0 66.2, 318.0 52.0 V 32.5 C 318.0 28.1, 321.6 24.5, 326 24.5 Z';

    return {
      viewBox: '0 0 388 106',
      sch: `${s} ${c} ${h}`,
      oo: `${o1} ${o2}`,
      primaryD: `${s} ${c} ${h} ${l} ${y}`,
      accentD: `${o1} ${o2}`,
      allD: `${s} ${c} ${h} ${o1} ${o2} ${l} ${y}`,
      primaryColor,
      accentColor,
    };
  }

  // Plump & Bouncy core letters (~21u chubby bubble thickness, cozy tight lowercase spacing)
  const sPlump = [
    'M 51.5 34.0',
    'C 54.0 39.5, 47.0 45.0, 40.5 41.5',
    'C 36.0 39.0, 31.5 37.5, 26.5 37.5',
    'C 22.5 37.5, 20.5 39.0, 20.5 40.8',
    'C 20.5 43.2, 24.5 44.2, 33.0 45.6',
    'C 48.0 48.0, 56.0 54.0, 56.0 64.5',
    'C 56.0 75.5, 45.0 81.5, 29.0 81.5',
    'C 15.5 81.5, 5.5 75.8, 3.0 67.2',
    'C 1.4 61.8, 7.2 56.5, 13.5 59.5',
    'C 18.0 61.6, 22.5 66.5, 29.5 66.5',
    'C 35.0 66.5, 37.5 64.8, 37.5 62.6',
    'C 37.5 59.8, 33.5 58.6, 24.5 57.0',
    'C 10.5 54.5, 2.5 49.0, 2.5 38.8',
    'C 2.5 28.5, 13.0 22.0, 28.0 22.0',
    'C 40.5 22.0, 48.8 26.8, 51.5 34.0 Z',
  ].join(' ');

  const cPlump = [
    'M 111.5 34.5',
    'C 115.5 39.5, 110.0 46.5, 103.5 44.0',
    'C 99.0 42.2, 94.5 38.5, 88.5 38.5',
    'C 81.5 38.5, 77.5 43.5, 77.5 51.8',
    'C 77.5 60.0, 81.5 65.0, 88.5 65.0',
    'C 94.5 65.0, 99.0 61.3, 103.5 59.5',
    'C 110.0 57.0, 115.5 64.0, 111.5 69.0',
    'C 105.5 76.5, 96.5 81.5, 86.5 81.5',
    'C 70.0 81.5, 59.5 69.0, 59.5 51.8',
    'C 59.5 34.5, 70.0 22.0, 86.5 22.0',
    'C 96.5 22.0, 105.5 27.0, 111.5 34.5 Z',
  ].join(' ');

  const hPlump = [
    'M 129.0 5.0',
    'C 134.8 5.0, 139.0 9.4, 139.0 15.0',
    'V 29.5',
    'C 143.8 24.5, 150.5 22.0, 158.0 22.0',
    'C 171.0 22.0, 179.0 31.0, 179.0 46.5',
    'V 70.5',
    'C 179.0 76.0, 174.5 80.5, 169.0 80.5',
    'C 163.5 80.5, 159.0 76.0, 159.0 70.5',
    'V 48.5',
    'C 159.0 42.0, 154.8 38.5, 148.8 38.5',
    'C 142.2 38.5, 139.0 43.0, 139.0 50.5',
    'V 70.5',
    'C 139.0 76.0, 134.5 80.5, 129.0 80.5',
    'C 123.5 80.5, 119.0 76.0, 119.0 70.5',
    'V 15.0',
    'C 119.0 9.4, 123.5 5.0, 129.0 5.0 Z',
  ].join(' ');

  const lPlump = [
    'M 317.0 5.0',
    'C 322.5 5.0, 327.0 9.5, 327.0 15.0',
    'V 70.5',
    'C 327.0 76.0, 322.5 80.5, 317.0 80.5',
    'C 311.5 80.5, 307.0 76.0, 307.0 70.5',
    'V 15.0',
    'C 307.0 9.5, 311.5 5.0, 317.0 5.0 Z',
  ].join(' ');

  const yPlump = [
    'M 344.0 22.5',
    'C 349.5 22.5, 354.0 27.0, 354.0 32.5',
    'V 51.5',
    'C 354.0 58.0, 358.5 62.0, 366.0 62.0',
    'C 373.5 62.0, 378.0 58.0, 378.0 51.5',
    'V 32.5',
    'C 378.0 27.0, 382.5 22.5, 388.0 22.5',
    'C 393.5 22.5, 398.0 27.0, 398.0 32.5',
    'V 68.5',
    'C 398.0 90.0, 383.5 102.0, 362.0 102.0',
    'C 351.5 102.0, 342.8 99.0, 337.5 93.8',
    'C 333.6 90.0, 334.0 83.8, 338.2 80.2',
    'C 342.2 76.8, 348.2 77.5, 352.0 80.8',
    'C 355.2 83.5, 358.8 84.8, 363.5 84.8',
    'C 372.5 84.8, 378.0 79.5, 378.0 70.0',
    'V 67.5',
    'C 373.2 73.2, 366.0 76.5, 358.0 76.5',
    'C 343.5 76.5, 334.0 66.5, 334.0 51.5',
    'V 32.5',
    'C 334.0 27.0, 338.5 22.5, 344.0 22.5 Z',
  ].join(' ');

  const isBouncy = style === 'bouncy';
  const o1 = isBouncy
    ? `${buildCirclePath(212, 48.5, 29, false, 29)} ${buildCirclePath(209, 46, 7.5, true, 8.5)}`
    : `${buildCirclePath(212, 51.5, 29, false, 29.5)} ${buildCirclePath(212, 51.5, 8.5, true, 9.5)}`;
  const o2 = isBouncy
    ? `${buildCirclePath(272, 54.5, 29, false, 29)} ${buildCirclePath(269, 52, 7.5, true, 8.5)}`
    : `${buildCirclePath(272, 51.5, 29, false, 29.5)} ${buildCirclePath(272, 51.5, 8.5, true, 9.5)}`;

  return {
    viewBox: '0 0 402 108',
    sch: `${sPlump} ${cPlump} ${hPlump}`,
    oo: `${o1} ${o2}`,
    primaryD: `${sPlump} ${cPlump} ${hPlump} ${lPlump} ${yPlump}`,
    accentD: `${o1} ${o2}`,
    allD: `${sPlump} ${cPlump} ${hPlump} ${o1} ${o2} ${lPlump} ${yPlump}`,
    primaryColor,
    accentColor,
  };
}

/**
 * Backward-compatible helper returning flat path string.
 */
export function getWordmarkPaths(primaryColor = BRAND_PALETTE.forest) {
  const parts = getWordmarkParts('plump', primaryColor, BRAND_PALETTE.amber);
  return {
    viewBox: parts.viewBox,
    sch: parts.sch,
    d: parts.allD,
    color: primaryColor,
  };
}

/**
 * CONCEPT A (Recommended): "Bubble-Notiz :)"
 * Plump, pillowy soft-cornered Note Sheet with 2 top spiral notches and a chunky rounded
 * Orange Eselsohr fold (exact 45-deg cut for zero angle errors).
 * EASTER EGG: Inside the soft green note sheet, two plump round binder-dot eyes + a sweeping
 * curved checkmark-smile form the beloved schooly ":)" face ("notiert & abgehakt!").
 */
function buildConceptASymbol(mode = 'color') {
  const bubbleNoteOuter = [
    'M 72 26',
    'H 76 V 38 C 76 44.6, 81.4 50, 88 50 C 94.6 50, 100 44.6, 100 38 V 26',
    'H 116 V 38 C 116 44.6, 121.4 50, 128 50 C 134.6 50, 140 44.6, 140 38 V 26',
    'H 148',
    'V 82',
    'C 148 94.2, 157.8 104, 170 104',
    'H 224',
    'V 190',
    'C 224 214.0, 206.0 230, 182 230',
    'H 74',
    'C 48.0 230, 32 214.0, 32 188',
    'V 68',
    'C 32 42.0, 48.0 26, 72 26',
    'Z',
  ].join(' ');

  const eselsohrFlap = 'M 162 26 L 224 88 H 174 C 167.4 88, 162 82.6, 162 76 Z';
  const eyeLeft = buildCirclePath(94, 114, 14, true);
  const eyeRight = buildCirclePath(146, 114, 14, true);
  const checkSmile = [
    'M 76 154',
    'C 81 149, 89 150, 94 155',
    'C 103 164, 116 168, 128 164',
    'C 142 160, 155 148, 166 135',
    'C 171 129, 179 129, 184 134',
    'C 189 139, 189 147, 183 153',
    'C 167 172, 148 186, 124 189',
    'C 102 192, 84 182, 74 169',
    'C 70 164, 71 158, 76 154 Z',
  ].join(' ');

  const sheetWithFace = `${bubbleNoteOuter} ${eyeLeft} ${eyeRight} ${checkSmile}`;
  const eggOverlay = `<path d="${eyeLeft} ${eyeRight} ${checkSmile} ${eselsohrFlap}" fill="${BRAND_PALETTE.amberBright}" stroke="${BRAND_PALETTE.ink}" stroke-width="3"/>`;

  if (mode === 'mono-black' || mode === 'mono-white' || mode === 'mono-brand') {
    const fill =
      mode === 'mono-white'
        ? BRAND_PALETTE.white
        : mode === 'mono-brand'
          ? BRAND_PALETTE.forest
          : BRAND_PALETTE.ink;
    return {
      viewBox: '0 0 256 256',
      title: 'schooly Bubble-Notiz Konzept A',
      elements: [{ tag: 'path', attrs: { d: `${sheetWithFace} ${eselsohrFlap}`, fill, 'fill-rule': 'evenodd' } }],
      easterEggOverlay: eggOverlay,
    };
  }

  const baseFill =
    mode === 'greyscale'
      ? BRAND_PALETTE.grayDark
      : mode === 'color-dark'
        ? BRAND_PALETTE.white
        : BRAND_PALETTE.forest;
  const accentFill =
    mode === 'greyscale'
      ? BRAND_PALETTE.grayMid
      : mode === 'color-dark'
        ? BRAND_PALETTE.amberBright
        : BRAND_PALETTE.amber;

  return {
    viewBox: '0 0 256 256',
    title: 'schooly Bubble-Notiz Konzept A',
    elements: [
      { tag: 'path', attrs: { d: sheetWithFace, fill: baseFill, 'fill-rule': 'evenodd' } },
      { tag: 'path', attrs: { d: eselsohrFlap, fill: accentFill } },
    ],
    easterEggOverlay: eggOverlay,
  };
}

/**
 * CONCEPT A2: "Bubble-Stapel :)" (All-in-One Stacked School Apps)
 * Directly builds on Concept A's pillowy Bubble-Notiz :) while stacking two stepped
 * back cards (Amber + Forest) to represent Kalender, Noten & Aufgaben bundled in one hub.
 * EASTER EGG: Three stacked layers (Stundenplan, Noten, Aufgaben) merge into the ":) ✓" smile.
 */
function buildConceptA2Symbol(mode = 'color') {
  const topStackCard =
    'M 90 26 H 166 C 175.0 26, 182 33.0, 182 41.0 C 182 44.0, 179.5 46, 176 46 H 80 C 76.5 46, 74 44.0, 74 41.0 C 74 33.0, 81.0 26, 90 26 Z';
  const midStackCard =
    'M 68 60 H 188 C 197.0 60, 204 67.0, 204 75.0 C 204 78.0, 201.5 80, 198 80 H 58 C 54.5 80, 52 78.0, 52 75.0 C 52 67.0, 59.0 60, 68 60 Z';
  const frontCard = [
    'M 60 94',
    'H 196',
    'C 212.0 94, 224 106.0, 224 122',
    'V 190',
    'C 224 214.0, 206.0 230, 182 230',
    'H 74',
    'C 48.0 230, 32 214.0, 32 188',
    'V 122',
    'C 32 106.0, 44.0 94, 60 94 Z',
  ].join(' ');

  const eyeLeft = buildCirclePath(96, 134, 13, true);
  const eyeRight = buildCirclePath(160, 134, 13, true);
  const checkSmile = [
    'M 78 171',
    'C 83 166, 91 167, 96 172',
    'C 105 181, 117 185, 130 182',
    'C 145 179, 159 173, 170 165',
    'C 175 161, 183 162, 187 167',
    'C 191 172, 189 179, 183 184',
    'C 167 197, 148 206, 125 208',
    'C 103 210, 86 201, 76 188',
    'C 72 183, 73 176, 78 171 Z',
  ].join(' ');

  const frontWithFace = `${frontCard} ${eyeLeft} ${eyeRight} ${checkSmile}`;
  const eggOverlay = `<path d="${topStackCard} ${eyeLeft} ${eyeRight} ${checkSmile}" fill="${BRAND_PALETTE.amberBright}" stroke="${BRAND_PALETTE.ink}" stroke-width="3"/>`;

  if (mode === 'mono-black' || mode === 'mono-white' || mode === 'mono-brand') {
    const fill =
      mode === 'mono-white'
        ? BRAND_PALETTE.white
        : mode === 'mono-brand'
          ? BRAND_PALETTE.forest
          : BRAND_PALETTE.ink;
    return {
      viewBox: '0 0 256 256',
      title: 'schooly Bubble-Stapel Konzept A2',
      elements: [{ tag: 'path', attrs: { d: `${topStackCard} ${midStackCard} ${frontWithFace}`, fill, 'fill-rule': 'evenodd' } }],
      easterEggOverlay: eggOverlay,
    };
  }

  const baseFill =
    mode === 'greyscale'
      ? BRAND_PALETTE.grayDark
      : mode === 'color-dark'
        ? BRAND_PALETTE.white
        : BRAND_PALETTE.forest;
  const accentFill =
    mode === 'greyscale'
      ? BRAND_PALETTE.grayMid
      : mode === 'color-dark'
        ? BRAND_PALETTE.amberBright
        : BRAND_PALETTE.amber;

  return {
    viewBox: '0 0 256 256',
    title: 'schooly Bubble-Stapel Konzept A2',
    elements: [
      { tag: 'path', attrs: { d: `${midStackCard} ${frontWithFace}`, fill: baseFill, 'fill-rule': 'evenodd' } },
      { tag: 'path', attrs: { d: topStackCard, fill: accentFill } },
    ],
    easterEggOverlay: eggOverlay,
  };
}

/**
 * CONCEPT A3: "Bubble-Bento :)" (3-in-1 Modular App-Hub)
 * Three unified Bento app modules (Top-Left Notes/Grades, Top-Right Calendar/Focus in Orange,
 * Bottom-Full Uniting Task Bar) separated by crisp 18u grooves inside A's Bubble squircle.
 * EASTER EGG: Separate school modules literally assemble the schooly ":) ✓" face only when combined.
 */
function buildConceptA3Symbol(mode = 'color') {
  const tileLeft =
    'M 70 32 H 103 C 111.8 32, 119 39.2, 119 48 V 103 C 119 111.8, 111.8 119, 103 119 H 48 C 39.2 119, 32 111.8, 32 103 V 70 C 32 49.0, 49.0 32, 70 32 Z';
  const tileRight =
    'M 153 32 H 186 C 207.0 32, 224 49.0, 224 70 V 103 C 224 111.8, 216.8 119, 208 119 H 153 C 144.2 119, 137 111.8, 137 103 V 48 C 137 39.2, 144.2 32, 153 32 Z';
  const tileBottom =
    'M 48 137 H 208 C 216.8 137, 224 144.2, 224 153 V 186 C 224 207.0, 207.0 224, 186 224 H 70 C 49.0 224, 32 207.0, 32 186 V 153 C 32 144.2, 39.2 137, 48 137 Z';

  const eyeLeft = buildCirclePath(84, 78, 13.5, true);
  const eyeRight = buildCirclePath(172, 78, 13.5, true);
  const checkSmile = [
    'M 75 171',
    'C 80 166, 88 166, 93 172',
    'C 103 182, 116 186, 129 182',
    'C 143 178, 156 166, 167 156',
    'C 172 151, 180 151, 185 156',
    'C 190 161, 190 169, 184 175',
    'C 167 192, 148 204, 124 206',
    'C 102 208, 84 200, 73 186',
    'C 69 181, 70 175, 75 171 Z',
  ].join(' ');

  const leftWithEye = `${tileLeft} ${eyeLeft}`;
  const rightWithEye = `${tileRight} ${eyeRight}`;
  const bottomWithSmile = `${tileBottom} ${checkSmile}`;
  const eggOverlay = `<path d="${eyeLeft} ${eyeRight} ${checkSmile}" fill="${BRAND_PALETTE.amberBright}" stroke="${BRAND_PALETTE.ink}" stroke-width="3"/>`;

  if (mode === 'mono-black' || mode === 'mono-white' || mode === 'mono-brand') {
    const fill =
      mode === 'mono-white'
        ? BRAND_PALETTE.white
        : mode === 'mono-brand'
          ? BRAND_PALETTE.forest
          : BRAND_PALETTE.ink;
    return {
      viewBox: '0 0 256 256',
      title: 'schooly Bubble-Bento Konzept A3',
      elements: [
        { tag: 'path', attrs: { d: `${leftWithEye} ${rightWithEye} ${bottomWithSmile}`, fill, 'fill-rule': 'evenodd' } },
      ],
      easterEggOverlay: eggOverlay,
    };
  }

  const baseFill =
    mode === 'greyscale'
      ? BRAND_PALETTE.grayDark
      : mode === 'color-dark'
        ? BRAND_PALETTE.white
        : BRAND_PALETTE.forest;
  const accentFill =
    mode === 'greyscale'
      ? BRAND_PALETTE.grayMid
      : mode === 'color-dark'
        ? BRAND_PALETTE.amberBright
        : BRAND_PALETTE.amber;

  return {
    viewBox: '0 0 256 256',
    title: 'schooly Bubble-Bento Konzept A3',
    elements: [
      { tag: 'path', attrs: { d: `${leftWithEye} ${bottomWithSmile}`, fill: baseFill, 'fill-rule': 'evenodd' } },
      { tag: 'path', attrs: { d: rightWithEye, fill: accentFill, 'fill-rule': 'evenodd' } },
    ],
    easterEggOverlay: eggOverlay,
  };
}

/**
 * Legacy Concept C wordmark helper retained for compatibility.
 */
export function getConceptCWordmark(mode = 'color') {
  const baseFill =
    mode === 'mono-white' || mode === 'color-dark'
      ? BRAND_PALETTE.white
      : mode === 'greyscale'
        ? BRAND_PALETTE.grayDark
        : mode === 'mono-black'
          ? BRAND_PALETTE.ink
          : BRAND_PALETTE.forest;
  const accentFill =
    mode === 'mono-white'
      ? BRAND_PALETTE.white
      : mode === 'color-dark'
        ? BRAND_PALETTE.amberBright
        : mode === 'greyscale'
          ? BRAND_PALETTE.grayMid
          : mode === 'mono-black'
            ? BRAND_PALETTE.ink
            : BRAND_PALETTE.amber;

  const parts = getWordmarkParts('plump', baseFill, accentFill);
  const colonTop = `${buildCirclePath(206, 36, 13.5, false, 12.5)} ${buildCirclePath(208, 36, 4.4, true, 4.4)}`;
  const colonBot = `${buildCirclePath(206, 65, 14.5, false, 13.5)} ${buildCirclePath(208, 65, 4.6, true, 4.6)}`;
  const smileArc =
    'M 233 18 C 237.5 14, 245 15, 249 20 C 261 35, 261 67, 249 82 C 245 87, 237.5 88, 233 84 C 228.5 80, 229.5 73, 233.5 68 C 241.5 58, 241.5 44, 233.5 34 C 229.5 29, 228.5 22, 233 18 Z';
  const yShifted = [
    'M 277 22.5',
    'C 282.5 22.5, 287 27.0, 287 32.5',
    'V 51.5',
    'C 287 58.0, 291.5 62.0, 299.0 62.0',
    'C 306.5 62.0, 311.0 58.0, 311.0 51.5',
    'V 32.5',
    'C 311.0 27.0, 315.5 22.5, 321.0 22.5',
    'C 326.5 22.5, 331.0 27.0, 331.0 32.5',
    'V 68.5',
    'C 331.0 90.0, 316.5 102.0, 295.0 102.0',
    'C 284.5 102.0, 275.8 99.0, 270.5 93.8',
    'C 266.6 90.0, 267.0 83.8, 271.2 80.2',
    'C 275.2 76.8, 281.2 77.5, 285.0 80.8',
    'C 288.2 83.5, 291.8 84.8, 296.5 84.8',
    'C 305.5 84.8, 311.0 79.5, 311.0 70.0',
    'V 67.5',
    'C 306.2 73.2, 299.0 76.5, 291.0 76.5',
    'C 276.5 76.5, 267.0 66.5, 267.0 51.5',
    'V 32.5',
    'C 267.0 27.0, 271.5 22.5, 277 22.5 Z',
  ].join(' ');

  const eggOverlay = `<path d="${colonTop} ${colonBot} ${smileArc}" fill="${BRAND_PALETTE.amberBright}" stroke="${BRAND_PALETTE.ink}" stroke-width="1.6"/>`;

  if (mode === 'mono-black' || mode === 'mono-white' || mode === 'mono-brand') {
    return {
      viewBox: '0 0 342 108',
      elements: [
        { tag: 'path', attrs: { d: `${parts.sch} ${colonTop} ${colonBot} ${smileArc} ${yShifted}`, fill: baseFill, 'fill-rule': 'evenodd' } },
      ],
      easterEggOverlay: eggOverlay,
    };
  }

  return {
    viewBox: '0 0 342 108',
    elements: [
      { tag: 'path', attrs: { d: `${parts.sch} ${yShifted}`, fill: baseFill } },
      { tag: 'path', attrs: { d: `${colonTop} ${colonBot} ${smileArc}`, fill: accentFill, 'fill-rule': 'evenodd' } },
    ],
    easterEggOverlay: eggOverlay,
  };
}

/**
 * CONCEPT S: "Bubble-S Lesezeichen" (Folded Paper Bookmark "S" in Schooly Brand Colors)
 * Softened Bubble-radius folded bookmark ribbon forming a clean geometric "S".
 * Uses flat Forest Green + Orange contrast fold instead of soft drop shadows so it stays crisp at 16px.
 * EASTER EGG: Upper & lower bookmark V-notches + the 45-deg orange center fold frame two mirrored book pages held together.
 */
function buildConceptSSymbol(mode = 'color') {
  const topRibbon = [
    'M 104 28',
    'H 200',
    'C 207 28, 210 35, 205 40',
    'L 194 51',
    'L 205 62',
    'C 210 67, 207 74, 200 74',
    'H 112',
    'C 104 74, 99 76.5, 95.6 81.0',
    'L 65.6 111.0',
    'C 47 98, 42 83, 42 68',
    'C 42 42, 66 28, 104 28 Z',
  ].join(' ');

  const centerFold = [
    'M 79.9 116.0',
    'L 99.9 96.0',
    'C 103.5 92.4, 107.2 92.4, 110.9 94.5',
    'L 175.1 131.5',
    'C 178.8 133.6, 179.7 136.4, 176.1 140.0',
    'L 156.1 160.0',
    'C 152.5 163.6, 148.8 163.6, 145.1 161.5',
    'L 80.9 124.5',
    'C 77.2 122.4, 76.3 119.6, 79.9 116.0 Z',
  ].join(' ');

  const bottomRibbon = [
    'M 152 228',
    'H 56',
    'C 49 228, 46 221, 51 216',
    'L 62 205',
    'L 51 194',
    'C 46 189, 49 182, 56 182',
    'H 144',
    'C 152 182, 157 179.5, 160.4 175.0',
    'L 190.4 145.0',
    'C 209 158, 214 173, 214 188',
    'C 214 214, 190 228, 152 228 Z',
  ].join(' ');

  const eggOverlay = `<path d="${centerFold}" fill="${BRAND_PALETTE.amberBright}" stroke="${BRAND_PALETTE.ink}" stroke-width="3"/>`;

  if (mode === 'mono-black' || mode === 'mono-white' || mode === 'mono-brand') {
    const fill =
      mode === 'mono-white'
        ? BRAND_PALETTE.white
        : mode === 'mono-brand'
          ? BRAND_PALETTE.forest
          : BRAND_PALETTE.ink;
    return {
      viewBox: '0 0 256 256',
      title: 'schooly Bubble-S Lesezeichen Konzept S',
      elements: [{ tag: 'path', attrs: { d: `${topRibbon} ${centerFold} ${bottomRibbon}`, fill } }],
      easterEggOverlay: eggOverlay,
    };
  }

  const baseFill =
    mode === 'greyscale'
      ? BRAND_PALETTE.grayDark
      : mode === 'color-dark'
        ? BRAND_PALETTE.white
        : BRAND_PALETTE.forest;
  const accentFill =
    mode === 'greyscale'
      ? BRAND_PALETTE.grayMid
      : mode === 'color-dark'
        ? BRAND_PALETTE.amberBright
        : BRAND_PALETTE.amber;

  return {
    viewBox: '0 0 256 256',
    title: 'schooly Bubble-S Lesezeichen Konzept S',
    elements: [
      { tag: 'path', attrs: { d: `${topRibbon} ${bottomRibbon}`, fill: baseFill } },
      { tag: 'path', attrs: { d: centerFold, fill: accentFill } },
    ],
    easterEggOverlay: eggOverlay,
  };
}

export const CONCEPTS = [
  {
    id: 'A',
    recommended: true,
    name: 'Bubble-Notiz :)',
    markType: 'Basis-Favorit · Notiz-Bubble',
    appIconStyle: { lightBg: BRAND_PALETTE.mint, darkBg: BRAND_PALETTE.forestDark },
    idea: 'Dein bisheriger Favorit: das pralle Bubble-Notizblatt mit goldenem Eselsohr — kombiniert mit der neuen Bubble-Schrift und orangenen „oo“.',
    easterEgg:
      'Die runden Heftlöcher bilden mit dem Häkchen-Bogen das schooly-„:)“ im Zettel — und im Schriftzug spiegeln die zwei orangenen „oo“ genau dieses Augenpaar.',
    whyFits: [
      'Volle Einheit zwischen weichem Bubble-Icon, praller Schriftart und dem Eselsohr-Orange in den beiden „oo“.',
      'Glasklare, dicke Aussparungen statt dünner Konturen — funktioniert verlustfrei als 16-px-Favicon, App-Icon und 1-Farb-Stempel.',
      'Als App-Icon auf softem Mint (#e1efd4) oder Dunkelgrün (#0c2618) sofort ein vertrauter Hingucker auf dem Homescreen.',
    ],
    risk: 'Steht stärker für „Notizen & Abhaken“ — weniger offensichtlich für mehrere gebündelte Schul-Apps gleichzeitig.',
    buildSymbol: buildConceptASymbol,
  },
  {
    id: 'A2',
    recommended: false,
    name: 'Bubble-Stapel :)',
    markType: 'Allround-Ordner · Gestapelte Schul-Apps',
    appIconStyle: { lightBg: BRAND_PALETTE.mint, darkBg: BRAND_PALETTE.forestDark },
    idea: 'Ganz nah an Konzept A — aber aus einem Zettel wird ein sauber gestapelter Schul-Ordner aus 3 Karten (Stundenplan, Noten & Aufgaben vereint).',
    easterEgg:
      'Die drei gestapelten Ebenen stehen für Stundenplan, Noten und Aufgaben — gekrönt vom orangenen Highlight-Tab und vereint im „:) ✓“-Gesicht („Alles gestapelt, alles im Griff“).',
    whyFits: [
      'Bewahrt exakt die kuschelige Bubble-Form und das „:) ✓“-Gesicht von A, macht aber sofort sichtbar, dass mehrere Apps unter einem Dach stecken.',
      'Die abgestufte Stapel-Silhouette mit orangener Top-Karte sticht als App-Icon auf dem Homescreen sofort heraus.',
      'Großzügige 14-px-Abstände zwischen den Stapeln sorgen dafür, dass das Zeichen auch bei 16 px und in 1-Farbe glasklar bleibt.',
    ],
    risk: 'Verzichtet auf das klassische rechte Eselsohr zugunsten des orangenen Top-Tabs.',
    buildSymbol: buildConceptA2Symbol,
  },
  {
    id: 'A3',
    recommended: false,
    name: 'Bubble-Bento :)',
    markType: 'Allround-Hub · 3-in-1 App-Kacheln',
    appIconStyle: { lightBg: BRAND_PALETTE.mint, darkBg: BRAND_PALETTE.forestDark },
    idea: 'Übersetzt das Allround-Prinzip in 3 zusammengesetzte Bento-Module (Noten, Kalender in Orange & Aufgaben unten), die zusammen genau ein Bubble-Squircle bilden.',
    easterEgg:
      'Jedes einzelne Modul ist nur eine App-Kachel — erst zusammengefügt ergeben linke Kachel, rechte orangene Kachel und der breite Basis-Balken das „:) ✓“-Lächeln.',
    whyFits: [
      'Zeigt auf den ersten Blick: Hier greifen verschiedene Schul-Tools wie App-Widgets zu einem einzigen Allround-Hub zusammen.',
      'Harmonische App-Icon-Silhouette (abgerundetes Quadrat), inspiriert vom modernen Bento-Aufbau innerhalb von schooly.',
      'Extrem kontraststark durch breite 18-Einheiten-Fugen und die orangene Akzent-Kachel oben rechts.',
    ],
    risk: 'Abstrakter als ein klassischer Notizzettel — dafür die klarste visuelle Metapher für „alle Schulapps in einer“.',
    buildSymbol: buildConceptA3Symbol,
  },
  {
    id: 'S',
    recommended: false,
    name: 'Bubble-S Lesezeichen',
    markType: 'Monogramm-Marke · Gefaltetes Lesezeichen',
    appIconStyle: { lightBg: BRAND_PALETTE.mint, darkBg: BRAND_PALETTE.forestDark },
    idea: 'Deine „S“-Lesezeichen-Idee auf schooly übersetzt: weiche Bubble-Radien statt harter Kanten, Tannengrün + Orange statt Königsblau, klare Falzschnitte ohne Schatten.',
    easterEgg:
      'Die beiden Wimpel-Kerben oben & unten machen das „S“ zum gefalteten Lesezeichen — und die orangene Faltbrücke in der Mitte verbindet zwei gegenüberliegende Buchseiten.',
    whyFits: [
      'Passt farblich nahtlos zu eurer Landingpage (Tannengrün #21543a + Orange #cf6500 / #f59614) und wirkt trotzdem ultra-modern als App-Icon.',
      'Tiefe entsteht durch saubere 15-Einheiten-Falzschnitte statt grauer Schlagschatten — dadurch verlustfrei bei 16 px und in 1-Farbe.',
      'Unverwechselbare „S“-Initiale für den Homescreen ohne jeglichen Text.',
    ],
    risk: 'Verzichtet auf das „:)“-Gesicht im Icon und setzt ganz auf ein reduziertes Buchstaben-Monogramm.',
    buildSymbol: buildConceptSSymbol,
  },
];

export function renderSymbolSvg(conceptId, mode = 'color', options = {}) {
  const concept = CONCEPTS.find((c) => c.id === conceptId);
  if (!concept) throw new Error(`Unknown concept: ${conceptId}`);
  const spec = concept.buildSymbol(mode);
  const classAttr = options.className ? ` class="${options.className}"` : '';
  const sizeAttrs =
    options.width && options.height
      ? ` width="${options.width}" height="${options.height}"`
      : '';
  const inner = spec.elements
    .map((el) => {
      const attrs = Object.entries(el.attrs)
        .map(([k, v]) => `${k}="${v}"`)
        .join(' ');
      return `<${el.tag} ${attrs}/>`;
    })
    .join('');

  const body = spec.transform ? `<g transform="${spec.transform}">${inner}</g>` : inner;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${spec.viewBox}"${sizeAttrs}${classAttr} role="img" aria-label="${spec.title}"><title>${spec.title}</title>${body}</svg>`;
}

export function renderAppIconSvg(conceptId, variant = 'ios-mint', sizePx = null) {
  const concept = CONCEPTS.find((c) => c.id === conceptId);
  if (!concept) throw new Error(`Unknown concept: ${conceptId}`);

  const isDarkTile = variant === 'ios-dark' || variant === 'android-dark';
  const isRound = variant.startsWith('android');
  const bg = isDarkTile ? BRAND_PALETTE.forestDark : BRAND_PALETTE.mint;
  const mode = isDarkTile ? 'color-dark' : 'color';
  const spec = concept.buildSymbol(mode);

  const scale = isRound ? 0.56 : 0.66;
  const offset = ((1 - scale) * 256) / 2;
  const ty = Number((offset - 2).toFixed(2));
  const tx = Number(offset.toFixed(2));

  const inner = spec.elements
    .map((el) => {
      const attrs = Object.entries(el.attrs)
        .map(([k, v]) => `${k}="${v}"`)
        .join(' ');
      return `<${el.tag} ${attrs}/>`;
    })
    .join('');

  const tile = isRound
    ? `<circle cx="128" cy="128" r="128" fill="${bg}"/>`
    : `<rect x="0" y="0" width="256" height="256" rx="57.6" fill="${bg}"/>`;

  const sizeAttrs = sizePx ? ` width="${sizePx}" height="${sizePx}"` : '';
  const title = `schooly App-Icon ${concept.id} (${variant})`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256"${sizeAttrs} role="img" aria-label="${title}"><title>${title}</title>${tile}<g transform="translate(${tx} ${ty}) scale(${scale})">${inner}</g></svg>`;
}

export function getLockupSymbolTransform(conceptId = 'A2') {
  return conceptId === 'A2'
    ? 'translate(36, 20) scale(0.74)'
    : 'translate(34, 27) scale(0.74)';
}

export function renderLockupSvg(conceptId, mode = 'color', fontStyle = 'plump') {
  const concept = CONCEPTS.find((c) => c.id === conceptId);
  if (!concept) throw new Error(`Unknown concept: ${conceptId}`);

  if (conceptId === 'C') {
    const wmC = getConceptCWordmark(mode);
    const inner = wmC.elements
      .map((el) => {
        const attrs = Object.entries(el.attrs)
          .map(([k, v]) => `${k}="${v}"`)
          .join(' ');
        return `<${el.tag} ${attrs}/>`;
      })
      .join('');
    const title = 'schooly sch:)y Bubble-Evo Wortmarke';
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 880 256" role="img" aria-label="${title}"><title>${title}</title><g transform="translate(88, 12) scale(2.16)">${inner}</g></svg>`;
  }

  const symbolSpec = concept.buildSymbol(mode);
  const wordPrimary =
    mode === 'mono-white' || mode === 'color-dark'
      ? BRAND_PALETTE.white
      : mode === 'greyscale'
        ? BRAND_PALETTE.grayDark
        : mode === 'mono-black'
          ? BRAND_PALETTE.ink
          : BRAND_PALETTE.forest;

  const isSingleColor = mode === 'mono-white' || mode === 'mono-black' || mode === 'mono-brand';
  const wordAccent = isSingleColor
    ? wordPrimary
    : mode === 'greyscale'
      ? BRAND_PALETTE.grayMid
      : mode === 'color-dark'
        ? BRAND_PALETTE.amberBright
        : BRAND_PALETTE.amber;

  const wm = getWordmarkParts(fontStyle, wordPrimary, wordAccent);
  const symbolInner = symbolSpec.elements
    .map((el) => {
      const attrs = Object.entries(el.attrs)
        .map(([k, v]) => `${k}="${v}"`)
        .join(' ');
      return `<${el.tag} ${attrs}/>`;
    })
    .join('');

  const symbolGroup = symbolSpec.transform
    ? `<g transform="${symbolSpec.transform}">${symbolInner}</g>`
    : symbolInner;

  const wordPaths = isSingleColor
    ? `<path d="${wm.allD}" fill="${wordPrimary}" fill-rule="evenodd"/>`
    : `<path d="${wm.primaryD}" fill="${wordPrimary}"/><path d="${wm.accentD}" fill="${wordAccent}" fill-rule="evenodd"/>`;

  const symTransform = getLockupSymbolTransform(conceptId);
  const wmTitle = `${symbolSpec.title} Wort-Bild-Marke (${fontStyle})`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 880 256" role="img" aria-label="${wmTitle}"><title>${wmTitle}</title><g transform="${symTransform}">${symbolGroup}</g><g transform="translate(256, 46) scale(1.52)">${wordPaths}</g></svg>`;
}

export function auditSvgMarkup(svgString) {
  const findings = [];
  if (!/viewBox="([^"]+)"/.test(svgString)) {
    findings.push({ level: 'FAIL', code: 'no-viewbox', message: 'Missing viewBox' });
  }
  if (/<text[\s>]/i.test(svgString) || /<tspan[\s>]/i.test(svgString)) {
    findings.push({ level: 'FAIL', code: 'live-text', message: 'Contains <text> element' });
  }
  if (/<image[\s>]/i.test(svgString)) {
    findings.push({ level: 'FAIL', code: 'raster-image', message: 'Contains raster <image>' });
  }
  if (/<filter[\s>]/i.test(svgString)) {
    findings.push({ level: 'WARN', code: 'filter', message: 'Contains SVG filter' });
  }
  if (/<foreignObject[\s>]/i.test(svgString)) {
    findings.push({ level: 'FAIL', code: 'foreign-object', message: 'Contains <foreignObject>' });
  }
  if (!/<title>[^<]+<\/title>/i.test(svgString)) {
    findings.push({ level: 'INFO', code: 'no-title', message: 'Missing <title>' });
  }

  const fills = [...svgString.matchAll(/fill="([^"]+)"/g)].map((m) => m[1].toLowerCase());
  const uniqueColors = [...new Set(fills.filter((c) => c !== 'none' && c !== 'transparent'))];
  if (uniqueColors.length > 3) {
    findings.push({
      level: 'WARN',
      code: 'many-colors',
      message: `Uses ${uniqueColors.length} colours (target <= 3)`,
    });
  }

  return {
    valid: findings.every((f) => f.level !== 'FAIL'),
    colorCount: uniqueColors.length,
    colors: uniqueColors,
    findings,
  };
}
