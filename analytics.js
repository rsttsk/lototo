(() => {
  const endpoint = new URL('analytics.php', document.currentScript.src);
  const visit = crypto.randomUUID();

  function record(event, value) {
    const body = JSON.stringify({visit, event, value});
    if (!navigator.sendBeacon?.(endpoint, body)) {
      fetch(endpoint, {method: 'POST', body, keepalive: true}).catch(() => {});
    }
  }

  record('page_open');

  const seen = new Set();
  const sections = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (document.hidden || entry.intersectionRatio < 0.5 || seen.has(entry.target)) continue;
      seen.add(entry.target);
      record('section_view', entry.target.id || 'hero');
      sections.unobserve(entry.target);
    }
  }, {threshold: 0.5});
  const blocks = document.querySelectorAll('main > section');
  blocks.forEach(section => sections.observe(section));

  document.querySelector('.header-order').addEventListener('click', () => record('order_click', 'header'));
  document.querySelector('.hero .actions a').addEventListener('click', () => record('order_click', 'hero'));
  document.querySelector('#price a[href^="https://t.me/"]').addEventListener('click', () => record('contact_click', 'telegram'));
  document.querySelector('#price a[href^="https://max.ru/"]').addEventListener('click', () => record('contact_click', 'max'));
  document.querySelectorAll('#faq details').forEach((question, index) => {
    question.addEventListener('toggle', () => {
      if (question.open) record('faq_open', index + 1);
    });
  });

  let visibleSince = document.hidden ? null : performance.now();
  let total = 0;
  let lastSent = -1;

  function sendTime() {
    const elapsed = visibleSince === null ? 0 : performance.now() - visibleSince;
    const seconds = Math.floor((total + elapsed) / 1000);
    if (seconds === lastSent) return;
    lastSent = seconds;
    record('visible_time', seconds);
  }

  function pause() {
    if (visibleSince !== null) total += performance.now() - visibleSince;
    visibleSince = null;
    sendTime();
  }

  function resume() {
    if (visibleSince === null && !document.hidden) visibleSince = performance.now();
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      pause();
    } else {
      resume();
      for (const section of blocks) {
        if (seen.has(section)) continue;
        sections.unobserve(section);
        sections.observe(section);
      }
    }
  });
  window.addEventListener('pagehide', pause);
  window.addEventListener('pageshow', resume);
  setInterval(() => {
    if (visibleSince !== null) sendTime();
  }, 15000);
})();
