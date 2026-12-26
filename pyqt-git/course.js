'use strict';

async function openLab(lab) {
  const id = lab.dataset.lab;
  if (!lab.open || !/^[a-z0-9-]+$/.test(id) || lab.dataset.loading) return;
  lab.dataset.loading = 'true';
  const mount = lab.querySelector('.lab-mount');
  const status = document.createTextNode('Загрузка лаборатории…');
  mount.replaceChildren(status);
  try {
    const { markup, initialize } = await import(`./labs/${id}.js?v=${lab.dataset.attempt || 1}`);
    if (!mount.isConnected) return;
    const host = document.createElement('div');
    host.hidden = true;
    const shadow = host.attachShadow({ mode: 'open' });
    const theme = document.createElement('link');
    theme.rel = 'stylesheet';
    theme.href = './labs/theme.css?v=static2';
    const styles = document.createElement('link');
    styles.rel = 'stylesheet';
    styles.href = `./labs/${id}.css?v=static2`;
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
    const retry = document.createElement('button');
    retry.className = 'lab-retry';
    retry.type = 'button';
    retry.textContent = 'Повторить';
    retry.addEventListener('click', () => openLab(lab));
    mount.replaceChildren('Лаборатория не загрузилась. ', retry);
    lab.dataset.attempt = String(Number(lab.dataset.attempt || 1) + 1);
    delete lab.dataset.loading;
    console.error('Ошибка загрузки лаборатории', id, error);
  }
}

for (const lab of document.querySelectorAll('details[data-lab]')) {
  lab.addEventListener('toggle', () => openLab(lab));
  if (lab.open) openLab(lab);
}
