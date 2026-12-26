'use strict';

(() => {
  const atmosphere = document.querySelector('.site-atmosphere');
  const pictureSources = atmosphere.querySelectorAll('source');
  const imageFrame = atmosphere.querySelector('.site-atmosphere-frame');
  const animation = atmosphere.querySelector('img');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const connection = navigator.connection;
  const toggle = document.querySelector('.motion-toggle');
  let paused = false;
  let animationRequested = false;
  let avifFailed = false;
  let drift = 0;
  let frame = 0;

  const clamp = value => Math.max(0, Math.min(1, value));

  function render() {
    frame = 0;
    const staticMode = reducedMotion.matches || Boolean(connection?.saveData);
    toggle.hidden = staticMode;
    const nextDrift = staticMode || paused ? 0 : clamp(window.scrollY / window.innerHeight);
    if (nextDrift !== drift) {
      drift = nextDrift;
      imageFrame.style.setProperty('--atmosphere-drift', drift);
    }

    const shouldAnimate = !document.hidden && !staticMode && !paused;
    if (shouldAnimate === animationRequested) return;
    animationRequested = shouldAnimate;
    if (shouldAnimate) {
      if (!avifFailed) {
        for (const source of pictureSources) source.srcset = source.dataset.srcset;
      }
      animation.src = animation.dataset.src;
    } else {
      atmosphere.classList.remove('has-animation');
      animation.removeAttribute('src');
      for (const source of pictureSources) source.removeAttribute('srcset');
    }
  }

  function scheduleRender() {
    if (!frame) frame = requestAnimationFrame(render);
  }

  toggle.addEventListener('click', () => {
    paused = !paused;
    const label = paused ? 'Продолжить анимацию фона' : 'Приостановить фон';
    toggle.classList.toggle('is-paused', paused);
    toggle.setAttribute('aria-label', label);
    toggle.title = label;
    scheduleRender();
  });
  animation.addEventListener('load', () => {
    if (animationRequested) atmosphere.classList.add('has-animation');
  });
  animation.addEventListener('error', () => {
    atmosphere.classList.remove('has-animation');
    if (animationRequested && !avifFailed) {
      avifFailed = true;
      for (const source of pictureSources) source.removeAttribute('srcset');
    }
  });
  window.addEventListener('scroll', scheduleRender, { passive: true });
  window.addEventListener('resize', scheduleRender, { passive: true });
  window.addEventListener('pageshow', scheduleRender);
  document.addEventListener('visibilitychange', () => {
    cancelAnimationFrame(frame);
    render();
  });
  reducedMotion.addEventListener('change', scheduleRender);
  connection?.addEventListener('change', scheduleRender);
  scheduleRender();
})();
