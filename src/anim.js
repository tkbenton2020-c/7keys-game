import * as THREE from '../vendor/three.module.js';

// Strip ONLY horizontal X/Z root-motion drift from Hips.position tracks in Walk/Run clips,
// preserving vertical Y stride bob and 100% of all leg, hip, spine, arm, and head rotations!
export function stripRootMotionXZ(clip) {
  if (!clip) return null;
  const cloned = clip.clone();
  for (const track of cloned.tracks) {
    if (/(?:^|\.|\/)?(?:mixamorig:?)?Hips\.position$/i.test(track.name)) {
      const vals = track.values;
      if (vals.length >= 3) {
        const x0 = vals[0];
        const z0 = vals[2];
        for (let i = 0; i < vals.length; i += 3) {
          vals[i] = x0;
          vals[i + 2] = z0;
        }
      }
    }
  }
  return cloned;
}

function collectBoneMap(model) {
  const bones = {};
  model.traverse((o) => {
    if (o.isBone && o.name) bones[o.name] = o;
  });
  const findBone = (suffix, ...alts) => {
    for (const s of [suffix, ...alts]) {
      if (bones['mixamorig' + s]) return bones['mixamorig' + s];
      if (bones['mixamorig:' + s]) return bones['mixamorig:' + s];
      if (bones[s]) return bones[s];
    }
    return null;
  };
  return {
    Hips: findBone('Hips', 'Pelvis', 'hips'),
    Spine: findBone('Spine'),
    Spine1: findBone('Spine1', 'Spine01'),
    Spine2: findBone('Spine2', 'Spine02'),
    Neck: findBone('Neck', 'neck'),
    Head: findBone('Head'),
    LeftShoulder: findBone('LeftShoulder'),
    LeftArm: findBone('LeftArm'),
    LeftForeArm: findBone('LeftForeArm'),
    LeftHand: findBone('LeftHand'),
    RightShoulder: findBone('RightShoulder'),
    RightArm: findBone('RightArm'),
    RightForeArm: findBone('RightForeArm'),
    RightHand: findBone('RightHand'),
    LeftUpLeg: findBone('LeftUpLeg'),
    LeftLeg: findBone('LeftLeg'),
    LeftFoot: findBone('LeftFoot'),
    RightUpLeg: findBone('RightUpLeg'),
    RightLeg: findBone('RightLeg'),
    RightFoot: findBone('RightFoot')
  };
}

