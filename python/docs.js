'use strict';

const captions = document.querySelectorAll('.example > figcaption');

if (captions.length && typeof globalThis.copyCode === 'function') {
  const template = document.createElement('button');
  template.type = 'button';
  template.className = 'copy-code';
  template.textContent = 'Копировать';
  for (const caption of captions) caption.append(template.cloneNode(true));

  document.addEventListener('click', async (event) => {
    const button = event.target.closest('.example button.copy-code');
    if (!button) return;

    const code = button.closest('.example').querySelector('code');
    await globalThis.copyCode(button, code);
  });
}

const links = [...document.querySelectorAll('.chapters a[href^="#"]')];
const linksBySection = new Map();
for (const link of links) {
  const id = link.hash.slice(1);
  if (!linksBySection.has(id)) linksBySection.set(id, []);
  linksBySection.get(id).push(link);
}
const sections = linksBySection.size
  ? [...document.querySelectorAll('main [id]')].filter((section) => linksBySection.has(section.id))
  : [];
const noActiveLinks = [];
let activeLinks = links.filter((link) => link.hasAttribute('aria-current'));
let activeSectionIndex;

function updateNavigation() {
  // The headings and lesson cards follow document order. Most scroll events
  // stay within the current section, so check its boundaries first.
  if (activeSectionIndex !== undefined) {
    const current = sections[activeSectionIndex];
    const next = sections[activeSectionIndex + 1];
    if ((!current || current.getBoundingClientRect().top <= 92) &&
        (!next || next.getBoundingClientRect().top > 92)) return;
  }

  let start = 0;
  let end = sections.length;
  while (start < end) {
    const middle = (start + end) >>> 1;
    if (sections[middle].getBoundingClientRect().top <= 92) start = middle + 1;
    else end = middle;
  }
  activeSectionIndex = start - 1;
  const nextLinks = linksBySection.get(sections[activeSectionIndex]?.id) ?? noActiveLinks;
  if (nextLinks === activeLinks) return;

  for (const link of activeLinks) {
    if (!nextLinks.includes(link)) link.removeAttribute('aria-current');
  }
  for (const link of nextLinks) {
    if (!activeLinks.includes(link)) link.setAttribute('aria-current', 'location');
  }
  activeLinks = nextLinks;
}

if (sections.length) {
  window.addEventListener('scroll', updateNavigation, { passive: true });
  updateNavigation();
}

const revealBlocks = document.querySelectorAll('.lesson-body > *, .lesson-list > li');
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');

if (revealBlocks.length) {
  const page = document.documentElement;
  const overview = document.querySelector('.overview');
  const canObserve = 'IntersectionObserver' in window;

  // This deferred script runs with a complete DOM. Never gate the lesson on window.load.
  if (canObserve && !reduceMotion.matches) {
    const delays = ['0ms', 'var(--intro-lead-delay)', 'var(--intro-description-delay)', 'var(--intro-footer-delay)'];
    let firstBatch = true;
    const observer = new IntersectionObserver(entries => {
      let lead = '0ms';
      if (firstBatch && overview) {
        const overviewBounds = overview.getBoundingClientRect();
        if (overviewBounds.bottom > 0 && overviewBounds.top < innerHeight) {
          lead = 'var(--intro-footer-delay)';
        }
        firstBatch = false;
      }
      let step = 0;
      for (const { target, isIntersecting } of entries) {
        if (isIntersecting && !target.classList.contains('revealing')) {
          target.style.setProperty('--reveal-delay', `calc(${lead} + ${delays[step]})`);
          step = Math.min(step + 1, delays.length - 1);
          target.classList.add('revealing');
          observer.unobserve(target);
        }
      }
    });
    for (const block of revealBlocks) observer.observe(block);
    page.classList.add('lesson-reveal');
  }

  window.addEventListener('pageshow', event => {
    if (event.persisted) updateNavigation();
  });
}
