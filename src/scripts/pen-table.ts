import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

// Four support planes from the convex hull of the October variable-size STEP.
// Each inward normal supports a triangle containing the projected volume centroid.
// Coordinates are millimetres, with the nib along +X.
const poses = [
  [-.059099, -.503207, -.862143],
  [.073491, .528503, -.845744],
  [-.062131, .966586, .248699],
  [.032548, -.569446, .821384],
].map(([x,y,z]) => new T.Vector3(x,y,z).normalize());

export async function mount(root: HTMLElement) {
  const canvas = root.querySelector('canvas')!;
  const output = root.querySelector('output')!;
  const fallback = root.querySelector<HTMLElement>('.fallback')!;
  const buttons = root.querySelectorAll<HTMLButtonElement>('[role=group] button');
  const labels = root.querySelectorAll<HTMLElement>('.contact');
  const view = root.querySelector<HTMLButtonElement>('.view')!;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const context = canvas.getContext('webgl2', {antialias:true});
  if (!context) return;
  const {scene:pen} = await new GLTFLoader().loadAsync('/media/lineform/pen.glb');
  const renderer = new T.WebGLRenderer({canvas,context});
  renderer.setPixelRatio(Math.min(devicePixelRatio,2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(-95,95,40,-40,1,4100);
  const floor = new T.Mesh(new T.PlaneGeometry(6000,6000), new T.MeshStandardMaterial({color:0xfffdf9}));
  floor.rotation.x = -Math.PI/2;
  floor.receiveShadow = true;
  const key = new T.DirectionalLight(0xfff8ee,1.75);
  key.position.set(-60,160,75);
  key.castShadow = true;
  Object.assign(key.shadow.camera,{left:-100,right:100,top:85,bottom:-85,near:10,far:350});
  key.shadow.camera.updateProjectionMatrix();
  key.shadow.mapSize.set(1024,1024);
  key.shadow.normalBias = .06;
  key.shadow.radius = 7;
  scene.add(pen,floor,key,new T.HemisphereLight(0xf3f7ff,0xd1c4b9,1.55));
  const parts = pen.children.map(child => {
    const mesh = child as T.Mesh;
    const metal = ['nib','ball'].includes(mesh.name);
    const dark = ['cone','button'].includes(mesh.name);
    mesh.material = new T.MeshStandardMaterial({
      color: metal ? 0x989999 : dark ? 0x25262a : 0xffffff,
      metalness:metal ? .5 : .03, roughness:metal ? .24 : .48,
    });
    mesh.castShadow = mesh.receiveShadow = true;
    return { name:mesh.name, vertices:mesh.geometry.attributes.position.array, point:new T.Vector3(), low:0 };
  });
  const rings = Array.from({length:3},()=>{
    const ring = new T.Mesh(new T.RingGeometry(5.2,5.85,64),new T.MeshBasicMaterial({color:0xb65d29}));
    ring.rotation.x = -Math.PI/2;
    scene.add(ring);
    return ring;
  });

  const tip = root.querySelector<HTMLElement>('[data-tip]')!;
  const button = root.querySelector<HTMLElement>('[data-button]')!;
  const point = parts.find(p=>p.name==='ball')!;
  const cap = parts.find(p=>p.name==='button')!;
  const rolls = poses.map(n=>Math.atan2(-n.z,n.y));
  let roll = rolls[0];
  const normal = poses[0].clone();
  let yaw = 0, elevation = .24;
  // For each intermediate roll, balance the supporting line on both sides
  // of the mass centre. Intersect the two lowest vertex height functions
  // and repeat if a different pair becomes the support.
  function balance(angle: number) {
    const y = Math.cos(angle), z = -Math.sin(angle);
    let slope = normal.x / Math.hypot(normal.y, normal.z);
    for (let pass=0; pass<8; pass++) {
      let left=Infinity, right=Infinity, lx=0, rx=0;
      for (const {vertices:v} of parts) {
        for (let i=0; i<v.length; i+=3) {
          const x=v[i], h=x*slope + v[i+1]*y + v[i+2]*z;
          if (x<0 && h<left) { left=h; lx=x; }
          if (x>=0 && h<right) { right=h; rx=x; }
        }
      }
      if (Math.abs(left-right)<.0001) break;
      slope += (left-right)/(rx-lx);
    }
    normal.set(slope,y,z).normalize();
  }
  function draw() {
    // Keep the lowest vertex on or above the table throughout each turn.
    let bottom = Infinity;
    for (const part of parts) {
      const v = part.vertices;
      part.low = Infinity;
      for(let j=0;j<v.length;j+=3) {
        const h = v[j]*normal.x + v[j+1]*normal.y + v[j+2]*normal.z;
        if (h < part.low) {
          part.low = h;
          part.point.fromArray(v,j);
        }
      }
      bottom = Math.min(bottom,part.low);
    }
    // Rotate about the long axis without the yaw flip of a shortest-arc quaternion.
    pen.rotation.set(roll, Math.PI, Math.asin(normal.x), 'YZX');
    pen.position.y = -bottom;
    tip.textContent = (point.low-bottom).toFixed(1) + ' mm';
    button.textContent = (cap.low-bottom).toFixed(1) + ' mm';
    const touching = parts.filter(p=>p.low-bottom < .002);
    rings.forEach((ring,i)=>{
      ring.visible = !!touching[i];
      if (ring.visible) {
        ring.position.copy(touching[i].point).applyQuaternion(pen.quaternion);
        ring.position.y = .04;
      }
    });
    camera.position.set(2000*Math.sin(yaw),12+2000*Math.tan(elevation),2000*Math.cos(yaw));
    camera.lookAt(0,12,0);
    renderer.render(scene,camera);
    const visible = new Set<number>();
    labels.forEach((label,i)=>{
      const ring = rings[i];
      if (!ring.visible) { label.textContent = ''; return; }
      const {x,y} = ring.position.clone().project(camera);
      const left = (1+x)*50;
      const pixel = left*canvas.clientWidth/100;
      if ([...visible].some(other=>Math.abs(pixel-other)<32)) {
        label.textContent='';
        return;
      }
      visible.add(pixel);
      label.style.left = left+'%';
      label.style.top = ((1-y)*50+1)+'%';
      label.textContent = touching[i].name;
    });
  }

  let frame = 0;
  let index = 0;
  function settle(next:number) {
    index = next;
    cancelAnimationFrame(frame);
    const start = roll;
    const delta = Math.atan2(Math.sin(rolls[next]-start), Math.cos(rolls[next]-start));
    const angle = T.MathUtils.radToDeg(Math.asin(poses[next].x));
    const caption = (angle>0?'Tip up':'Tip down') + ' · ' + Math.abs(angle).toFixed(1) + '°';
    buttons.forEach((btn,i)=>btn.setAttribute('aria-pressed',String(i===next)));
    const time = performance.now();
    const duration = 480 + 145*Math.abs(delta);
    function animate(now:number) {
      const t = reduced.matches || Math.abs(delta)<.001 ? 1 : Math.min(1,(now-time)/duration);
      if (t===1) {
        normal.copy(poses[next]);
        roll=rolls[next];
        output.value=caption;
      } else {
        roll=start+delta*t*t*(3-2*t);
        balance(roll);
        frame=requestAnimationFrame(animate);
      }
      draw();
    }
    output.value='Rolling…';
    animate(time);
  }

  // Like Touch of Time, one four-second timeline drives both the steps
  // and autoplay. Scroll deltas move it from the current pose.
  const runway = root.parentElement!;
  const playback = root.querySelector<HTMLButtonElement>('.playback')!;
  let position = 0;
  let distance = 0;
  let pinTop = 0;
  let offset = 0;
  let visible = false;
  let paused = false;
  let timer = 0;
  let clock = 0;
  let tick = 0;
  let drag: {x:number; angle:number}|undefined;

  function show(value:number) {
    position = value;
    const next = Math.floor(position);
    if (next !== index) settle(next);
    root.style.setProperty('--fraction',String(paused || reduced.matches ? 1 : position-next));
  }
  function advance(now:number) {
    show((position + Math.max(0,now-tick)/4000) % poses.length);
    tick = now;
    clock = requestAnimationFrame(advance);
  }
  function sync() {
    cancelAnimationFrame(clock);
    if (!visible || document.hidden || reduced.matches || paused || drag || timer) return;
    tick = performance.now();
    clock = requestAnimationFrame(advance);
  }
  function resumeAfterScroll() {
    cancelAnimationFrame(clock);
    clearTimeout(timer);
    timer = window.setTimeout(()=>{ timer=0; sync(); },250);
  }
  function scrollOffset() {
    return T.MathUtils.clamp(pinTop-runway.getBoundingClientRect().top,0,distance);
  }
  function followScroll() {
    if (!distance) return;
    const current = scrollOffset();
    const change = current-offset;
    offset = current;
    if (!change || drag || paused || !visible) return;
    resumeAfterScroll();
    // Leave the final rest a full interval before autoplay wraps.
    const limit = Math.max(position, poses.length - 1);
    show(T.MathUtils.clamp(position + change*poses.length/distance, 0, limit));
  }
  function measure() {
    pinTop = Math.round((innerHeight-root.offsetHeight)/2);
    const pin = !reduced.matches && pinTop>=36;
    distance = pin ? poses.length*Math.max(120,Math.round(innerHeight*.24)) : 0;
    runway.style.setProperty('--pin-top',pinTop+'px');
    runway.style.setProperty('--travel',distance+'px');
    runway.classList.toggle('pinned',pin);
    offset = scrollOffset();
  }
  buttons.forEach((btn,i)=>btn.onclick=()=>{
    show(i);
    resumeAfterScroll();
  });
  playback.onclick=()=>{
    paused=!paused;
    playback.textContent=paused?'Play':'Pause';
    playback.setAttribute('aria-label',paused?'Resume automatic rolling':'Pause automatic rolling');
    show(position);
    sync();
  };
  view.onclick=()=>{
    const side = view.getAttribute('aria-pressed')!=='true';
    view.setAttribute('aria-pressed',String(side));
    yaw=0;
    elevation=side ? .055 : .24;
    draw();
  };
  canvas.onpointerdown=e=>{
    canvas.setPointerCapture(e.pointerId);
    drag={x:e.clientX,angle:yaw};
    sync();
  };
  canvas.onpointermove=e=>{
    if(!drag) return;
    yaw=drag.angle+(e.clientX-drag.x)*Math.PI/canvas.clientWidth;
    view.setAttribute('aria-pressed','false');
    elevation=.24;
    draw();
  };
  canvas.onlostpointercapture=()=>{drag=undefined; resumeAfterScroll();};

  function resize() {
    const {clientWidth:w,clientHeight:h}=canvas;
    renderer.setSize(w,h,false);
    camera.top=95*h/w;
    camera.bottom=-camera.top;
    camera.updateProjectionMatrix();
    draw();
  }
  fallback.remove();
  root.querySelectorAll<HTMLElement>('[hidden]').forEach(el=>{el.hidden=false});
  resize();
  new ResizeObserver(resize).observe(canvas);
  settle(0);
  measure();
  show(0);
  new ResizeObserver(measure).observe(root);
  window.addEventListener('resize',measure);
  window.addEventListener('scroll',followScroll,{passive:true});
  document.addEventListener('visibilitychange',sync);
  reduced.addEventListener('change',()=>{ measure(); show(position); sync(); });
  new IntersectionObserver(([entry])=>{
    visible=entry.intersectionRatio>=.45;
    sync();
  },{threshold:.45}).observe(canvas);
}