// Synthesize a genuinely natural, 100% upright 5.6-second standing breathing AnimationClip
// directly from the skeleton's untouched bind/rest pose (replacing Meshy's broken 1-frame A-pose Idle).
export function makeStandIdleClip(model) {
  const boneMap = collectBoneMap(model);
  if (!boneMap.Hips) return null;

  model.updateMatrixWorld(true);
  const times = [0, 1.4, 2.8, 4.2, 5.6];
  const tracks = [];

  const worldDeltaToLocal = (bone, qWorldDelta) => {
    const qParentW = new THREE.Quaternion();
    if (bone.parent) bone.parent.getWorldQuaternion(qParentW);
    const qParentInv = qParentW.clone().invert();
    return qParentInv.multiply(qWorldDelta).multiply(qParentW).multiply(bone.quaternion.clone()).normalize();
  };

  const relaxArmQuat = (armBone, foreBone, sideSign) => {
    const pArm = new THREE.Vector3();
    const pFore = new THREE.Vector3();
    armBone.getWorldPosition(pArm);
    if (foreBone) foreBone.getWorldPosition(pFore);
    else pFore.copy(pArm).add(new THREE.Vector3(sideSign, 0, 0));
    const curDir = pFore.clone().sub(pArm).normalize();
    const outX = curDir.x >= 0 ? 1 : -1;
    const tgtDir = new THREE.Vector3(outX * 0.14, -0.988, 0.05).normalize();
    const qDown = new THREE.Quaternion().setFromUnitVectors(curDir, tgtDir);
    return worldDeltaToLocal(armBone, qDown);
  };

  const relaxForeArmQuat = (foreBone) => {
    const qBend = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -0.16);
    return worldDeltaToLocal(foreBone, qBend);
  };

  const hp = boneMap.Hips.position;
  const hVals = [];
  for (let k = 0; k < times.length; k++) hVals.push(hp.x, hp.y, hp.z);
  tracks.push(new THREE.VectorKeyframeTrack(boneMap.Hips.name + '.position', times, hVals));

  const pushQuatTrack = (bone, baseQ, eulerDeltas) => {
    if (!bone || !baseQ) return;
    const vals = [];
    const dq = new THREE.Quaternion();
    const qTmp = new THREE.Quaternion();
    for (let k = 0; k < times.length; k++) {
      if (eulerDeltas) {
        const [rx, ry, rz] = eulerDeltas[k];
        dq.setFromEuler(new THREE.Euler(rx, ry, rz, 'XYZ'));
        qTmp.copy(baseQ).multiply(dq).normalize();
      } else {
        qTmp.copy(baseQ);
      }
      vals.push(qTmp.x, qTmp.y, qTmp.z, qTmp.w);
    }
    tracks.push(new THREE.QuaternionKeyframeTrack(bone.name + '.quaternion', times, vals));
  };

  pushQuatTrack(boneMap.Hips, boneMap.Hips.quaternion, null);
  pushQuatTrack(boneMap.LeftUpLeg, boneMap.LeftUpLeg?.quaternion, null);
  pushQuatTrack(boneMap.LeftLeg, boneMap.LeftLeg?.quaternion, null);
  pushQuatTrack(boneMap.LeftFoot, boneMap.LeftFoot?.quaternion, null);
  pushQuatTrack(boneMap.RightUpLeg, boneMap.RightUpLeg?.quaternion, null);
  pushQuatTrack(boneMap.RightLeg, boneMap.RightLeg?.quaternion, null);
  pushQuatTrack(boneMap.RightFoot, boneMap.RightFoot?.quaternion, null);

  pushQuatTrack(boneMap.Spine, boneMap.Spine?.quaternion, [[0, 0, 0], [0.010, 0, 0], [0, 0, 0], [0.010, 0, 0], [0, 0, 0]]);
  pushQuatTrack(boneMap.Spine1, boneMap.Spine1?.quaternion, [[0, 0, 0], [-0.014, 0.006, 0], [0, 0, 0], [-0.014, -0.006, 0], [0, 0, 0]]);
  pushQuatTrack(boneMap.Spine2, boneMap.Spine2?.quaternion, [[0, 0, 0], [-0.010, 0, 0], [0, 0, 0], [-0.010, 0, 0], [0, 0, 0]]);
  pushQuatTrack(boneMap.Neck, boneMap.Neck?.quaternion, null);
  pushQuatTrack(boneMap.Head, boneMap.Head?.quaternion, [[0, 0, 0], [0.010, 0.055, 0], [0, 0, 0], [-0.008, -0.055, 0], [0, 0, 0]]);

  pushQuatTrack(boneMap.LeftShoulder, boneMap.LeftShoulder?.quaternion, null);
  pushQuatTrack(boneMap.RightShoulder, boneMap.RightShoulder?.quaternion, null);
  if (boneMap.LeftArm) {
    const qL = relaxArmQuat(boneMap.LeftArm, boneMap.LeftForeArm, 1);
    pushQuatTrack(boneMap.LeftArm, qL, [[0, 0, 0], [0, 0, 0.014], [0, 0, 0], [0, 0, 0.014], [0, 0, 0]]);
  }
  if (boneMap.RightArm) {
    const qR = relaxArmQuat(boneMap.RightArm, boneMap.RightForeArm, -1);
    pushQuatTrack(boneMap.RightArm, qR, [[0, 0, 0], [0, 0, -0.014], [0, 0, 0], [0, 0, -0.014], [0, 0, 0]]);
  }
  if (boneMap.LeftForeArm) {
    const qLF = relaxForeArmQuat(boneMap.LeftForeArm);
    pushQuatTrack(boneMap.LeftForeArm, qLF, null);
  }
  if (boneMap.RightForeArm) {
    const qRF = relaxForeArmQuat(boneMap.RightForeArm);
    pushQuatTrack(boneMap.RightForeArm, qRF, null);
  }
  pushQuatTrack(boneMap.LeftHand, boneMap.LeftHand?.quaternion, null);
  pushQuatTrack(boneMap.RightHand, boneMap.RightHand?.quaternion, null);

  if (!tracks.length) return null;
  return new THREE.AnimationClip('Idle_Stand', 5.6, tracks);
}

