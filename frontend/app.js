import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

const EVENT_WORLDS = [
  {
    id: "gala",
    code: "WORLD 05 - THE EXCLUSIVE",
    name: "Galas",
    apiType: "Corporate Gala",
    locationCaption: "HAIFA . ARCHITECTURAL BLACK-TIE GALA",
    poetic: "Candlelit drama, sculpted shadow, unhurried hospitality.",
    note: "Molten gold lighting, formal culinary pacing, and architectural banquet staging.",
    img: "https://images.unsplash.com/photo-1519167758481-83f550bb49b3?auto=format&fit=crop&w=1400&q=85",
    defaults: { city: "Haifa", guests: 1000, season: "Summer", catering: "Plated Fine Dining", industry: "Healthcare", av: 3 },
  },
  {
    id: "wedding",
    code: "WORLD 01 - THE ROMANCE",
    name: "Weddings",
    apiType: "Wedding Reception",
    locationCaption: "HAIFA . BOTANICAL DAYLIGHT & CANDLELIGHT",
    poetic: "Soft daylight, floral architecture, and intimate gathering.",
    note: "Warm alabaster tones, rosewood accents, and unhurried multi-course dining.",
    img: "https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=1400&q=85",
    defaults: { city: "Haifa", guests: 180, season: "Spring", catering: "Plated Fine Dining", industry: "Entertainment", av: 3 },
  },
  {
    id: "corporate",
    code: "WORLD 02 - THE IMPACT",
    name: "Summits",
    apiType: "Tech Summit",
    locationCaption: "RAMAT GAN . KEYNOTE AUDITORIUM",
    poetic: "Measured pacing, stage clarity, and purposeful dialogue.",
    note: "Slate-indigo precision, high-definition projection, and crisp executive flow.",
    img: "https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=1400&q=85",
    defaults: { city: "Ramat Gan", guests: 300, season: "Fall", catering: "Buffet", industry: "Technology", av: 4 },
  },
  {
    id: "festival",
    code: "WORLD 03 - THE ENERGY",
    name: "Festivals",
    apiType: "Trade Show",
    locationCaption: "PETAH TIKVA . EXPANSIVE PAVILION & STAGE",
    poetic: "Spatial projection, crowd geometry, and sensory scale.",
    note: "Wide-horizon stage architecture, multi-zone culinary stations, and high-output lighting.",
    img: "https://images.unsplash.com/photo-1459749411175-04bf5292ceea?auto=format&fit=crop&w=1400&q=85",
    defaults: { city: "Petah Tikva", guests: 900, season: "Summer", catering: "Food Stations", industry: "Media", av: 5 },
  },
  {
    id: "birthday",
    code: "WORLD 04 - THE PLAYGROUND",
    name: "Celebrations",
    apiType: "Product Launch",
    locationCaption: "BEER SHEVA . EXPERIENTIAL SALON",
    poetic: "Warmth, expressive detail, and unexpected delight.",
    note: "Terracotta-coral glow, curated cocktail islands, and lively acoustic staging.",
    img: "https://images.unsplash.com/photo-1530103862676-de8c9debad1d?auto=format&fit=crop&w=1400&q=85",
    defaults: { city: "Beer Sheva", guests: 120, season: "Summer", catering: "Cocktail Reception", industry: "Retail", av: 3 },
  },
  {
    id: "networking",
    code: "WORLD 06 - THE CONNECTION",
    name: "Salons",
    apiType: "Networking Mixer",
    locationCaption: "RAMAT GAN . GALLERY CONVERSATION LOUNGE",
    poetic: "Intimate conversation islands and effortless flow.",
    note: "Deep forest-teal calm, brass accents, and acoustics tuned for dialogue.",
    img: "https://images.unsplash.com/photo-1511795409834-ef04bbd61622?auto=format&fit=crop&w=1400&q=85",
    defaults: { city: "Ramat Gan", guests: 95, season: "Spring", catering: "Cocktail Reception", industry: "Consulting", av: 2 },
  },
];

const CATEGORY_INFO = {
  Venue: { label: "Venue & Architecture", color: "#141312" },
  Catering: { label: "Catering & Hospitality", color: "#9c3d1e" },
  AV_Technology: { label: "AV & Stage Lighting", color: "#1e428a" },
  Logistics: { label: "Logistics & Operations", color: "#2c6638" },
  Security: { label: "Security & Access", color: "#5c4b7d" },
  Photography_Video: { label: "Photo & Film", color: "#9e4756" },
  Entertainment: { label: "Talent & Entertainment", color: "#b58438" },
};

const LIGHT_MOODS = ["season", "warm_gold", "daylight", "evening"];
const MAX_THREE_TABLES = 160;
const DEFAULT_CAM_POS = { x: 0, y: 20, z: 33 };
const DEFAULT_CAM_TARGET = { x: 0, y: 0, z: -2 };

const state = {
  chapter: "universe",
  worldId: "gala",
  city: "Haifa",
  guests: 1000,
  season: "Summer",
  catering: "Plated Fine Dining",
  industry: "Healthcare",
  av: 3,
  useCap: false,
  capUsd: 65000,
  lastPrompt: "",
  planData: null,
  visionData: null,
  chosenVendorIdx: {},
  inquiries: [],
  plannerRequests: [],
  camTopView: false,
  lightMoodIdx: 0,
  openIntelTab: null,
  mouseX: 0.5,
  mouseY: 0.5,
  stageX: 0.5,
  stageY: 0.5,
};

let imagineDebounce = null;
let threeCtx = null;

function activeWorld() {
  return EVENT_WORLDS.find((w) => w.id === state.worldId) || EVENT_WORLDS[0];
}

function fmtUsd(val) {
  return "$" + Math.round(val || 0).toLocaleString("en-US");
}

function fmtSignedUsd(delta) {
  const n = Math.round(delta || 0);
  if (n < 0) return `-$${Math.abs(n).toLocaleString("en-US")}`;
  if (n > 0) return `+$${n.toLocaleString("en-US")}`;
  return "$0";
}

function goToChapter(name) {
  state.chapter = name;
  document.querySelectorAll(".chapter").forEach((el) => el.classList.remove("active"));
  const target = document.getElementById(`chapter-${name}`);
  if (target) target.classList.add("active");

  document.querySelectorAll(".chap-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.chapter === name);
  });
  if (name === "vision") {
    requestAnimationFrame(() => {
      if (threeCtx) {
        resizeThree();
        applyCameraMode();
      }
      renderSpatialWireframeBlueprint();
    });
  }
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function resolveLightingConfig() {
  const mode = LIGHT_MOODS[state.lightMoodIdx] || "season";
  if (mode === "warm_gold") {
    return { label: "Mood: Warm Gold", hex: 0xe6a84c, beamHex: 0xffd280, bg: 0x1a130c, ambient: 0.7 };
  }
  if (mode === "daylight") {
    return { label: "Mood: Daylight", hex: 0xc8dff5, beamHex: 0xe3f1ff, bg: 0x18222e, ambient: 0.95 };
  }
  if (mode === "evening") {
    return { label: "Mood: Evening", hex: 0x6b8cff, beamHex: 0x9bb3ff, bg: 0x0f1322, ambient: 0.58 };
  }
  if (state.season === "Summer") {
    return { label: "Mood: Summer", hex: 0xe6a85c, beamHex: 0xffd596, bg: 0x161b24, ambient: 0.82 };
  }
  if (state.season === "Spring") {
    return { label: "Mood: Spring", hex: 0xc7dfa8, beamHex: 0xe4f5cf, bg: 0x161d18, ambient: 0.85 };
  }
  if (state.season === "Fall") {
    return { label: "Mood: Fall", hex: 0xd47b38, beamHex: 0xf7a768, bg: 0x1b1410, ambient: 0.68 };
  }
  return { label: "Mood: Winter", hex: 0xc58d3b, beamHex: 0xf0be6e, bg: 0x141210, ambient: 0.6 };
}

function resizeThree() {
  if (!threeCtx) return;
  const host = document.getElementById("threeCanvasHost");
  if (!host || host.clientWidth === 0 || host.clientHeight === 0) return;
  threeCtx.camera.aspect = host.clientWidth / host.clientHeight;
  threeCtx.camera.updateProjectionMatrix();
  threeCtx.renderer.setSize(host.clientWidth, host.clientHeight);
}

