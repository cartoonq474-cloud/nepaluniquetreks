(function () {
  function syncToggleVisibility(wrap) {
    const content = wrap.querySelector('.blog-hero-lead-content');
    const firstLead = content ? content.querySelector('.blog-post-hero-lead') : null;
    const btn = wrap.querySelector('.blog-lead-see-more-btn');
    if (!content || !firstLead || !btn) return;

    if (content.classList.contains('expanded')) {
      btn.hidden = false;
      return;
    }

    const hasMultipleParagraphs = content.querySelectorAll('.blog-post-hero-lead').length > 1;
    const isClamped = firstLead.scrollHeight > firstLead.clientHeight + 2;
    btn.hidden = !hasMultipleParagraphs && !isClamped;
  }

  const wraps = Array.from(document.querySelectorAll('.blog-hero-lead-wrap'));
  if (wraps.length === 0) return;

  for (const wrap of wraps) {
    syncToggleVisibility(wrap);
  }

  window.addEventListener('resize', () => {
    for (const wrap of wraps) {
      syncToggleVisibility(wrap);
    }
  });

  document.addEventListener('click', (e) => {
    const btn = e.target.closest('.blog-lead-see-more-btn');
    if (!btn) return;

    const wrap = btn.closest('.blog-hero-lead-wrap');
    const content = wrap ? wrap.querySelector('.blog-hero-lead-content') : null;
    if (!content) return;

    const expanded = content.classList.toggle('expanded');
    const label = btn.querySelector('.blog-lead-see-more-label');
    if (label) {
      label.textContent = expanded ? 'See less' : 'See more';
    } else {
      btn.textContent = expanded ? 'See less' : 'See more';
    }
    btn.setAttribute('aria-expanded', expanded ? 'true' : 'false');
  });
})();
