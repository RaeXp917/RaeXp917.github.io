'use strict';

const header = document.querySelector('.mast');
const toggle = document.querySelector('.toggle');
const nav = document.getElementById('nav');
const links = Array.from(nav.querySelectorAll('a'));
const compact = window.matchMedia('(max-width: 900px)');

function setMenu(open) {
  toggle.hidden = !compact.matches;
  nav.hidden = compact.matches && !open;
  toggle.setAttribute('aria-expanded', String(open));
  toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
}

header.classList.add('enhanced');
setMenu(false);
toggle.addEventListener('click', () => setMenu(nav.hidden));
document.addEventListener('click', event => {
  if (compact.matches && !nav.hidden && (!header.contains(event.target) || event.target.closest('a'))) {
    setMenu(false);
  }
});
header.addEventListener('focusout', event => {
  if (compact.matches && !header.contains(event.relatedTarget) && event.relatedTarget) setMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && compact.matches && !nav.hidden) {
    setMenu(false);
    toggle.focus();
  }
});
const resetMenu = () => setMenu(false);
if (compact.addEventListener) compact.addEventListener('change', resetMenu);
else compact.addListener(resetMenu);

const sections = links.map(link => document.getElementById(link.hash.slice(1)));
let active = -1;
let scheduled = false;
function updateNav() {
  scheduled = false;
  const marker = header.offsetHeight + Math.min(140, window.innerHeight * 0.22);
  let current = -1;
  sections.forEach((section, index) => {
    if (section.getBoundingClientRect().top <= marker) current = index;
  });
  if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 3) current = sections.length - 1;
  if (current === active) return;
  if (active >= 0) links[active].removeAttribute('aria-current');
  if (current >= 0) links[current].setAttribute('aria-current', 'location');
  active = current;
}
function scheduleNav() {
  if (!scheduled) {
    scheduled = true;
    requestAnimationFrame(updateNav);
  }
}
window.addEventListener('scroll', scheduleNav, {passive: true});
window.addEventListener('resize', scheduleNav);
document.addEventListener('toggle', scheduleNav, true);
updateNav();

const resumeButton = document.getElementById('toggle-resume-btn');
const resume = document.getElementById('resume-container');
const frame = resume.querySelector('iframe');
const phone = window.matchMedia('(max-width: 768px), (max-width: 1000px) and (max-height: 540px) and (orientation: landscape)');
const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
function updateFrame() {
  if (phone.matches) {
    if (frame.hasAttribute('src')) frame.removeAttribute('src');
  } else if (resume.classList.contains('open') && !frame.hasAttribute('src')) {
    frame.src = frame.dataset.src;
  }
}
if (phone.addEventListener) phone.addEventListener('change', updateFrame);
else phone.addListener(updateFrame);
resumeButton.addEventListener('click', () => {
  const open = resume.classList.toggle('open');
  resumeButton.setAttribute('aria-expanded', String(open));
  resumeButton.textContent = open ? 'Hide My Resume' : 'View My Resume';
  updateFrame();
  if (open) setTimeout(() => {
    if (resume.classList.contains('open')) (phone.matches ? document.getElementById('resume') : resume).scrollIntoView({ behavior: motion.matches ? 'auto' : 'smooth', block:'center' });
  }, motion.matches ? 0 : 300);
});

// The form's regular POST action is also the fallback when JavaScript is unavailable.
const contactForm = document.getElementById('contact-form');
if (contactForm && window.fetch && window.AbortController) {
  const button = contactForm.querySelector('button[type="submit"]');
  const label = button.querySelector('span');
  const status = document.getElementById('contact-status');
  const emailLink = document.querySelector('#contact a[href^="mailto:"]');
  const fields = Array.from(contactForm.querySelectorAll('.form-group input, textarea'));
  const endpoint = new URL(contactForm.action);
  endpoint.pathname = '/ajax' + endpoint.pathname;
  let sending = false;

  function report(state, message) {
    status.dataset.state = state;
    status.textContent = message;
    if (state === 'error') {
      const link = document.createElement('a');
      link.href = emailLink.href;
      link.textContent = 'Email me directly';
      status.append(' ', link);
    }
  }

  contactForm.addEventListener('input', event => {
    event.target.setCustomValidity('');
    if (!sending) report('', '');
  });

  contactForm.addEventListener('submit', async event => {
    event.preventDefault();
    if (sending || contactForm.elements.namedItem('_honey').value) return;
    for (const field of fields) {
      field.setCustomValidity(field.required && !field.value.trim() ? 'Please fill out this field.' : '');
    }
    if (!contactForm.reportValidity()) return;
    const body = Object.fromEntries(new FormData(contactForm));
    for (const field of fields) body[field.name] = body[field.name].trim();

    sending = true;
    button.disabled = true;
    label.textContent = 'SENDING…';
    fields.forEach(field => { field.readOnly = true; });
    report('pending', 'Submitting your message…');
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);
    try {
      const response = await fetch(endpoint.href, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        credentials: 'omit',
        body: JSON.stringify(body),
        signal: controller.signal
      });
      if (!response.ok) throw new Error('Form service rejected the request');
      const result = await response.json();
      const confirmationNeeded = /activat|confirm (your|the) (form|email)|captcha|verif(y|ication)/i.test(result.message || '');
      if (confirmationNeeded || (result.success !== true && result.success !== 'true')) {
        throw new Error('Submission was not confirmed');
      }
      contactForm.reset();
      report('success', 'Thanks! Your message was accepted for delivery.');
    } catch {
      report('error', 'I couldn’t confirm your submission. Your text is still here.');
    } finally {
      clearTimeout(timeout);
      fields.forEach(field => { field.readOnly = false; });
      label.textContent = 'SEND MESSAGE';
      button.disabled = false;
      sending = false;
    }
  });
}
document.getElementById('year').textContent = Math.max(2026, new Date().getFullYear());

