import * as THREE from "https://unpkg.com/three@0.160.0/build/three.module.js";
import { CHARACTERS, FIREBASE_DB_URL, ROOM_CODE } from "./characters.js";

const clientId = "u_" + Math.random().toString(36).slice(2, 7);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x06090f);
scene.fog = new THREE.FogExp2(0x080c14, 0.052);

const camera = new THREE.PerspectiveCamera(70, window.innerWidth / window.innerHeight, 0.1, 140);
const renderer = new THREE.WebGLRenderer({ canvas: document.getElementById("view"), antialias: false });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));

// Gece & korku aydınlatması
scene.add(new THREE.AmbientLight(0x1e293b, 0.42));
const moonLight = new THREE.DirectionalLight(0x64748b, 0.45);
moonLight.position.set(-18, 28, -22);
scene.add(moonLight);

// Furkan'ın el feneri (1. şahıs)
const flashlight = new THREE.SpotLight(0xe2e8f0, 7.5, 34, Math.PI * 0.22, 0.55, 1.2);
flashlight.position.set(0, 0, 0);
const flashlightTarget = new THREE.Object3D();
flashlightTarget.position.set(0, -0.08, -12);
camera.add(flashlight, flashlightTarget);
flashlight.target = flashlightTarget;
scene.add(camera);

// Zemin (taşlı toprak + kıyı şeridi)
const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(160, 160),
  new THREE.MeshStandardMaterial({ color: 0x11151c, roughness: 0.96 })
);
ground.rotation.x = -Math.PI / 2;
scene.add(ground);

const shore = new THREE.Mesh(
  new THREE.PlaneGeometry(160, 26),
  new THREE.MeshStandardMaterial({ color: 0x07131f, roughness: 0.35, metalness: 0.2 })
);
shore.rotation.x = -Math.PI / 2;
shore.position.set(0, 0.02, -46);
scene.add(shore);

// Patika taşları
const pathMat = new THREE.MeshStandardMaterial({ color: 0x1e242d, roughness: 0.95 });
for (let z = 6; z >= -36; z -= 4.5) {
  const slab = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.08, 2.2), pathMat);
  slab.position.set(Math.sin(z * 0.08) * 2.2, 0.03, z);
  scene.add(slab);
}

// Ocaklar kayalıkları & eski kulübe silueti
const rockMat = new THREE.MeshStandardMaterial({ color: 0x1f252e, roughness: 0.98 });
function seededRand(seed) {
  const x = Math.sin(seed * 9301 + 49297) * 233280;
  return x - Math.floor(x);
}

for (let i = 0; i < 42; i++) {
  const r1 = seededRand(i + 1);
  const r2 = seededRand(i + 101);
  const r3 = seededRand(i + 211);
  const angle = (i / 42) * Math.PI * 2;
  const dist = 13 + r1 * 28;
  const rx = Math.cos(angle) * dist;
  const rz = Math.sin(angle) * dist - 8;
  if (Math.hypot(rx, rz) < 6.5) continue;

  const rock = new THREE.Mesh(
    new THREE.DodecahedronGeometry(1.6 + r2 * 3.8, 0),
    rockMat
  );
  rock.scale.set(1.1 + r3 * 0.7, 0.7 + r2 * 1.4, 1.0 + r1 * 0.6);
  rock.position.set(rx, rock.scale.y * 0.8, rz);
  rock.rotation.set(r1 * 0.5, r2 * Math.PI, r3 * 0.4);
  scene.add(rock);
}

// Eski kulübe / garaj
const shack = new THREE.Group();
const shackBody = new THREE.Mesh(
  new THREE.BoxGeometry(7.2, 3.6, 5.4),
  new THREE.MeshStandardMaterial({ color: 0x1a1c22, roughness: 0.95 })
);
shackBody.position.set(0, 1.8, 0);
const roof = new THREE.Mesh(
  new THREE.ConeGeometry(5.6, 2.2, 4),
  new THREE.MeshStandardMaterial({ color: 0x111318, roughness: 0.95 })
);
roof.rotation.y = Math.PI / 4;
roof.position.set(0, 4.6, 0);
shack.add(shackBody, roof);
shack.position.set(-12, 0, -18);
scene.add(shack);

