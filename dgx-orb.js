/* DGX Agent Orbs · original Canvas 2D artwork · MIT license */
(() => {
  "use strict";
  if (customElements.get("dgx-orb")) return;

  const states = {
    idle:              { label:"Idle", color:[155,188,215], moving:true },
    searching:         { label:"Searching", color:[94,238,207], moving:true },
    drafting:          { label:"Drafting", color:[170,158,255], moving:true },
    "awaiting-approval":{ label:"Awaiting approval", color:[255,197,108] },
    sending:           { label:"Sending", color:[112,202,255], moving:true },
    complete:          { label:"Complete", color:[135,233,169] },
    error:             { label:"Error", color:[255,139,124] }
  };
  const strands = 22, samples = 42, count = strands * samples;
  const tau = Math.PI * 2, duration = 560;
  const motionPreference = matchMedia("(prefers-reduced-motion: reduce)");
  const active = new Set();
  let frame = 0, last = 0;
  const mix = (a,b,t) => a + (b-a)*t;

  function wake() {
    if (!document.hidden && !frame && active.size) frame = requestAnimationFrame(tick);
  }
  function tick(now) {
    frame = 0;
    if (document.hidden) return;
    if (now-last >= 1000/32) {
      last = now;
      for (const orb of active) {
        if (!orb.drawFrame(now)) active.delete(orb);
      }
    }
    wake();
  }
  function recheck() {
    for (const orb of connected) orb.refresh();
  }
  const connected = new Set();
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) { cancelAnimationFrame(frame); frame=0; }
    recheck();
  });
  motionPreference.addEventListener("change", recheck);

  // Every mark keeps its strand and sample index as the figure changes shape.
  function position(state, band, step, time, out, offset) {
    const u = step/(samples-1), v = band/(strands-1), angle = u*tau;
    let x,y,z;
    if (state==="idle" || state==="searching") {
      const lat = (v-.5)*2.94;
      let phi = angle + time*(state==="idle"?.12:.35) + .42*Math.sin(lat*2);
      let r = Math.cos(lat);
      if (state==="searching") {
        const sweep = Math.pow((1+Math.cos(angle+v*2.4-time*.92))/2,8);
        r *= 1+.16*sweep;
        phi += .42*Math.sin(lat*2.3+time*.35);
      }
      x = r*Math.cos(phi); y=Math.sin(lat); z=r*Math.sin(phi);
      const ry=y*.91-z*.415;
      z=y*.415+z*.91; y=ry;
      const rx=x*.94-y*.342;
      y=x*.342+y*.94; x=rx;
      if (state==="searching" && band>=strands-4) {
        const tilt=time*.42+.38;
        const radius=1.085+(band-strands+4)*.021;
        const a=angle*.91 + time*.52;
        const axis=radius*Math.cos(a), cross=radius*.32*Math.sin(a);
        x=axis*Math.cos(tilt)-cross*Math.sin(tilt);
        y=axis*Math.sin(tilt)+cross*Math.cos(tilt);
        z=.70*Math.sin(a);
      }
    } else if (state==="drafting") {
      const theta=angle*1.72+v*2.4+time*.48;
      const r=.57+.27*Math.sin(angle-v*.9);
      x=1.04*(u*2-1)+.12*Math.sin(theta);
      y=r*Math.sin(theta)+(v-.5)*.32;
      z=r*Math.cos(theta);
      const rx=x*.95-y*.31;
      y=x*.31+y*.95; x=rx;
    } else if (state==="sending") {
      const wave = angle + time*1.75;
      x=(u*2-1)*1.10;
      const width=(1-u)*.65+.065;
      y=(2*v-1)*width+.23*Math.sin(wave+v*1.8)*(1-u);
      z=width*Math.sin(tau*v+wave*.55);
      y-=x*.32;
    } else if (band<7) {
      const ring= .88 + band*.019;
      const gap = state==="error"?.13:.015;
      const a = gap + u*(tau - 2*gap);
      x=ring*Math.cos(a); y=ring*Math.sin(a); z=.14*Math.sin(2*a);
    } else {
      const lane=(band-7)/(strands-8)-.5;
      const width=lane*.13;
      if (state==="awaiting-approval") {
        x=(band%2===0?-.23:.23)+width;
        y=(u*2-1)*.46;
      } else if (state==="complete") {
        const elbow=.38;
        x=u<elbow?mix(-.47,-.12,u/elbow):mix(-.12,.52,(u-elbow)/(1-elbow));
        y=(u<elbow?mix(.00,.34,u/elbow):mix(.34,-.40,(u-elbow)/(1-elbow)))+width;
      } else {
        x=(u*2-1)*.40;
        y=(band%2===0?x:-x)+width;
      }
      z=.40;
    }
    out[offset]=x; out[offset+1]=y; out[offset+2]=z;
  }

  class DgxOrb extends HTMLElement {
    static get observedAttributes() { return ["state","paused"]; }
    constructor() {
      super();
      const root=this.attachShadow({mode:"open"});
      root.innerHTML='<style>:host{display:inline-block;width:3rem;height:3rem;vertical-align:middle}canvas{display:block;width:100%;height:100%}</style><canvas aria-hidden="true"></canvas>';
      this.canvas=root.querySelector("canvas");
      this.context=this.canvas.getContext("2d");
      this.points=new Float32Array(count*3);
      this.origin=new Float32Array(count*3);
      this.ink=states.idle.color.slice();
      this.originInk=this.ink.slice();
      this.mode="idle"; this.phase=0; this.transition=0; this.lastPaint=0;
      this.ready=false; this.inView=false;
      this.defaultLabel=null;
    }
    get state() { return Object.hasOwn(states,this.getAttribute("state"))?this.getAttribute("state"):"idle"; }
    set state(value) { this.setAttribute("state",value); }
    get paused() { return this.hasAttribute("paused"); }
    set paused(value) { this.toggleAttribute("paused",Boolean(value)); }
    connectedCallback() {
      connected.add(this);
      if (!this.hasAttribute("role")) this.setAttribute("role","img");
      this.resizeObserver=new ResizeObserver(()=>this.refresh());
      this.resizeObserver.observe(this);
      this.visibilityObserver=new IntersectionObserver(([entry])=>{
        this.inView=entry.isIntersecting;
        this.refresh();
      });
      this.visibilityObserver.observe(this);
      this.refresh();
    }
    disconnectedCallback() {
      connected.delete(this); active.delete(this);
      this.resizeObserver?.disconnect(); this.visibilityObserver?.disconnect();
      this.inView=false; this.lastPaint=0;
    }
    attributeChangedCallback(name) {
      if (name==="state") {
        if (this.state!==this.mode) {
          this.origin.set(this.points); this.originInk=this.ink.slice();
          this.mode=this.state; this.transition=this.ready?duration:0;
        }
      }
      if (this.isConnected) this.refresh();
    }
    refresh() {
      const currentLabel=this.getAttribute("aria-label");
      if (currentLabel===null || currentLabel===this.defaultLabel) {
        this.defaultLabel=states[this.mode].label;
        if (currentLabel!==this.defaultLabel) this.setAttribute("aria-label",this.defaultLabel);
      }
      if (!this.context || !this.inView || document.hidden) {
        active.delete(this); this.lastPaint=0; return;
      }
      const bounds=this.canvas.getBoundingClientRect();
      const dpr=Math.min(devicePixelRatio||1,2);
      const w=Math.round(bounds.width*dpr), h=Math.round(bounds.height*dpr);
      if (!w || !h) { active.delete(this); return; }
      if (this.canvas.width!==w || this.canvas.height!==h) {
        this.canvas.width=w; this.canvas.height=h;
      }
      this.lastPaint=0;
      if (this.drawFrame(performance.now())) { active.add(this); wake(); }
      else active.delete(this);
    }
    drawFrame(now) {
      const config=states[this.mode];
      const still=this.paused || motionPreference.matches;
      const dt=this.lastPaint?Math.min(now-this.lastPaint,80):0;
      this.lastPaint=now;
      if (still) this.transition=0;
      else { this.phase+=dt/1000; this.transition=Math.max(0,this.transition-dt); }
      const t=1-this.transition/duration, ease=t*t*(3-2*t);
      for (let band=0; band<strands; band++) {
        for (let step=0; step<samples; step++) {
          const i=(band*samples+step)*3;
          position(this.mode,band,step,this.phase,this.points,i);
          if (this.transition) for (let j=i;j<i+3;j++) this.points[j]=mix(this.origin[j],this.points[j],ease);
        }
      }
      this.ink=config.color.map((channel,i)=>mix(this.originInk[i],channel,ease));
      this.paint();
      this.ready=true;
      return !still && (config.moving || this.transition>0);
    }
    paint() {
      const ctx=this.context, w=this.canvas.width, h=this.canvas.height;
      const scale=Math.min(w,h)*.395;
      ctx.setTransform(1,0,0,1,0,0); ctx.clearRect(0,0,w,h);
      ctx.setTransform(scale,0,0,scale,w/2,h/2);
      const color=this.ink.map(Math.round).join(",");
      const halo=ctx.createRadialGradient(0,0,0,0,0,1.19);
      halo.addColorStop(0,"rgba("+color+",.09)"); halo.addColorStop(.74,"rgba("+color+",.045)");
      halo.addColorStop(1,"rgba("+color+",0)");
      ctx.fillStyle=halo; ctx.fillRect(-1.2,-1.2,2.4,2.4);
      ctx.strokeStyle="rgba("+color+",.25)"; ctx.fillStyle="rgb("+color+")";
      const dot=Math.max(.0075,.57/scale);
      for(let band=0;band<strands;band++) {
        ctx.globalAlpha=.68; ctx.lineWidth=Math.max(.0035,.30/scale); ctx.beginPath();
        for(let step=0;step<samples;step++) {
          const i=(band*samples+step)*3, z=this.points[i+2], depth=1+z*.11;
          const x=this.points[i]*depth, y=this.points[i+1]*depth;
          if(step) ctx.lineTo(x,y); else ctx.moveTo(x,y);
        }
        ctx.stroke();
        for(let step=band%2;step<samples;step+=2) {
          const i=(band*samples+step)*3, z=this.points[i+2], depth=1+z*.11;
          ctx.globalAlpha=Math.max(.16,Math.min(.95,.50+z*.43));
          ctx.beginPath(); ctx.arc(this.points[i]*depth,this.points[i+1]*depth,dot*(1.35+z*.48),0,tau); ctx.fill();
        }
      }
      ctx.globalAlpha=1;
    }
  }
  customElements.define("dgx-orb",DgxOrb);
})();