function applyCameraMode() {
  if (!threeCtx) return;
  const btn = document.getElementById("camModeBtn");
  threeCtx.controls.enableDamping = false;
  if (state.camTopView) {
    threeCtx.camera.position.set(0, 44, 0.01);
    if (btn) {
      btn.textContent = "Top View";
      btn.classList.add("active");
    }
  } else {
    threeCtx.camera.position.set(DEFAULT_CAM_POS.x, DEFAULT_CAM_POS.y, DEFAULT_CAM_POS.z);
    if (btn) {
      btn.textContent = "3D Perspective";
      btn.classList.remove("active");
    }
  }
  threeCtx.controls.target.set(DEFAULT_CAM_TARGET.x, DEFAULT_CAM_TARGET.y, DEFAULT_CAM_TARGET.z);
  threeCtx.controls.update();
  threeCtx.controls.enableDamping = true;
}

function applyLightingMoodOnly() {
  if (!threeCtx) return;
  const layout = (state.visionData && state.visionData.spatial_layout) || null;
  const avTier = layout?.stage?.av_tier ?? state.av;
  const lightCfg = resolveLightingConfig();

  threeCtx.scene.background = new THREE.Color(lightCfg.bg);
  threeCtx.keyLight.color.setHex(lightCfg.hex);
  threeCtx.keyLight.intensity = 1.15 + avTier * 0.25;
  threeCtx.ambientLight.color.setHex(lightCfg.hex);
  threeCtx.ambientLight.intensity = lightCfg.ambient;

  if (threeCtx.stageMesh && threeCtx.stageMesh.material) {
    threeCtx.stageMesh.material.color.setHex(lightCfg.hex);
  }
  if (threeCtx.beamMaterial) {
    threeCtx.beamMaterial.color.setHex(lightCfg.beamHex);
  }

  const moodBtn = document.getElementById("lightMoodBtn");
  if (moodBtn) moodBtn.textContent = lightCfg.label;
  const atmoCap = document.getElementById("atmoLightingCaption");
  if (atmoCap) {
    atmoCap.textContent = `LIGHTING MOOD (${lightCfg.label.replace("Mood: ", "").toUpperCase()}) · STAGE TIER ${avTier}`;
  }
}

