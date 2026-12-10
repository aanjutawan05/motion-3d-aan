// awan.js — a layer of real-looking clouds over every outdoor place, for each time of day
// Clouds are painted per pixel on a dome: domain-warped fractal noise projected on a high cloud deck, lit from the sun
// (bright tops, blue-grey bellies, a glowing silver edge round the sun), drifting slowly with the wind. Morning is soft
// and warm, noon has piled white cumulus, afternoon (sore) is golden, sunset (senja) burns orange and violet, night has
// moonlit grey clouds with stars shining in the gaps. A sun with rays (or the moon) sits in front of it.
import { THREE } from './core.js';

const P = {
  morning: { cov: 0.47, lit: '#fff4e6', shade: '#94a2c0', rim: '#ffd6a0', haze: '#ffe2c4', op: 0.95, scale: 1.6, sun: '#fff2d8', gain: 1.9, sky: '#5a90d8', skyA: 0.8 },
  noon: { cov: 0.46, lit: '#ffffff', shade: '#8096bc', rim: '#ffffff', haze: '#e8f2ff', op: 1.0, scale: 1.35, sun: '#ffffff', gain: 2.2, sky: '#2f6fcf', skyA: 0.9 },
  afternoon: { cov: 0.47, lit: '#ffe4b0', shade: '#9a8ca8', rim: '#ffd890', haze: '#ffe6c0', op: 0.97, scale: 1.5, sun: '#fff0c8', gain: 1.9, sky: '#4f82c8', skyA: 0.8 },
  sunset: { cov: 0.42, lit: '#ffb466', shade: '#6a4c7e', rim: '#ffe0a0', haze: '#ff9a62', op: 1.0, scale: 1.8, sun: '#ffc070', gain: 1.3, sky: '#4a4c8e', skyA: 0.35 },
  night: { cov: 0.52, lit: '#7e889e', shade: '#1a2032', rim: '#c8d4ff', haze: '#2a3350', op: 0.9, scale: 1.6, sun: '#e8eeff', stars: 1 },
};
const hex = (c) => new THREE.Color(c);