// Görev noktaları (4 adım)
const QUESTS = [
  { id: "key",       label: "Eski Anahtarı Al",        x: -10.5, z: -15.2, color: 0xf59e0b, done: false },
  { id: "generator", label: "Jeneratörü Çalıştır",     x:  10.0, z: -14.5, color: 0x38bdf8, done: false },
  { id: "note",      label: "Ocaklar Notunu Oku",      x:   0.0, z: -23.0, color: 0xf87171, done: false },
  { id: "exit",      label: "Kıyı Çıkışına Ulaş",      x:   0.0, z: -35.5, color: 0x22c55e, done: false },
];

const questMeshes = QUESTS.map((q) => {
  const mesh = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.55, 0),
    new THREE.MeshStandardMaterial({ color: q.color, emissive: q.color, emissiveIntensity: 0.85 })
  );
  mesh.position.set(q.x, 1.15, q.z);
  scene.add(mesh);
  return mesh;
});

function makeLabel(text) {
  const c = document.createElement("canvas");
  c.width = 256; c.height = 64;
  const g = c.getContext("2d");
  g.fillStyle = "rgba(8, 12, 18, 0.78)";
  g.fillRect(16, 12, 224, 40);
  g.fillStyle = "#e2e8f0";
  g.font = "600 24px system-ui, sans-serif";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(text, 128, 32);
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true }));
  sprite.scale.set(1.5, 0.36, 1);
  sprite.position.y = 2.22;
  return sprite;
}

function createBotCharacter(ch, x, z, labelText) {
  const group = new THREE.Group();
  const s = ch.build;
  const skinMat = new THREE.MeshStandardMaterial({ color: ch.skin, roughness: 0.85 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: ch.shirt, roughness: 0.92 });
  const hairMat = new THREE.MeshStandardMaterial({ color: ch.hair, roughness: 0.95 });
  const pantMat = new THREE.MeshStandardMaterial({ color: ch.pants, roughness: 0.94 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x141212, roughness: 0.6 });

  const legGeo = new THREE.CylinderGeometry(0.085 * s, 0.07 * s, 0.72, 10);
  const leftLegGroup = new THREE.Group(); leftLegGroup.position.set(-0.14 * s, 0.78, 0);
  const lLeg = new THREE.Mesh(legGeo, pantMat); lLeg.position.y = -0.36; leftLegGroup.add(lLeg);

  const rightLegGroup = new THREE.Group(); rightLegGroup.position.set(0.14 * s, 0.78, 0);
  const rLeg = new THREE.Mesh(legGeo, pantMat); rLeg.position.y = -0.36; rightLegGroup.add(rLeg);
  group.add(leftLegGroup, rightLegGroup);

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.25 * s, 0.19 * s, 0.66, 12), shirtMat);
  torso.scale.set(1.12, 1, 0.68); torso.position.y = 1.12;
  group.add(torso);

  const armGeo = new THREE.CylinderGeometry(0.065 * s, 0.055 * s, 0.56, 10);
  const leftArmGroup = new THREE.Group(); leftArmGroup.position.set(-0.33 * s, 1.38, 0);
  const lArm = new THREE.Mesh(armGeo, shirtMat); lArm.position.y = -0.28; leftArmGroup.add(lArm);

  const rightArmGroup = new THREE.Group(); rightArmGroup.position.set(0.33 * s, 1.38, 0);
  const rArm = new THREE.Mesh(armGeo, shirtMat); rArm.position.y = -0.28; rightArmGroup.add(rArm);
  group.add(leftArmGroup, rightArmGroup);

  const headGroup = new THREE.Group(); headGroup.position.y = 1.71;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.185, 18, 16), skinMat);
  head.scale.set(ch.jaw, 1.12, 0.96);
  headGroup.add(head);

  const eyeGeo = new THREE.SphereGeometry(0.021, 8, 8);
  const lEye = new THREE.Mesh(eyeGeo, darkMat); lEye.position.set(-0.062 * ch.jaw, 0.015, 0.168);
  const rEye = new THREE.Mesh(eyeGeo, darkMat); rEye.position.set( 0.062 * ch.jaw, 0.015, 0.168);
  headGroup.add(lEye, rEye);

  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.195, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.56), hairMat);
  cap.scale.set(ch.jaw, 1.12, 1.02); cap.position.y = 0.03;
  headGroup.add(cap);

  group.add(headGroup, makeLabel(labelText));
  group.position.set(x, 0, z);
  group.userData = { baseX: x, baseZ: z, leftLegGroup, rightLegGroup, leftArmGroup, rightArmGroup, torso };
  return group;
}

const botGroup = new THREE.Group();
scene.add(botGroup);