// Author 3 expressive, full-body keyframed sword combo AnimationClips directly in world-space FK
// (100% bone-roll-agnostic: looks identical and athletic on BOTH hero_male and hero_female!).
//   attack1: Hit 1 — Right-to-Left wide horizontal side slash
//   attack2: Hit 2 — Left-to-Right snappy backhand horizontal slash
//   attack3: Hit 3 — Heavy over-the-top overhead windup -> vertical downward cleave slam
export function makeComboAttackClips(model) {
  const b = collectBoneMap(model);
  if (!b.Hips || !b.RightArm || !b.RightForeArm) return {};

  model.updateMatrixWorld(true);

  // Determine character's Right (+right) and Forward (+fwd) signs in world bind pose
  const pLA = new THREE.Vector3(), pRA = new THREE.Vector3();
  if (b.LeftArm) b.LeftArm.getWorldPosition(pLA);
  b.RightArm.getWorldPosition(pRA);
  const rightSign = (pRA.x <= pLA.x) ? -1 : 1; // Facing +Z => character right is -X

  // Compute scale factor to convert meters into Hips.parent local units (handles 0.01 cm armatures!)
  const parentScale = new THREE.Vector3(1, 1, 1);
  if (b.Hips.parent) b.Hips.parent.getWorldScale(parentScale);
  const invParentScale = 1 / Math.max(0.0001, (parentScale.x + parentScale.y + parentScale.z) / 3);

  // Snapshot untouched bind pose for every tracked bone
  const trackedKeys = [
    'Hips', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Head',
    'RightShoulder', 'RightArm', 'RightForeArm', 'RightHand',
    'LeftShoulder', 'LeftArm', 'LeftForeArm', 'LeftHand',
    'LeftUpLeg', 'LeftLeg', 'RightUpLeg', 'RightLeg'
  ].filter((k) => !!b[k]);

  const savedQuats = {};
  for (const k of trackedKeys) savedQuats[k] = b[k].quaternion.clone();
  const savedHipsPos = b.Hips.position.clone();

  const restoreBind = () => {
    b.Hips.position.copy(savedHipsPos);
    for (const k of trackedKeys) b[k].quaternion.copy(savedQuats[k]);
    model.updateMatrixWorld(true);
  };

  const rotateBoneWorld = (bone, axisWorld, angleRad) => {
    if (!bone || Math.abs(angleRad) < 1e-5) return;
    const qParentW = new THREE.Quaternion();
    if (bone.parent) bone.parent.getWorldQuaternion(qParentW);
    const qDeltaW = new THREE.Quaternion().setFromAxisAngle(axisWorld, angleRad);
    const qLocal = qParentW.clone().invert().multiply(qDeltaW).multiply(qParentW).multiply(bone.quaternion.clone()).normalize();
    bone.quaternion.copy(qLocal);
    model.updateMatrixWorld(true);
  };

  // Aim bone->childBone segment along target world direction (in character space: [right, up, fwd])
  const aimBoneChar = (bone, childBone, dirRUF, twistRad = 0) => {
    if (!bone || !childBone) return;
    const p0 = new THREE.Vector3(), p1 = new THREE.Vector3();
    bone.getWorldPosition(p0);
    childBone.getWorldPosition(p1);
    const curDir = p1.sub(p0);
    if (curDir.lengthSq() < 1e-8) return;
    curDir.normalize();
    const tgtDir = new THREE.Vector3(dirRUF[0] * rightSign, dirRUF[1], dirRUF[2]).normalize();
    const qAimW = new THREE.Quaternion().setFromUnitVectors(curDir, tgtDir);
    if (Math.abs(twistRad) > 1e-5) {
      const qTw = new THREE.Quaternion().setFromAxisAngle(tgtDir, twistRad);
      qAimW.premultiply(qTw);
    }
    const qParentW = new THREE.Quaternion();
    if (bone.parent) bone.parent.getWorldQuaternion(qParentW);
    const qLocal = qParentW.clone().invert().multiply(qAimW).multiply(qParentW).multiply(bone.quaternion.clone()).normalize();
    bone.quaternion.copy(qLocal);
    model.updateMatrixWorld(true);
  };

  const UP = new THREE.Vector3(0, 1, 0);
  const RIGHT_AXIS = new THREE.Vector3(1, 0, 0);
  const FWD_AXIS = new THREE.Vector3(0, 0, 1);

  // Build one full-body AnimationClip from an array of pose keyframes
  // Each kf: { t, hipsPos:[r,y,f], hipYaw, spineYaw, spinePitch, spineRoll,
  //            rArm:[r,u,f], rFore:[r,u,f], rTwist, rHandPitch, rHandYaw,
  //            lArm:[r,u,f], lFore:[r,u,f], lunge }
  const buildClip = (name, keyframes) => {
    const times = keyframes.map((k) => k.t);
    const hipsPosVals = [];
    const quatArrays = {};
    for (const k of trackedKeys) quatArrays[k] = [];

    for (const kf of keyframes) {
      restoreBind();

      // 1. Hips position lunge/drop (converted cleanly to Hips.parent local units)
      if (kf.hipsPos) {
        const [mr, my, mf] = kf.hipsPos;
        b.Hips.position.set(
          savedHipsPos.x + mr * rightSign * invParentScale,
          savedHipsPos.y + my * invParentScale,
          savedHipsPos.z + mf * invParentScale
        );
      }
      // 2. Hips & Spine full-body twist + pitch + athletic roll
      if (kf.hipYaw) rotateBoneWorld(b.Hips, UP, kf.hipYaw);
      const sy = kf.spineYaw || 0;
      const sp = kf.spinePitch || 0;
      const sr = kf.spineRoll || 0;
      if (b.Spine)  { rotateBoneWorld(b.Spine, UP, sy * 0.30); rotateBoneWorld(b.Spine, RIGHT_AXIS, sp * 0.35); rotateBoneWorld(b.Spine, FWD_AXIS, sr * 0.30); }
      if (b.Spine1) { rotateBoneWorld(b.Spine1, UP, sy * 0.35); rotateBoneWorld(b.Spine1, RIGHT_AXIS, sp * 0.35); rotateBoneWorld(b.Spine1, FWD_AXIS, sr * 0.35); }
      if (b.Spine2) { rotateBoneWorld(b.Spine2, UP, sy * 0.35); rotateBoneWorld(b.Spine2, RIGHT_AXIS, sp * 0.30); rotateBoneWorld(b.Spine2, FWD_AXIS, sr * 0.35); }
      // Keep Head looking mostly forward toward target
      if (b.Head) {
        rotateBoneWorld(b.Head, UP, -((kf.hipYaw || 0) + sy) * 0.55);
        rotateBoneWorld(b.Head, RIGHT_AXIS, -sp * 0.40);
      }

      // 3. Legs: subtle combat lunge stance (front knee bends, back leg braces)
      const lunge = kf.lunge || 0;
      if (Math.abs(lunge) > 0.01) {
        if (b.LeftUpLeg)  rotateBoneWorld(b.LeftUpLeg, RIGHT_AXIS, -0.32 * lunge);
        if (b.LeftLeg)    rotateBoneWorld(b.LeftLeg, RIGHT_AXIS, 0.42 * lunge);
        if (b.RightUpLeg) rotateBoneWorld(b.RightUpLeg, RIGHT_AXIS, 0.24 * lunge);
        if (b.RightLeg)   rotateBoneWorld(b.RightLeg, RIGHT_AXIS, 0.28 * lunge);
      }

      // 4. Right Sword Arm (shoulder lift + exact upper arm & forearm world-space aiming!)
      if (kf.rShoulderLift && b.RightShoulder) {
        rotateBoneWorld(b.RightShoulder, FWD_AXIS, kf.rShoulderLift * rightSign);
      }
      if (kf.rArm) aimBoneChar(b.RightArm, b.RightForeArm, kf.rArm, kf.rArmTwist || 0);
      if (kf.rFore && b.RightHand) aimBoneChar(b.RightForeArm, b.RightHand, kf.rFore, kf.rTwist || 0);
      if (b.RightHand) {
        if (kf.rHandYaw)   rotateBoneWorld(b.RightHand, UP, kf.rHandYaw);
        if (kf.rHandPitch) rotateBoneWorld(b.RightHand, RIGHT_AXIS, kf.rHandPitch);
        if (kf.rHandRoll)  rotateBoneWorld(b.RightHand, FWD_AXIS, kf.rHandRoll);
      }

      // 5. Left Arm (athletic counter-balance / guard)
      if (kf.lArm && b.LeftArm && b.LeftForeArm) aimBoneChar(b.LeftArm, b.LeftForeArm, kf.lArm, 0);
      if (kf.lFore && b.LeftForeArm && b.LeftHand) aimBoneChar(b.LeftForeArm, b.LeftHand, kf.lFore, 0);

      // Snapshot every tracked bone
      hipsPosVals.push(b.Hips.position.x, b.Hips.position.y, b.Hips.position.z);
      for (const k of trackedKeys) {
        const q = b[k].quaternion;
        quatArrays[k].push(q.x, q.y, q.z, q.w);
      }
    }

    restoreBind();

    const tracks = [
      new THREE.VectorKeyframeTrack(b.Hips.name + '.position', times, hipsPosVals)
    ];
    for (const k of trackedKeys) {
      tracks.push(new THREE.QuaternionKeyframeTrack(b[k].name + '.quaternion', times, quatArrays[k]));
    }
    return new THREE.AnimationClip(name, times[times.length - 1], tracks);
  };

  // ---- HIT 1: WIDE RIGHT-TO-LEFT HORIZONTAL SIDE SLASH (0.42s) ----
  const attack1 = buildClip('Attack_1', [
    {
      t: 0.00, hipsPos: [0, -0.02, 0.02], hipYaw: -0.18, spineYaw: -0.25, spinePitch: 0.06, lunge: 0.25,
      rArm: [0.45, -0.45, 0.35], rFore: [0.55, -0.15, 0.65],
      lArm: [-0.35, -0.55, 0.45], lFore: [-0.25, -0.15, 0.78]
    },
    {
      // Coiled wide windup to the RIGHT
      t: 0.10, hipsPos: [0.06, -0.04, -0.04], hipYaw: -0.48, spineYaw: -0.68, spinePitch: -0.06, spineRoll: 0.10, lunge: 0.45,
      rArm: [0.95, 0.16, -0.28], rFore: [0.92, 0.18, -0.18], rHandYaw: -0.35,
      lArm: [-0.20, -0.20, 0.85], lFore: [0.25, -0.05, 0.90]
    },
    {
      // Explosive mid-slash sweeping RIGHT -> LEFT across chest!
      t: 0.21, hipsPos: [-0.04, -0.07, 0.20], hipYaw: 0.35, spineYaw: 0.62, spinePitch: 0.16, spineRoll: -0.10, lunge: 0.85,
      rArm: [-0.15, 0.05, 0.98], rFore: [-0.72, 0.06, 0.68], rHandYaw: 0.45,
      lArm: [-0.88, -0.28, -0.32], lFore: [-0.85, -0.18, -0.40]
    },
    {
      // Full left follow-through
      t: 0.31, hipsPos: [-0.06, -0.05, 0.16], hipYaw: 0.46, spineYaw: 0.74, spinePitch: 0.12, spineRoll: -0.08, lunge: 0.70,
      rArm: [-0.72, 0.10, 0.62], rFore: [-0.96, 0.14, 0.18], rHandYaw: 0.55,
      lArm: [-0.92, -0.22, -0.38], lFore: [-0.86, -0.10, -0.48]
    },
    {
      // Smooth return toward ready stance
      t: 0.42, hipsPos: [0, 0, 0], hipYaw: 0.05, spineYaw: 0.08, spinePitch: 0.02, lunge: 0.10,
      rArm: [0.22, -0.82, 0.30], rFore: [0.25, -0.60, 0.65],
      lArm: [-0.22, -0.88, 0.18], lFore: [-0.18, -0.78, 0.36]
    }
  ]);

  // ---- HIT 2: SNAPPY LEFT-TO-RIGHT BACKHAND SIDE SLASH (0.40s) ----
  const attack2 = buildClip('Attack_2', [
    {
      // Start coiled tight on the LEFT
      t: 0.00, hipsPos: [-0.05, -0.05, 0.08], hipYaw: 0.42, spineYaw: 0.68, spinePitch: 0.10, lunge: 0.55,
      rArm: [-0.68, 0.10, 0.65], rFore: [-0.94, 0.14, 0.18],
      lArm: [-0.85, -0.22, -0.35], lFore: [-0.80, -0.12, -0.45]
    },
    {
      // Deep backhand coil on the LEFT
      t: 0.09, hipsPos: [-0.07, -0.06, 0.04], hipYaw: 0.54, spineYaw: 0.80, spinePitch: 0.08, spineRoll: -0.12, lunge: 0.60,
      rArm: [-0.80, 0.16, 0.52], rFore: [-0.95, 0.22, -0.10], rHandYaw: 0.40,
      lArm: [-0.88, -0.18, -0.40], lFore: [-0.82, -0.05, -0.52]
    },
    {
      // Explosive reverse backhand slash LEFT -> RIGHT!
      t: 0.20, hipsPos: [0.06, -0.07, 0.22], hipYaw: -0.38, spineYaw: -0.62, spinePitch: 0.16, spineRoll: 0.12, lunge: 0.90,
      rArm: [0.42, 0.08, 0.90], rFore: [0.85, 0.12, 0.50], rHandYaw: -0.45,
      lArm: [-0.30, -0.28, 0.82], lFore: [0.15, -0.12, 0.92]
    },
    {
      // Wide right follow-through
      t: 0.30, hipsPos: [0.08, -0.05, 0.16], hipYaw: -0.50, spineYaw: -0.76, spinePitch: 0.10, spineRoll: 0.10, lunge: 0.65,
      rArm: [0.94, 0.18, -0.18], rFore: [0.92, 0.24, -0.30], rHandYaw: -0.50,
      lArm: [-0.28, -0.35, 0.76], lFore: [0.10, -0.20, 0.88]
    },
    {
      // Smooth recovery
      t: 0.40, hipsPos: [0, 0, 0], hipYaw: -0.04, spineYaw: -0.06, spinePitch: 0.02, lunge: 0.10,
      rArm: [0.22, -0.82, 0.30], rFore: [0.25, -0.60, 0.65],
      lArm: [-0.22, -0.88, 0.18], lFore: [-0.18, -0.78, 0.36]
    }
  ]);

  // ---- HIT 3: HEAVY OVER-THE-TOP OVERHEAD CLEAVE (0.56s) ----
  const attack3 = buildClip('Attack_3', [
    {
      t: 0.00, hipsPos: [0, -0.03, 0.02], hipYaw: -0.12, spineYaw: -0.15, spinePitch: -0.06, lunge: 0.30,
      rArm: [0.42, 0.25, 0.55], rFore: [0.30, 0.65, 0.48],
      lArm: [-0.35, -0.20, 0.72], lFore: [-0.10, 0.25, 0.88]
    },
    {
      // HIGH OVER-THE-TOP WINDUP: spine arches back, sword raised high above head!
      t: 0.17, hipsPos: [0, 0.04, -0.08], hipYaw: -0.18, spineYaw: -0.22, spinePitch: -0.32, lunge: 0.25,
      rShoulderLift: 0.35,
      rArm: [0.16, 0.96, -0.18], rFore: [0.06, 0.94, 0.26], rHandPitch: -0.35,
      lArm: [-0.32, 0.55, 0.68], lFore: [0.12, 0.78, 0.55]
    },
    {
      // PEAK CLEAVE DESCENT (mid-overhead slam coming straight down!)
      t: 0.26, hipsPos: [0, -0.05, 0.18], hipYaw: 0.06, spineYaw: 0.10, spinePitch: 0.26, lunge: 0.85,
      rShoulderLift: 0.12,
      rArm: [0.08, 0.22, 0.96], rFore: [0.02, -0.22, 0.96], rHandPitch: 0.45,
      lArm: [-0.62, -0.25, 0.45], lFore: [-0.55, -0.35, 0.45]
    },
    {
      // HEAVY GROUND SLAM IMPACT! Deep lunge, torso pitched forward, blade cleaved low!
      t: 0.34, hipsPos: [-0.02, -0.11, 0.30], hipYaw: 0.18, spineYaw: 0.26, spinePitch: 0.46, lunge: 1.0,
      rArm: [0.06, -0.52, 0.84], rFore: [-0.06, -0.78, 0.62], rHandPitch: 0.65,
      lArm: [-0.78, -0.36, -0.38], lFore: [-0.72, -0.28, -0.52]
    },
    {
      // Impact hold for weighty feel
      t: 0.43, hipsPos: [-0.02, -0.09, 0.26], hipYaw: 0.16, spineYaw: 0.22, spinePitch: 0.40, lunge: 0.88,
      rArm: [0.05, -0.56, 0.80], rFore: [-0.08, -0.78, 0.58], rHandPitch: 0.55,
      lArm: [-0.74, -0.40, -0.32], lFore: [-0.68, -0.32, -0.46]
    },
    {
      // Smooth rise back to upright stance
      t: 0.56, hipsPos: [0, 0, 0], hipYaw: 0, spineYaw: 0, spinePitch: 0, lunge: 0,
      rArm: [0.20, -0.92, 0.18], rFore: [0.18, -0.82, 0.42],
      lArm: [-0.20, -0.94, 0.12], lFore: [-0.16, -0.84, 0.32]
    }
  ]);

  return { attack1, attack2, attack3 };
}

