import * as THREE from '../vendor/three.module.js';

export function collectHumanoidRig(root, animations) {
  const bones = {};
  root.traverse((o) => {
    if (o.isBone && o.name) bones[o.name] = o;
  });

  // Sample the Walk clip at t=0.0 once to capture exact natural arms-down quaternions!
  const relaxedQuats = {};
  const walkClip = (animations || []).find(a => /^walk$/i.test(a.name)) || (animations || []).find(a => /walk/i.test(a.name));
  if (walkClip) {
    const tmpMixer = new THREE.AnimationMixer(root);
    const act = tmpMixer.clipAction(walkClip);
    act.play();
    tmpMixer.setTime(0.0);
    for (const name of ['LeftShoulder', 'LeftArm', 'LeftForeArm', 'RightShoulder', 'RightArm', 'RightForeArm']) {
      if (bones[name]) relaxedQuats[name] = bones[name].quaternion.clone();
    }
    act.stop();
    tmpMixer.uncacheRoot(root);
  }

  return {
    hips: bones.Hips || null,
    spine: bones.Spine || null,
    spine01: bones.Spine01 || null,
    spine02: bones.Spine02 || null,
    neck: bones.neck || bones.Neck || null,
    head: bones.Head || null,
    leftShoulder: bones.LeftShoulder || null,
    leftArm: bones.LeftArm || null,
    leftForeArm: bones.LeftForeArm || null,
    rightShoulder: bones.RightShoulder || null,
    rightArm: bones.RightArm || null,
    rightForeArm: bones.RightForeArm || null,
    rightHand: bones.RightHand || null,
    leftHand: bones.LeftHand || null,
    relaxedQuats
  };
}

const _qTmp = new THREE.Quaternion();
const _qTmp2 = new THREE.Quaternion();
const _eTmp = new THREE.Euler(0, 0, 0, 'XYZ');

export function applyNaturalHumanoidPose(rig, elapsed, phase, idleWeight, opts = {}) {
  if (!rig) return;
  const w = Math.max(0, Math.min(1, idleWeight));
  const breath = Math.sin(elapsed * 2.15 + phase);
  const sway = Math.sin(elapsed * 0.85 + phase * 1.7);
  const look = Math.sin(elapsed * 0.55 + phase * 2.3) * 0.14;

  // 1. Slerp arms cleanly to exact natural arms-down stance captured from Walk clip
  if (w > 0.01) {
    const rq = rig.relaxedQuats || {};
    if (rig.leftShoulder && rq.LeftShoulder) rig.leftShoulder.quaternion.slerp(rq.LeftShoulder, w);
    if (rig.leftArm && rq.LeftArm) rig.leftArm.quaternion.slerp(rq.LeftArm, w);
    if (rig.leftForeArm && rq.LeftForeArm) rig.leftForeArm.quaternion.slerp(rq.LeftForeArm, w);
    if (rig.rightShoulder && rq.RightShoulder) rig.rightShoulder.quaternion.slerp(rq.RightShoulder, w);
    if (rig.rightArm && rq.RightArm) rig.rightArm.quaternion.slerp(rq.RightArm, w);
    if (rig.rightForeArm && rq.RightForeArm) rig.rightForeArm.quaternion.slerp(rq.RightForeArm, w);

    // Subtle breathing & natural head look-around
    if (rig.spine01) {
      _eTmp.set(breath * 0.025 * w, sway * 0.02 * w, 0);
      _qTmp.setFromEuler(_eTmp);
      rig.spine01.quaternion.multiply(_qTmp);
    }
    if (rig.spine02) {
      _eTmp.set(breath * 0.028 * w, 0, 0);
      _qTmp.setFromEuler(_eTmp);
      rig.spine02.quaternion.multiply(_qTmp);
    }
    if (rig.head) {
      _eTmp.set(breath * 0.018 * w, look * w, sway * 0.02 * w);
      _qTmp.setFromEuler(_eTmp);
      rig.head.quaternion.multiply(_qTmp);
    }
  }

  // 2. Real 3-hit sword combo swing driven on RightArm, RightForeArm & Spine02
  const atk = opts.attackProgress || 0;
  if (atk > 0 && atk < 1) {
    const step = opts.comboStep || 0;
    const swing = Math.sin(atk * Math.PI);
    const sweep = (atk - 0.35) * 2.2;
    if (rig.spine02) {
      const twist = step === 1 ? -sweep * 0.42 : sweep * 0.48;
      _eTmp.set(swing * 0.16, twist * swing, 0);
      _qTmp.setFromEuler(_eTmp);
      rig.spine02.quaternion.multiply(_qTmp);
    }
    if (rig.rightArm) {
      if (step === 0) {
        _eTmp.set(-0.9 * swing, 0.85 * sweep * swing, 0.35 * swing);
      } else if (step === 1) {
        _eTmp.set(-0.7 * swing, -0.95 * sweep * swing, 0.25 * swing);
      } else {
        _eTmp.set(-1.25 * Math.sin(atk * Math.PI * 0.85) + atk * 0.95, 0.2 * swing, 0.25 * swing);
      }
      _qTmp2.setFromEuler(_eTmp);
      rig.rightArm.quaternion.multiply(_qTmp2);
    }
    if (rig.rightForeArm) {
      _eTmp.set(0.32 * swing, 0, -0.15 * swing);
      _qTmp2.setFromEuler(_eTmp);
      rig.rightForeArm.quaternion.multiply(_qTmp2);
    }
  }
}
