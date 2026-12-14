(function () {
  const faqSections = Array.from(document.querySelectorAll('.blog-article-prose .blog-faq-section'));
  if (faqSections.length === 0) return;

  function openFaqForTargetId(id) {
    if (!id) return;
    const target = document.getElementById(id);
    if (!target) return;
    const details = target.closest('details.blog-faq-item');
    if (details && !details.open) {
      details.open = true;
    }
    const divItem = target.closest('div.blog-faq-item');
    if (divItem && !divItem.classList.contains('active')) {
      divItem.classList.add('active');
    }
  }

  for (const section of faqSections) {
    const detailsItems = Array.from(section.querySelectorAll('details.blog-faq-item'));
    const toggleAllBtn = section.querySelector('.blog-faq-toggle-all');

    function syncToggleAllBtn() {
      if (!toggleAllBtn || detailsItems.length === 0) return;
      const allOpen = detailsItems.every((d) => d.open);
      const label = toggleAllBtn.querySelector('.blog-faq-toggle-all-label');
      if (label) {
        label.textContent = allOpen ? 'Collapse all' : 'Expand all';
      } else {
        toggleAllBtn.textContent = allOpen ? 'Collapse all' : 'Expand all';
      }
      toggleAllBtn.setAttribute('aria-expanded', allOpen ? 'true' : 'false');
    }

    if (toggleAllBtn && detailsItems.length > 0) {
      toggleAllBtn.hidden = false;
      syncToggleAllBtn();

      toggleAllBtn.addEventListener('click', () => {
        const allOpen = detailsItems.every((d) => d.open);
        for (const item of detailsItems) {
          item.open = !allOpen;
        }
        syncToggleAllBtn();
      });

      for (const item of detailsItems) {
        item.addEventListener('toggle', syncToggleAllBtn);
      }
    }

    // Legacy fallback if a div.blog-faq-item exists
    const divItems = Array.from(section.querySelectorAll('div.blog-faq-item'));
    for (const item of divItems) {
      const q = item.querySelector('.blog-faq-question');
      if (!q) continue;
      q.addEventListener('click', () => {
        item.classList.toggle('active');
      });
    }
  }

  // Open target FAQ when navigating via hash or TOC links
  if (window.location.hash && window.location.hash.length > 1) {
    openFaqForTargetId(decodeURIComponent(window.location.hash.slice(1)));
  }

  window.addEventListener('hashchange', () => {
    if (window.location.hash && window.location.hash.length > 1) {
      openFaqForTargetId(decodeURIComponent(window.location.hash.slice(1)));
    }
  });

  document.addEventListener('click', (e) => {
    const link = e.target.closest('a[href^="#"]');
    if (!link) return;
    const href = link.getAttribute('href');
    if (!href || href.length <= 1) return;
    openFaqForTargetId(decodeURIComponent(href.slice(1)));
  });
})();
