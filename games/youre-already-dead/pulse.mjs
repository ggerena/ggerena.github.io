import * as THREE from './assets/vendor/three.module.min.js';
import { TUNING } from './config.mjs';
import { sprite } from './gfx.mjs';

const POOL_SIZE = 2;

function buildWisp() {
  const wisp = sprite({ color: 0xffd06a, opacity: 0.75 }, 1.15);
  return wisp;
}

function buildPulse(scene) {
  const orb = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.16, 0),
    new THREE.MeshBasicMaterial({ color: 0xffe9b0, fog: false }),
  );
  const aura = sprite({ color: 0xffb84a, opacity: 0.95 }, 1.5);
  orb.add(aura);
  orb.visible = false;
  scene.add(orb);
  return {
    orb,
    aura,
    from: new THREE.Vector3(),
    to: new THREE.Vector3(),
    progress: 0,
    duration: 1,
    life: 0,
    active: false,
  };
}

function launchPulse(pulses, from, target) {
  const pulse = pulses.find((item) => !item.active) || pulses[0];
  pulse.from.copy(from);
  pulse.to.copy(target);
  pulse.from.y = Math.max(0.4, from.y);
  pulse.progress = 0;
  pulse.duration = THREE.MathUtils.clamp(pulse.from.distanceTo(pulse.to) / TUNING.pulseSpeed, 0.35, 1.25);
  pulse.life = 0.3;
  pulse.active = true;
  pulse.orb.visible = true;
  pulse.orb.scale.setScalar(1);
}

function fadePulse(pulse, dt) {
  if (pulse.progress < 1) {
    pulse.progress = Math.min(1, pulse.progress + dt / pulse.duration);
    pulse.orb.position.lerpVectors(pulse.from, pulse.to, pulse.progress);
    pulse.orb.position.y += Math.sin(pulse.progress * Math.PI) * 0.65;
    pulse.orb.scale.setScalar(0.85 + 0.25 * Math.sin(pulse.progress * 24));
    pulse.aura.material.opacity = 0.95;
    return;
  }
  pulse.life -= dt;
  pulse.orb.position.y += dt * 0.9;
  pulse.orb.scale.multiplyScalar(1 + dt * 1.6);
  pulse.aura.material.opacity = Math.max(0, pulse.life / 0.3);
  if (pulse.life <= 0) {
    pulse.active = false;
    pulse.orb.visible = false;
  }
}

export function createGuide(scene) {
  const wisp = buildWisp();
  scene.add(wisp);
  const pulses = Array.from({ length: POOL_SIZE }, () => buildPulse(scene));
  const target = new THREE.Vector3();

  function setTarget(point) {
    target.set(point.x, 1.0, point.z);
    wisp.position.copy(target);
  }

  function setVisible(visible) {
    wisp.visible = visible;
    for (const pulse of pulses) pulse.orb.visible = visible && pulse.active;
  }

  function reset() {
    for (const pulse of pulses) {
      pulse.active = false;
      pulse.orb.visible = false;
    }
  }

  function update(dt, t, from, shouldLaunch) {
    wisp.position.y = target.y + Math.sin(t * 2.6) * 0.12;
    const scale = 1 + 0.18 * Math.sin(t * 4.1);
    wisp.scale.set(scale, scale, 1);
    wisp.material.opacity = 0.55 + 0.25 * Math.sin(t * 4.1 + 1);
    if (shouldLaunch) launchPulse(pulses, from, target);
    for (const pulse of pulses) fadePulse(pulse, dt);
  }

  return { setTarget, setVisible, reset, update };
}
