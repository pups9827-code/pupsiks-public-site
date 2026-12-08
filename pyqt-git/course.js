const DATA = window.__PUPSIKS_DOCS__;
const allChapters = DATA.manifest.modules.flatMap(module => module.chapters);
const widgetIds = new Set(allChapters.flatMap(chapter => chapter.widgets));
const root = document.getElementById('articleRoot');
function escapeHtml(s) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function inlineMd(text) {
  const pattern = /`([^`]+)`|\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)|\*\*([^*]+)\*\*|\*([^*]+)\*|\$([^$]+)\$/g;
  let html = '';
  let offset = 0;
  for (const match of text.matchAll(pattern)) {
    const [token, code, label, url, strong, emphasis, math] = match;
    html += escapeHtml(text.slice(offset, match.index));
    if (code || math) html += `<code>${escapeHtml(code || math)}</code>`;
    if (label) html += `<a href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(label)}</a>`;
    if (strong) html += `<strong>${inlineMd(strong)}</strong>`;
    if (emphasis) html += `<em>${inlineMd(emphasis)}</em>`;
    offset = match.index + token.length;
  }
  return html + escapeHtml(text.slice(offset));
}

function renderMermaidOffline(code) {
  const lines = code.split('\n').map(l => l.trim()).filter(Boolean);
  const steps = [];
  lines.slice(1).forEach(l => {
    const clean = l.replace(/\[[^\]]*\]/g, m => m.slice(1, -1).replace(/"/g, ''))
                   .replace(/\|[^|]*\|/g, m => ` (${m.slice(1, -1)}) `)
                   .replace(/-->|-\.->/g, ' → ');
    if (clean && !clean.startsWith('{') && !clean.startsWith('}')) steps.push(clean);
  });
  return `<div class="diagram-box">
    <div class="diagram-head">Схема / Диаграмма (${escapeHtml(lines[0] || 'diagram')})</div>
    <div class="flow-pills">${steps.map(s => `<div class="flow-step">${escapeHtml(s)}</div>`).join('')}</div>
  </div>`;
}

function renderMarkdown(md) {
  const lines = md.split('\n');
  let html = '';
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    // Fenced code blocks
    if (line.startsWith('```')) {
      const lang = line.slice(3).trim() || 'text';
      i++;
      const buf = [];
      while (i < lines.length && !lines[i].startsWith('```')) {
        buf.push(lines[i]);
        i++;
      }
      i++;
      const codeText = buf.join('\n');
      if (lang === 'svg') {
        html += '<img class="chapter-diagram" src="geometry.svg" alt="Оси экрана, положение окна и координаты кнопки внутри окна" loading="lazy">';
      } else if (lang === 'mermaid') {
        html += renderMermaidOffline(codeText);
      } else {
        html += `<figure class="example">
          <figcaption class="label">${escapeHtml(lang)}</figcaption>
          <pre><code>${escapeHtml(codeText)}</code></pre>
        </figure>`;
      }
      continue;
    }

    // Directives :::callout or :::widget
    if (line.startsWith(':::callout') || line.startsWith(':::widget')) {
      const isWidget = line.startsWith(':::widget');
      const attrs = {};
      line.replace(/(\w+)="([^"]*)"/g, (_, k, v) => { attrs[k] = v; });
      i++;
      const buf = [];
      while (i < lines.length && lines[i].trim() !== ':::') {
        buf.push(lines[i]);
        i++;
      }
      i++;
      if (isWidget && widgetIds.has(attrs.id)) {
        const description = buf.join(' ').trim();
        html += `<details class="chapter-lab" data-lab="${escapeHtml(attrs.id)}">
          <summary>${escapeHtml(attrs.title || 'Лаборатория')}</summary>
          ${description ? `<p>${inlineMd(description)}</p>` : ''}
          <div class="lab-mount" role="status"></div>
        </details>`;
      } else {
        const type = attrs.type || 'tip';
        const title = attrs.title || type.toUpperCase();
        html += `<div class="callout ${escapeHtml(type)}">
          <div class="callout-title">${escapeHtml(title)}</div>
          <div>${renderMarkdown(buf.join('\n'))}</div>
        </div>`;
      }
      continue;
    }

    // Horizontal rule
    if (/^---+$/.test(line.trim())) {
      html += '<hr>';
      i++;
      continue;
    }

    // Headings
    const hm = line.match(/^(#{1,3})\s+(.*)$/);
    if (hm) {
      const lvl = hm[1].length;
      let title = hm[2].trim();
      let idAttr = '';
      const idm = title.match(/\{#([^}]+)\}\s*$/);
      if (idm) {
        idAttr = ` id="${escapeHtml(idm[1])}"`;
        title = title.replace(/\{#([^}]+)\}\s*$/, '').trim();
      }
      if (lvl > 1) html += `<h${lvl}${idAttr}>${inlineMd(title)}</h${lvl}>`;
      i++;
      continue;
    }

    // Tables
    if (line.trim().startsWith('|') && i + 1 < lines.length && /^\s*\|[\s:|-]+\|\s*$/.test(lines[i + 1])) {
      const parseRow = (r) => r.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map(c => c.trim());
      const headers = parseRow(line);
      i += 2;
      const rows = [];
      while (i < lines.length && lines[i].trim().startsWith('|')) {
        rows.push(parseRow(lines[i]));
        i++;
      }
      html += '<div class="chapter-table"><table class="md-tbl"><thead><tr>' + headers.map(h => `<th>${inlineMd(h)}</th>`).join('') + '</tr></thead><tbody>';
      rows.forEach(r => {
        html += '<tr>' + r.map(c => `<td>${inlineMd(c)}</td>`).join('') + '</tr>';
      });
      html += '</tbody></table></div>';
      continue;
    }

    // Lists
    if (/^(\s*)([-*]|\d+\.)\s+/.test(line)) {
      const isOl = /^\s*\d+\.\s+/.test(line);
      const tag = isOl ? 'ol' : 'ul';
      html += `<${tag}>`;
      while (i < lines.length && /^(\s*)([-*]|\d+\.)\s+/.test(lines[i])) {
        const txt = lines[i].replace(/^(\s*)([-*]|\d+\.)\s+/, '');
        html += `<li>${inlineMd(txt)}</li>`;
        i++;
      }
      html += `</${tag}>`;
      continue;
    }

    // Block math $$ ... $$
    if (line.trim().startsWith('$$')) {
      html += `<div class="callout info"><div class="callout-title">Формула</div><code>${escapeHtml(line.trim().replace(/^\$\$|\$\$$/g, ''))}</code></div>`;
      i++;
      continue;
    }

    // Empty line
    if (!line.trim()) {
      i++;
      continue;
    }

    // Paragraph
    const pBuf = [line.trim()];
    i++;
    while (i < lines.length && lines[i].trim() && !/^(#{1,3}\s|```|:::|\||---|\s*[-*]\s|\s*\d+\.\s)/.test(lines[i])) {
      pBuf.push(lines[i].trim());
      i++;
    }
    html += `<p>${inlineMd(pBuf.join(' '))}</p>`;
  }

  return html;
}

function chapterLink(chapter, text, className = '') {
  const link = document.createElement('a');
  link.href = `?chapter=${encodeURIComponent(chapter.slug)}`;
  link.className = className;
  link.textContent = text;
  return link;
}

const [legacySlug, legacyAnchor] = location.hash.slice(1).split('/');
const legacyChapter = allChapters.find(chapter => chapter.slug === legacySlug);
const requestedChapter = new URLSearchParams(location.search).get('chapter');
const chapter = allChapters.find(item => item.slug === requestedChapter) || legacyChapter || allChapters[0];

if (!requestedChapter && legacyChapter) {
  const url = new URL(location.href);
  url.searchParams.set('chapter', chapter.slug);
  url.hash = legacyAnchor || '';
  history.replaceState(null, '', url);
}

document.title = `${chapter.title} — pupsiks`;
document.getElementById('chapterTitle').textContent = chapter.title;
document.getElementById('chapterSummary').textContent = chapter.subtitle;
root.innerHTML = renderMarkdown(DATA.chapters[chapter.id]);

const module = DATA.manifest.modules.find(item => item.chapters.includes(chapter));
const topic = document.querySelector(`#navList [data-topic="${module.id}"]`);
topic.setAttribute('aria-current', 'true');
const back = document.getElementById('courseBack');
back.href = topic.href;
back.textContent = `Документация / ${topic.textContent}`;

const index = allChapters.indexOf(chapter);
const previous = allChapters[index - 1];
const next = allChapters[index + 1];
const pager = document.getElementById('pager');
const previousLink = previous
  ? chapterLink(previous, '← К предыдущему уроку', 'chapter-next')
  : document.createElement('a');
if (!previous) {
  previousLink.href = '../python/lessons/class-design.html';
  previousLink.className = 'chapter-next';
  previousLink.textContent = '← К предыдущему уроку';
}
previousLink.rel = 'prev';
pager.append(previousLink);

if (next) {
  const nextLink = chapterLink(next, 'К следующему уроку →', 'chapter-next');
  nextLink.rel = 'next';
  pager.append(nextLink);
}

if (location.hash) {
  window.addEventListener('load', () => {
    document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: 'instant' });
  }, { once: true });
}

root.addEventListener('toggle', async event => {
  const lab = event.target;
  const id = lab.dataset.lab;
  if (!lab.open || !widgetIds.has(id) || lab.dataset.loading) return;
  lab.dataset.loading = 'true';
  const mount = lab.querySelector('.lab-mount');
  const status = document.createTextNode('Загрузка лаборатории…');
  mount.replaceChildren(status);
  try {
    const { markup, initialize } = await import(`./labs/${id}.js`);
    if (!mount.isConnected) return;
    const host = document.createElement('div');
    host.hidden = true;
    const shadow = host.attachShadow({ mode: 'open' });
    const theme = document.createElement('link');
    theme.rel = 'stylesheet';
    theme.href = './labs/theme.css';
    const styles = document.createElement('link');
    styles.rel = 'stylesheet';
    styles.href = `./labs/${id}.css`;
    const ready = Promise.all([theme, styles].map(link => new Promise((resolve, reject) => {
      link.addEventListener('load', resolve, { once: true });
      link.addEventListener('error', reject, { once: true });
    })));
    shadow.innerHTML = markup;
    shadow.prepend(theme, styles);
    mount.append(host);
    await ready;
    initialize(shadow);
    status.remove();
    mount.removeAttribute('role');
    host.hidden = false;
  } catch (error) {
    mount.textContent = 'Лаборатория не загрузилась. Закрой и открой её снова.';
    delete lab.dataset.loading;
    console.error('Ошибка загрузки лаборатории', id, error);
  }
}, true);

