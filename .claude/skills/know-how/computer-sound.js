// Is Computer's piano heard in Apple's engine? For webkit-run.swift, which says how. Prints how loud each press came out (silent is 0).
// What would go to the speakers goes to a meter instead, silently
window.__errors = []; addEventListener('error', e => __errors.push(e.message)); addEventListener('unhandledrejection', e => __errors.push('promise: ' + e.reason));
const real = AudioNode.prototype.connect;
AudioNode.prototype.connect = function (to, ...rest) {
  const c = this.context;
  if (to === c.destination && this instanceof DynamicsCompressorNode && c instanceof AudioContext) {
    window.__context = c; const meter = window.__meter = c.createAnalyser(), mute = c.createGain(); meter.fftSize = 8192; mute.gain.value = 0;
    real.call(this, meter); real.call(meter, mute); real.call(mute, c.destination); return to;
  }
  return real.call(this, to, ...rest);
};
// ---- Once loaded
(async () => {
const sleep = ms => new Promise(r => setTimeout(r, ms)), out = [];
const until = async (f, ms = 15000) => { const end = Date.now() + ms; while (Date.now() < end) { if (f()) return true; await sleep(100); } return false; };
const level = async ms => { let top = 0; const end = Date.now() + ms, d = new Float32Array(8192); while (Date.now() < end) { __meter?.getFloatTimeDomainData(d); for (const v of d) top = Math.max(top, Math.abs(v)); await sleep(30); } return top.toFixed(4); };
const press = l => { const b = [...document.querySelectorAll('.computer-app button')].find(b => (b.getAttribute('aria-label') ?? b.textContent).trim() === l); b?.click(); return !!b; };
await until(() => document.querySelector('.dock-item, .dock [data-window-ids], .dock button'));
const icon = [...document.querySelectorAll('.dock *')].find(e => /^Computer$/.test(e.getAttribute('aria-label') ?? e.textContent.trim())); icon.click(); 
// Its 3D code has to come down first, and the Piano button is off until then
const ready = await until(() => [...document.querySelectorAll('.computer-app button')].some(b => b.textContent === 'Piano' && !b.disabled), 25000);
if (!ready) return 'Computer never got ready';
await sleep(1500);

const real = l => { const r = [...document.querySelectorAll('.computer-app button')].find(b => (b.getAttribute('aria-label') ?? b.textContent).trim() === l).getBoundingClientRect(); return webkit.messageHandlers.click.postMessage([r.x + r.width / 2, r.y + r.height / 2]); };
const say = async w => { const c = window.__context, was = c?.currentTime; await sleep(300); out.push(w + ': ' + c?.state + '@' + c?.sampleRate + ' clock ' + (c && c.currentTime > was ? 'moving' : 'STILL')); };
// A finger on the room first: no browser counts that as leave to make a sound
{ const s = document.querySelector('.computer-stage'); for (const t of ['pointerdown', 'pointerup']) s.dispatchEvent(new PointerEvent(t, { pointerId: 9, pointerType: 'touch', button: 0, clientX: 300, clientY: 300, bubbles: true })); }
await say('after a touch that is no gesture'); await real('Piano'); await sleep(900); await say('after a real press of Piano'); await sleep(2000);
const stage = document.querySelector('.computer-stage'), b = stage.getBoundingClientRect();
const touch = (type, x, y) => stage.dispatchEvent(new PointerEvent(type, { pointerId: 3, pointerType: 'touch', isPrimary: true, button: 0, clientX: x, clientY: y, bubbles: true, cancelable: true }));
stage.setPointerCapture = () => {};
const note = async () => { await webkit.messageHandlers.click.postMessage([b.left + b.width * 0.5, b.top + b.height * 0.86]); const top = await level(300); await sleep(500); return top; };

for (let i = 0; i < 3; i++) out.push(`press ${i}: context ${window.__context?.state}@${window.__context?.sampleRate} loudest ${await note()} notes ${stage.dataset.notes}`);
await sleep(2500); touch('pointerdown', b.left + b.width * 0.5, b.top + b.height * 0.86); await sleep(400); out.push('readout while held: ' + document.querySelector('.computer-sound')?.textContent); out.push('real piano: loudest ' + await note()); press('Grand'); await sleep(800); out.push('made-up: loudest ' + await note());
out.push('session at the piano ' + navigator.audioSession?.type); press('Step Back'); await sleep(1500); out.push('session after ' + navigator.audioSession?.type, 'errors ' + JSON.stringify(__errors)); return out.join('\n');
})()