function renderSpatialWireframeBlueprint() {
  const canvas = document.getElementById("spatialWireframeCanvas");
  const grid = document.getElementById("wireframeMetricsGrid");
  const badge = document.getElementById("wireframeTotalAreaBadge");
  const layout = (state.visionData && state.visionData.spatial_layout) || null;
  if (!canvas || !grid || !layout) return;

  const z = layout.zones_sqm || {};
  const stage = layout.stage || {};
  if (badge) badge.textContent = `~${z.estimated_total_hall} m² hall`;

  grid.innerHTML = `
    <div class="wf-stat"><span>TABLES &amp; SEATING</span><strong>${layout.table_count} tables · ${layout.seats_per_table}/table</strong></div>
    <div class="wf-stat"><span>SEATING CAPACITY</span><strong>${layout.guest_capacity.toLocaleString()} guests (${z.seating} m²)</strong></div>
    <div class="wf-stat"><span>STAGE RIG (TIER ${stage.av_tier})</span><strong>${stage.width_m}m × ${stage.depth_m}m (${stage.area_sqm} m²)</strong></div>
    <div class="wf-stat"><span>DANCE &amp; CIRCULATION</span><strong>${z.dance_floor} m² + ${z.catering_and_circulation} m²</strong></div>
  `;

  const ctx = canvas.getContext("2d");
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  // Subtle CAD grid
  ctx.strokeStyle = "rgba(103, 183, 255, 0.12)";
  ctx.lineWidth = 1;
  for (let gx = 20; gx < w; gx += 26) {
    ctx.beginPath();
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, h);
    ctx.stroke();
  }
  for (let gy = 20; gy < h; gy += 26) {
    ctx.beginPath();
    ctx.moveTo(0, gy);
    ctx.lineTo(w, gy);
    ctx.stroke();
  }

  // Isometric architectural volume box
  const cx = w * 0.5;
  const topY = 36;
  const hallW = 195;
  const hallD = 88;
  const wallH = 44;

  const p0 = [cx, topY + wallH];
  const p1 = [cx + hallW, topY + hallD * 0.5 + wallH];
  const p2 = [cx, topY + hallD + wallH];
  const p3 = [cx - hallW, topY + hallD * 0.5 + wallH];

  const t0 = [p0[0], p0[1] - wallH];
  const t1 = [p1[0], p1[1] - wallH];
  const t2 = [p2[0], p2[1] - wallH];
  const t3 = [p3[0], p3[1] - wallH];

  // Floor polygon
  ctx.fillStyle = "rgba(38, 114, 196, 0.14)";
  ctx.strokeStyle = "#67b7ff";
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(...p0);
  ctx.lineTo(...p1);
  ctx.lineTo(...p2);
  ctx.lineTo(...p3);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Upper wireframe ceiling & vertical pillars
  ctx.strokeStyle = "rgba(143, 208, 255, 0.58)";
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(...t0);
  ctx.lineTo(...t1);
  ctx.lineTo(...t2);
  ctx.lineTo(...t3);
  ctx.closePath();
  ctx.stroke();

  [[p0, t0], [p1, t1], [p2, t2], [p3, t3]].forEach(([b, t]) => {
    ctx.beginPath();
    ctx.moveTo(...b);
    ctx.lineTo(...t);
    ctx.stroke();
  });

  // Stage wireframe zone near back apex (p0)
  ctx.fillStyle = "rgba(230, 168, 92, 0.25)";
  ctx.strokeStyle = "#f2be6d";
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(cx, p0[1] + 8);
  ctx.lineTo(cx + 52, p0[1] + 24);
  ctx.lineTo(cx, p0[1] + 40);
  ctx.lineTo(cx - 52, p0[1] + 24);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Seating nodes proportional to table_count
  const nodeCount = Math.min(36, Math.max(6, Math.round(layout.table_count / 3)));
  ctx.strokeStyle = "#9ad8ff";
  ctx.lineWidth = 1.1;
  for (let i = 0; i < nodeCount; i++) {
    const row = Math.floor(i / 6);
    const col = i % 6;
    const u = (col - 2.5) * 24;
    const v = 54 + row * 12;
    ctx.beginPath();
    ctx.ellipse(cx + u, p0[1] + v, 6, 3.2, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Dimension callout labels
  ctx.fillStyle = "#b7e1ff";
  ctx.font = "11px 'JetBrains Mono', monospace";
  ctx.fillText(`STAGE ${stage.width_m}m x ${stage.depth_m}m`, 16, 22);
  ctx.fillText(`${layout.table_count} TABLES (${layout.layout_mode})`, w - 210, 22);
  ctx.fillStyle = "rgba(183, 225, 255, 0.78)";
  ctx.fillText("ILLUSTRATIVE CAD VOLUME · NOT A VERIFIED VENUE BLUEPRINT", 16, h - 12);
}

function rebuildThreeScene() {
  const layout = (state.visionData && state.visionData.spatial_layout) || null;
  const metricsEl = document.getElementById("spatialMetricsReadout");
  const intelSpatialEl = document.getElementById("intelSpatialStatus");

  if (!layout) {
    if (metricsEl) metricsEl.textContent = "Syncing spatial optimizer...";
    if (intelSpatialEl) intelSpatialEl.textContent = "Syncing spatial optimizer...";
    return;
  }

  const totalTables = Number(layout.table_count);
  const seatsPer = Number(layout.seats_per_table);
  const seatingCapacity = Number(layout.guest_capacity);
  const hallSqm = layout.zones_sqm?.estimated_total_hall ?? "--";
  const stageWidthActual = Number(layout.stage?.width_m ?? 14);
  const stageDepthActual = Number(layout.stage?.depth_m ?? 8);
  const avTier = Number(layout.stage?.av_tier ?? state.av);
  const mode = layout.layout_mode || "round_tables";
  const renderedTables = Math.min(MAX_THREE_TABLES, Math.max(1, totalTables));

  const summaryText = `${totalTables} Tables (${seatsPer}/table · ${seatingCapacity.toLocaleString()} cap) · ~${hallSqm} m²`;
  if (intelSpatialEl) {
    intelSpatialEl.textContent = summaryText;
  }
  if (metricsEl) {
    metricsEl.textContent = `${totalTables} tables (${seatsPer}/table, ${seatingCapacity.toLocaleString()} cap) · 3D shows ${renderedTables}/${totalTables} · Stage ${stageWidthActual.toFixed(1)}x${stageDepthActual.toFixed(1)}m · ~${hallSqm} m²`;
  }

  renderSpatialWireframeBlueprint();

  if (!threeCtx) return;
  const { dynamicGroup } = threeCtx;
  while (dynamicGroup.children.length > 0) {
    const child = dynamicGroup.children[0];
    dynamicGroup.remove(child);
    if (child.geometry) child.geometry.dispose();
  }

  const stageW = Math.min(26, Math.max(8, stageWidthActual * 0.78));
  const stageD = Math.min(13, Math.max(4, stageDepthActual * 0.78));

  // Ballroom floor
  const floorGeo = new THREE.BoxGeometry(46, 0.4, 36);
  const floorMat = new THREE.MeshStandardMaterial({ color: 0x26211c, roughness: 0.72 });
  const floorMesh = new THREE.Mesh(floorGeo, floorMat);
  floorMesh.position.set(0, -0.2, 0);
  dynamicGroup.add(floorMesh);

  // Elevated main stage + lighting truss beams
  const stageGeo = new THREE.BoxGeometry(stageW, 1.15, stageD);
  const stageMat = new THREE.MeshStandardMaterial({ color: 0xe6a85c, roughness: 0.38, metalness: 0.25 });
  const stageMesh = new THREE.Mesh(stageGeo, stageMat);
  stageMesh.position.set(0, 0.58, -12.0);
  dynamicGroup.add(stageMesh);
  threeCtx.stageMesh = stageMesh;

  const beamMat = new THREE.MeshBasicMaterial({
    color: 0xffd596,
    transparent: true,
    opacity: 0.14 + avTier * 0.025,
    depthWrite: false,
  });
  threeCtx.beamMaterial = beamMat;
  const beamCount = Math.min(7, 2 + avTier);
  const beamGeo = new THREE.ConeGeometry(1.5, 11.5, 16, 1, true);
  for (let b = 0; b < beamCount; b++) {
    const bx = ((b + 0.5) / beamCount - 0.5) * (stageW * 0.85);
    const beam = new THREE.Mesh(beamGeo, beamMat);
    beam.position.set(bx, 6.2, -11.5);
    beam.rotation.x = 0.22;
    dynamicGroup.add(beam);
  }

  // Timber dance floor inlay when dance_floor > 0
  if ((layout.zones_sqm?.dance_floor ?? 0) > 0) {
    const dfGeo = new THREE.BoxGeometry(11.0, 0.08, 6.8);
    const dfMat = new THREE.MeshStandardMaterial({ color: 0x9c7b4f, roughness: 0.34 });
    const dfMesh = new THREE.Mesh(dfGeo, dfMat);
    dfMesh.position.set(0, 0.04, -5.4);
    dynamicGroup.add(dfMesh);
  }

  // Instanced banquet tables + surrounding chairs for fast 60 FPS rendering
  const cols = Math.max(4, Math.ceil(Math.sqrt(renderedTables * 1.45)));
  const rows = Math.ceil(renderedTables / cols);
  const spacingX = 36 / Math.max(1, cols);
  const spacingZ = 16.5 / Math.max(1, rows);

  const isRectangular = mode === "banquet_tables" || mode === "food_stations";
  const tableGeo = isRectangular
    ? new THREE.BoxGeometry(1.45, 0.62, 0.7)
    : new THREE.CylinderGeometry(0.64, 0.64, 0.62, 16);
  const tableMat = new THREE.MeshStandardMaterial({ color: 0xf2ece1, roughness: 0.45 });
  const tableInstanced = new THREE.InstancedMesh(tableGeo, tableMat, renderedTables);

  const chairsPerTable = 6;
  const chairGeo = new THREE.BoxGeometry(0.24, 0.44, 0.24);
  const chairMat = new THREE.MeshStandardMaterial({ color: 0xb89664, roughness: 0.55 });
  const chairInstanced = new THREE.InstancedMesh(chairGeo, chairMat, renderedTables * chairsPerTable);

  const dummy = new THREE.Object3D();
  let chairIdx = 0;

  for (let i = 0; i < renderedTables; i++) {
    const r = Math.floor(i / cols);
    const c = i % cols;
    const x = (c - (cols - 1) / 2) * spacingX;
    const z = -0.8 + r * spacingZ;

    dummy.position.set(x, 0.31, z);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    tableInstanced.setMatrixAt(i, dummy.matrix);

    for (let ch = 0; ch < chairsPerTable; ch++) {
      const angle = (ch / chairsPerTable) * Math.PI * 2;
      const rad = isRectangular ? 0.92 : 0.86;
      dummy.position.set(x + Math.cos(angle) * rad, 0.22, z + Math.sin(angle) * rad);
      dummy.rotation.set(0, -angle, 0);
      dummy.updateMatrix();
      chairInstanced.setMatrixAt(chairIdx++, dummy.matrix);
    }
  }

  tableInstanced.instanceMatrix.needsUpdate = true;
  chairInstanced.instanceMatrix.needsUpdate = true;
  dynamicGroup.add(tableInstanced);
  dynamicGroup.add(chairInstanced);

  threeCtx.keyLight.intensity = 1.15 + avTier * 0.25;
  applyLightingMoodOnly();
}

function initThreeCanvas() {
  const host = document.getElementById("threeCanvasHost");
  if (!host) return false;
  try {
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(host.clientWidth || 860, host.clientHeight || 500);
    host.innerHTML = "";
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, (host.clientWidth || 860) / (host.clientHeight || 500), 0.1, 160);
    camera.position.set(DEFAULT_CAM_POS.x, DEFAULT_CAM_POS.y, DEFAULT_CAM_POS.z);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.maxPolarAngle = Math.PI * 0.48;
    controls.minDistance = 10;
    controls.maxDistance = 75;
    controls.target.set(DEFAULT_CAM_TARGET.x, DEFAULT_CAM_TARGET.y, DEFAULT_CAM_TARGET.z);
    controls.update();

    const ambientLight = new THREE.AmbientLight(0xffffff, 0.7);
    scene.add(ambientLight);

    const keyLight = new THREE.DirectionalLight(0xe6a85c, 1.6);
    keyLight.position.set(12, 26, 14);
    scene.add(keyLight);

    const dynamicGroup = new THREE.Group();
    scene.add(dynamicGroup);

    threeCtx = {
      renderer,
      scene,
      camera,
      controls,
      ambientLight,
      keyLight,
      dynamicGroup,
      stageMesh: null,
      beamMaterial: null,
    };
    applyLightingMoodOnly();
    window.addEventListener("resize", resizeThree);

    function animate() {
      requestAnimationFrame(animate);
      controls.update();
      renderer.render(scene, camera);
    }
    animate();
    return true;
  } catch {
    return false;
  }
}