// Set up a full-body THREE.AnimationMixer for any humanoid GLB (Hero, Ed, Leslie, Mel):
// - Real 5.6s upright breathing Idle_Stand clip (zero A-pose, zero 1-frame bug!)
// - Real full-body Walk & Run clips with X/Z root-motion drift stripped!
// - Optional 3-hit full-body sword combo clips (attack1, attack2, attack3) for playable Heroes!
export function setupHumanoidAnimation(clonedRoot, gltfAnimations, includeCombat = false) {
  const bones = {};
  clonedRoot.traverse((o) => {
    if (o.isBone && o.name) bones[o.name] = o;
  });

  // Build Idle_Stand & Combat clips FIRST while clonedRoot is in its untouched bind/rest pose!
  const standIdleClip = makeStandIdleClip(clonedRoot);
  const comboClips = includeCombat ? makeComboAttackClips(clonedRoot) : {};

  const mixer = new THREE.AnimationMixer(clonedRoot);
  const actions = {};
  const anims = gltfAnimations || [];

  for (const clip of anims) {
    const key = clip.name.toLowerCase();
    if (key === 'idle' && standIdleClip) {
      actions.idle = mixer.clipAction(standIdleClip);
    } else if (key === 'walk' || key === 'run') {
      actions[key] = mixer.clipAction(stripRootMotionXZ(clip));
    } else {
      actions[key] = mixer.clipAction(clip);
    }
  }
  if (!actions.idle && standIdleClip) {
    actions.idle = mixer.clipAction(standIdleClip);
  }
  for (const [k, clip] of Object.entries(comboClips)) {
    if (clip) {
      const act = mixer.clipAction(clip);
      act.setLoop(THREE.LoopOnce, 1);
      act.clampWhenFinished = false;
      actions[k] = act;
    }
  }

  const bm = collectBoneMap(clonedRoot);
  return {
    mixer,
    actions,
    bones: {
      hips: bm.Hips,
      spine: bm.Spine,
      spine1: bm.Spine1,
      spine02: bm.Spine2 || bm.Spine1 || bm.Spine || null,
      spine2: bm.Spine2 || bm.Spine1 || bm.Spine || null,
      neck: bm.Neck,
      head: bm.Head,
      leftShoulder: bm.LeftShoulder,
      leftArm: bm.LeftArm,
      leftForeArm: bm.LeftForeArm,
      leftHand: bm.LeftHand,
      rightShoulder: bm.RightShoulder,
      rightArm: bm.RightArm,
      rightForeArm: bm.RightForeArm,
      rightHand: bm.RightHand
    }
  };
}

