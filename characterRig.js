import * as THREE from "https://unpkg.com/three@0.160.0/build/three.module.js";

function makeLabel(text) {
  const c = document.createElement("canvas");
  c.width = 256; c.height = 64;
  const g = c.getContext("2d");
  g.fillStyle = "rgba(8, 12, 18, 0.78)";
  g.fillRect(16, 12, 224, 40);
  g.fillStyle = "#e2e8f0";
  g.font = "600 24px system-ui, sans-serif";
  g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText(text, 128, 32);
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true }));
  sprite.scale.set(1.5, 0.36, 1);
  sprite.position.y = 2.28;
  return sprite;
}

export function createCharacterRig(ch, x, z, labelText) {
  const group = new THREE.Group();
  const s = ch.build;

  const skinMat = new THREE.MeshStandardMaterial({ color: ch.skin, roughness: 0.82 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: ch.shirt, roughness: 0.9 });
  const hairMat = new THREE.MeshStandardMaterial({ color: ch.hair, roughness: 0.95 });
  const pantMat = new THREE.MeshStandardMaterial({ color: ch.pants, roughness: 0.94 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0x0c0f14, roughness: 0.9 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x121010, roughness: 0.5 });

  function makeLeg(side) {
    const hip = new THREE.Group();
    hip.position.set(side * 0.145 * s, 0.82, 0);
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.095 * s, 0.08 * s, 0.40, 10), pantMat);
    thigh.position.y = -0.20;
    const knee = new THREE.Group();
    knee.position.y = -0.40;
    const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.078 * s, 0.064 * s, 0.38, 10), pantMat);
    shin.position.y = -0.19;
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.14 * s, 0.1, 0.25), shoeMat);
    shoe.position.set(0, -0.39, 0.05);
    knee.add(shin, shoe);
    hip.add(thigh, knee);
    return { hip, knee };
  }

  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);
  group.add(leftLeg.hip, rightLeg.hip);

  const pelvis = new THREE.Group();
  pelvis.position.y = 0.84;
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.26 * s, 0.20 * s, 0.64, 14), shirtMat);
  torso.scale.set(1.14, 1, 0.72);
  torso.position.y = 0.32;
  pelvis.add(torso);

  if (ch.hairStyle === "hood") {
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.19 * s, 0.055, 8, 16), shirtMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.set(0, 0.62, -0.02);
    pelvis.add(collar);
  }

  function makeArm(side) {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.34 * s, 0.58, 0);
    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.072 * s, 0.062 * s, 0.29, 10), shirtMat);
    upper.position.y = -0.145;
    const elbow = new THREE.Group();
    elbow.position.y = -0.29;
    const fore = new THREE.Mesh(new THREE.CylinderGeometry(0.060 * s, 0.050 * s, 0.27, 10), skinMat);
    fore.position.y = -0.135;
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.058 * s, 8, 8), skinMat);
    hand.position.y = -0.29;
    elbow.add(fore, hand);
    shoulder.add(upper, elbow);
    return { shoulder, elbow };
  }

  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);
  pelvis.add(leftArm.shoulder, rightArm.shoulder);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.075 * s, 0.085 * s, 0.14, 10), skinMat);
  neck.position.y = 0.66;
  pelvis.add(neck);

  const headGroup = new THREE.Group();
  headGroup.position.y = 0.89;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.19, 20, 16), skinMat);
  head.scale.set(ch.jaw, 1.12, 0.96);
  headGroup.add(head);

  const eyeGeo = new THREE.SphereGeometry(0.020, 8, 8);
  const lEye = new THREE.Mesh(eyeGeo, darkMat); lEye.position.set(-0.064 * ch.jaw, 0.015, 0.172);
  const rEye = new THREE.Mesh(eyeGeo, darkMat); rEye.position.set( 0.064 * ch.jaw, 0.015, 0.172);
  const browGeo = new THREE.BoxGeometry(0.058, 0.016, 0.022);
  const lBrow = new THREE.Mesh(browGeo, hairMat); lBrow.position.set(-0.064 * ch.jaw, 0.052, 0.176);
  const rBrow = new THREE.Mesh(browGeo, hairMat); rBrow.position.set( 0.064 * ch.jaw, 0.052, 0.176);
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.02, 0.05, 6), skinMat);
  nose.rotation.x = Math.PI * 0.45; nose.position.set(0, -0.01, 0.19);
  const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.012, 0.015), darkMat);
  mouth.position.set(0, -0.068, 0.176);
  headGroup.add(lEye, rEye, lBrow, rBrow, nose, mouth);

  if (ch.hairStyle === "curly") {
    for (let i = 0; i < 9; i++) {
      const ang = (i / 8) * Math.PI * 1.15 - Math.PI * 0.07;
      const puff = new THREE.Mesh(new THREE.SphereGeometry(0.078, 8, 8), hairMat);
      puff.position.set(Math.cos(ang) * 0.155 * ch.jaw, 0.12 + Math.sin(ang) * 0.09, 0.04 + (i % 2) * 0.05);
      headGroup.add(puff);
    }
  } else if (ch.hairStyle === "hood") {
    const hood = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 14, 0, Math.PI * 2, 0, Math.PI * 0.72), shirtMat);
    hood.scale.set(ch.jaw * 1.06, 1.12, 1.08); hood.position.set(0, 0.01, -0.02);
    headGroup.add(hood);
  } else {
    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(0.20, 16, 12, 0, Math.PI * 2, 0, ch.hairStyle === "bangs" ? Math.PI * 0.62 : Math.PI * 0.55),
      hairMat
    );
    cap.scale.set(ch.jaw * 1.02, 1.12, 1.02); cap.position.y = 0.03;
    headGroup.add(cap);
  }

  pelvis.add(headGroup);
  group.add(pelvis, makeLabel(labelText));
  group.position.set(x, 0, z);
  group.userData = { baseX: x, baseZ: z, pelvis, headGroup, leftLeg, rightLeg, leftArm, rightArm };
  return group;
}