function startAmbientAndFallback() {
  const ambCanvas = document.getElementById("ambientLightCanvas");
  const ambCtx = ambCanvas.getContext("2d");
  const hasThree = initThreeCanvas();

  const stageCard = document.getElementById("spatialStageCard");
  const stageCanvas = document.getElementById("spatialArchitectureCanvas");
  const stageCtx = !hasThree && stageCanvas ? stageCanvas.getContext("2d") : null;

  function resizeAll() {
    ambCanvas.width = window.innerWidth;
    ambCanvas.height = window.innerHeight;
    if (stageCtx && stageCard && stageCanvas) {
      const r = stageCard.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) {
        stageCanvas.width = Math.floor(r.width);
        stageCanvas.height = Math.floor(r.height);
      }
    }
  }
  resizeAll();
  window.addEventListener("resize", resizeAll);

  window.addEventListener("mousemove", (e) => {
    state.mouseX = e.clientX / Math.max(window.innerWidth, 1);
    state.mouseY = e.clientY / Math.max(window.innerHeight, 1);
  });

  if (stageCard) {
    stageCard.addEventListener("mousemove", (e) => {
      const r = stageCard.getBoundingClientRect();
      state.stageX = Math.max(0, Math.min(1, (e.clientX - r.left) / Math.max(r.width, 1)));
      state.stageY = Math.max(0, Math.min(1, (e.clientY - r.top) / Math.max(r.height, 1)));
    });
  }

  let t = 0;
  function renderLoop() {
    t += 0.012;
    const rgb = getComputedStyle(document.documentElement).getPropertyValue("--rgb-light").trim() || "214, 152, 74";

    ambCtx.clearRect(0, 0, ambCanvas.width, ambCanvas.height);
    const gx = ambCanvas.width * (0.25 + state.mouseX * 0.5);
    const gy = ambCanvas.height * (0.2 + state.mouseY * 0.4);
    const ambGrad = ambCtx.createRadialGradient(gx, gy, 30, gx, gy, 560);
    ambGrad.addColorStop(0, `rgba(${rgb}, 0.09)`);
    ambGrad.addColorStop(1, "rgba(245, 242, 235, 0)");
    ambCtx.fillStyle = ambGrad;
    ambCtx.fillRect(0, 0, ambCanvas.width, ambCanvas.height);

    if (stageCtx && stageCanvas.width > 0 && stageCanvas.height > 0) {
      const w = stageCanvas.width;
      const h = stageCanvas.height;
      stageCtx.clearRect(0, 0, w, h);
      const cx = w * 0.5 + (state.stageX - 0.5) * 32;
      const cy = h * 0.62 + (state.stageY - 0.5) * 12;
      stageCtx.strokeStyle = `rgba(${rgb}, 0.72)`;
      stageCtx.beginPath();
      stageCtx.ellipse(cx, cy - 28, 72, 18, 0, 0, Math.PI * 2);
      stageCtx.stroke();
      const layout = state.visionData?.spatial_layout;
      const count = Math.min(18, Math.max(4, layout?.table_count || 10));
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2 + t * 0.06;
        stageCtx.beginPath();
        stageCtx.arc(cx + Math.cos(a) * 115, cy + 10 + Math.sin(a) * 32, 6, 0, Math.PI * 2);
        stageCtx.stroke();
      }
    }

    requestAnimationFrame(renderLoop);
  }
  renderLoop();
}

function renderIntelDrawer() {
  const drawer = document.getElementById("intelDrawerPanel");
  document.querySelectorAll(".intel-chip").forEach((chip) => {
    chip.classList.toggle("active", chip.dataset.intel === state.openIntelTab);
  });

  if (!state.openIntelTab || !state.planData || state.planData.status !== "completed") {
    drawer.classList.add("hidden");
    return;
  }

  drawer.classList.remove("hidden");
  const plan = state.planData;
  const layout = state.visionData?.spatial_layout;

  if (state.openIntelTab === "budget") {
    const bd = plan.effective_breakdown_usd || {};
    const items = Object.entries(bd)
      .sort((a, b) => b[1] - a[1])
      .map(([cat, val]) => `<div><strong>${(CATEGORY_INFO[cat]?.label || cat)}:</strong> ${fmtUsd(val)}</div>`)
      .join("");
    drawer.innerHTML = `
      <strong>Random Forest Budget Allocation (${fmtUsd(plan.budget_analysis.estimated_total_usd)} total · trained on dataset_a_events.csv)</strong>
      <div class="intel-drawer-grid">${items}</div>
    `;
  } else if (state.openIntelTab === "vendors") {
    const vMap = plan.recommended_vendors || {};
    const items = Object.entries(vMap)
      .map(([cat, list]) => {
        const top = list[0];
        return `<div><strong>${CATEGORY_INFO[cat]?.label || cat}:</strong> ${top ? `${top.vendor_name} (Score ${(top.score * 100).toFixed(1)}%)` : "No match"}</div>`;
      })
      .join("");
    drawer.innerHTML = `
      <strong>Vendor Ranking Formula: 70% Avg Rating + 30% SLA Compliance (filtered by city, season, guest capacity &amp; category budget)</strong>
      <div class="intel-drawer-grid">${items}</div>
    `;
  } else if (state.openIntelTab === "spatial" && layout) {
    const z = layout.zones_sqm || {};
    drawer.innerHTML = `
      <strong>Spatial Optimizer Validation (${layout.disclaimer})</strong>
      <div class="intel-drawer-grid">
        <div><strong>Tables:</strong> ${layout.table_count} (${layout.layout_mode})</div>
        <div><strong>Seating Capacity:</strong> ${layout.guest_capacity.toLocaleString()} (${layout.seats_per_table}/table)</div>
        <div><strong>Stage Footprint:</strong> ${layout.stage.width_m}m × ${layout.stage.depth_m}m (${layout.stage.area_sqm} m²)</div>
        <div><strong>Seating Zone:</strong> ${z.seating} m²</div>
        <div><strong>Dance Floor:</strong> ${z.dance_floor} m²</div>
        <div><strong>Est. Total Hall:</strong> ~${z.estimated_total_hall} m²</div>
      </div>
    `;
  }
}

function selectEventWorld(worldId, applyDefaults = false) {
  state.worldId = worldId;
  const w = activeWorld();
  document.documentElement.setAttribute("data-world", w.id);

  if (applyDefaults) {
    state.city = w.defaults.city;
    state.guests = w.defaults.guests;
    state.season = w.defaults.season;
    state.catering = w.defaults.catering;
    state.industry = w.defaults.industry;
    state.av = w.defaults.av;
  }

  document.getElementById("uniWorldKicker").textContent = w.code;
  document.getElementById("uniHeroMainImg").src = w.img;
  document.getElementById("uniPhotoMeta").textContent = w.locationCaption;
  document.getElementById("uniPoeticLine").textContent = w.poetic;
  document.getElementById("floatingWorldName").textContent = w.name;
  document.getElementById("floatingWorldNote").textContent = w.note;
  document.getElementById("teleWorldTag").textContent = w.name.toUpperCase();

  renderUniverseCards();
  renderVisionControls();
  scheduleImagineSync(0);
}

function renderUniverseCards() {
  const grid = document.getElementById("worldsEditorialGrid");
  grid.innerHTML = "";
  EVENT_WORLDS.forEach((w) => {
    const card = document.createElement("article");
    card.className = `world-card ${w.id === state.worldId ? "selected" : ""}`;
    card.innerHTML = `
      <div class="world-card-media">
        <img src="${w.img}" alt="${w.name}" loading="lazy" />
      </div>
      <div class="world-card-body">
        <div>
          <span class="world-card-code">${w.code}</span>
          <h3>${w.name}</h3>
          <p>${w.note}</p>
        </div>
        <span class="world-card-cta">Open ${w.name} in Living Canvas -&gt;</span>
      </div>
    `;
    card.addEventListener("click", () => {
      selectEventWorld(w.id, true);
      goToChapter("vision");
    });
    grid.appendChild(card);
  });
}

function renderVisionControls() {
  const wPills = document.getElementById("visionWorldPills");
  wPills.innerHTML = "";
  EVENT_WORLDS.forEach((w) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `seg-btn ${w.id === state.worldId ? "active" : ""}`;
    btn.textContent = w.name;
    btn.addEventListener("click", () => selectEventWorld(w.id, true));
    wPills.appendChild(btn);
  });

  document.querySelectorAll("#visionCityPills .seg-btn").forEach((b) => {
    b.classList.toggle("active", b.dataset.city === state.city);
  });

  document.querySelectorAll(".preset-chip").forEach((chip) => {
    chip.classList.toggle("active", Number(chip.dataset.guests) === state.guests);
  });

  document.getElementById("visionGuestRange").value = state.guests;
  document.getElementById("visionGuestReadout").textContent = `${state.guests.toLocaleString()} guests`;

  document.querySelectorAll("#visionSeasonPills .seg-btn").forEach((b) => {
    b.classList.toggle("active", b.dataset.season === state.season);
  });

  document.querySelectorAll("#visionAvPills .seg-btn").forEach((b) => {
    b.classList.toggle("active", Number(b.dataset.av) === state.av);
  });

  document.getElementById("visionCateringSelect").value = state.catering;
  document.getElementById("visionIndustrySelect").value = state.industry;

  document.getElementById("visionCapCheck").checked = state.useCap;
  const capInput = document.getElementById("visionCapInput");
  capInput.classList.toggle("hidden", !state.useCap);
  capInput.value = state.capUsd;
}