// Legacy no-op export kept for module compatibility (combat is now driven by full-body AnimationClips!)
export function applyAttackSwing() {}

// Apply a true seated-astride equestrian riding pose AFTER heroMixer.update(dt).
// 100% bone-roll-agnostic: aims thighs outward on BOTH sides of Murphy, bends knees cleanly down to stirrups,
// leans torso subtly forward, and places left hand on reins while keeping the right sword arm 100% free!
const _vA = new THREE.Vector3();
const _vB = new THREE.Vector3();
const _vCur = new THREE.Vector3();
const _vTgt = new THREE.Vector3();
const _qHeroW = new THREE.Quaternion();
const _qParentW = new THREE.Quaternion();
const _qParentInv = new THREE.Quaternion();
const _qDeltaW = new THREE.Quaternion();

function aimBoneInHeroSpace(bone, childBone, heroWorldQuat, heroDir) {
  if (!bone || !childBone) return;
  bone.updateMatrixWorld(true);
  bone.getWorldPosition(_vA);
  childBone.getWorldPosition(_vB);
  _vCur.subVectors(_vB, _vA);
  if (_vCur.lengthSq() < 1e-6) return;
  _vCur.normalize();
  _vTgt.copy(heroDir).normalize().applyQuaternion(heroWorldQuat);
  _qDeltaW.setFromUnitVectors(_vCur, _vTgt);
  if (bone.parent) bone.parent.getWorldQuaternion(_qParentW);
  else _qParentW.identity();
  _qParentInv.copy(_qParentW).invert();
  bone.quaternion.premultiply(_qParentW).premultiply(_qDeltaW).premultiply(_qParentInv).normalize();
  bone.updateMatrixWorld(true);
}

