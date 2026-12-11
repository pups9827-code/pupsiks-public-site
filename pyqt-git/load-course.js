'use strict';

(() => {
  const modules = window.__PUPSIKS_COURSE__;
  const chapters = modules.flatMap(module => module.chapters);
  const [legacySlug, legacyAnchor] = location.hash.slice(1).split('/');
  const legacyChapter = chapters.find(item => item.slug === legacySlug);
  const url = new URL(location.href);
  const requestedChapter = url.searchParams.get('chapter');
  const chapter = chapters.find(item => item.slug === requestedChapter) || legacyChapter || chapters[0];
  if (!requestedChapter && legacyChapter) {
    url.searchParams.set('chapter', chapter.slug);
    url.hash = legacyAnchor || '';
    history.replaceState(null, '', url);
  }
  window.__PUPSIKS_LESSON__ = { modules, chapters, chapter };

  // Fetch in parallel, then render the chapter before enhancing the document.
  const courseURL = document.currentScript.src;
  for (const source of [chapter.script, 'course.js?v=chapter1', '../python/docs.js?v=docs-perf1']) {
    const script = document.createElement('script');
    script.async = false;
    script.src = new URL(source, courseURL);
    document.head.append(script);
  }
})();