function scheduleImagineSync(delay = 140) {
  clearTimeout(imagineDebounce);
  imagineDebounce = setTimeout(() => {
    syncVisionAndPlan();
  }, delay);
}

async function syncVisionAndPlan(overrideCity = null, overrideGuests = null) {
  const w = activeWorld();
  const payload = {
    prompt: state.lastPrompt || null,
    event_type: w.apiType,
    city: overrideCity ?? state.city,
    guest_capacity: overrideGuests ?? state.guests,
    season: state.season,
    client_industry: state.industry,
    catering_style: state.catering,
    av_complexity: state.av,
    max_budget_usd: state.useCap ? Number(state.capUsd) : null,
  };

  const res = await fetch("/vision/imagine", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const body = await res.json();
  const data = body.plan;
  const vision = body.vision;

  state.planData = data;
  state.visionData = vision;
  state.chosenVendorIdx = {};

  if (data.status !== "completed") {
    handleGuardrailState(data);
    return data;
  }

  document.getElementById("guardrailInlineNotice").classList.add("hidden");
  document.getElementById("dossierGuardrailFallback").classList.add("hidden");
  document.getElementById("dossierBook").classList.remove("hidden");

  const total = data.budget_analysis.estimated_total_usd;
  const perGuest = total / data.event_summary.guest_capacity;
  document.getElementById("teleEstimateVal").textContent = fmtUsd(total);
  document.getElementById("visionLiveUsd").textContent = fmtUsd(total);
  document.getElementById("visionPerGuestUsd").textContent = `${fmtUsd(perGuest)} / guest`;

  const matchedCats = Object.values(data.recommended_vendors || {}).filter((arr) => arr.length > 0).length;
  document.getElementById("intelBudgetSummary").textContent = `Random Forest: ${fmtUsd(total)} (7 Categories)`;
  document.getElementById("intelVendorSummary").textContent = `70% Rating + 30% SLA (${matchedCats}/7 matched)`;

  renderVisionRealityBoard(vision, data);
  rebuildThreeScene();
  renderIntelDrawer();
  renderChapter03Intelligence(data);
  renderChapter04Curation(data);
  renderChapter05Dossier(data, vision);
  return data;
}

function renderVisionRealityBoard(vision, planData) {
  document.getElementById("realityPaletteTag").textContent =
    `03 . STAGE & ATMOSPHERE · ${vision.palette_notes.toUpperCase()}`;
  document.getElementById("realitySceneTitle").textContent = vision.scene_title;
  document.getElementById("directorNarrativeText").textContent = vision.director_narrative;

  const heroFrame = (vision.mood_frames && vision.mood_frames[0]) || null;
  const atmoImg = document.getElementById("atmoHeroStageImg");
  if (atmoImg && heroFrame) {
    atmoImg.src = heroFrame.url;
    atmoImg.alt = heroFrame.label;
  }

  const zonesStrip = document.getElementById("spatialZonesStrip");
  zonesStrip.innerHTML = "";
  (vision.spatial_zones || []).forEach((z) => {
    const card = document.createElement("div");
    card.className = "zone-reality-card";
    card.innerHTML = `
      <span>${z.zone}</span>
      <strong>${z.partner}</strong>
      <p>${z.reality}</p>
    `;
    zonesStrip.appendChild(card);
  });

  document.getElementById("spatialFloorTitle").textContent =
    `${planData.event_summary.catering_style} . ${planData.event_summary.guest_capacity.toLocaleString()} Guests (${planData.event_summary.city})`;
  document.getElementById("spatialKelvinBadge").textContent = vision.kelvin;
  document.getElementById("spatialZoneReadout").textContent =
    `Drag to orbit · Scroll to zoom · ${vision.light_mood}`;
}

function handleGuardrailState(data) {
  const title = data.status === "escalated"
    ? "Human Producer Escalation Required (>5,000 Guests)"
    : "Safe Abstention - Unsupported Destination City";

  document.getElementById("intelSpatialStatus").textContent = data.status.toUpperCase();

  const inline = document.getElementById("guardrailInlineNotice");
  inline.classList.remove("hidden");
  document.getElementById("gInlineTitle").textContent = title;
  document.getElementById("gInlineReason").textContent = data.reason;

  document.getElementById("dossierBook").classList.add("hidden");
  const dosGuard = document.getElementById("dossierGuardrailFallback");
  dosGuard.classList.remove("hidden");
  document.getElementById("dosGuardTag").textContent = data.status.toUpperCase();
  document.getElementById("dosGuardHeadline").textContent = title;
  document.getElementById("dosGuardBody").textContent = data.reason;
}

function renderChapter03Intelligence(data) {
  const wiList = document.getElementById("aiWhatIfList");
  wiList.innerHTML = "";
  (data.what_if_scenarios || []).forEach((sc) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "whatif-row-btn";
    btn.innerHTML = `
      <div>
        <strong>${sc.label}</strong>
        <p>${sc.rationale}</p>
      </div>
      <span class="whatif-badge">${fmtSignedUsd(sc.delta_usd)} (${sc.delta_pct > 0 ? "+" : ""}${sc.delta_pct}%)</span>
    `;
    btn.addEventListener("click", () => {
      if (sc.patch.catering_style) state.catering = sc.patch.catering_style;
      if (sc.patch.av_complexity) state.av = sc.patch.av_complexity;
      if (sc.patch.season) state.season = sc.patch.season;
      renderVisionControls();
      scheduleImagineSync(0);
    });
    wiList.appendChild(btn);
  });

  const ins = data.ai_insights || {};
  document.getElementById("aiBenchmarkLine").textContent =
    `Historical benchmark: ${ins.historical_percentile ?? 50}th percentile vs. median (${fmtUsd(ins.dataset_median_spend_usd || 0)})`;

  const dStack = document.getElementById("aiDriversStack");
  dStack.innerHTML = "";
  (ins.top_cost_drivers || []).forEach((d) => {
    const row = document.createElement("div");
    row.className = "driver-line";
    row.innerHTML = `<span>${d.driver}</span><strong>${d.share_pct}%</strong>`;
    dStack.appendChild(row);
  });

  const rStack = document.getElementById("aiRisksStack");
  rStack.innerHTML = "";
  (ins.risk_alerts || []).forEach((r) => {
    const item = document.createElement("div");
    item.className = "risk-note";
    item.innerHTML = `<strong>${r.title}</strong><span>${r.detail}</span>`;
    rStack.appendChild(item);
  });
}

function computeLineupMetrics(vendorsMap) {
  let low = 0;
  let high = 0;
  let slaSum = 0;
  let count = 0;

  Object.keys(CATEGORY_INFO).forEach((cat) => {
    const opts = vendorsMap[cat] || [];
    const idx = state.chosenVendorIdx[cat] || 0;
    if (opts.length) {
      const picked = opts[idx] || opts[0];
      low += picked.day_rate_range_usd[0];
      high += picked.day_rate_range_usd[1];
      slaSum += picked.sla_compliance_rate;
      count += 1;
    }
  });

  return { low, high, avgSla: count ? Math.round((slaSum / count) * 100) : 0, count };
}

