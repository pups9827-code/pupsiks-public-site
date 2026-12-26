'use strict';

// Only the directory index needs to translate pre-static chapter URLs.
(() => {
  const slugs = document.currentScript.dataset.slugs.split(' ');
  const [legacy, anchor] = location.hash.slice(1).split('/');
  const query = new URL(location.href).searchParams.get('chapter');
  const slug = slugs.includes(query) ? query : legacy;
  if (!slugs.includes(slug)) return;
  const target = new URL(slug + '.html', location.href);
  target.hash = query ? location.hash : (anchor || '');
  location.replace(target.href);
})();
