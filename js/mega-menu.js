/**
 * Nepal Unique Treks — Desktop Mega Menu Controller
 * Seamless tab switching, keyboard navigation, and robust hover state management
 */
(function () {
  function initMegaMenu() {
    const megaNavItem = document.querySelector('.mega-nav-item');
    if (!megaNavItem) return;

    const sidebarItems = megaNavItem.querySelectorAll('.mega-sidebar-item');
    const tabContents = megaNavItem.querySelectorAll('.mega-tab-content');
    if (!sidebarItems.length || !tabContents.length) return;

    const defaultTabId = 'tab-popular';

    function switchTab(targetId) {
      if (!targetId) return;

      sidebarItems.forEach(item => {
        const isMatch = item.getAttribute('data-target') === targetId;
        item.classList.toggle('active', isMatch);
        item.setAttribute('aria-selected', isMatch ? 'true' : 'false');
      });

      tabContents.forEach(tab => {
        const isMatch = tab.id === targetId;
        tab.classList.toggle('active', isMatch);
      });
    }

    // Set initial ARIA attributes
    sidebarItems.forEach((item, index) => {
      item.setAttribute('role', 'tab');
      item.setAttribute('tabindex', '0');
      const targetId = item.getAttribute('data-target');
      const isActive = item.classList.contains('active');
      item.setAttribute('aria-selected', isActive ? 'true' : 'false');
      item.setAttribute('aria-controls', targetId);

      // Mouse Hover & Click
      ['mouseenter', 'click'].forEach(evtType => {
        item.addEventListener(evtType, (e) => {
          if (evtType === 'click' && item.tagName.toLowerCase() === 'a') {
            e.preventDefault();
          }
          switchTab(targetId);
        });
      });

      // Keyboard Arrow Navigation between sidebar items
      item.addEventListener('keydown', (e) => {
        let nextIndex = null;
        if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
          e.preventDefault();
          nextIndex = (index + 1) % sidebarItems.length;
        } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
          e.preventDefault();
          nextIndex = (index - 1 + sidebarItems.length) % sidebarItems.length;
        } else if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          switchTab(targetId);
        }

        if (nextIndex !== null) {
          sidebarItems[nextIndex].focus();
          switchTab(sidebarItems[nextIndex].getAttribute('data-target'));
        }
      });
    });

    // Reset to Popular Treks when cursor leaves the mega menu
    let resetTimer = null;
    megaNavItem.addEventListener('mouseleave', () => {
      resetTimer = setTimeout(() => {
        switchTab(defaultTabId);
      }, 350);
    });

    megaNavItem.addEventListener('mouseenter', () => {
      if (resetTimer) {
        clearTimeout(resetTimer);
        resetTimer = null;
      }
    });
  }

  function initDestinationsMenu() {
    const destItem = document.querySelector('.nav-destinations-item');
    if (!destItem) return;

    const countryBtns = destItem.querySelectorAll('.nav-dest-country');
    const panels = destItem.querySelectorAll('.nav-dest-panel');
    if (!countryBtns.length || !panels.length) return;

    const defaultPanelId = 'dest-panel-nepal';

    function switchDest(targetId) {
      if (!targetId) return;
      countryBtns.forEach(btn => {
        const isMatch = btn.getAttribute('data-dest-target') === targetId;
        btn.classList.toggle('active', isMatch);
        btn.setAttribute('aria-selected', isMatch ? 'true' : 'false');
      });
      panels.forEach(panel => {
        panel.classList.toggle('active', panel.id === targetId);
      });
    }

    countryBtns.forEach((btn, index) => {
      const targetId = btn.getAttribute('data-dest-target');

      btn.addEventListener('mouseenter', () => {
        if (window.innerWidth > 1024) switchDest(targetId);
      });

      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        switchDest(targetId);
      });

      btn.addEventListener('keydown', (e) => {
        let nextIndex = null;
        if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
          e.preventDefault();
          nextIndex = (index + 1) % countryBtns.length;
        } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
          e.preventDefault();
          nextIndex = (index - 1 + countryBtns.length) % countryBtns.length;
        } else if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          switchDest(targetId);
        }
        if (nextIndex !== null) {
          countryBtns[nextIndex].focus();
          switchDest(countryBtns[nextIndex].getAttribute('data-dest-target'));
        }
      });
    });

    let resetTimer = null;
    destItem.addEventListener('mouseleave', () => {
      if (window.innerWidth <= 1024) return;
      resetTimer = setTimeout(() => {
        switchDest(defaultPanelId);
      }, 300);
    });

    destItem.addEventListener('mouseenter', () => {
      if (resetTimer) {
        clearTimeout(resetTimer);
        resetTimer = null;
      }
    });
  }

  function initAll() {
    initMegaMenu();
    initDestinationsMenu();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAll);
  } else {
    initAll();
  }
})();