function renderChapter04Curation(data) {
  const total = data.budget_analysis.estimated_total_usd;
  const breakdown = data.effective_breakdown_usd || {};
  const vendorsMap = data.recommended_vendors || {};

  document.getElementById("curationTotalText").textContent = fmtUsd(total);

  const capWarn = document.getElementById("curationCapWarning");
  if (data.budget_warning) {
    capWarn.textContent = data.budget_warning;
    capWarn.classList.remove("hidden");
  } else {
    capWarn.classList.add("hidden");
  }

  const svg = document.getElementById("curationDonutSvg");
  const barsGrid = document.getElementById("curationBarsGrid");
  svg.innerHTML = "";
  barsGrid.innerHTML = "";

  const sumAlloc = Object.values(breakdown).reduce((a, b) => a + b, 0) || 1;
  const radius = 82;
  const circ = 2 * Math.PI * radius;
  let offset = 0;

  Object.entries(breakdown)
    .sort((a, b) => b[1] - a[1])
    .forEach(([cat, amount]) => {
      const info = CATEGORY_INFO[cat] || { label: cat, color: "#141312" };
      const ratio = amount / sumAlloc;
      const seg = ratio * circ;

      const circle = document.createElementNS("http://www.w3.org/2000/svg", "circle");
      circle.setAttribute("cx", "110");
      circle.setAttribute("cy", "110");
      circle.setAttribute("r", String(radius));
      circle.setAttribute("fill", "none");
      circle.setAttribute("stroke", info.color);
      circle.setAttribute("stroke-width", "24");
      circle.setAttribute("stroke-dasharray", `${seg} ${circ}`);
      circle.setAttribute("stroke-dashoffset", String(-offset));
      svg.appendChild(circle);
      offset += seg;

      const row = document.createElement("div");
      row.className = "cur-bar-row";
      row.innerHTML = `
        <strong>${info.label}</strong>
        <div class="cur-track"><div class="cur-fill" style="width:${Math.max(4, ratio * 100).toFixed(1)}%; background:${info.color}"></div></div>
        <div class="cur-amt">${fmtUsd(amount)} (${Math.round(ratio * 100)}%)</div>
      `;
      barsGrid.appendChild(row);
    });

  const vGrid = document.getElementById("curationVendorsGrid");
  vGrid.innerHTML = "";

  Object.keys(CATEGORY_INFO).forEach((cat) => {
    const info = CATEGORY_INFO[cat];
    const alloc = breakdown[cat] || 0;
    const opts = vendorsMap[cat] || [];
    const pick = state.chosenVendorIdx[cat] || 0;

    const col = document.createElement("div");
    col.className = "cur-cat-column";
    const cardsHtml = opts.length
      ? opts
          .map((v, idx) => `
            <div class="cur-vendor-card ${idx === pick ? "picked" : ""}" data-cat="${cat}" data-idx="${idx}">
              <strong>${idx === 0 ? "* Recommended . " : `#${idx + 1} . `}${v.vendor_name}</strong>
              <small>${v.subcategory} . Fit ${Math.round(v.score * 100)}%</small>
              <div class="cur-vendor-stats">
                <span>${fmtUsd(v.day_rate_range_usd[0])}-${fmtUsd(v.day_rate_range_usd[1])}</span>
                <span>${v.avg_rating.toFixed(1)}* . ${Math.round(v.sla_compliance_rate * 100)}% SLA</span>
              </div>
            </div>
          `)
          .join("")
      : `<small class="mono-subtle">No regional partner matched within ${fmtUsd(alloc)}.</small>`;

    col.innerHTML = `
      <div class="cur-cat-top">
        <strong>${info.label}</strong>
        <span>${fmtUsd(alloc)}</span>
      </div>
      ${cardsHtml}
    `;
    vGrid.appendChild(col);
  });

  const metrics = computeLineupMetrics(vendorsMap);
  document.getElementById("curationSelectedQuote").textContent = metrics.count
    ? `Selected vendor quote: ${fmtUsd(metrics.low)}-${fmtUsd(metrics.high)} (${metrics.avgSla}% avg SLA)`
    : "No vendor selection";

  vGrid.querySelectorAll(".cur-vendor-card").forEach((card) => {
    card.addEventListener("click", () => {
      state.chosenVendorIdx[card.dataset.cat] = Number(card.dataset.idx);
      renderChapter04Curation(state.planData);
      renderChapter05Dossier(state.planData, state.visionData);
    });
  });
}

function renderChapter05Dossier(data, vision) {
  const w = activeWorld();
  const sum = data.event_summary;
  const total = data.budget_analysis.estimated_total_usd;
  const breakdown = data.effective_breakdown_usd || {};
  const vendorsMap = data.recommended_vendors || {};
  const ins = data.ai_insights || {};
  const metrics = computeLineupMetrics(vendorsMap);

  document.getElementById("dosApprovedStamp").classList.add("hidden");
  document.getElementById("dosCoverKicker").textContent = `${w.code} . PRODUCTION PROPOSAL`;
  document.getElementById("dosCoverTitle").textContent = vision ? vision.scene_title : `${w.name} - ${sum.city}`;
  document.getElementById("dosCoverSubtitle").textContent =
    `${sum.guest_capacity.toLocaleString()} guests . ${sum.season} . ${sum.catering_style} . Production Tier ${sum.av_complexity}`;
  document.getElementById("dosCoverNarrative").textContent = vision ? vision.director_narrative : "";
  document.getElementById("dosCoverImg").src = (vision && vision.mood_frames && vision.mood_frames[0]?.url) || w.img;

  const connectGrid = document.getElementById("dosVendorConnectGrid");
  connectGrid.innerHTML = "";
  Object.keys(CATEGORY_INFO).forEach((cat) => {
    const info = CATEGORY_INFO[cat];
    const opts = vendorsMap[cat] || [];
    const pick = state.chosenVendorIdx[cat] || 0;
    const v = opts[pick] || opts[0];
    if (!v) return;

    const existingInq = state.inquiries.find((q) => q.vendor_id === v.vendor_id);
    const card = document.createElement("div");
    card.className = "vendor-profile-card";
    const specs = Array.isArray(v.specializations) && v.specializations.length ? v.specializations.join(", ") : v.subcategory;
    card.innerHTML = `
      <div>
        <span>${info.label.toUpperCase()} · ${v.vendor_id}</span>
        <strong>${v.vendor_name}</strong>
        <div class="vendor-profile-meta">
          Subcategory: ${v.subcategory}<br />
          Capacity: ${v.capacity_range[0].toLocaleString()}-${v.capacity_range[1].toLocaleString()} · Rate: ${fmtUsd(v.day_rate_range_usd[0])}-${fmtUsd(v.day_rate_range_usd[1])}<br />
          Rating: ${v.avg_rating.toFixed(1)}/5 · SLA: ${Math.round(v.sla_compliance_rate * 100)}% · Focus: ${specs}
        </div>
        <div class="vendor-profile-note">Direct phone/email not in dataset · Availability unconfirmed</div>
      </div>
      <div>
        <button type="button" class="btn-atelier-ghost quote-req-btn" data-vid="${v.vendor_id}" data-vname="${v.vendor_name}" data-cat="${cat}">
          Request Quotation Draft
        </button>
        <div class="vendor-inquiry-status">${existingInq ? `Draft logged (${existingInq.timestamp})` : ""}</div>
      </div>
    `;
    connectGrid.appendChild(card);
  });

  connectGrid.querySelectorAll(".quote-req-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const cat = btn.dataset.cat;
      const opts = vendorsMap[cat] || [];
      const pick = state.chosenVendorIdx[cat] || 0;
      const vendor = opts[pick] || opts[0];
      if (!vendor) return;
      const ts = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
      state.inquiries.unshift({
        vendor_id: vendor.vendor_id,
        vendor_name: vendor.vendor_name,
        category: cat,
        event: `${sum.event_type} · ${sum.city} · ${sum.guest_capacity} guests`,
        timestamp: ts,
        brief: buildVendorQuotationBriefText(vendor, cat),
      });
      renderChapter05Dossier(state.planData, state.visionData);
    });
  });

  renderPlannerLog();

  if (vision) {
    document.getElementById("dosPaletteNote").textContent = `Palette: ${vision.palette_notes}`;
    const dosTrip = document.getElementById("dosSensoryTriptych");
    dosTrip.innerHTML = "";
    (vision.mood_frames || []).forEach((f) => {
      const fig = document.createElement("figure");
      fig.className = "mood-frame";
      fig.innerHTML = `
        <img src="${f.url}" alt="${f.label}" />
        <figcaption class="mood-frame-overlay">
          <span>${f.label}</span>
          <strong>${f.caption}</strong>
        </figcaption>
      `;
      dosTrip.appendChild(fig);
    });
  }

  document.getElementById("dosKpiTotal").textContent = fmtUsd(total);
  document.getElementById("dosKpiPerGuest").textContent = `${fmtUsd(total / sum.guest_capacity)} per guest`;
  document.getElementById("dosKpiVendorRange").textContent = metrics.count
    ? `${fmtUsd(metrics.low)}-${fmtUsd(metrics.high)}`
    : "$0";
  document.getElementById("dosKpiSla").textContent = `${metrics.avgSla}% average SLA compliance`;
  document.getElementById("dosKpiPercentile").textContent = `${ins.historical_percentile ?? 50}th percentile`;
  document.getElementById("dosKpiMedian").textContent = `Dataset median: ${fmtUsd(ins.dataset_median_spend_usd || 0)}`;
  document.getElementById("dosKpiLatency").textContent = `${data.latency_seconds}s`;
  document.getElementById("dosKpiTools").textContent = (data.tools_called || []).slice(0, 2).join(" + ");

  const table = document.getElementById("dosLedgerTable");
  table.innerHTML = `
    <div class="ledger-row head">
      <span>OPERATIONAL CATEGORY</span>
      <span>APPOINTED PARTNER</span>
      <span>DAY RATE RANGE</span>
      <span style="text-align:right">ALLOCATION</span>
    </div>
  `;

  Object.keys(CATEGORY_INFO).forEach((cat) => {
    const info = CATEGORY_INFO[cat];
    const alloc = breakdown[cat] || 0;
    const opts = vendorsMap[cat] || [];
    const pick = state.chosenVendorIdx[cat] || 0;
    const chosen = opts[pick] || opts[0];

    const row = document.createElement("div");
    row.className = "ledger-row";
    row.innerHTML = `
      <strong>${info.label}</strong>
      <span>${chosen ? `${chosen.vendor_name} (${chosen.avg_rating.toFixed(1)}*)` : "Pending regional sourcing"}</span>
      <span class="mono-subtle">${chosen ? `${fmtUsd(chosen.day_rate_range_usd[0])}-${fmtUsd(chosen.day_rate_range_usd[1])}` : "-"}</span>
      <span class="ledger-money">${fmtUsd(alloc)}</span>
    `;
    table.appendChild(row);
  });

  const tl = document.getElementById("dosTimelineList");
  tl.innerHTML = "";
  (data.run_of_show || []).forEach((item) => {
    const div = document.createElement("div");
    div.className = "dos-note-item";
    div.innerHTML = `<span>${item.time} . ${item.owner}</span><strong>${item.phase}</strong><p>${item.notes}</p>`;
    tl.appendChild(div);
  });

  const rfpList = document.getElementById("dosRfpList");
  rfpList.innerHTML = "";
  (data.vendor_rfp_drafts || []).forEach((rfp) => {
    const label = (CATEGORY_INFO[rfp.category] || { label: rfp.category }).label;
    const div = document.createElement("div");
    div.className = "dos-note-item";
    div.innerHTML = `<span>${label.toUpperCase()} . ${fmtUsd(rfp.allocated_budget_usd)}</span><strong>${rfp.target_vendor_name}</strong><p>${rfp.brief_summary}</p>`;
    rfpList.appendChild(div);
  });
}

/* Step 7: Structured Human Planner Handoff Packet & Copyable Vendor Quotation Briefs */
function buildProducerHandoffText(note) {
  const plan = state.planData;
  const layout = state.visionData?.spatial_layout;
  if (!plan) return "No active event state.";

  const sum = plan.event_summary || {};
  const lines = [
    "=== AURA HUMAN PRODUCER HANDOFF BRIEF ===",
    `Status: ${plan.status.toUpperCase()} (Illustrative simulation — no live venue/vendor booking holds)`,
    `Event: ${sum.event_type} | City: ${sum.city} | Season: ${sum.season} | Industry: ${sum.client_industry}`,
    `Scale: ${(sum.guest_capacity || 0).toLocaleString()} guests | Catering: ${sum.catering_style} | Stage/AV Tier: ${sum.av_complexity}`,
  ];

  if (layout && layout.zones_sqm) {
    lines.push(
      `Spatial Layout: ${layout.table_count} tables (${layout.seats_per_table}/table = ${layout.guest_capacity} cap) | Stage ${layout.stage.width_m}m x ${layout.stage.depth_m}m | Est. Hall ~${layout.zones_sqm.estimated_total_hall} m²`
    );
  }

  if (plan.status === "completed" && plan.budget_analysis) {
    lines.push(`ML Budget Estimate: ${fmtUsd(plan.budget_analysis.estimated_total_usd)} across 7 operational categories`);
    if (plan.budget_warning) lines.push(`Budget Flag: ${plan.budget_warning}`);
    const vendorsMap = plan.recommended_vendors || {};
    lines.push("Shortlisted Vendors (Dataset Records):");
    Object.keys(CATEGORY_INFO).forEach((cat) => {
      const opts = vendorsMap[cat] || [];
      const v = opts[state.chosenVendorIdx[cat] || 0] || opts[0];
      if (v) {
        lines.push(
          ` - [${CATEGORY_INFO[cat].label}] ${v.vendor_name} (${v.vendor_id}) | Rate ${fmtUsd(v.day_rate_range_usd[0])}-${fmtUsd(v.day_rate_range_usd[1])} | Rating ${v.avg_rating.toFixed(1)}/5 | SLA ${Math.round(v.sla_compliance_rate * 100)}%`
        );
      }
    });
  } else if (plan.reason) {
    lines.push(`Guardrail Reason: ${plan.reason}`);
  }

  lines.push(`Producer Note: ${note || "Review layout trade-offs, capacity rules, and direct supplier outreach."}`);
  return lines.join("\n");
}

function buildVendorQuotationBriefText(vendor, cat) {
  const plan = state.planData;
  const layout = state.visionData?.spatial_layout;
  const sum = plan?.event_summary || {};
  const alloc = plan?.effective_breakdown_usd?.[cat] || 0;
  return [
    `QUOTATION INQUIRY DRAFT — ${vendor.vendor_name} (${vendor.vendor_id})`,
    `Category: ${CATEGORY_INFO[cat]?.label || cat} (${vendor.subcategory})`,
    `Event: ${sum.event_type} in ${sum.city} (${sum.season}) · ${(sum.guest_capacity || 0).toLocaleString()} guests`,
    `Hospitality & Rig: ${sum.catering_style} · Production Tier ${sum.av_complexity}`,
    layout ? `Computed Spatial Context: ${layout.table_count} tables · ~${layout.zones_sqm?.estimated_total_hall} m² illustrative hall` : "",
    `Target Category Allocation: ${fmtUsd(alloc)} (Dataset Day Rate: ${fmtUsd(vendor.day_rate_range_usd[0])}-${fmtUsd(vendor.day_rate_range_usd[1])})`,
    "Note: Generated from verified dataset attributes; direct contact details & date availability require human outreach.",
  ].filter(Boolean).join("\n");
}
function renderPlannerLog() {
  const log = document.getElementById("plannerHandoffLog");
  if (!log) return;
  const blocks = [];

  state.plannerRequests.forEach((p, idx) => {
    blocks.push(`
      <div class="inquiry-log-item" style="display:flex;flex-direction:column;gap:0.45rem;">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:0.5rem;">
          <strong>[${p.timestamp}] Human Producer Handoff Packet Ready</strong>
          <button type="button" class="btn-atelier-ghost copy-packet-btn" data-type="planner" data-idx="${idx}" style="padding:0.25rem 0.65rem;font-size:0.72rem;">Copy Handoff Brief</button>
        </div>
        <pre style="margin:0;white-space:pre-wrap;font-family:var(--font-mono);font-size:0.7rem;line-height:1.45;opacity:0.9;">${p.packet}</pre>
      </div>
    `);
  });

  state.inquiries.forEach((q, idx) => {
    blocks.push(`
      <div class="inquiry-log-item" style="display:flex;flex-direction:column;gap:0.45rem;">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:0.5rem;">
          <strong>[${q.timestamp}] Quotation Draft — ${q.vendor_name} (${q.vendor_id})</strong>
          <button type="button" class="btn-atelier-ghost copy-packet-btn" data-type="vendor" data-idx="${idx}" style="padding:0.25rem 0.65rem;font-size:0.72rem;">Copy RFP Brief</button>
        </div>
        <pre style="margin:0;white-space:pre-wrap;font-family:var(--font-mono);font-size:0.7rem;line-height:1.45;opacity:0.9;">${q.brief}</pre>
      </div>
    `);
  });

  log.innerHTML = blocks.join("");
  log.querySelectorAll(".copy-packet-btn").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const idx = Number(btn.dataset.idx);
      const txt = btn.dataset.type === "planner"
        ? state.plannerRequests[idx]?.packet
        : state.inquiries[idx]?.brief;
      if (txt && navigator.clipboard) {
        await navigator.clipboard.writeText(txt);
        btn.textContent = "Copied!";
        setTimeout(() => { btn.textContent = btn.dataset.type === "planner" ? "Copy Handoff Brief" : "Copy RFP Brief"; }, 1600);
      }
    });
  });
}

async function applyNaturalPrompt(text, jumpToVision = false) {
  if (!text.trim()) return;
  state.lastPrompt = text.trim();
  document.getElementById("visionQuickPrompt").value = state.lastPrompt;
  document.getElementById("aiBriefTextarea").value = state.lastPrompt;
  document.getElementById("briefFeedbackText").textContent = "Syncing state...";

  const res = await fetch("/copilot/parse", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ prompt: state.lastPrompt }),
  });
  const { extracted } = await res.json();
  if (extracted.world_id) selectEventWorld(extracted.world_id, false);
  if (extracted.city) state.city = extracted.city;
  if (extracted.guest_capacity) state.guests = extracted.guest_capacity;
  if (extracted.season) state.season = extracted.season;
  if (extracted.catering_style) state.catering = extracted.catering_style;
  if (extracted.av_complexity) state.av = extracted.av_complexity;
  if (extracted.max_budget_usd) {
    state.useCap = true;
    state.capUsd = extracted.max_budget_usd;
  }
  renderVisionControls();
  await syncVisionAndPlan();
  document.getElementById("briefFeedbackText").textContent =
    `Synced: ${state.city} . ${state.guests.toLocaleString()} guests . ${state.season}`;
  if (jumpToVision) goToChapter("vision");
}

document.addEventListener("DOMContentLoaded", () => {
  startAmbientAndFallback();
  selectEventWorld("gala", true);

  document.getElementById("brandHomeBtn").addEventListener("click", () => goToChapter("universe"));
  document.getElementById("beginVisionBtn").addEventListener("click", () => goToChapter("vision"));
  document.querySelectorAll(".chap-btn").forEach((btn) => {
    btn.addEventListener("click", () => goToChapter(btn.dataset.chapter));
  });
  document.querySelectorAll("[data-goto]").forEach((btn) => {
    btn.addEventListener("click", () => goToChapter(btn.dataset.goto));
  });

  document.querySelectorAll(".intel-chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      state.openIntelTab = state.openIntelTab === chip.dataset.intel ? null : chip.dataset.intel;
      renderIntelDrawer();
    });
  });

  document.querySelectorAll(".preset-chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      state.guests = Number(chip.dataset.guests);
      renderVisionControls();
      scheduleImagineSync(0);
    });
  });

  document.getElementById("camModeBtn").addEventListener("click", () => {
    state.camTopView = !state.camTopView;
    applyCameraMode();
  });

  document.getElementById("resetCamBtn").addEventListener("click", () => {
    state.camTopView = false;
    applyCameraMode();
  });

  document.getElementById("lightMoodBtn").addEventListener("click", () => {
    state.lightMoodIdx = (state.lightMoodIdx + 1) % LIGHT_MOODS.length;
    applyLightingMoodOnly();
  });

  document.getElementById("visionImagineBtn").addEventListener("click", () => {
    applyNaturalPrompt(document.getElementById("visionQuickPrompt").value, false);
  });
  document.getElementById("visionQuickPrompt").addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      applyNaturalPrompt(e.target.value, false);
    }
  });

  document.querySelectorAll("#visionCityPills .seg-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.city = btn.dataset.city;
      renderVisionControls();
      scheduleImagineSync(0);
    });
  });

  document.getElementById("visionGuestRange").addEventListener("input", (e) => {
    state.guests = Number(e.target.value);
    renderVisionControls();
    scheduleImagineSync(130);
  });

  document.querySelectorAll("#visionSeasonPills .seg-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.season = btn.dataset.season;
      renderVisionControls();
      scheduleImagineSync(0);
    });
  });

  document.querySelectorAll("#visionAvPills .seg-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.av = Number(btn.dataset.av);
      renderVisionControls();
      scheduleImagineSync(0);
    });
  });

  document.getElementById("visionCateringSelect").addEventListener("change", (e) => {
    state.catering = e.target.value;
    scheduleImagineSync(0);
  });

  document.getElementById("visionIndustrySelect").addEventListener("change", (e) => {
    state.industry = e.target.value;
    scheduleImagineSync(0);
  });

  document.getElementById("visionCapCheck").addEventListener("change", (e) => {
    state.useCap = e.target.checked;
    renderVisionControls();
    scheduleImagineSync(0);
  });

  document.getElementById("visionCapInput").addEventListener("input", (e) => {
    state.capUsd = Number(e.target.value) || 2000;
    scheduleImagineSync(180);
  });

  document.getElementById("runAiBriefBtn").addEventListener("click", () => {
    applyNaturalPrompt(document.getElementById("aiBriefTextarea").value, true);
  });

  document.querySelectorAll(".prompt-chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      applyNaturalPrompt(chip.dataset.prompt, true);
    });
  });

  document.getElementById("triggerCityGuardrail").addEventListener("click", () => {
    syncVisionAndPlan("Casablanca", null);
  });

  document.getElementById("triggerScaleGuardrail").addEventListener("click", () => {
    syncVisionAndPlan(null, 8500);
  });

  document.getElementById("clearGuardrailBtn").addEventListener("click", () => {
    syncVisionAndPlan();
  });

  document.getElementById("dosGuardResetBtn").addEventListener("click", () => {
    syncVisionAndPlan();
  });

  document.getElementById("dosEscalateHandoffBtn").addEventListener("click", () => {
    const note = "Escalated >5,000-guest or guardrail review";
    const ts = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    const packet = buildProducerHandoffText(note);
    state.plannerRequests.unshift({ timestamp: ts, note, packet });
    const statusEl = document.getElementById("dosEscalationStatus");
    statusEl.innerHTML = `<strong>Human planner handoff packet generated at ${ts} (no automated booking made):</strong><pre style="margin:0.5rem 0 0;white-space:pre-wrap;font-family:var(--font-mono);font-size:0.72rem;">${packet}</pre>`;
    statusEl.classList.remove("hidden");
  });

  document.getElementById("requestPlannerBtn").addEventListener("click", () => {
    const input = document.getElementById("plannerNoteInput");
    const note = input.value.trim();
    const ts = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    state.plannerRequests.unshift({
      timestamp: ts,
      note,
      packet: buildProducerHandoffText(note),
    });
    input.value = "";
    renderPlannerLog();
  });

  document.getElementById("dossierApproveBtn").addEventListener("click", () => {
    document.getElementById("dosApprovedStamp").classList.remove("hidden");
  });

  document.getElementById("dossierDownloadBtn").addEventListener("click", () => {
    if (!state.planData) return;
    const blob = new Blob(
      [JSON.stringify({
        house: "AURA Spatial Direction House",
        vision: state.visionData,
        chosen_vendors: state.chosenVendorIdx,
        quotation_drafts: state.inquiries,
        planner_handoffs: state.plannerRequests,
        dossier: state.planData,
      }, null, 2)],
      { type: "application/json" }
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `aura-production-dossier-${state.worldId}.json`;
    a.click();
    URL.revokeObjectURL(url);
  });
});