function rotateBoneInHeroSpace(bone, heroWorldQuat, localAxis, angleRad) {
  if (!bone || Math.abs(angleRad) < 1e-5) return;
  bone.updateMatrixWorld(true);
  _vTgt.copy(localAxis).normalize().applyQuaternion(heroWorldQuat);
  _qDeltaW.setFromAxisAngle(_vTgt, angleRad);
  if (bone.parent) bone.parent.getWorldQuaternion(_qParentW);
  else _qParentW.identity();
  _qParentInv.copy(_qParentW).invert();
  bone.quaternion.premultiply(_qParentW).premultiply(_qDeltaW).premultiply(_qParentInv).normalize();
  bone.updateMatrixWorld(true);
}

export function applyMountedRiderPose(model, heroRoot, opts = {}) {
  if (!model || !heroRoot) return;
  let b = model.userData._riderBones;
  if (!b) {
    b = collectBoneMap(model);
    model.userData._riderBones = b;
  }
  if (!b.LeftUpLeg || !b.RightUpLeg) return;

  heroRoot.updateMatrixWorld(true);
  heroRoot.getWorldQuaternion(_qHeroW);

  // Determine hero's Left (+X in hero space) sign from hip-to-thigh rest positions
  b.LeftUpLeg.getWorldPosition(_vA);
  b.RightUpLeg.getWorldPosition(_vB);
  _vCur.subVectors(_vA, _vB).applyQuaternion(_qHeroW.clone().invert());
  const leftX = _vCur.x >= 0 ? 1 : -1;

  const moving = !!opts.moving;
  const attacking = !!opts.attacking;
  const elapsed = opts.elapsed || 0;
  const rock = moving ? Math.sin(elapsed * 12.5) * 0.045 : Math.sin(elapsed * 2.1) * 0.012;

  // 1. Subtle confident equestrian forward lean on Spine (stays upright & strong while riding)
  if (b.Spine && !attacking) {
    rotateBoneInHeroSpace(b.Spine, _qHeroW, new THREE.Vector3(1, 0, 0), (moving ? 0.14 : 0.07) + rock);
  }

  // 2. Abduct BOTH thighs cleanly OUTWARD on both sides of Murphy's saddle + pitch forward!
  //    leftX * 0.64 = wide outward spread clearing Murphy's barrel & saddle flaps cleanly
  //    -0.50 Y, +0.58 Z = natural seated equestrian thigh angle
  aimBoneInHeroSpace(b.LeftUpLeg, b.LeftLeg, _qHeroW, new THREE.Vector3(leftX * 0.66, -0.48, 0.58));
  aimBoneInHeroSpace(b.RightUpLeg, b.RightLeg, _qHeroW, new THREE.Vector3(-leftX * 0.66, -0.48, 0.58));

  // 3. Bend BOTH knees cleanly downward so shins hang along BOTH sides of Murphy & boots sit by the stirrups!
  aimBoneInHeroSpace(b.LeftLeg, b.LeftFoot, _qHeroW, new THREE.Vector3(leftX * 0.16, -0.94, -0.30));
  aimBoneInHeroSpace(b.RightLeg, b.RightFoot, _qHeroW, new THREE.Vector3(-leftX * 0.16, -0.94, -0.30));

  // 4. Tilt boots gently forward/up as if resting in the stirrups
  if (b.LeftFoot) rotateBoneInHeroSpace(b.LeftFoot, _qHeroW, new THREE.Vector3(1, 0, 0), -0.35);
  if (b.RightFoot) rotateBoneInHeroSpace(b.RightFoot, _qHeroW, new THREE.Vector3(1, 0, 0), -0.35);

  // 5. Left hand reaches forward holding reins near Murphy's pommel (Right sword arm stays 100% free!)
  if (!attacking && b.LeftArm && b.LeftForeArm) {
    aimBoneInHeroSpace(b.LeftArm, b.LeftForeArm, _qHeroW, new THREE.Vector3(leftX * 0.28, -0.76, 0.58));
    if (b.LeftHand) {
      aimBoneInHeroSpace(b.LeftForeArm, b.LeftHand, _qHeroW, new THREE.Vector3(-leftX * 0.14, -0.18, 0.97));
    }
  }
}