let botMeshes = [];
let myCharId = "furkan";
let animMode = "idle";
let botsEnabled = true;
let flashlightOn = true;

const selectEl = document.getElementById("myCharSelect");
const questHud = document.getElementById("questHud");
const promptHud = document.getElementById("promptHud");

CHARACTERS.forEach(c => {
  const opt = document.createElement("option");
  opt.value = c.id;
  opt.textContent = `${c.name} (1. Şahıs)`;
  selectEl.appendChild(opt);
});
selectEl.value = myCharId;

function rebuildBots() {
  while (botGroup.children.length) botGroup.remove(botGroup.children[0]);
  const others = CHARACTERS.filter(c => c.id !== myCharId).slice(0, 5);
  const pos = [[-4.4, -6.2], [-2.2, -6.6], [0, -7.0], [2.2, -6.6], [4.4, -6.2]];
  botMeshes = others.map((ch, i) => {
    const m = createBotCharacter(ch, pos[i][0], pos[i][1], `${ch.name} (Bot)`);
    botGroup.add(m);
    return m;
  });
}
rebuildBots();

function renderQuests() {
  const doneCount = QUESTS.filter(q => q.done).length;
  const active = QUESTS.find(q => !q.done);
  questHud.innerHTML = `<b>Görevler (${doneCount}/${QUESTS.length}):</b> ` +
    (active ? `${active.label} — [E] ile etkileş` : `<span style="color:#4ade80">Kıyı çıkışına ulaştınız, kaçış tamam!</span>`);
}
renderQuests();

selectEl.onchange = () => { myCharId = selectEl.value; rebuildBots(); pushPos(); };

const player = { x: 0, y: 1.65, z: 2.5, yaw: 0, pitch: 0 };
const keys = {};
let joy = { x: 0, y: 0 };

function tryInteract() {
  const active = QUESTS.find(q => !q.done);
  if (!active) return;
  const dist = Math.hypot(player.x - active.x, player.z - active.z);
  if (dist < 4.5) {
    active.done = true;
    const idx = QUESTS.indexOf(active);
    questMeshes[idx].visible = false;
    renderQuests();
    pushPos();
  }
}

window.addEventListener("keydown", e => {
  const k = e.key.toLowerCase();
  keys[k] = true;
  if (k === "e") tryInteract();
  if (k === "f") {
    flashlightOn = !flashlightOn;
    flashlight.intensity = flashlightOn ? 7.5 : 0;
  }
});
window.addEventListener("keyup", e => keys[e.key.toLowerCase()] = false);

let looking = false, lastX = 0, lastY = 0;
const viewEl = document.getElementById("view");
viewEl.addEventListener("pointerdown", e => { looking = true; lastX = e.clientX; lastY = e.clientY; });
window.addEventListener("pointerup", () => { looking = false; });
window.addEventListener("pointermove", e => {
  if (!looking) return;
  player.yaw -= (e.clientX - lastX) * 0.0045;
  player.pitch = Math.max(-1.1, Math.min(1.1, player.pitch - (e.clientY - lastY) * 0.0045));
  lastX = e.clientX; lastY = e.clientY;
});

const pad = document.getElementById("pad");
const stick = document.getElementById("stick");
function setStick(cx, cy) {
  const r = pad.getBoundingClientRect();
  const dx = cx - (r.left + r.width / 2), dy = cy - (r.top + r.height / 2);
  const max = 34, dist = Math.hypot(dx, dy) || 1, cl = Math.min(max, dist);
  const nx = (dx / dist) * cl, ny = (dy / dist) * cl;
  stick.style.transform = `translate(${nx}px, ${ny}px)`;
  joy = { x: nx / max, y: ny / max };
}
pad.addEventListener("pointerdown", e => { e.stopPropagation(); pad.setPointerCapture(e.pointerId); setStick(e.clientX, e.clientY); });
pad.addEventListener("pointermove", e => { if (e.buttons || e.pointerType === "touch") setStick(e.clientX, e.clientY); });
pad.addEventListener("pointerup", () => { stick.style.transform = "translate(0,0)"; joy = { x: 0, y: 0 }; });

const botToggle = document.getElementById("botToggle");
botToggle.onclick = () => {
  botsEnabled = !botsEnabled;
  botGroup.visible = botsEnabled;
  botToggle.textContent = botsEnabled ? "Botlar: Açık (5)" : "Botlar: Kapalı";
  botToggle.classList.toggle("ok", botsEnabled);
};

