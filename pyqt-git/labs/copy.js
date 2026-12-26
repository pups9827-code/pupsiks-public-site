// Shared by classic docs.js and lazy-loaded laboratory modules.
(() => {
  if (globalThis.copyCode) return;
  const states = new WeakMap();

  globalThis.copyCode = async function copyCode(button, code) {
    const previous = states.get(button);
    if (previous?.pending) return;
    clearTimeout(previous?.timer);
    const state = { label: previous?.label ?? button.textContent, pending: true };
    states.set(button, state);
    button.setAttribute('aria-live', 'polite');
    button.textContent = 'Копирование…';
    const text = code.textContent;
    let result;
    try {
      await navigator.clipboard.writeText(text);
      result = 'Скопировано';
    } catch {
      if (!code.isConnected || code.textContent !== text) {
        result = 'Повторите копирование';
      } else {
        // The builder normally displays the lines on separate cards.
        code.hidden = false;
        const selection = code.getRootNode().getSelection?.() ?? window.getSelection();
        selection?.setBaseAndExtent(code, 0, code, code.childNodes.length);
        result = selection?.toString() === text ? 'Код выделен' : 'Выделите код вручную';
      }
    }
    state.pending = false;
    button.textContent = result;
    state.timer = setTimeout(() => {
      button.textContent = state.label;
      states.delete(button);
    }, 2400);
  };
})();
