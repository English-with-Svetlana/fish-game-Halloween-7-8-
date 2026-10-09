// Dependency-free execution tests with a DOM, image, timer and Web Audio test double.
// These exercise the real inline script; they do not test browser rendering.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const crypto = require('node:crypto');
const html = fs.readFileSync('index.html', 'utf8');
const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];
const expected = ['amulet','ancient man','ghost','knight','gangster','witch','be invisible','make a potion','commit a crime','keep power','hunt animals','protect the kingdom'];
const manifest = JSON.parse(fs.readFileSync('assets/manifest.json'));
class Element {
  constructor(tag='div') { this.tagName=tag; this.style={setProperty(k,v){this[k]=v;}}; this.dataset={}; this.attributes={}; this.children=[]; this.events={}; this.value=''; this.disabled=false; this.className=''; this.textContent=''; }
  get classList(){return {add:(...c)=>{this.className=[...new Set([...this.className.split(' ').filter(Boolean),...c])].join(' ');}, remove:(...c)=>{this.className=this.className.split(' ').filter(x=>!c.includes(x)).join(' ');}, contains:c=>this.className.split(' ').includes(c)};}
  set innerHTML(v){assert.equal(v,'');this.replaceChildren();} get innerHTML(){return '';}
  appendChild(e){e.remove();this.children.push(e);e.parent=this;return e;}
  remove(){if(this.parent){this.parent.children=this.parent.children.filter(x=>x!==this);this.parent=null;}}
  removeChild(e){e.remove();} contains(e){return this.children.includes(e);}
  replaceChildren(...c){this.children.forEach(e=>e.parent=null);this.children=[];c.forEach(e=>this.appendChild(e));}
  setAttribute(k,v){this.attributes[k]=v;if(k==='src')this.src=v;}
  getAttribute(k){return k==='src'?this.src:this.attributes[k];}
  addEventListener(k,f){(this.events[k]??=[]).push(f);}
  emit(k,e={}){for(const f of this.events[k]??[])f.call(this,{stopPropagation(){},preventDefault(){},...e});}
  focus(){if(!this.disabled)this.focused=true;}
}
function harness({width=1280,height=720,fail=[],pending=[],decodeFail=[]}={}) {
  let clock=0,id=0;const timers=new Map(),images=[],audio=[],raf=[];const failures=new Set(fail),held=new Set(pending),decodeErrors=new Set(decodeFail);
  const ids={};for(const key of ['game-stage','game-container','modal-overlay','modal-box','content-area','letter-container','word-input','check-btn'])ids[key]=new Element();
  const frame=new Element('img');frame.className='frame-image';frame.src=manifest.find(x=>x.name==='frame').asset;
  ids['check-btn'].className='check-btn';ids['check-btn'].src=manifest.find(x=>x.name==='check').asset;
  ids['game-stage'].appendChild(ids['game-container']);ids['game-stage'].appendChild(ids['modal-overlay']);ids['modal-overlay'].appendChild(ids['modal-box']);ids['modal-box'].appendChild(frame);ids['modal-box'].appendChild(ids['content-area']);ids['modal-box'].appendChild(ids['check-btn']);ids['content-area'].appendChild(ids['letter-container']);ids['content-area'].appendChild(ids['word-input']);
  function walk(e){return [e,...e.children.flatMap(walk)];}
  const document={getElementById:k=>ids[k],createElement:tag=>new Element(tag),querySelectorAll:selector=>walk(ids['game-stage']).filter(e=>selector.split(',').some(c=>e.classList.contains(c.trim().slice(1))))};
  const schedule=(f,delay,interval=0)=>{timers.set(++id,{f,time:clock+delay,interval});return id;};
  class Image extends Element {
    constructor(){super('img');images.push(this);this.naturalWidth=640;}
    set src(v){this._src=v;const name=v.split('/').pop().split('.')[0];if(!held.has(name))queueMicrotask(()=>failures.has(name)?this.onerror?.():this.onload?.());}
    get src(){return this._src;}
    decode(){return decodeErrors.has(this.src.split('/').pop().split('.')[0])?Promise.reject(new Error('decode failure')):Promise.resolve();}
  }
  function param(){return {events:[],setValueAtTime(...a){this.events.push(['set',...a]);},exponentialRampToValueAtTime(...a){this.events.push(['ramp',...a]);}};}
  class AudioContext {
    constructor(){this.currentTime=0;this.state='running';this.destination={destination:true};}
    resume(){this.state='running';return Promise.resolve();}
    createGain(){const n={kind:'gain',gain:param(),connect(to){this.to=to;}};audio.push(n);return n;}
    createOscillator(){const n={kind:'osc',type:'sine',frequency:param(),start(t){this.started=t;},stop(t){this.stopped=t;},connect(to){this.to=to;}};audio.push(n);return n;}
  }
  const window={innerWidth:width,innerHeight:height,AudioContext,events:{},addEventListener(k,f){this.events[k]=f;}};
  const context=vm.createContext({window,document,Image,console,Date,Math,Map,Set,Promise,Error,setTimeout:(f,d)=>schedule(f,d),clearTimeout:i=>timers.delete(i),setInterval:(f,d)=>schedule(f,d,d),requestAnimationFrame:f=>{raf.push(f);return raf.length;}});
  vm.runInContext(script,context);
  const evaluate=code=>vm.runInContext(code,context);
  async function flush(){for(let n=0;n<32;n++)await Promise.resolve();}
  async function tick(ms){const end=clock+ms;for(;;){const next=[...timers].filter(([,t])=>t.time<=end).sort((a,b)=>a[1].time-b[1].time)[0];if(!next)break;const [i,t]=next;clock=t.time;timers.delete(i);if(t.interval)timers.set(i,{...t,time:clock+t.interval});t.f();await flush();}clock=end;await flush();}
  async function open(index){evaluate(`fishElements[${index}].emit('click')`);await tick(100);await flush();}
  return {ids,frame,images,audio,evaluate,tick,flush,open,failures,held,decodeErrors,window,timers};
}
async function main(){
  for(const r of manifest){assert.ok(fs.existsSync(r.asset));assert.equal(fs.statSync(r.asset).size,r.optimized_bytes);assert.equal(r.rgba_identical,true);assert.ok(r.asset.includes(crypto.createHash('sha256').update(fs.readFileSync(r.asset)).digest('hex').slice(0,12)));assert.ok(html.includes(r.asset));}
  assert.equal(manifest.length,15);assert.ok(!html.includes('https://i.ibb.co/'));
  const baselines=JSON.parse(fs.readFileSync('tests/original-function-hashes.json'));
  for(const [name,hash] of Object.entries(baselines)){
    const start=script.indexOf('function '+name+'(');let end=script.indexOf('{',start)+1,depth=1;
    while(depth){if(script[end]==='{')depth++;if(script[end]==='}')depth--;end++;}
    let source=script.slice(start,end);
    if(name.startsWith('play')) source=source.replaceAll('gain.connect(soundOutput);', ['playCorrectSound','playWrongSound'].includes(name) ? 'gain.connect(answerOutput);' : 'gain.connect(audioCtx.destination);');
    assert.equal(crypto.createHash('sha256').update(source).digest('hex'),hash,name+' differs from approved original');
  }
  console.log('PASS: original sound functions, movement, fireworks and final screen unchanged except approved routing/stage coordinates');
  const h=harness();await h.flush();assert.deepEqual(Array.from(h.evaluate('words')),expected);assert.equal(h.evaluate('fishElements.length'),12);assert.equal(h.evaluate('imageStates.size'),15);
  for(let i=0;i<12;i++){
    await h.open(i);assert.equal(h.evaluate('currentWord'),expected[i]);assert.equal(h.evaluate('puzzleReady'),true);
    const image=h.ids['letter-container'].children[0];assert.equal(image.alt,'Word puzzle');assert.equal(image.src,h.evaluate('wordImages[currentWord]'));
    h.ids['word-input'].value=`  ${expected[i].toUpperCase()}  `;
    if(i%2)h.ids['word-input'].emit('keydown',{key:'Enter',repeat:false});else h.ids['check-btn'].emit('click');
    for(let n=0;n<20;n++){h.ids['check-btn'].emit('click');h.ids['word-input'].emit('keydown',{key:'Enter',repeat:false});}
    assert.equal(h.evaluate('attempts'),1);await h.tick(799);assert.equal(h.evaluate('isModalOpen'),true);await h.tick(1);assert.equal(h.evaluate('fishRemaining'),11-i);
  }
  await h.tick(499);assert.equal(h.ids['content-area'].children.some(e=>e.className==='final-text'),false);await h.tick(1);
  assert.equal(h.ids['content-area'].children.find(e=>e.className==='final-text').textContent,"Well done! You've caught a lot of fish!");
  await h.tick(400);assert.equal(h.ids['game-stage'].children.find(e=>e.className==='firework').children.length,25);
  console.log('PASS: all 12 answers, Enter/CHECK, rapid submissions, 800 ms success, final delay/text/fireworks');
  const f=harness();await f.flush();
  for(let i=0;i<12;i++){
    await f.open(i);
    for(let attempt=1;attempt<=3;attempt++){
      f.ids['word-input'].value=attempt===1?'':attempt===2?'wrong':expected[i].replace(/ /g,'  ')+'x';
      f.ids['check-btn'].emit('click');for(let n=0;n<10;n++)f.ids['check-btn'].emit('click');assert.equal(f.evaluate('attempts'),attempt);
      if(attempt<3){assert.equal(f.ids['word-input'].value,'');await f.tick(499);assert.equal(f.evaluate('processingResult'),true);await f.tick(1);assert.equal(f.evaluate('processingResult'),false);}
      else {assert.equal(f.ids['word-input'].style.display,'none');assert.equal(f.ids['check-btn'].style.display,'none');assert.equal(f.ids['content-area'].children.find(e=>e.className==='correct-word').textContent,expected[i]);await f.tick(2499);assert.equal(f.evaluate('isModalOpen'),true);await f.tick(1);}
    }
    assert.equal(f.evaluate('fishRemaining'),11-i);
  }
  await f.tick(500);assert.equal(f.evaluate('gameFinished'),true);
  console.log('PASS: all 12 three-failure paths, blank answers, 500 ms lock, 2500 ms reveal, victory after failures');
  const l=harness({pending:['puzzle-01']});await l.flush();await l.open(1);assert.equal(l.evaluate('puzzleReady'),true);l.ids['word-input'].value=expected[1];l.ids['check-btn'].emit('click');await l.tick(800);await l.open(0);
  assert.equal(l.ids['letter-container'].children[0].textContent,'Loading…');l.ids['check-btn'].emit('click');assert.equal(l.evaluate('attempts'),0);await l.tick(15000);
  const retry=l.ids['letter-container'].children[0].children[0];assert.equal(retry.textContent,'Retry');l.held.clear();retry.emit('click');await l.flush();assert.equal(l.evaluate('puzzleReady'),true);assert.match(l.ids['letter-container'].children[0].src,/\?retry=/);
  console.log('PASS: independent puzzle loading, timeout, disabled answers during loading, retry cache bypass');
  for(const errorType of ['fail','decodeFail']){const e=harness({[errorType]:['puzzle-01']});await e.flush();await e.open(0);assert.equal(e.evaluate('puzzleReady'),false);assert.equal(e.ids['letter-container'].children[0].getAttribute('role'),'alert');e.failures.clear();e.decodeErrors.clear();e.ids['letter-container'].children[0].children[0].emit('click');await e.flush();assert.equal(e.evaluate('puzzleReady'),true);}
  console.log('PASS: network-error and decode-error feedback/retry');
  for(const name of ['frame','check']){
    const shell=harness({fail:[name]});await shell.flush();await shell.open(0);
    assert.equal(shell.evaluate('puzzleReady'),false);assert.equal(shell.ids['letter-container'].children[0].getAttribute('role'),'alert');
    shell.failures.clear();shell.ids['letter-container'].children[0].children[0].emit('click');await shell.flush();assert.equal(shell.evaluate('puzzleReady'),true);
  }
  const fishError=harness({fail:['fish']});await fishError.flush();assert.equal(fishError.evaluate('isModalOpen'),true);assert.equal(fishError.evaluate('fishRemaining'),12);
  fishError.failures.clear();fishError.ids['letter-container'].children[0].children[0].emit('click');await fishError.flush();assert.equal(fishError.evaluate('isModalOpen'),false);assert.equal(fishError.evaluate('fishRemaining'),12);await fishError.open(0);assert.equal(fishError.evaluate('puzzleReady'),true);
  console.log('PASS: frame/CHECK retries and shared fish-artwork recovery without consuming a fish');
  const stale=harness({pending:['puzzle-01']});await stale.flush();await stale.open(0);stale.evaluate('closeModal(false)');await stale.open(1);const before=stale.ids['letter-container'].children[0];stale.images.find(im=>im.src.includes('puzzle-01')).onload?.();await stale.flush();assert.equal(stale.ids['letter-container'].children[0],before);
  stale.ids['word-input'].value='wrong';stale.ids['check-btn'].emit('click');stale.evaluate('closeModal(false)');await stale.open(2);await stale.tick(500);assert.equal(stale.evaluate('attempts'),0);assert.equal(stale.evaluate('processingResult'),false);assert.equal(stale.evaluate('currentWord'),'ghost');
  console.log('PASS: stale image callbacks and result timers cannot modify subsequent puzzles');
  const enter=harness();await enter.flush();await enter.open(0);enter.ids['word-input'].value='amulet';enter.ids['word-input'].emit('keydown',{key:'Enter',repeat:true});assert.equal(enter.evaluate('attempts'),0);
  console.log('PASS: held Enter does not consume attempts');
  for(const [w,hgt,scale] of [[1920,1080,1.5],[1280,720,1],[960,540,.75],[640,360,.5],[800,600,.625],[360,640,.28125]]){
    const g=harness({width:w,height:hgt});assert.equal(g.ids['game-stage'].style.transform,`scale(${scale})`);
    const x=parseFloat(g.ids['game-stage'].style.left),y=parseFloat(g.ids['game-stage'].style.top);assert.ok(x>=0&&y>=0);assert.ok(x+1280*scale<=w&&y+720*scale<=hgt);
    // Original centered modal spans x=390..890, y=185..535; CHECK extends to y=560.
    assert.ok(x+390*scale>=0&&x+890*scale<=w&&y+185*scale>=0&&y+560*scale<=hgt);
    assert.equal(g.evaluate('fishElements.every(f => +f.dataset.x >= 0 && +f.dataset.x <= 1100 && +f.dataset.y >= 0 && +f.dataset.y <= 600)'),true);
    g.window.innerWidth=640;g.window.innerHeight=360;g.window.events.resize();assert.equal(g.ids['game-stage'].style.transform,'scale(0.5)');
  }
  assert.match(html,/html, body[^}]*background: transparent/);assert.match(html,/#game-stage[^}]*background: transparent/);assert.match(html,/#game-container[^}]*background: transparent/);assert.match(html,/rgba\(0,0,0,0\.3\)/);assert.match(html,/object-fit: contain/);
  console.log('PASS: stage scaling/coordinate checks at six sizes and resize; transparent CSS and dimming assertions (not rendered browser checks)');
  const sound=harness();await sound.flush();
  for(const name of ['playCorrectSound','playWrongSound','playClickSound','playBubbleSound','playVictorySound']){
    const first=sound.audio.length;sound.evaluate(`${name}()`);const oscillators=sound.audio.slice(first).filter(n=>n.kind==='osc');assert.ok(oscillators.length > 0, name);
    for(const osc of oscillators){const output=osc.to.to;assert.equal(output.kind,'gain');assert.deepEqual(output.gain.events,[['set',.2,0]]);assert.equal(output.to.destination,true);}
  }
  const correct=sound.audio.filter(n=>n.kind==='osc').slice(0,4);assert.deepEqual(correct.map(n=>n.frequency.events[0][1]),[523,659,784,1047]);assert.deepEqual(correct.map(n=>n.started),[0,.1,.2,.30000000000000004]);
  assert.deepEqual(correct[0].to.gain.events,[['set',.08,0],['ramp',.01,.3]]);
  const wrong=sound.audio.filter(n=>n.kind==='osc')[4];assert.equal(wrong.type,'sawtooth');assert.deepEqual(wrong.frequency.events,[['set',200,0],['ramp',100,.3]]);assert.deepEqual(wrong.to.gain.events,[['set',.08,0],['ramp',.01,.3]]);
  console.log('PASS: all five effects use 0.2 output gain; original frequencies, waveforms, envelopes and timing preserved');
  console.log('All automated execution checks passed. Real browser rendering, network and audio device checks remain manual.');
}
main().catch(error=>{console.error(error);process.exitCode=1;});