export function animateCharacterRig(rig, t, index, animMode) {
  const u = rig.userData;
  const rate = animMode === "run" ? 13 : animMode === "walk" ? 7 : 2.6;
  const amp = animMode === "run" ? 0.9 : animMode === "walk" ? 0.52 : 0;

  if (animMode === "scared") {
    rig.position.x = u.baseX + Math.sin(t * 44 + index) * 0.05;
    u.pelvis.position.y = 0.78 + Math.sin(t * 20 + index) * 0.02;
    u.leftArm.shoulder.rotation.x = -1.25;
    u.rightArm.shoulder.rotation.x = -1.25;
    u.leftArm.elbow.rotation.x = -0.7;
    u.rightArm.elbow.rotation.x = -0.7;
    u.leftLeg.hip.rotation.x = 0.12;
    u.rightLeg.hip.rotation.x = -0.12;
    u.headGroup.rotation.y = Math.sin(t * 14 + index) * 0.25;
    return;
  }

  rig.position.x = u.baseX;
  const sw = Math.sin(t * rate + index * 0.9) * amp;
  u.pelvis.position.y = 0.84 + Math.abs(Math.cos(t * rate + index * 0.9)) * (amp * 0.08);
  u.leftLeg.hip.rotation.x = sw;
  u.rightLeg.hip.rotation.x = -sw;
  u.leftLeg.knee.rotation.x = Math.max(0, -sw * 0.65);
  u.rightLeg.knee.rotation.x = Math.max(0, sw * 0.65);
  u.leftArm.shoulder.rotation.x = -sw * 0.75;
  u.rightArm.shoulder.rotation.x = sw * 0.75;
  u.leftArm.elbow.rotation.x = -0.22;
  u.rightArm.elbow.rotation.x = -0.22;
  u.headGroup.rotation.y = Math.sin(t * 1.4 + index) * 0.08;
}