// Decorative Kotlin network. All interaction stays with the page.
(() => {
  const canvas = document.getElementById('kotlin-network');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const control = document.getElementById('kotlin-toggle');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const glyphs = ['{ }','?.','->','val','fun','::','?:','it','( )','<>','var'];
  const violet = '150,110,255', lilac = '212,150,255';
  const color = (rgb,alpha) => 'rgba('+rgb+','+alpha+')';
  let width, height, small, nodes, radius, paused = reduced.matches;
  let request = 0, last = 0, time = 0, mouseX = -1000, mouseY = -1000;
  function glow(x,y,r,tone,opacity) {
    const g = ctx.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,color(tone,opacity));
    g.addColorStop(.4,color(tone,opacity*.48));
    g.addColorStop(1,color(tone,0));
    ctx.fillStyle = g;
    ctx.fillRect(x-r,y-r,2*r,2*r);
  }
  function line(x,y,a,b,alpha) {
    ctx.beginPath();
    ctx.moveTo(x,y);
    ctx.lineTo(a,b);
    ctx.strokeStyle = color(violet,alpha);
    ctx.stroke();
  }
  function draw() {
    ctx.clearRect(0,0,width,height);
    nodes.forEach((p,i) => {
      p.x = ((p.x0+time*p.vx)%width+width)%width;
      p.y = ((p.y0+time*p.vy)%height+height)%height;
      const {x,y,k} = p;
      const hover = Math.hypot(x-mouseX,y-mouseY);
      if (hover < 140) line(x,y,mouseX,mouseY,1-hover/140);
      if (p.token) {
        ctx.save();
        ctx.translate(x,y);
        ctx.rotate(.12*Math.sin(time*.4+k));
        const tone = i%2 ? lilac : violet;
        glow(0,0,30,tone,.14);
        ctx.fillStyle = color(tone,.53+.14*Math.sin(k+time*.94));
        ctx.fillText(p.token,0,0);
        ctx.restore();
      } else {
        if (i%3===0) glow(x,y,11,violet,.3);
        ctx.beginPath();
        ctx.arc(x,y,p.r,0,Math.PI*2);
        ctx.fillStyle = color(i%2 ? violet : lilac,.58+.23*Math.sin(k+1.5*time));
        ctx.fill();
      }
      for (let j=0; j<i; j++) {
        const q=nodes[j], dx=p.x-q.x, dy=p.y-q.y;
        if (Math.abs(dx)>=radius || Math.abs(dy)>=radius) continue;
        const d=Math.sqrt(dx*dx+dy*dy);
        const a=p.token?18:0, b=q.token?18:0;
        if (d>=radius || d<=a+b) continue;
        line(p.x-dx*a/d,p.y-dy*a/d,q.x+dx*b/d,q.y+dy*b/d,.48*(1-d/radius));
      }
    });
  }
  function resize() {
    width = Math.max(1,canvas.clientWidth);
    height = Math.max(1,canvas.clientHeight);
    small = width<=740;
    radius = small?115:169;
    const density = Math.min(window.devicePixelRatio || 1,1.6,Math.sqrt(2950000/(width*height)));
    canvas.width = Math.round(width*density);
    canvas.height = Math.round(height*density);
    ctx.setTransform(density,0,0,density,0,0);
    ctx.lineCap = 'round';
    ctx.font = 'bold '+(small?13:16)+'px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    let seed = 4321;
    const random = () => (seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
    const count = Math.min(190,Math.max(25,Math.round(width*height/(small?6800:10200))));
    nodes = Array.from({length:count},(_,i) => ({
      x0:random()*width, y0:random()*height,
      vx:22.2*(random()-.5), vy:22.2*(random()-.5),
      r:(random()*2.6+.4)*.86, k:random()*Math.PI*2,
      token:i%5===0 ? glyphs[(i/5)%glyphs.length] : ''
    }));
    draw();
  }
  function animate(now) {
    if (now-last>=32) {
      if (last) time+=Math.min(now-last,75)*.001;
      last=now;
      draw();
    }
    request=requestAnimationFrame(animate);
  }
  function sync() {
    cancelAnimationFrame(request);
    last=0;
    control.title = paused?'Play background animation':'Pause background animation';
    control.setAttribute('aria-label',control.title);
    control.querySelector('path').setAttribute('d',paused?'M7 4L20 12 7 20Z':'M8 5V19M16 5V19');
    if (!paused && !document.hidden) request=requestAnimationFrame(animate);
  }
  function release() { mouseX=mouseY=-1000; }
  window.addEventListener('pointermove',e=>{
    if (paused || e.pointerType==='touch') return;
    mouseX=e.clientX;
    mouseY=e.clientY;
  },{passive:true});
  document.addEventListener('pointerleave',release);
  window.addEventListener('blur',release);
  window.addEventListener('resize',resize);
  document.addEventListener('visibilitychange',sync);
  control.addEventListener('click',()=>{paused=!paused;release();draw();sync()});
  const updateMotion=()=>{paused=reduced.matches;release();draw();sync()};
  if (reduced.addEventListener) reduced.addEventListener('change',updateMotion);
  else reduced.addListener(updateMotion);
  control.hidden=false;
  resize();
  sync();
})();
