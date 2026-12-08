import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import {
    clamp,
    dampValue,
    computePixelRatio,
    computeResponsiveCamera,
    resolveSceneChoreography,
    computeSlotWorldY
} from '/landing-engine.mjs';

export const SCREEN_ASSET_PATHS = {
    dashLaptop: '/assets/screenshot_dashboard.png',
    dashMobile: '/assets/screenshot_dashboard_mobile.png',
    dashDarkMobile: '/assets/screenshot_dashboard_dark_mobile.png',
    wunschnoteMobile: '/assets/screenshot_wunschnote_mobile.png',
    kalenderLaptop: '/assets/screenshot_kalender_laptop.png',
    widgetsMobile: '/assets/screenshot_android_widgets_mobile.png',
    abiLaptop: '/assets/screenshot_abi_laptop.png',
    abiMobile: '/assets/screenshot_abi_mobile.png'
};

export function hasWebGL() {
    try {
        const probe = document.createElement('canvas');
        const gl = probe.getContext('webgl2') || probe.getContext('webgl');
        if (!gl) return false;
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return true;
    } catch {
        return false;
    }
}

export function detectSoftwareGl() {
    try {
        const probe = document.createElement('canvas');
        const gl = probe.getContext('webgl2') || probe.getContext('webgl');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param) || '');
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    } catch {
        return true;
    }
}

function createRoundedRectShape(width, height, radius) {
    const hw = width / 2;
    const hh = height / 2;
    const r = Math.min(radius, hw * 0.48, hh * 0.48);
    const shape = new THREE.Shape();
    shape.moveTo(-hw + r, -hh);
    shape.lineTo(hw - r, -hh);
    shape.quadraticCurveTo(hw, -hh, hw, -hh + r);
    shape.lineTo(hw, hh - r);
    shape.quadraticCurveTo(hw, hh, hw - r, hh);
    shape.lineTo(-hw + r, hh);
    shape.quadraticCurveTo(-hw, hh, -hw, hh - r);
    shape.lineTo(-hw, -hh + r);
    shape.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
    return shape;
}

function createTopRoundedRectShape(width, height, topRadius, bottomRadius = 0.008) {
    const hw = width / 2;
    const hh = height / 2;
    const rt = Math.min(topRadius, hw * 0.45, hh * 0.45);
    const rb = Math.min(bottomRadius, hw * 0.25, hh * 0.25);
    const shape = new THREE.Shape();
    shape.moveTo(-hw + rb, -hh);
    shape.lineTo(hw - rb, -hh);
    shape.quadraticCurveTo(hw, -hh, hw, -hh + rb);
    shape.lineTo(hw, hh - rt);
    shape.quadraticCurveTo(hw, hh, hw - rt, hh);
    shape.lineTo(-hw + rt, hh);
    shape.quadraticCurveTo(-hw, hh, -hw, hh - rt);
    shape.lineTo(-hw, -hh + rb);
    shape.quadraticCurveTo(-hw, -hh, -hw + rb, -hh);
    return shape;
}

function createRoundedScreenGeometry(width, height, radius, curveSegments = 24, topOnly = false) {
    const hw = width / 2;
    const hh = height / 2;
    const shape = topOnly
        ? createTopRoundedRectShape(width, height, radius, 0.008)
        : createRoundedRectShape(width, height, radius);
    const geo = new THREE.ShapeGeometry(shape, curveSegments);
    const pos = geo.attributes.position;
    const uv = geo.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
        uv.setXY(i, (pos.getX(i) + hw) / width, (pos.getY(i) + hh) / height);
    }
    uv.needsUpdate = true;
    return geo;
}

function createExtrudedSlabGeometry(width, height, depth, radius, bevel = 0.01, curveSegments = 24) {
    const safeBevel = Math.min(bevel, depth * 0.36, radius * 0.42);
    const innerW = Math.max(0.01, width - safeBevel * 2);
    const innerH = Math.max(0.01, height - safeBevel * 2);
    const innerD = Math.max(0.002, depth - safeBevel * 2);
    const shape = createRoundedRectShape(innerW, innerH, Math.max(0.002, radius - safeBevel));
    const geo = new THREE.ExtrudeGeometry(shape, {
        depth: innerD,
        bevelEnabled: safeBevel > 0,
        bevelThickness: safeBevel,
        bevelSize: safeBevel,
        bevelSegments: 5,
        curveSegments
    });
    geo.center();
    return geo;
}

function createPlaceholderTexture(label = 'schooly') {
    const cv = document.createElement('canvas');
    cv.width = 256;
    cv.height = 256;
    const ctx = cv.getContext('2d');
    ctx.fillStyle = '#0d1f16';
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = '#ff9e2c';
    ctx.font = '700 24px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(label, 128, 134);
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
}