document.querySelectorAll("#animBar button[data-anim]").forEach(btn => {
  btn.onclick = () => {
    animMode = btn.dataset.anim;
    document.querySelectorAll("#animBar button[data-anim]").forEach(b => b.classList.toggle("active", b === btn));
  };
});

document.getElementById("interactBtn")?.addEventListener("click", tryInteract);
document.getElementById("torchBtn")?.addEventListener("click", () => {
  flashlightOn = !flashlightOn;
  flashlight.intensity = flashlightOn ? 7.5 : 0;
});
document.getElementById("resetBtn").onclick = () => { player.x = 0; player.z = 2.5; player.yaw = 0; player.pitch = 0; };

const syncText = document.getElementById("syncText");
async function pushPos() {
  try {
    await fetch(`${FIREBASE_DB_URL}/rooms/${ROOM_CODE}/players/${clientId}.json`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        char: myCharId,
        x: player.x,
        z: player.z,
        yaw: player.yaw,
        anim: animMode,
        questsDone: QUESTS.filter(q => q.done).length,
        ts: Date.now()
      })
    });
    syncText.textContent = `Senkron: Online (${ROOM_CODE})`;
  } catch (_) { syncText.textContent = "Senkron: Yerel mod"; }
}
setInterval(pushPos, 1500);
pushPos();

window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

let last = performance.now();
function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, (now - last) / 1000);
  const t = now / 1000;
  last = now;

  let moveF = -joy.y, moveR = joy.x;
  if (keys["w"] || keys["arrowup"]) moveF += 1;
  if (keys["s"] || keys["arrowdown"]) moveF -= 1;
  if (keys["d"] || keys["arrowright"]) moveR += 1;
  if (keys["a"] || keys["arrowleft"]) moveR -= 1;

  const isRunning = Boolean(keys["shift"]) || animMode === "run";
  const speed = isRunning ? 6.4 : 3.5;
  const sin = Math.sin(player.yaw), cos = Math.cos(player.yaw);
  if (Math.hypot(moveF, moveR) > 0.05) {
    player.x = Math.max(-34, Math.min(34, player.x + (-sin * moveF + cos * moveR) * speed * dt));
    player.z = Math.max(-42, Math.min(26, player.z + (-cos * moveF - sin * moveR) * speed * dt));
  }

  camera.position.set(player.x, player.y + Math.sin(t * (isRunning ? 14 : 7)) * 0.03, player.z);
  camera.rotation.order = "YXZ";
  camera.rotation.y = player.yaw;
  camera.rotation.x = player.pitch;

  // Görev kristallerini döndür & yakınlık uyarısı göster
  const active = QUESTS.find(q => !q.done);
  let nearText = "";
  QUESTS.forEach((q, idx) => {
    const m = questMeshes[idx];
    if (!m.visible) return;
    m.rotation.y = t * 1.4 + idx;
    m.position.y = 1.15 + Math.sin(t * 2.5 + idx) * 0.14;
    if (active && active.id === q.id && Math.hypot(player.x - q.x, player.z - q.z) < 4.5) {
      nearText = `[E] ${q.label}`;
    }
  });
  promptHud.textContent = nearText;
  promptHud.style.opacity = nearText ? "1" : "0";

  // 5 botun animasyonları
  botMeshes.forEach((m, i) => {
    const u = m.userData;
    const rate = animMode === "run" ? 12 : animMode === "walk" ? 6.5 : 2.5;
    const amp = animMode === "run" ? 0.85 : animMode === "walk" ? 0.5 : 0;
    if (animMode === "scared") {
      m.position.x = u.baseX + Math.sin(t * 42 + i) * 0.05;
      u.leftArmGroup.rotation.x = -1.1; u.rightArmGroup.rotation.x = -1.1;
      u.leftLegGroup.rotation.x = 0; u.rightLegGroup.rotation.x = 0;
    } else {
      m.position.x = u.baseX;
      const sw = Math.sin(t * rate + i * 0.9) * amp;
      u.leftLegGroup.rotation.x = sw; u.rightLegGroup.rotation.x = -sw;
      u.leftArmGroup.rotation.x = -sw * 0.8; u.rightArmGroup.rotation.x = sw * 0.8;
      u.torso.position.y = 1.12 + Math.sin(t * 2.8 + i) * 0.015;
    }
  });

  renderer.render(scene, camera);
}
requestAnimationFrame(animate);
