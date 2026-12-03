import { inkRanges, inInkRange } from '../lib/hero-ink';
/** A text-only cloth mesh. Semantic HTML is the fallback and accessible source. */
export interface HeroFabricRaster {
  canvas: HTMLCanvasElement;
  engraved: HTMLCanvasElement;
  mask: HTMLCanvasElement;
  glyphs: { character: string; x: number; y: number; width: number; height: number }[];
  width: number;
  height: number;
  scale: number;
}
const fabric = document.querySelector<HTMLElement>('[data-hero-fabric]');
const copy = document.querySelector<HTMLElement>('[data-hero-copy]');
const canvas = document.querySelector<HTMLCanvasElement>('[data-fabric-canvas]');
if (fabric && copy && canvas) void initialise(fabric, copy, canvas);

async function initialise(host: HTMLElement, source: HTMLElement, canvas: HTMLCanvasElement) {
  const retention: {always: string[]; afterDust: string[]} = JSON.parse(host.dataset.inkRetention || '{"always":[],"afterDust":[]}');
  if (!document.documentElement.classList.contains('home-entrance')) return;
  const preference = matchMedia('(prefers-reduced-motion: reduce)');
  const motionAllowed=()=>host.dataset.motion === 'enabled' || !preference.matches;
  const gl = canvas.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: false });
  if (!gl) return;
  const vertex = `attribute vec2 uv; varying vec2 tex; uniform float time; uniform vec2 size; uniform vec2 pointer; uniform float gust; uniform float wave;
    void main(){tex=uv; float anchor=sin(3.14159265*uv.x); float breeze=sin(uv.x*10.0-time*1.35+uv.y*2.0)*4.0 + sin(uv.x*17.0-time*1.9)*1.4;
    float touch=exp(-distance(uv,pointer)*7.0)*sin(uv.x*18.0-time*3.0)*gust*9.0;
    vec2 position=vec2(uv.x*2.0-1.0,1.0-uv.y*2.0); position.y+=(breeze+touch)*anchor*wave*2.0/size.y;
    position.x+=sin(uv.x*9.0-time*1.1+uv.y*3.0)*anchor*wave*1.5/size.x; gl_Position=vec4(position,0.,1.); }`;
  const fragment = `precision mediump float; varying vec2 tex; uniform sampler2D lettering; uniform sampler2D engraving; uniform sampler2D retainedInk; uniform float fill; uniform float dust; uniform vec2 paragraphs[3];
    float noise(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
    void main(){vec4 base=texture2D(engraving,tex); vec4 ink=texture2D(lettering,tex);
    float row=tex.y; for(int i=0;i<3;i++){if(tex.y>=paragraphs[i].x && tex.y<=paragraphs[i].y)row=(tex.y-paragraphs[i].x)/max(.001,paragraphs[i].y-paragraphs[i].x);}
    float liquid=1.0-smoothstep(fill-.025,fill+.025,row+.009*sin(tex.x*25.0));
    if(fill>=1.0)liquid=1.0; if(fill<=0.0)liquid=0.0;
    float gone=step(noise(floor(tex*vec2(900.,600.))),clamp(dust*1.4-(1.0-tex.y)*.4,0.,1.));
    if(dust<=0.0)gone=0.0;vec4 keep=texture2D(retainedInk,tex);gl_FragColor=mix(base,ink,max(keep.g,liquid*(1.0-gone*(1.0-keep.r))));}`;
  function compile(type: number, code: string) {
    const shader = gl!.createShader(type);
    if (!shader) throw new Error('No shader');
    gl!.shaderSource(shader, code); gl!.compileShader(shader);
    if (!gl!.getShaderParameter(shader, gl!.COMPILE_STATUS)) throw new Error('Shader unavailable');
    return shader;
  }
  try {
    const program = gl.createProgram(); if (!program) return;
    gl.attachShader(program, compile(gl.VERTEX_SHADER, vertex));
    gl.attachShader(program, compile(gl.FRAGMENT_SHADER, fragment)); gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
    gl.useProgram(program);
    const vertices: number[] = [];
    const columns = 128, rows = 8;
    for (let y=0;y<rows;y++) for (let x=0;x<columns;x++) {
      const a=x/columns,b=y/rows,c=(x+1)/columns,d=(y+1)/rows;
      vertices.push(a,b,c,b,a,d,a,d,c,b,c,d);
    }
    const buffer = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vertices), gl.STATIC_DRAW);
    const attribute=gl.getAttribLocation(program,'uv'); gl.enableVertexAttribArray(attribute); gl.vertexAttribPointer(attribute,2,gl.FLOAT,false,0,0);
    const texture=gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D,texture);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
    const engravedTexture=gl.createTexture();
    gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,engravedTexture);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.uniform1i(gl.getUniformLocation(program,'lettering'),0);gl.uniform1i(gl.getUniformLocation(program,'engraving'),1);
    const retainedTexture=gl.createTexture();gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,retainedTexture);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.uniform1i(gl.getUniformLocation(program,'retainedInk'),2);
    const waveUniform=gl.getUniformLocation(program,'wave');
    const fillUniform=gl.getUniformLocation(program,'fill'),dustUniform=gl.getUniformLocation(program,'dust');
    const timeUniform=gl.getUniformLocation(program,'time'), sizeUniform=gl.getUniformLocation(program,'size');
    const pointerUniform=gl.getUniformLocation(program,'pointer'), gustUniform=gl.getUniformLocation(program,'gust');
    let width=1,height=1,ready=false,inView=true,paused=false,frame=0,last=0,elapsed=0,gust=0;
    let pointer=[.5,.5];
    function rasterise() {
      const box=host.getBoundingClientRect(); width=box.width;height=box.height;
      if (!width || !height) return;
      const limit=gl!.getParameter(gl!.MAX_TEXTURE_SIZE) as number;
      const scale=Math.min(devicePixelRatio || 1,2,limit/Math.max(width,height));
      const drawing=document.createElement('canvas'); drawing.width=Math.round(width*scale);drawing.height=Math.round(height*scale);
      const engraved=document.createElement('canvas');engraved.width=drawing.width;engraved.height=drawing.height;const engravedContext=engraved.getContext('2d');if(!engravedContext)return;engravedContext.scale(scale,scale);engravedContext.textBaseline='top';
      const mask=document.createElement('canvas');mask.width=drawing.width;mask.height=drawing.height;
      const context=drawing.getContext('2d'), maskContext=mask.getContext('2d'); if (!context || !maskContext) return;
      const retained=document.createElement('canvas');retained.width=drawing.width;retained.height=drawing.height;const retainedContext=retained.getContext('2d');if(!retainedContext)return;retainedContext.scale(scale,scale);retainedContext.textBaseline='top';
      const glyphs: HeroFabricRaster['glyphs']=[];
      context.scale(scale,scale);context.textBaseline='top';
      maskContext.scale(scale,scale);maskContext.textBaseline='top';maskContext.fillStyle='#000';
      const paragraphRanges:number[]=[];
      for (const block of source.querySelectorAll<HTMLElement>('h1,p')) {
        const bounds=block.getBoundingClientRect();paragraphRanges.push((bounds.top-box.top)/height,(bounds.bottom-box.top)/height);
        const style=getComputedStyle(block); context.font=`${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;context.fillStyle='#000002';
        maskContext.font=context.font;engravedContext.font=context.font;retainedContext.font=context.font;
        (context as CanvasRenderingContext2D & {letterSpacing:string}).letterSpacing=style.letterSpacing;
        (engravedContext as CanvasRenderingContext2D & {letterSpacing:string}).letterSpacing=style.letterSpacing;
        (maskContext as CanvasRenderingContext2D & {letterSpacing:string}).letterSpacing=style.letterSpacing;
        (retainedContext as CanvasRenderingContext2D & {letterSpacing:string}).letterSpacing=style.letterSpacing;
        const text=block.textContent || '';
        const walker=document.createTreeWalker(block,NodeFilter.SHOW_TEXT);
        let node:Node|null,baseOffset=0;
        const always=inkRanges(text,retention.always),keep=inkRanges(text,[...retention.always,...retention.afterDust]);
        // Per-glyph positions preserve browser wrapping at dashes and narrow widths.
        while((node=walker.nextNode())) {
        let index=0;
        for (const character of node.textContent || '') {
          const start=index;index+=character.length;
          if (/\s/.test(character)) continue;
          const range=document.createRange();range.setStart(node,start);range.setEnd(node,index);
          const rect=range.getBoundingClientRect(), x=rect.left-box.left,y=rect.top-box.top;
          // Keywords are live HTML throughout the opening; do not duplicate them on the mesh.
          if(inInkRange(baseOffset+start,keep))continue;
          // Letterpress lighting: dark upper-left recess, fine lower-right paper lip.
          context.shadowColor='transparent';context.fillStyle='rgba(255,255,255,.95)';context.fillText(character,x+.6,y+.85);
          context.fillStyle='#000002';context.shadowColor='rgba(16,25,36,.55)';context.shadowBlur=.45*scale;
          context.shadowOffsetX=-.45*scale;context.shadowOffsetY=-.65*scale;context.fillText(character,x,y);
          engravedContext.shadowColor='transparent';engravedContext.fillStyle='rgba(255,255,255,.95)';engravedContext.fillText(character,x+.6,y+.85);engravedContext.fillStyle='#e6e9ef';engravedContext.shadowColor='rgba(16,25,36,.55)';engravedContext.shadowBlur=.45*scale;engravedContext.shadowOffsetX=-.45*scale;engravedContext.shadowOffsetY=-.65*scale;engravedContext.fillText(character,x,y);
          if(inInkRange(baseOffset+start,keep)){retainedContext.fillStyle=inInkRange(baseOffset+start,always)?'#ffff00':'#ff0000';retainedContext.fillText(character,x,y);}else maskContext.fillText(character,x,y);
          glyphs.push({character,x,y,width:rect.width,height:rect.height});
        }
        baseOffset+=(node.textContent || '').length;
        }
      }
      canvas.width=drawing.width;canvas.height=drawing.height;gl!.viewport(0,0,canvas.width,canvas.height);
      gl!.activeTexture(gl!.TEXTURE0);gl!.bindTexture(gl!.TEXTURE_2D,texture);gl!.texImage2D(gl!.TEXTURE_2D,0,gl!.RGBA,gl!.RGBA,gl!.UNSIGNED_BYTE,drawing);
      gl!.activeTexture(gl!.TEXTURE1);gl!.bindTexture(gl!.TEXTURE_2D,engravedTexture);gl!.texImage2D(gl!.TEXTURE_2D,0,gl!.RGBA,gl!.RGBA,gl!.UNSIGNED_BYTE,engraved);
      gl!.activeTexture(gl!.TEXTURE2);gl!.bindTexture(gl!.TEXTURE_2D,retainedTexture);gl!.texImage2D(gl!.TEXTURE_2D,0,gl!.RGBA,gl!.RGBA,gl!.UNSIGNED_BYTE,retained);
      // Dust particles can sample exact glyph alpha without halo/shadow pixels.
      host.dispatchEvent(new CustomEvent<HeroFabricRaster>('hero:fabric-raster',{detail:{canvas:drawing,engraved,mask,glyphs,width,height,scale}}));
      gl!.uniform2fv(gl!.getUniformLocation(program,'paragraphs[0]'),new Float32Array(paragraphRanges));
      ready=true;host.classList.toggle('is-ready',motionAllowed());schedule();
    }
    function draw(now: number) {
      frame=0;const delta=last ? Math.min((now-last)/1000,.05):0;last=now;
      if (!paused) { elapsed+=delta;gust*=Math.exp(-delta*1.8); }
      gl!.clearColor(0,0,0,0);gl!.clear(gl!.COLOR_BUFFER_BIT);
      gl!.uniform1f(waveUniform,Number(host.dataset.wave ?? 0));
      gl!.uniform1f(fillUniform,Number(host.dataset.inkFill ?? 1));gl!.uniform1f(dustUniform,Number(host.dataset.inkDust ?? 1));
      gl!.uniform1f(timeUniform,elapsed);gl!.uniform2f(sizeUniform,width,height);gl!.uniform2f(pointerUniform,pointer[0],pointer[1]);gl!.uniform1f(gustUniform,gust);
      gl!.drawArrays(gl!.TRIANGLES,0,vertices.length/2);
      if (!paused) schedule();
    }
    function schedule() { if (document.documentElement.classList.contains('home-entrance') && !frame && ready && inView && !document.hidden && motionAllowed()) frame=requestAnimationFrame(draw); }
    function stop() { cancelAnimationFrame(frame);frame=0;last=0; }
    host.addEventListener('pointermove',event=>{const b=host.getBoundingClientRect();pointer=[(event.clientX-b.left)/width,(event.clientY-b.top)/height];gust=Math.min(gust+.08,1);schedule();},{passive:true});
    host.addEventListener('pointerdown',()=>{gust=1.5;schedule();},{passive:true});
    host.addEventListener('keydown',event=>{if(event.code==='Space'||event.code==='Escape'){event.preventDefault();paused=event.code==='Escape'||!paused;stop();if(!paused)schedule();}});
    preference.addEventListener('change',()=>{stop();host.classList.toggle('is-ready',ready&&motionAllowed());schedule();});
    document.addEventListener('visibilitychange',()=>{stop();schedule();});
    const observer=new IntersectionObserver(([entry])=>{inView=entry.isIntersecting;stop();schedule();});observer.observe(host);
    canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();stop();ready=false;host.classList.remove('is-ready');});
    host.addEventListener('hero:interactive',()=>{stop();ready=false;host.classList.remove('is-ready');});
    window.addEventListener('pagehide',stop);window.addEventListener('pageshow',schedule);
    await document.fonts.ready;
    const type=getComputedStyle(source.querySelector('h1')!);
    await document.fonts.load(`${type.fontWeight} ${type.fontSize} ${type.fontFamily}`);
    new ResizeObserver(rasterise).observe(host);rasterise();
  } catch { host.classList.remove('is-ready'); }
}
