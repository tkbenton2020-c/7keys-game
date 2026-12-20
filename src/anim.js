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

// Synthesize a genuinely natural, 100% upright 5.6-second standing breathing AnimationClip
// directly from the skeleton's untouched bind/rest pose (replacing Meshy's broken 1-frame A-pose Idle).
// Because all breathing & subtle head look keyframes are baked into a real multi-keyframe AnimationClip,
// THREE.AnimationMixer drives Idle, Walk, and Run cleanly with ZERO post-mixer bone mutation or compounding!
export function makeStandIdleClip(model) {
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

  const hips = findBone('Hips', 'Pelvis', 'hips');
  if (!hips) return null;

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
    // Relaxed naturally down at sides (~8 deg outward, ~3 deg slightly forward)
    const tgtDir = new THREE.Vector3(outX * 0.14, -0.988, 0.05).normalize();
    const qDown = new THREE.Quaternion().setFromUnitVectors(curDir, tgtDir);
    return worldDeltaToLocal(armBone, qDown);
  };

  const relaxForeArmQuat = (foreBone) => {
    // Gentle ~10 deg natural elbow softness
    const qBend = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -0.16);
    return worldDeltaToLocal(foreBone, qBend);
  };

  const boneMap = {
    Hips: hips,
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

  // Lock Hips rest position (full upright height, zero squat!)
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

  // Straight upright legs & pelvis (both feet planted cleanly!)
  pushQuatTrack(boneMap.Hips, boneMap.Hips.quaternion, null);
  pushQuatTrack(boneMap.LeftUpLeg, boneMap.LeftUpLeg?.quaternion, null);
  pushQuatTrack(boneMap.LeftLeg, boneMap.LeftLeg?.quaternion, null);
  pushQuatTrack(boneMap.LeftFoot, boneMap.LeftFoot?.quaternion, null);
  pushQuatTrack(boneMap.RightUpLeg, boneMap.RightUpLeg?.quaternion, null);
  pushQuatTrack(boneMap.RightLeg, boneMap.RightLeg?.quaternion, null);
  pushQuatTrack(boneMap.RightFoot, boneMap.RightFoot?.quaternion, null);

  // Subtle natural chest breathing & calm head look-around (baked cleanly into keyframes!)
  pushQuatTrack(boneMap.Spine, boneMap.Spine?.quaternion, [[0, 0, 0], [0.010, 0, 0], [0, 0, 0], [0.010, 0, 0], [0, 0, 0]]);
  pushQuatTrack(boneMap.Spine1, boneMap.Spine1?.quaternion, [[0, 0, 0], [-0.014, 0.006, 0], [0, 0, 0], [-0.014, -0.006, 0], [0, 0, 0]]);
  pushQuatTrack(boneMap.Spine2, boneMap.Spine2?.quaternion, [[0, 0, 0], [-0.010, 0, 0], [0, 0, 0], [-0.010, 0, 0], [0, 0, 0]]);
  pushQuatTrack(boneMap.Neck, boneMap.Neck?.quaternion, null);
  pushQuatTrack(boneMap.Head, boneMap.Head?.quaternion, [[0, 0, 0], [0.010, 0.055, 0], [0, 0, 0], [-0.008, -0.055, 0], [0, 0, 0]]);

  // Relaxed lowered arms at sides (computed dynamically from world bind pose!)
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

// Set up a full-body THREE.AnimationMixer for any humanoid GLB (Hero, Ed, Leslie, Mel):
// - Real 5.6s upright breathing Idle_Stand clip (zero A-pose, zero 1-frame bug!)
// - Real full-body Walk & Run clips with X/Z root-motion drift stripped!
export function setupHumanoidAnimation(clonedRoot, gltfAnimations) {
  const bones = {};
  clonedRoot.traverse((o) => {
    if (o.isBone && o.name) bones[o.name] = o;
  });

  // Build Idle_Stand FIRST while clonedRoot is in its untouched bind/rest pose!
  const standIdleClip = makeStandIdleClip(clonedRoot);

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

  return {
    mixer,
    actions,
    bones: {
      spine02: bones.Spine02 || bones.Spine2 || null,
      rightArm: bones.RightArm || null,
      rightForeArm: bones.RightForeArm || null,
      rightHand: bones.RightHand || null,
      leftHand: bones.LeftHand || null
    }
  };
}

const _qTmp = new THREE.Quaternion();
const _eTmp = new THREE.Euler(0, 0, 0, 'XYZ');

// Bounded 3-hit sword combo swing — ONLY runs when attackProgress is strictly in (0, 1).
// Because THREE.AnimationMixer writes fresh exact keyframes from Idle_Stand/Walk/Run every frame,
// this overlay can NEVER compound or leave twisted bones once the swing ends!
export function applyAttackSwing(bones, attackProgress, comboStep = 0) {
  if (!bones || !(attackProgress > 0 && attackProgress < 1)) return;
  const swing = Math.sin(attackProgress * Math.PI);
  const sweep = (attackProgress - 0.35) * 2.1;

  if (bones.spine02) {
    const twist = comboStep === 1 ? -sweep * 0.36 : sweep * 0.40;
    _eTmp.set(swing * 0.12, twist * swing, 0);
    _qTmp.setFromEuler(_eTmp);
    bones.spine02.quaternion.multiply(_qTmp);
  }
  if (bones.rightArm) {
    if (comboStep === 0) {
      _eTmp.set(-0.82 * swing, 0.78 * sweep * swing, 0.28 * swing);
    } else if (comboStep === 1) {
      _eTmp.set(-0.65 * swing, -0.85 * sweep * swing, 0.22 * swing);
    } else {
      _eTmp.set(-1.12 * Math.sin(attackProgress * Math.PI * 0.85) + attackProgress * 0.85, 0.18 * swing, 0.22 * swing);
    }
    _qTmp.setFromEuler(_eTmp);
    bones.rightArm.quaternion.multiply(_qTmp);
  }
  if (bones.rightForeArm) {
    _eTmp.set(0.28 * swing, 0, -0.12 * swing);
    _qTmp.setFromEuler(_eTmp);
    bones.rightForeArm.quaternion.multiply(_qTmp);
  }
}