function createSpeakerGrilleTexture() {
    const cv = document.createElement('canvas');
    cv.width = 128;
    cv.height = 256;
    const ctx = cv.getContext('2d');
    ctx.fillStyle = '#1b211e';
    ctx.fillRect(0, 0, 128, 256);
    ctx.fillStyle = '#080b09';
    for (let y = 10; y < 246; y += 8) {
        const offset = (Math.floor(y / 8) % 2) * 4;
        for (let x = 10 + offset; x < 118; x += 9) {
            ctx.beginPath();
            ctx.arc(x, y, 1.8, 0, Math.PI * 2);
            ctx.fill();
        }
    }
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
}

function createContactShadowTexture() {
    const cv = document.createElement('canvas');
    cv.width = 256;
    cv.height = 256;
    const ctx = cv.getContext('2d');
    const grad = ctx.createRadialGradient(128, 128, 10, 128, 128, 122);
    grad.addColorStop(0, 'rgba(3, 9, 6, 0.78)');
    grad.addColorStop(0.5, 'rgba(4, 13, 8, 0.36)');
    grad.addColorStop(1, 'rgba(4, 13, 8, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
}

function createBadgeTexture() {
    const cv = document.createElement('canvas');
    cv.width = 256;
    cv.height = 64;
    const ctx = cv.getContext('2d');
    ctx.clearRect(0, 0, 256, 64);
    ctx.fillStyle = '#ff9e2c';
    ctx.font = '800 30px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('schooly', 128, 32);
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
}

function build3DKeyboardInstances(keyGeometry, keyMaterial) {
    const rows = [
        [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1.5],
        [1.4, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1.1],
        [1.7, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1.8],
        [2.2, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2.3],
        [1.1, 1.1, 1.1, 1.35, 5.2, 1.35, 1.1, 1.0, 1.0, 1.0]
    ];

    const totalKeys = rows.reduce((sum, r) => sum + r.length, 0);
    const mesh = new THREE.InstancedMesh(keyGeometry, keyMaterial, totalKeys);
    const totalW = 1.84;
    const totalD = 0.68;
    const gap = 0.016;
    const rowH = (totalD - gap * (rows.length - 1)) / rows.length;
    const dummy = new THREE.Object3D();

    let idx = 0;
    for (let r = 0; r < rows.length; r++) {
        const weights = rows[r];
        const sumW = weights.reduce((a, b) => a + b, 0);
        const unitW = (totalW - gap * (weights.length - 1)) / sumW;
        let cursorX = -totalW / 2;
        const z = -totalD / 2 + rowH / 2 + r * (rowH + gap);

        for (let c = 0; c < weights.length; c++) {
            const w = weights[c] * unitW;
            const x = cursorX + w / 2;
            dummy.position.set(x, 0, z);
            dummy.scale.set(w, 1, rowH);
            dummy.updateMatrix();
            mesh.setMatrixAt(idx++, dummy.matrix);
            cursorX += w + gap;
        }
    }
    mesh.instanceMatrix.needsUpdate = true;
    return mesh;
}

export function initSchoolyLanding3D({
    canvas,
    onFirstFrame,
    onChapterChange
} = {}) {
    if (!canvas || !hasWebGL()) {
        return null;
    }

    const isSoftwareGl = detectSoftwareGl();
    const disposables = [];
    const trackGeo = (g) => { disposables.push(g); return g; };
    const trackMat = (m) => { disposables.push(m); return m; };
    const trackTex = (t) => { disposables.push(t); return t; };

    // 1. Renderer
    const renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance'
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.0;
    renderer.setClearColor(0x000000, 0);

    // 2. Scene + Studio PMREM Environment
    const scene = new THREE.Scene();

    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    scene.environmentIntensity = 0.95;
    roomEnv.dispose();
    pmrem.dispose();
    trackTex(envTarget.texture);

    // 3. Narrow Photographer Camera
    let viewport = computeResponsiveCamera({
        width: window.innerWidth,
        height: window.innerHeight
    });
    const camera = new THREE.PerspectiveCamera(
        viewport.fov,
        viewport.aspect,
        viewport.near,
        viewport.far
    );
    camera.position.set(0, 0.16, viewport.cameraZ);

    // 4. Studio Three-Point + Edge-Tracing Rim Lights (for crisp Space-Black & Titanium chamfer sheen)
    const hemiLight = new THREE.HemisphereLight('#cfe8da', '#091710', 0.65);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight('#fff5e6', 2.4);
    keyLight.position.set(4.5, 6.2, 6.0);
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight('#b4d9c6', 1.15);
    fillLight.position.set(-4.2, 2.6, 5.2);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight('#ff9e2c', 1.85);
    rimLight.position.set(-5.2, 2.8, -3.6);
    scene.add(rimLight);

    if (!isSoftwareGl) {
        RectAreaLightUniformsLib.init();
        const softbox = new THREE.RectAreaLight('#fff7eb', 2.4, 4.8, 2.2);
        softbox.position.set(-2.6, 3.2, 4.6);
        softbox.lookAt(0, 0, 0);
        scene.add(softbox);
    }

    // 5. Sleek Space-Black Anodized Aluminum & Dark Natural Titanium Materials
    const spaceBlackAluMat = trackMat(new THREE.MeshPhysicalMaterial({
        color: '#252b28',
        metalness: 0.86,
        roughness: 0.24,
        envMapIntensity: 1.35,
        clearcoat: isSoftwareGl ? 0 : 0.2,
        clearcoatRoughness: 0.22
    }));

    const titaniumBandMat = trackMat(new THREE.MeshPhysicalMaterial({
        color: '#525956',
        metalness: 0.90,
        roughness: 0.20,
        envMapIntensity: 1.45,
        clearcoat: isSoftwareGl ? 0 : 0.25,
        clearcoatRoughness: 0.18
    }));

    const obsidianGlassMat = trackMat(new THREE.MeshStandardMaterial({
        color: '#070a08',
        metalness: 0.16,
        roughness: 0.10,
        envMapIntensity: 1.1
    }));

    const recessedWellMat = trackMat(new THREE.MeshStandardMaterial({
        color: '#111614',
        metalness: 0.35,
        roughness: 0.52
    }));

    const keycapMat = trackMat(new THREE.MeshStandardMaterial({
        color: '#1b201e',
        metalness: 0.12,
        roughness: 0.62
    }));

    const trackpadMat = trackMat(new THREE.MeshStandardMaterial({
        color: '#1d2320',
        metalness: 0.42,
        roughness: 0.22,
        envMapIntensity: 1.15
    }));

    const grilleTex = trackTex(createSpeakerGrilleTexture());
    const grilleMat = trackMat(new THREE.MeshStandardMaterial({
        map: grilleTex,
        roughness: 0.55,
        metalness: 0.3
    }));

    const lensRingMat = trackMat(new THREE.MeshStandardMaterial({
        color: '#2a302d',
        metalness: 0.92,
        roughness: 0.18
    }));

    const sapphireLensMat = trackMat(new THREE.MeshPhysicalMaterial({
        color: '#09121a',
        metalness: 0.3,
        roughness: 0.05,
        envMapIntensity: 1.6
    }));

    // CRITICAL FIX: Screen displays emit true-to-app sRGB pixels with toneMapped: false
    // so studio lights + AgX/ACES NEVER wash out cream or dark UI contrast!
    const placeholderTex = trackTex(createPlaceholderTexture('schooly'));
    const macScreenMat = trackMat(new THREE.MeshBasicMaterial({
        color: 0xffffff,
        map: placeholderTex,
        toneMapped: false
    }));

    const phoneScreenMat = trackMat(new THREE.MeshBasicMaterial({
        color: 0xffffff,
        map: placeholderTex,
        toneMapped: false
    }));

    // 6. Composite Hardware Models
    const masterRig = new THREE.Group();
    const parallaxRig = new THREE.Group();
    masterRig.add(parallaxRig);
    scene.add(masterRig);

    // --- 6A. MacBook Pro Space Black ---
    const macGroup = new THREE.Group();

    // Unibody Lower Deck (chamfered rounded slab)
    const macBaseGeo = trackGeo(createExtrudedSlabGeometry(2.42, 1.66, 0.058, 0.078, 0.011, 20));
    macBaseGeo.rotateX(Math.PI / 2);
    const macBase = new THREE.Mesh(macBaseGeo, spaceBlackAluMat);
    macBase.position.set(0, -0.66, 0.19);
    macGroup.add(macBase);

    // Subtle Dark Keyboard Well Recess
    const kbWellGeo = trackGeo(createRoundedScreenGeometry(1.90, 0.72, 0.024, 10));
    kbWellGeo.rotateX(-Math.PI / 2);
    const kbWell = new THREE.Mesh(kbWellGeo, recessedWellMat);
    kbWell.position.set(0, -0.629, -0.08);
    macGroup.add(kbWell);

    // Real 3D Keycaps (InstancedMesh = 1 draw call!)
    const keyUnitGeo = trackGeo(new THREE.BoxGeometry(1, 0.012, 1));
    const keysInstanced = build3DKeyboardInstances(keyUnitGeo, keycapMat);
    keysInstanced.position.set(0, -0.624, -0.08);
    macGroup.add(keysInstanced);

    // Speaker Grilles left & right of keyboard
    const grilleGeo = trackGeo(new THREE.PlaneGeometry(0.14, 0.68));
    [-1.06, 1.06].forEach((gx) => {
        const gMesh = new THREE.Mesh(grilleGeo, grilleMat);
        gMesh.rotation.x = -Math.PI / 2;
        gMesh.position.set(gx, -0.629, -0.08);
        macGroup.add(gMesh);
    });

    // Glass Force-Touch Trackpad + Hairline Rim
    const trackpadBorderGeo = trackGeo(createRoundedScreenGeometry(0.87, 0.53, 0.028, 12));
    trackpadBorderGeo.rotateX(-Math.PI / 2);
    const trackpadBorder = new THREE.Mesh(trackpadBorderGeo, recessedWellMat);
    trackpadBorder.position.set(0, -0.6295, 0.62);
    macGroup.add(trackpadBorder);

    const macTrackpadGeo = trackGeo(createRoundedScreenGeometry(0.845, 0.505, 0.024, 12));
    macTrackpadGeo.rotateX(-Math.PI / 2);
    const macTrackpad = new THREE.Mesh(macTrackpadGeo, trackpadMat);
    macTrackpad.position.set(0, -0.628, 0.62);
    macGroup.add(macTrackpad);

    // Front Thumb Scoop Notch on front lip
    const thumbScoop = new THREE.Mesh(
        trackGeo(createExtrudedSlabGeometry(0.36, 0.05, 0.022, 0.012, 0.004, 8)),
        recessedWellMat
    );
    thumbScoop.position.set(0, -0.642, 1.008);
    macGroup.add(thumbScoop);

    // Side USB-C Ports (clean dark recessed ports on left edge)
    const portGeo = trackGeo(new THREE.BoxGeometry(0.012, 0.012, 0.048));
    [-0.36, -0.24].forEach((pz) => {
        const port = new THREE.Mesh(portGeo, obsidianGlassMat);
        port.position.set(-1.208, -0.66, pz);
        macGroup.add(port);
    });

    // Dark Rubber Feet tucked under base
    const footGeo = trackGeo(new THREE.CylinderGeometry(0.055, 0.055, 0.012, 16));
    [
        [-0.96, -0.44],
        [0.96, -0.44],
        [-0.96, 0.80],
        [0.96, 0.80]
    ].forEach(([fx, fz]) => {
        const foot = new THREE.Mesh(footGeo, obsidianGlassMat);
        foot.position.set(fx, -0.692, fz);
        macGroup.add(foot);
    });

    // Hinge Barrel
    const macHinge = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.026, 0.026, 1.76, 20)),
        obsidianGlassMat
    );
    macHinge.rotation.z = Math.PI / 2;
    macHinge.position.set(0, -0.626, -0.625);
    macGroup.add(macHinge);

    // Lid Group (angled slightly back for crisp view of deck & screen)
    const macLidGroup = new THREE.Group();
    macLidGroup.position.set(0, -0.626, -0.625);
    macLidGroup.rotation.x = -0.15;

    // Outer Space-Black Aluminum Lid Shell (smooth chamfer)
    const macLidShell = new THREE.Mesh(
        trackGeo(createExtrudedSlabGeometry(2.42, 1.54, 0.032, 0.064, 0.008, 24)),
        spaceBlackAluMat
    );
    macLidShell.position.set(0, 0.77, 0);
    macLidGroup.add(macLidShell);

    // Solid Extruded Obsidian Glass Bezel inset inside aluminum rim (no Z-fighting!)
    const macBezel = new THREE.Mesh(
        trackGeo(createExtrudedSlabGeometry(2.365, 1.485, 0.008, 0.044, 0.002, 24)),
        obsidianGlassMat
    );
    macBezel.position.set(0, 0.77, 0.015);
    macLidGroup.add(macBezel);

    // True 16:10 Rounded-Top-Corner Display Panel (2.28 x 1.425 = 1.600)
    const macScreen = new THREE.Mesh(
        trackGeo(createRoundedScreenGeometry(2.28, 1.425, 0.030, 20, true)),
        macScreenMat
    );
    macScreen.position.set(0, 0.768, 0.021);
    macLidGroup.add(macScreen);

    // Slim Camera Notch inside top dark border
    const macCameraNotch = new THREE.Mesh(
        trackGeo(createRoundedScreenGeometry(0.16, 0.034, 0.010, 10)),
        obsidianGlassMat
    );
    macCameraNotch.position.set(0, 1.472, 0.0225);
    macLidGroup.add(macCameraNotch);

    // Subtle Lid Back Logo Badge
    const badgeTex = trackTex(createBadgeTexture());
    const badgeMat = trackMat(new THREE.MeshBasicMaterial({
        map: badgeTex,
        transparent: true,
        opacity: 0.92,
        toneMapped: false
    }));
    const macBackBadge = new THREE.Mesh(
        trackGeo(new THREE.PlaneGeometry(0.52, 0.13)),
        badgeMat
    );
    macBackBadge.rotation.y = Math.PI;
    macBackBadge.position.set(0, 0.78, -0.018);
    macLidGroup.add(macBackBadge);

    macGroup.add(macLidGroup);
    parallaxRig.add(macGroup);

    // --- 6B. iPhone Pro Dark Titanium ---
    const phoneGroup = new THREE.Group();

    // Titanium Unibody Outer Band (smooth rounded edge)
    const phoneBody = new THREE.Mesh(
        trackGeo(createExtrudedSlabGeometry(0.77, 1.61, 0.068, 0.118, 0.011, 28)),
        titaniumBandMat
    );
    phoneGroup.add(phoneBody);

    // Frosted Dark Back Glass Insert
    const phoneBackGlass = new THREE.Mesh(
        trackGeo(createExtrudedSlabGeometry(0.73, 1.57, 0.008, 0.100, 0.002, 24)),
        recessedWellMat
    );
    phoneBackGlass.position.set(0, 0, -0.032);
    phoneGroup.add(phoneBackGlass);

    // Front Obsidian Glass Frame (solid extruded inset plate — crisp edge separation)
    const phoneFrontGlass = new THREE.Mesh(
        trackGeo(createExtrudedSlabGeometry(0.732, 1.572, 0.008, 0.102, 0.002, 28)),
        obsidianGlassMat
    );
    phoneFrontGlass.position.set(0, 0, 0.032);
    phoneGroup.add(phoneFrontGlass);

    // Exact 19.5:9 Display Panel (0.680 x 1.472 = 0.462) shifted slightly down (-0.022)
    // so Dynamic Island & status strip sit cleanly in the top glass bezel ABOVE the app header!
    const phoneScreen = new THREE.Mesh(
        trackGeo(createRoundedScreenGeometry(0.680, 1.472, 0.072, 24)),
        phoneScreenMat
    );
    phoneScreen.position.set(0, -0.022, 0.038);
    phoneGroup.add(phoneScreen);

    // Dynamic Island placed cleanly inside the dark top bezel ABOVE the app UI
    const dynamicIsland = new THREE.Mesh(
        trackGeo(createRoundedScreenGeometry(0.17, 0.042, 0.020, 12)),
        obsidianGlassMat
    );
    dynamicIsland.position.set(0, 0.728, 0.039);
    phoneGroup.add(dynamicIsland);

    // Precision Side Buttons (Power, Action, Vol+, Vol-)
    const btnGeoPower = trackGeo(new THREE.BoxGeometry(0.016, 0.17, 0.024));
    const powerBtn = new THREE.Mesh(btnGeoPower, titaniumBandMat);
    powerBtn.position.set(0.388, 0.14, 0);
    phoneGroup.add(powerBtn);

    const actionBtn = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.016, 0.068, 0.022)),
        titaniumBandMat
    );
    actionBtn.position.set(-0.388, 0.40, 0);
    phoneGroup.add(actionBtn);

    const volGeo = trackGeo(new THREE.BoxGeometry(0.016, 0.115, 0.022));
    const volUpBtn = new THREE.Mesh(volGeo, titaniumBandMat);
    volUpBtn.position.set(-0.388, 0.24, 0);
    phoneGroup.add(volUpBtn);

    const volDownBtn = new THREE.Mesh(volGeo, titaniumBandMat);
    volDownBtn.position.set(-0.388, 0.08, 0);
    phoneGroup.add(volDownBtn);

    // Pro Camera Plateau & Triple Sapphire Lenses (for 3D rotation/profile mode)
    const cameraIsland = new THREE.Mesh(
        trackGeo(createExtrudedSlabGeometry(0.32, 0.34, 0.024, 0.06, 0.005, 16)),
        recessedWellMat
    );
    cameraIsland.position.set(-0.165, 0.56, -0.044);
    phoneGroup.add(cameraIsland);

    const lensRingGeo = trackGeo(new THREE.CylinderGeometry(0.054, 0.054, 0.016, 24));
    const lensGlassGeo = trackGeo(new THREE.CylinderGeometry(0.038, 0.038, 0.018, 24));
    [
        [-0.235, 0.635],
        [-0.235, 0.485],
        [-0.095, 0.560]
    ].forEach(([lx, ly]) => {
        const ring = new THREE.Mesh(lensRingGeo, lensRingMat);
        ring.rotation.x = Math.PI / 2;
        ring.position.set(lx, ly, -0.056);
        phoneGroup.add(ring);

        const glass = new THREE.Mesh(lensGlassGeo, sapphireLensMat);
        glass.rotation.x = Math.PI / 2;
        glass.position.set(lx, ly, -0.057);
        phoneGroup.add(glass);
    });

    parallaxRig.add(phoneGroup);

    // --- 6C. Ground Contact Shadow Plane ---
    const shadowTex = trackTex(createContactShadowTexture());
    const shadowMat = trackMat(new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        depthWrite: false,
        opacity: 0.72
    }));
    const contactShadow = new THREE.Mesh(
        trackGeo(new THREE.PlaneGeometry(4.8, 2.6)),
        shadowMat
    );
    contactShadow.rotation.x = -Math.PI / 2;
    contactShadow.position.set(0, -0.82, 0.12);
    parallaxRig.add(contactShadow);

    // 7. Texture Loading (sRGB + Anisotropy)
    const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy() || 1);
    const textureLoader = new THREE.TextureLoader();
    const textures = {};
    let isDarkHero = false;
    let activeMacKey = '';
    let activePhoneKey = '';

    const applyScreenTexture = (material, key, currentKeyRef) => {
        if (!key || currentKeyRef === key) return currentKeyRef;
        const tex = textures[key];
        if (!tex) return currentKeyRef;
        material.map = tex;
        material.needsUpdate = true;
        return key;
    };

    const loadAllScreens = () => {
        Object.entries(SCREEN_ASSET_PATHS).forEach(([key, url]) => {
            textureLoader.load(
                url,
                (tex) => {
                    tex.colorSpace = THREE.SRGBColorSpace;
                    tex.anisotropy = maxAniso;
                    tex.minFilter = THREE.LinearMipmapLinearFilter;
                    tex.magFilter = THREE.LinearFilter;
                    tex.needsUpdate = true;
                    textures[key] = trackTex(tex);
                    activeMacKey = '';
                    activePhoneKey = '';
                    syncScreensForProgress();
                    requestDraw();
                },
                undefined,
                () => {
                    // Fallback gracefully stays on placeholder texture
                }
            );
        });
    };

    // 8. State, Scroll Progress, Pointer Parallax & Interactive Mode
    const reduceMotionQuery = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    let reducedMotion = Boolean(reduceMotionQuery?.matches);
    let focusMode = 'duo'; // 'duo' | 'phone' | 'laptop' | 'profile'
    let dragYawOffset = 0;
    let scrollProgress = 0;
    const pointer = { x: 0, y: 0 };
    let firstFrameDone = false;
    let lastChapterId = '';
    let inView = true;
    let isDisposed = false;

    const getScrollProgress = () => {
        const doc = document.documentElement;
        const maxScroll = Math.max(1, doc.scrollHeight - window.innerHeight);
        return clamp(window.scrollY / maxScroll, 0, 1);
    };

    const syncScreensForProgress = () => {
        const target = resolveSceneChoreography(scrollProgress, {
            isCompact: viewport.isCompact,
            reducedMotion,
            focusMode
        });
        const phoneKey = target.activeChapterId === 'hero' && isDarkHero
            ? 'dashDarkMobile'
            : target.phoneScreen;
        activeMacKey = applyScreenTexture(macScreenMat, target.macScreen, activeMacKey);
        activePhoneKey = applyScreenTexture(phoneScreenMat, phoneKey, activePhoneKey);
        if (target.activeChapterId !== lastChapterId) {
            lastChapterId = target.activeChapterId;
            onChapterChange?.(target);
        }
        return target;
    };

    const resolveCompactSlotWorldY = (chapterId) => {
        const slotEl = document.querySelector(`[data-webgl-slot="${chapterId}"]`)
            || document.querySelector('[data-webgl-slot="hero"]');
        if (!slotEl) return 0;
        const rect = slotEl.getBoundingClientRect();
        return computeSlotWorldY({
            rectTop: rect.top,
            rectHeight: rect.height,
            viewportHeight: window.innerHeight,
            cameraZ: viewport.cameraZ,
            fovDeg: viewport.fov
        });
    };

    const updateRendererSize = () => {
        if (isDisposed) return;
        viewport = computeResponsiveCamera({
            width: window.innerWidth,
            height: window.innerHeight
        });
        camera.fov = viewport.fov;
        camera.aspect = viewport.aspect;
        camera.updateProjectionMatrix();
        renderer.setPixelRatio(
            computePixelRatio(window.devicePixelRatio, window.innerWidth, isSoftwareGl)
        );
        renderer.setSize(window.innerWidth, window.innerHeight, false);
        requestDraw();
    };

    // Initial placement
    const initialTarget = syncScreensForProgress();
    masterRig.position.set(
        initialTarget.rigX,
        viewport.isCompact ? resolveCompactSlotWorldY('hero') : initialTarget.rigY,
        initialTarget.rigZ
    );
    masterRig.rotation.set(initialTarget.rigRotX, initialTarget.rigRotY, 0);
    masterRig.scale.setScalar(initialTarget.rigScale);
    macGroup.position.set(...initialTarget.macPos);
    macGroup.rotation.set(...initialTarget.macRot);
    macGroup.scale.setScalar(initialTarget.macScale);
    phoneGroup.position.set(...initialTarget.phonePos);
    phoneGroup.rotation.set(...initialTarget.phoneRot);
    phoneGroup.scale.setScalar(initialTarget.phoneScale);

    // 9. Animation Loop
    let frameId = 0;
    let lastTimeMs = 0;
    let needsContinuousDraw = !isSoftwareGl && !reducedMotion;

    const stepScene = (timeMs) => {
        if (isDisposed) return;
        const dt = lastTimeMs > 0 ? clamp((timeMs - lastTimeMs) / 1000, 0.001, 0.1) : 1 / 60;
        lastTimeMs = timeMs;

        scrollProgress = getScrollProgress();
        const target = syncScreensForProgress();

        const targetRigY = viewport.isCompact
            ? resolveCompactSlotWorldY(target.activeChapterId)
            : target.rigY;

        const lambda = reducedMotion ? 20 : 6.2;

        masterRig.position.x = dampValue(masterRig.position.x, target.rigX, lambda, dt);
        masterRig.position.y = viewport.isCompact
            ? targetRigY
            : dampValue(masterRig.position.y, targetRigY, lambda, dt);
        masterRig.position.z = dampValue(masterRig.position.z, target.rigZ, lambda, dt);
        masterRig.rotation.y = dampValue(masterRig.rotation.y, target.rigRotY + dragYawOffset, lambda, dt);
        masterRig.rotation.x = dampValue(masterRig.rotation.x, target.rigRotX, lambda, dt);
        const curScale = dampValue(masterRig.scale.x, target.rigScale, lambda, dt);
        masterRig.scale.setScalar(curScale);

        macGroup.position.x = dampValue(macGroup.position.x, target.macPos[0], lambda, dt);
        macGroup.position.y = dampValue(macGroup.position.y, target.macPos[1], lambda, dt);
        macGroup.position.z = dampValue(macGroup.position.z, target.macPos[2], lambda, dt);
        macGroup.rotation.x = dampValue(macGroup.rotation.x, target.macRot[0], lambda, dt);
        macGroup.rotation.y = dampValue(macGroup.rotation.y, target.macRot[1], lambda, dt);
        macGroup.rotation.z = dampValue(macGroup.rotation.z, target.macRot[2], lambda, dt);
        const curMacScale = dampValue(macGroup.scale.x, target.macScale, lambda, dt);
        macGroup.scale.setScalar(curMacScale);

        const idleFloat = reducedMotion ? 0 : Math.sin(timeMs * 0.0016) * 0.022;
        phoneGroup.position.x = dampValue(phoneGroup.position.x, target.phonePos[0], lambda, dt);
        phoneGroup.position.y = dampValue(phoneGroup.position.y, target.phonePos[1] + idleFloat, lambda, dt);
        phoneGroup.position.z = dampValue(phoneGroup.position.z, target.phonePos[2], lambda, dt);
        phoneGroup.rotation.x = dampValue(phoneGroup.rotation.x, target.phoneRot[0], lambda, dt);
        phoneGroup.rotation.y = dampValue(phoneGroup.rotation.y, target.phoneRot[1], lambda, dt);
        phoneGroup.rotation.z = dampValue(phoneGroup.rotation.z, target.phoneRot[2], lambda, dt);
        const curPhoneScale = dampValue(phoneGroup.scale.x, target.phoneScale, lambda, dt);
        phoneGroup.scale.setScalar(curPhoneScale);

        const pFactor = reducedMotion || viewport.isCompact ? 0 : 1;
        parallaxRig.rotation.y = dampValue(parallaxRig.rotation.y, pointer.x * 0.16 * pFactor, 4.5, dt);
        parallaxRig.rotation.x = dampValue(parallaxRig.rotation.x, -pointer.y * 0.09 * pFactor, 4.5, dt);

        camera.position.x = dampValue(camera.position.x, pointer.x * 0.22 * pFactor, 3.6, dt);
        camera.position.y = dampValue(camera.position.y, 0.14 + pointer.y * 0.12 * pFactor, 3.6, dt);
        camera.position.z = dampValue(camera.position.z, viewport.cameraZ, 5.5, dt);
        camera.lookAt(0, 0, 0);

        renderer.render(scene, camera);

        if (!firstFrameDone) {
            firstFrameDone = true;
            document.body.classList.add('webgl-ready');
            onFirstFrame?.({ isSoftwareGl });
        }
    };

    const afterDraw = (cb) => {
        if (isDisposed) return;
        const gl = renderer.getContext();
        const sync = gl?.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
        if (!sync) {
            frameId = window.setTimeout(cb, 80);
            return;
        }
        gl.flush();
        const poll = () => {
            if (isDisposed) {
                gl.deleteSync(sync);
                return;
            }
            const state = gl.getSyncParameter(sync, gl.SYNC_STATUS);
            if (state === gl.UNSIGNALED) {
                frameId = window.setTimeout(poll, 5);
            } else {
                gl.deleteSync(sync);
                frameId = window.setTimeout(cb, 80);
            }
        };
        frameId = window.setTimeout(poll, 5);
    };

    let renderPending = false;
    let loopRunning = false;

    const requestDraw = () => {
        if (isDisposed || !inView || document.hidden) return;
        if (needsContinuousDraw) return;
        if (renderPending) return;
        renderPending = true;
        frameId = requestAnimationFrame((ts) => {
            renderPending = false;
            stepScene(ts);
        });
    };

    const startLoop = () => {
        if (isDisposed || !inView || document.hidden) return;
        if (isSoftwareGl) {
            if (loopRunning) return;
            loopRunning = true;
            const swTick = () => {
                if (isDisposed || !inView || document.hidden) {
                    loopRunning = false;
                    return;
                }
                stepScene(performance.now());
                const settled =
                    Math.abs(masterRig.position.x - resolveSceneChoreography(scrollProgress, { isCompact: viewport.isCompact, reducedMotion, focusMode }).rigX) < 0.01;
                if (!settled) {
                    afterDraw(swTick);
                } else {
                    loopRunning = false;
                }
            };
            stepScene(performance.now());
            loopRunning = false;
            return;
        }

        if (needsContinuousDraw) {
            renderer.setAnimationLoop((ts) => stepScene(ts));
        } else {
            requestDraw();
        }
    };

    const stopLoop = () => {
        renderer.setAnimationLoop(null);
        cancelAnimationFrame(frameId);
        clearTimeout(frameId);
        renderPending = false;
        loopRunning = false;
    };

    const onPointerMove = (e) => {
        if (e.pointerType !== 'mouse' || reducedMotion) return;
        pointer.x = clamp((e.clientX / Math.max(1, window.innerWidth)) * 2 - 1, -1, 1);
        pointer.y = clamp(-(e.clientY / Math.max(1, window.innerHeight)) * 2 + 1, -1, 1);
        requestDraw();
    };

    const snapAllToTarget = () => {
        lastTimeMs = 0;
        const target = syncScreensForProgress();
        masterRig.position.set(
            target.rigX,
            viewport.isCompact ? resolveCompactSlotWorldY(target.activeChapterId) : target.rigY,
            target.rigZ
        );
        masterRig.rotation.set(target.rigRotX, target.rigRotY + dragYawOffset, 0);
        masterRig.scale.setScalar(target.rigScale);
        macGroup.position.set(...target.macPos);
        macGroup.rotation.set(...target.macRot);
        macGroup.scale.setScalar(target.macScale);
        phoneGroup.position.set(...target.phonePos);
        phoneGroup.rotation.set(...target.phoneRot);
        phoneGroup.scale.setScalar(target.phoneScale);
        stepScene(performance.now());
    };

    const onScroll = () => {
        scrollProgress = getScrollProgress();
        if (isSoftwareGl) {
            snapAllToTarget();
        } else {
            requestDraw();
        }
    };

    const onVisibilityChange = () => {
        if (document.hidden) stopLoop();
        else startLoop();
    };

    const onReducedMotionChange = (e) => {
        reducedMotion = Boolean(e.matches);
        needsContinuousDraw = !isSoftwareGl && !reducedMotion;
        stopLoop();
        startLoop();
    };

    const onContextLost = (e) => {
        e.preventDefault();
        stopLoop();
        document.body.classList.add('no-webgl');
    };

    const onContextRestored = () => {
        document.body.classList.remove('no-webgl');
        startLoop();
    };

    const io = new IntersectionObserver(([entry]) => {
        inView = Boolean(entry?.isIntersecting);
        if (inView) startLoop();
        else stopLoop();
    }, { threshold: 0.01 });
    io.observe(canvas);

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', () => {
        updateRendererSize();
        if (isSoftwareGl) snapAllToTarget();
    }, { passive: true });
    document.addEventListener('visibilitychange', onVisibilityChange);
    reduceMotionQuery?.addEventListener('change', onReducedMotionChange);
    canvas.addEventListener('webglcontextlost', onContextLost);
    canvas.addEventListener('webglcontextrestored', onContextRestored);

    updateRendererSize();
    loadAllScreens();
    startLoop();

    return {
        setDarkHero(dark) {
            isDarkHero = Boolean(dark);
            activePhoneKey = '';
            rimLight.intensity = isDarkHero ? 2.15 : 1.85;
            syncScreensForProgress();
            if (isSoftwareGl) snapAllToTarget();
            else requestDraw();
        },
        setFocusMode(mode) {
            focusMode = mode || 'duo';
            syncScreensForProgress();
            if (isSoftwareGl) snapAllToTarget();
            else requestDraw();
        },
        nudgeYaw(deltaRad) {
            dragYawOffset = clamp(dragYawOffset + deltaRad, -1.25, 1.25);
            if (isSoftwareGl) snapAllToTarget();
            else requestDraw();
        },
        resetYaw() {
            dragYawOffset = 0;
            if (isSoftwareGl) snapAllToTarget();
            else requestDraw();
        },
        getMetrics() {
            return {
                isSoftwareGl,
                drawCalls: renderer.info.render.calls,
                triangles: renderer.info.render.triangles,
                chapterId: lastChapterId,
                focusMode,
                isDarkHero
            };
        },
        destroy() {
            isDisposed = true;
            stopLoop();
            io.disconnect();
            window.removeEventListener('pointermove', onPointerMove);
            window.removeEventListener('scroll', onScroll);
            window.removeEventListener('resize', updateRendererSize);
            document.removeEventListener('visibilitychange', onVisibilityChange);
            reduceMotionQuery?.removeEventListener('change', onReducedMotionChange);
            canvas.removeEventListener('webglcontextlost', onContextLost);
            canvas.removeEventListener('webglcontextrestored', onContextRestored);
            for (const item of disposables) {
                item?.dispose?.();
            }
            renderer.dispose();
        }
    };
}
