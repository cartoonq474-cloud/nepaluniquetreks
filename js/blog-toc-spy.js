(function () {
  const tocList = document.querySelector('.blog-sidebar-toc-list');
  const articleBody = document.getElementById('article-prose-body');
  if (!tocList || !articleBody) return;

  const links = Array.from(tocList.querySelectorAll('a[href^="#"]'));
  if (links.length === 0) return;

  const linkMap = new Map();
  const headings = [];

  for (const link of links) {
    const id = link.getAttribute('href').slice(1);
    const heading = document.getElementById(id);
    if (heading) {
      linkMap.set(id, link);
      headings.push(heading);
    }
  }

  if (headings.length === 0) return;

  let activeId = null;

  const tocDetails = tocList.closest('details');

  function scrollActiveIntoView(instant = false) {
    if (!activeId || (tocDetails && !tocDetails.open)) return;
    const activeLink = linkMap.get(activeId);
    if (!activeLink) return;
    const listRect = tocList.getBoundingClientRect();
    const linkRect = activeLink.getBoundingClientRect();
    if (linkRect.top < listRect.top + 8 || linkRect.bottom > listRect.bottom - 8) {
      const targetTop = tocList.scrollTop + (linkRect.top - listRect.top) - tocList.clientHeight / 2 + linkRect.height / 2;
      tocList.scrollTo({
        top: Math.max(0, targetTop),
        behavior: instant ? 'auto' : 'smooth'
      });
    }
  }

  function setActive(id) {
    if (!id || id === activeId) return;
    activeId = id;

    for (const link of links) {
      link.classList.remove('is-active');
      link.removeAttribute('aria-current');
    }

    const activeLink = linkMap.get(id);
    if (activeLink) {
      activeLink.classList.add('is-active');
      activeLink.setAttribute('aria-current', 'location');
      scrollActiveIntoView(false);
    }
  }

  if (tocDetails) {
    tocDetails.addEventListener('toggle', () => {
      if (tocDetails.open) {
        updateActiveHeading();
        scrollActiveIntoView(true);
      }
    });
  }

  setActive(headings[0].id);

  let ticking = false;
  function updateActiveHeading() {
    ticking = false;
    const offset = 135;
    let current = headings[0].id;
    for (const h of headings) {
      if (h.getBoundingClientRect().top <= offset) {
        current = h.id;
      } else {
        break;
      }
    }
    setActive(current);
  }

  window.addEventListener(
    'scroll',
    () => {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(updateActiveHeading);
      }
    },
    { passive: true }
  );
})();
