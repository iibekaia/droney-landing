// The controller drawing on the home page: its sticks follow the keyboard (W A S D and the arrows, while the
// drawing is focused, as in the simulator), a drag, or a connected gamepad or radio.
{
 const radio = document.querySelector('#radio');
 const { t } = window.DRONEY_I18N;
 const REACH = 46;
 const sticks = ['.left', '.right'].map(name => ({ root: radio.querySelector(name), cap: radio.querySelector(name + ' .stick'), x: 0, y: 0, toX: 0, toY: 0 }));
 const [left, right] = sticks;
 const readout = radio.querySelector('.readout'), status = radio.querySelector('#radio-status');
 const keys = new Set();
 const used = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];
 const pull = (plus, minus) => keys.has(plus) - keys.has(minus);
 let dragged = null, frame = 0, visible = false, pad = null;

 function readKeys() {
  left.toX = pull('KeyD', 'KeyA'); left.toY = pull('KeyS', 'KeyW');
  right.toX = pull('ArrowRight', 'ArrowLeft'); right.toY = pull('ArrowDown', 'ArrowUp');
 }
 // A standard gamepad reports left X/Y, right X/Y; a radio in USB Joystick mode sends roll, pitch, throttle, yaw.
 function readPad() {
  pad = [...(navigator.getGamepads?.() ?? [])].find(Boolean) ?? null;
  if (!pad || dragged || keys.size) return;
  const a = i => Math.abs(pad.axes[i] ?? 0) < .04 ? 0 : pad.axes[i];
  if (pad.mapping === 'standard') { left.toX = a(0); left.toY = a(1); right.toX = a(2); right.toY = a(3); }
  else { left.toX = a(3); left.toY = -a(2); right.toX = a(0); right.toY = -a(1); }
 }
 function draw() {
  readPad();
  let moving = false;
  for (const s of sticks) {
   s.x += (s.toX - s.x) * .3; s.y += (s.toY - s.y) * .3;
   if (Math.abs(s.toX - s.x) + Math.abs(s.toY - s.y) > .002) moving = true; else { s.x = s.toX; s.y = s.toY; }
   s.cap.setAttribute('transform', `translate(${(s.x * REACH).toFixed(1)} ${(s.y * REACH).toFixed(1)})`);
  }
  readout.textContent = `${Math.round((1 - left.y) * 50)}%`;
  frame = visible && (moving || pad || dragged) ? requestAnimationFrame(draw) : 0;
 }
 const wake = () => { if (!frame && visible) frame = requestAnimationFrame(draw); };

 radio.addEventListener('keydown', event => {
  if (!used.includes(event.code) || event.ctrlKey || event.metaKey || event.altKey) return;
  event.preventDefault(); keys.add(event.code); readKeys(); wake();
 });
 radio.addEventListener('keyup', event => { if (keys.delete(event.code)) { readKeys(); wake(); } });
 radio.addEventListener('blur', () => { keys.clear(); readKeys(); wake(); });
 for (const s of sticks) {
  const follow = event => {
   const box = s.root.querySelector('.well').getBoundingClientRect();
   const x = (event.clientX - box.left) / box.width * 2 - 1, y = (event.clientY - box.top) / box.height * 2 - 1;
   const far = Math.max(1, Math.hypot(x, y)); s.toX = x / far; s.toY = y / far; wake();
  };
  s.root.addEventListener('pointerdown', event => { dragged = s; s.root.setPointerCapture(event.pointerId); follow(event); });
  s.root.addEventListener('pointermove', event => { if (dragged === s) follow(event); });
  for (const end of ['pointerup', 'pointercancel']) s.root.addEventListener(end, () => { dragged = null; readKeys(); wake(); });
 }
 const connected = () => { readPad(); status.textContent = pad ? t('sticks.found', { name: pad.id.replace(/\s*\(.*$/, '') }) : ''; if (!pad) readKeys(); wake(); };
 addEventListener('gamepadconnected', connected);
 addEventListener('gamepaddisconnected', connected);
 new IntersectionObserver(entries => { visible = entries[0].isIntersecting; if (visible) connected(); }).observe(radio);
}
