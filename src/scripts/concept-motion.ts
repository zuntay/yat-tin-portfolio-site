// Every scene follows native scrolling in both directions. No wheel or touch capture.
const story = document.querySelector<HTMLElement>('.concept-story');
if (story) {
  const motion = matchMedia('(prefers-reduced-motion: no-preference)');
  const scenes = [...story.querySelectorAll<HTMLElement>('.study-motion,.poster,.construction,.lineup,.spreads,.leaflet figure:first-child,.pit-wipe .studies')];
  const clamp = (n:number) => Math.min(1,Math.max(0,n));
  const wipe = story.querySelector<HTMLElement>('.pit-wipe .studies');
  const pinned = wipe?.querySelector('figure');
  let frame = 0;
  function update() {
    frame = 0;
    const h = window.innerHeight;
    const bounds = scenes.map(scene => scene.getBoundingClientRect());
    const pinTop = pinned ? parseFloat(getComputedStyle(pinned).top) || 0 : 0;
    const pinHeight = pinned?.offsetHeight ?? 0;
    scenes.forEach((scene,i) => {
      const box = bounds[i];
      if (scene === wipe) {
        const travel = Math.max(1,box.height-pinHeight);
        const progress = clamp((pinTop-box.top)/travel);
        scene.style.setProperty('--phase',String(clamp((progress-.1)/.8)));
        return;
      }
      if(scene.matches('.study-motion')) {
        const grip = scene.matches(".grip-study");
        const distance = grip ? .4*h : Math.min(.52*h,box.height*.74+80);
        scene.style.setProperty('--reveal',String(clamp((h-box.top-(grip ? .28*h : 0))/distance)));
        return;
      }
      const sticky = scene.matches('.poster,.construction,.lineup') && h >= 610;
      const p = sticky ? clamp((.12*h-box.top)/Math.max(1,box.height-.76*h)) : clamp((h-box.top)/(.46*h + box.height*.5));
      if (scene.matches('.poster') && h >= 610) {
        const step = p < .35 ? '1' : p < .69 ? '2' : '3';
        if (scene.dataset.step !== step) scene.dataset.step = step;
      }
      const stage = clamp((p-.06)*1.65);
      scene.style.setProperty('--progress',String(p));
      scene.style.setProperty('--phase',String(stage));
      scene.style.setProperty('--fold',String(1-p));
    });
  }
  function queue() { if (!frame) frame=requestAnimationFrame(update); }
  function setup() {
    if(motion.matches) {
      window.addEventListener('scroll',queue,{passive:true});
      window.addEventListener('resize',queue);
      update();
    } else {
      cancelAnimationFrame(frame);
      frame=0;
      window.removeEventListener('scroll',queue);
      window.removeEventListener('resize',queue);
      scenes.forEach(scene => delete scene.dataset.step);
      scenes.forEach(scene=>['--reveal','--progress','--phase','--fold'].forEach(k=>scene.style.removeProperty(k)));
    }
  }
  motion.addEventListener('change',setup);
  setup();
}