export function makeAwan(scene, time, sunDir) {
  const p = P[time] || P.noon, night = time === 'night';
  const S = sunDir.clone().normalize(); if (S.y < 0.06) S.y = 0.06; S.normalize();
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, fog: false, side: THREE.BackSide,
    uniforms: { sunDir: { value: S }, t: { value: 0 }, cov: { value: p.cov }, lit: { value: hex(p.lit) }, shade: { value: hex(p.shade) }, rim: { value: hex(p.rim) }, haze: { value: hex(p.haze) }, op: { value: p.op }, scale: { value: p.scale }, stars: { value: p.stars || 0 }, sky: { value: hex(p.sky || '#000') }, skyA: { value: p.skyA || 0 }, gain: { value: p.gain ?? 1 } },
    vertexShader: `varying vec3 vDir; void main(){ vDir = position; vec4 q = projectionMatrix*modelViewMatrix*vec4(position,1.0); gl_Position = q; gl_Position.z = q.w * 0.99999; }`,
    fragmentShader: `varying vec3 vDir; uniform vec3 sunDir, lit, shade, rim, haze, sky; uniform float t, cov, op, scale, stars, skyA, gain;
      float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
      float n2(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x), mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x), f.y); }
      float fbm(vec2 p){ float a=0.5, s=0.0; mat2 m=mat2(1.6,1.2,-1.2,1.6); for(int i=0;i<6;i++){ s+=a*n2(p); p=m*p; a*=0.5; } return s; }
      float dens(vec2 uv){ vec2 w = vec2(fbm(uv*0.7+vec2(0.0,t*0.01)), fbm(uv*0.7+vec2(5.2,1.3)-t*0.008)); float d = fbm(uv + w*1.6 + vec2(t*0.02,0.0)); float big = fbm(uv*0.22+vec2(3.1,7.7)); return smoothstep(cov, cov+0.28, d*0.75 + big*0.45 - 0.1); }
      void main(){ vec3 d = normalize(vDir); if (d.y < -0.02) discard;
        vec2 uv = d.xz/(d.y+0.08)*scale;
        float c = dens(uv);
        vec2 toSun = normalize(sunDir.xz + 1e-4)*0.18;
        float c2 = dens(uv + toSun), c3 = dens(uv + toSun*2.2);
        float light = exp(-2.2*(c2*0.6 + c3*0.5));
        float sunA = max(dot(d, normalize(sunDir)), 0.0);
        vec3 col = mix(shade, lit, clamp(light*1.15 + 0.1, 0.0, 1.0));
        col += rim * pow(sunA, 6.0) * (1.0 - c) * 0.9;            // silver lining near the sun
        col += rim * pow(sunA, 2.0) * 0.12;
        col = mix(col, haze, smoothstep(0.25, 0.0, d.y) * 0.65);  // far clouds melt into the horizon haze
        float a = c * op * smoothstep(-0.02, 0.06, d.y);
        float sa0 = skyA * smoothstep(0.02, 0.55, d.y) * (1.0 - smoothstep(0.85, 1.0, sunA)); float outa = a + sa0*(1.0-a); vec3 outc = (col*gain*a + sky*sa0*(1.0-a)) / max(outa, 1e-3);
        if (stars > 0.5) { vec3 q = floor(d*420.0); float s = step(0.9965, fract(sin(dot(q, vec3(12.9898,78.233,37.719)))*43758.5453)); float tw = 0.6 + 0.4*sin(t*3.0 + q.x); float sa = s * tw * (1.0 - c) * smoothstep(0.05, 0.3, d.y); outc = mix(outc, vec3(1.0,0.97,0.9), sa / max(outa + sa, 1e-3)); outa = max(outa, sa); }
        gl_FragColor = vec4(outc, outa); }`,
  });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(390, 48, 24), mat); dome.renderOrder = -5; dome.frustumCulled = false; dome.userData.awan = true; scene.add(dome);
  // the sun with rays, or the moon
  const tx = (draw) => { const c = document.createElement('canvas'); c.width = c.height = 256; draw(c.getContext('2d'), 256); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
  const sunTex = tx((g, w) => {
    const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.08, 'rgba(255,255,240,1)'); r.addColorStop(0.2, 'rgba(255,240,200,0.45)'); r.addColorStop(1, 'rgba(255,220,160,0)'); g.fillStyle = r; g.fillRect(0, 0, w, w);
    if (!night) { g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2 + (i % 2) * 0.1, L = (i % 2 ? 0.32 : 0.48) * w; g.save(); g.translate(w / 2, w / 2); g.rotate(a); const lg = g.createLinearGradient(0, 0, L, 0); lg.addColorStop(0, 'rgba(255,250,230,0.55)'); lg.addColorStop(1, 'rgba(255,250,230,0)'); g.fillStyle = lg; g.beginPath(); g.moveTo(0, -2.5); g.lineTo(L, 0); g.lineTo(0, 2.5); g.fill(); g.restore(); } }
    else { g.fillStyle = '#f4f0e4'; g.beginPath(); g.arc(w / 2, w / 2, w * 0.07, 0, Math.PI * 2); g.fill(); }
  });
  const sun = new THREE.Sprite(new THREE.SpriteMaterial({ map: sunTex, color: hex(p.sun), transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }));
  sun.scale.setScalar(time === 'sunset' ? 150 : night ? 90 : 120); sun.renderOrder = -4; scene.add(sun);
  return {
    dome, sun,
    update(t, camPos) { mat.uniforms.t.value = t; dome.position.copy(camPos); sun.position.copy(camPos).addScaledVector(S, 360); },
    setVisible(v) { dome.visible = v; sun.visible = v; },
  };
}
