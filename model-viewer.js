import * as THREE from './assets/vendor/three.module.js';
import { OrbitControls } from './assets/vendor/OrbitControls.js';
import { buildFpvModel } from './fpv-model.js';
import { buildStartPad } from './start-pad.js';

const host = document.querySelector('#model-viewer');
const status = document.querySelector('#model-status');
const { t } = window.DRONEY_I18N;
function showStatus(key) { status.hidden = false; status.textContent = t(key); }
// The quad's widest span, props included, is scaled to this many scene units.
const SPAN = 3;
const FLOOR = -.55;
try {
 const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
 renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
 renderer.setClearColor(0xeceeec, 0);
 renderer.outputColorSpace = THREE.SRGBColorSpace;
 renderer.toneMapping = THREE.ACESFilmicToneMapping;
 renderer.toneMappingExposure = 1.4;
 renderer.domElement.setAttribute('aria-label', t('model.canvas'));
 renderer.domElement.tabIndex = 0;
 host.append(renderer.domElement);
 const scene = new THREE.Scene();
 const camera = new THREE.PerspectiveCamera(35, 1, .01, 100);
 const controls = new OrbitControls(camera, renderer.domElement);
 controls.enableDamping = true;
 controls.enablePan = false;
 // The wheel and a pinch belong to the page: the model fills its frame as it is.
 controls.enableZoom = false;
 controls.autoRotateSpeed = .7;
 controls.maxPolarAngle = Math.PI * .49;
 const motion = matchMedia('(prefers-reduced-motion: reduce)');
 let touched = false;
 controls.addEventListener('start', () => { touched = true; controls.autoRotate = false; });
 // Far enough for the whole pad to fit across the frame, whatever its shape.
 function fit() {
  const offset = camera.position.clone().sub(controls.target);
  camera.position.copy(controls.target).add(offset.setLength(Math.max(7.4, 11.4 / camera.aspect)));
 }
 function reset() {
  controls.target.set(0, -.3, 0);
  camera.position.set(3.9, 3.1, 4.9);
  fit();
  touched = false;
  controls.autoRotate = !motion.matches;
  controls.update();
 }
 motion.addEventListener('change', () => { controls.autoRotate = !motion.matches && !touched; });
 reset();
 scene.add(new THREE.HemisphereLight(0xf3ffe7, 0x354032, 3));
 const key = new THREE.DirectionalLight(0xffffff, 4); key.position.set(3, 5, 4); scene.add(key);
 // The quad's shadow on the pad.
 renderer.shadowMap.enabled = true;
 key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -.0005; key.shadow.normalBias = .02; key.shadow.radius = 4;
 Object.assign(key.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3, near: 1, far: 14 });
 const rim = new THREE.DirectionalLight(0xffffff, 1.2); rim.position.set(-4, 2, -3); scene.add(rim);
 const fill = new THREE.DirectionalLight(0xa9c6d2, 2); fill.position.set(0, 1, -5); scene.add(fill);
 // Soft studio gradient for reflections, so the metal parts (motors, canister, standoffs) are not flat black.
 const sky = document.createElement('canvas'); sky.width = 256; sky.height = 128;
 const paint = sky.getContext('2d'), gradient = paint.createLinearGradient(0, 0, 0, 128);
 gradient.addColorStop(0, '#f4f4f4'); gradient.addColorStop(.45, '#80828a'); gradient.addColorStop(.55, '#2a2b2e'); gradient.addColorStop(1, '#0e0e10');
 paint.fillStyle = gradient; paint.fillRect(0, 0, 256, 128);
 const skyTexture = new THREE.CanvasTexture(sky); skyTexture.mapping = THREE.EquirectangularReflectionMapping; skyTexture.colorSpace = THREE.SRGBColorSpace;
 const pmrem = new THREE.PMREMGenerator(renderer);
 scene.environment = pmrem.fromEquirectangular(skyTexture).texture;
 scene.environmentIntensity = .7;
 skyTexture.dispose(); pmrem.dispose();
 const { group: model, props } = buildFpvModel();
 const size = new THREE.Box3().setFromObject(model).getSize(new THREE.Vector3());
 const scale = SPAN / Math.max(size.x, size.z);
 model.scale.setScalar(scale);
 const box = new THREE.Box3().setFromObject(model), center = box.getCenter(new THREE.Vector3());
 model.position.set(-center.x, FLOOR-box.min.y, -center.z);
 model.traverse(part => { if (part.isMesh) part.castShadow = true; });
 scene.add(model);
 // At the quad's own scale, so the two are as large next to each other as in the simulator.
 const pad = buildStartPad(renderer.capabilities.getMaxAnisotropy());
 pad.scale.setScalar(scale); pad.position.y = FLOOR; scene.add(pad);
 status.hidden = true;
 document.querySelector('#model-reset').addEventListener('click',reset);
 renderer.domElement.addEventListener('keydown',event=>{
  const direction={ArrowLeft:-1,ArrowRight:1,ArrowUp:-1,ArrowDown:1}[event.key];
  if(!direction)return;event.preventDefault();touched=true;controls.autoRotate=false;
  const offset=camera.position.clone().sub(controls.target);
  const spherical=new THREE.Spherical().setFromVector3(offset);
  if(event.key==='ArrowLeft'||event.key==='ArrowRight')spherical.theta+=direction*.12;
  else spherical.phi=THREE.MathUtils.clamp(spherical.phi+direction*.12,.1,Math.PI*.49);
  camera.position.copy(controls.target).add(new THREE.Vector3().setFromSpherical(spherical));controls.update();
 });
 new ResizeObserver(()=>{
  const width=host.clientWidth,height=host.clientHeight;
  renderer.setSize(width,height); camera.aspect=width/height;camera.updateProjectionMatrix();fit();
 }).observe(host);
 let visible=true;
 new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;}).observe(host);
 renderer.setAnimationLoop(()=>{if(!visible||document.hidden)return;if(!motion.matches)for(const p of props)p.rotation.y+=p.userData.dir*.06;controls.update();renderer.render(scene,camera);});
 renderer.domElement.addEventListener('webglcontextlost',event=>{event.preventDefault();showStatus('model.contextLost');});
} catch(error) {
 showStatus('model.noWebgl');
 document.querySelector('#model-reset').disabled=true;
 console.error('DRONEY viewer unavailable',error);
}
