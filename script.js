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

// --- Contact Form Submission ---
const contactForm = document.getElementById('contact-form');
if (contactForm) {
    contactForm.addEventListener('submit', (e) => {
        e.preventDefault(); // Prevent the default form submission (page reload)

        // Here you would typically send the form data to a backend or a service like EmailJS

        // For now, we'll just show a confirmation and reset the form
        alert('Thank you for your message! I will get back to you shortly.');
        contactForm.reset();
    });
}
document.getElementById('year').textContent = Math.max(2026, new Date().getFullYear());
