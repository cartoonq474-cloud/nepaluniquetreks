/**
 * Interactive Review Section Handler for Homepage (index.html)
 * Controls Main Tabs (Video, Customer, Platform) & Platform Subtabs (Google, TripAdvisor, Trustpilot, Facebook)
 */

document.addEventListener('DOMContentLoaded', () => {
  let refreshCustomerCarousel = () => {};

  // Main 3-Tab Switcher (.review-tab-btn)
  const tabBtns = document.querySelectorAll('.review-tab-btn');
  const tabPanels = document.querySelectorAll('.review-tab-panel');

  tabBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const targetId = btn.getAttribute('data-tab');

      tabBtns.forEach(b => {
        const isSelected = b === btn;
        b.classList.toggle('active', isSelected);
        b.setAttribute('aria-selected', String(isSelected));
        b.tabIndex = isSelected ? 0 : -1;
      });
      tabPanels.forEach(panel => {
        const isSelected = panel.id === targetId;
        panel.classList.toggle('active', isSelected);
        panel.setAttribute('aria-hidden', String(!isSelected));
      });

      const targetPanel = document.getElementById(targetId);
      if (targetPanel) {
        targetPanel.setAttribute('aria-hidden', 'false');
      }

      if (targetId === 'home-reviews-panel-customer') {
        window.requestAnimationFrame(() => refreshCustomerCarousel());
      }
    });

    btn.addEventListener('keydown', event => {
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
      event.preventDefault();
      const tabs = [...tabBtns];
      const currentIndex = tabs.indexOf(btn);
      const nextIndex = event.key === 'Home'
        ? 0
        : event.key === 'End'
          ? tabs.length - 1
          : (currentIndex + (event.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length;
      tabs[nextIndex].focus();
      tabs[nextIndex].click();
    });
  });

  // Platform Sub-Tabs Switcher (.platform-subtab-btn)
  const subtabBtns = document.querySelectorAll('.platform-subtab-btn');
  const platformContents = document.querySelectorAll('.platform-reviews-content');

  subtabBtns.forEach(subBtn => {
    subBtn.addEventListener('click', () => {
      const platformKey = subBtn.getAttribute('data-platform');

      subtabBtns.forEach(b => {
        const isSelected = b === subBtn;
        b.classList.toggle('active', isSelected);
        b.setAttribute('aria-selected', String(isSelected));
        b.tabIndex = isSelected ? 0 : -1;
      });
      platformContents.forEach(content => {
        const isSelected = content.getAttribute('data-platform') === platformKey;
        content.classList.toggle('active', isSelected);
        content.setAttribute('aria-hidden', String(!isSelected));
      });
      const targetContent = document.querySelector(`.platform-reviews-content[data-platform="${platformKey}"]`);
      if (targetContent) {
        targetContent.setAttribute('aria-hidden', 'false');
      }
    });

    subBtn.addEventListener('keydown', event => {
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
      event.preventDefault();
      const tabs = [...subtabBtns];
      const currentIndex = tabs.indexOf(subBtn);
      const nextIndex = event.key === 'Home'
        ? 0
        : event.key === 'End'
          ? tabs.length - 1
          : (currentIndex + (event.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length;
      tabs[nextIndex].focus();
      tabs[nextIndex].click();
    });
  });

  const videoDialog = document.querySelector('.home-review-video-dialog');
  const reviewVideo = videoDialog?.querySelector('video');
  const videoStatus = videoDialog?.querySelector('.home-review-video-status');
  document.querySelectorAll('[data-review-video]').forEach(button => {
    button.addEventListener('click', () => {
      if (!videoDialog || !reviewVideo) return;
      reviewVideo.src = button.getAttribute('data-review-video');
      if (videoStatus) {
        videoStatus.hidden = true;
        videoStatus.textContent = '';
      }
      videoDialog.showModal();
      reviewVideo.play().catch(() => {
        if (videoStatus) {
          videoStatus.textContent = 'Press play to start this trekking film.';
          videoStatus.hidden = false;
        }
      });
    });
  });

  reviewVideo?.addEventListener('play', () => {
    if (videoStatus) videoStatus.hidden = true;
  });

  videoDialog?.addEventListener('close', () => {
    reviewVideo?.pause();
    if (reviewVideo) {
      reviewVideo.removeAttribute('src');
      reviewVideo.load();
    }
  });

  videoDialog?.addEventListener('click', event => {
    if (event.target === videoDialog) videoDialog.close();
  });

  // FAQ Category Pill Switcher
  const faqCatBtns = document.querySelectorAll('.faq-category-btn');
  const faqPanels = document.querySelectorAll('.faq-category-panel');

  faqCatBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const catKey = btn.getAttribute('data-faq-cat');

      faqCatBtns.forEach(b => b.classList.remove('active'));
      faqPanels.forEach(p => p.classList.remove('active'));

      btn.classList.add('active');
      const targetFaqPanel = document.getElementById(`faq-cat-${catKey}`);
      if (targetFaqPanel) {
        targetFaqPanel.classList.add('active');
      }
    });
  });

  // FAQ Accordion Card Toggle
  const accordionItems = document.querySelectorAll('.faq-accordion-item');
  accordionItems.forEach(item => {
    const header = item.querySelector('.faq-accordion-header');
    if (header) {
      header.addEventListener('click', () => {
        const isOpen = item.classList.contains('active');
        
        const parentPanel = item.closest('.faq-category-panel');
        if (parentPanel) {
          parentPanel.querySelectorAll('.faq-accordion-item').forEach(sibling => {
            sibling.classList.remove('active');
          });
        }

        if (!isOpen) {
          item.classList.add('active');
        }
      });
    }
  });

  // Resources Subtab Handler
  const resTabBtns = document.querySelectorAll('.res-tab-btn');
  const escapeResHtml = (str) => String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');

  const resourceData = {
    videos: [
      {
        id: "AqQDNjisk8E",
        title: "Kathmandu Valley Day Tour | Explore UNESCO World Heritage Sites in Nepal",
        duration: "2:58",
        img: "https://i.ytimg.com/vi/AqQDNjisk8E/hqdefault.jpg",
        url: "https://www.youtube.com/watch?v=AqQDNjisk8E"
      },
      {
        id: "Jbv_TNYCvdM",
        title: "Ghorepani Ghandruk Jeep Tour",
        duration: "4:17",
        img: "https://i.ytimg.com/vi/Jbv_TNYCvdM/hqdefault.jpg",
        url: "https://www.youtube.com/watch?v=Jbv_TNYCvdM"
      },
      {
        id: "EPbjfpzW2HI",
        title: "Lukla Airport, Nepal, The Gateway to Everest Base Camp & Ultimate Trekking Adventure in the Himalaya",
        duration: "1:31",
        img: "https://i.ytimg.com/vi/EPbjfpzW2HI/hqdefault.jpg",
        url: "https://www.youtube.com/watch?v=EPbjfpzW2HI"
      },
      {
        id: "41yi1FgFRtY",
        title: "Everest Base Camp Helicopter Tour with Kalapatthar Landing",
        duration: "1:20",
        img: "https://i.ytimg.com/vi/41yi1FgFRtY/hqdefault.jpg",
        url: "https://www.youtube.com/watch?v=41yi1FgFRtY"
      },
      {
        id: "jibdd3wncWo",
        title: "Mera Peak Climbing",
        duration: "3:44",
        img: "https://i.ytimg.com/vi/jibdd3wncWo/hqdefault.jpg",
        url: "https://www.youtube.com/watch?v=jibdd3wncWo"
      },
      {
        id: "jWhASwYyAzI",
        title: "Gurung Heritage Trekking Trails: A Hidden Cultural Trek in Nepal",
        duration: "6:44",
        img: "https://i.ytimg.com/vi/jWhASwYyAzI/hqdefault.jpg",
        url: "https://www.youtube.com/watch?v=jWhASwYyAzI"
      }
    ],
    blogs: [
      {
        title: "Top 10 Essential Teahouse Etiquette Tips Every First-Time Everest Trekker Must Know",
        img: "images/treks/everest-base-camp/everest-base-camp-yak-mountain-view-15.jpg"
      },
      {
        title: "Autumn vs Spring in Nepal: How to Pick the Perfect Trekking Season for Clear Mountain Views",
        img: "images/treks/mardi-himal/mardi-himal-annapurna-range-sunrise-clouds-22.jpg"
      },
      {
        title: "Manaslu Circuit vs Annapurna Circuit: Comprehensive Route Breakdown and Permit Guide",
        img: "uploads/manaslu.jpg"
      }
    ],
    checklists: [
      {
        title: "Ultimate High-Altitude Gear & Packing Checklist for Everest Base Camp (Printable PDF)",
        img: "images/treks/mardi-himal/mardi-himal-trekking-backpacks-mountain-view-12.jpg"
      },
      {
        title: "First-Aid Kit & Altitude Sickness Prevention Checklist for Himalayan Remote Expeditions",
        img: "uploads/everest-base-camp-trek-gear-listt.jpg"
      },
      {
        title: "Kathmandu Rental Guide: What Sleeping Bags & Down Jackets to Rent in Thamel",
        img: "uploads/kathmandu-durbar-squire.jpg"
      }
    ]
  };

  const resGrid = document.querySelector('.resources-grid');
  const resBlogsShowcase = document.getElementById('res-blogs-showcase');
  const resVideosFooter = document.getElementById('resources-videos-footer');

  const renderVideoCards = (items) => items.map(item => {
    const safeTitle = escapeResHtml(item.title);
    const safeId = escapeResHtml(item.id);
    const safeUrl = escapeResHtml(item.url);
    const safeDuration = escapeResHtml(item.duration);
    return `
      <button type="button" class="resource-card resource-video-card" data-res-type="videos"
        data-video-id="${safeId}" data-video-title="${safeTitle}" data-video-url="${safeUrl}"
        aria-label="Play video: ${safeTitle}">
        <div class="resource-thumb-wrapper" style="background-image: url('${item.img}');">
          <span class="resource-video-duration">${safeDuration}</span>
          <div class="yt-play-button" aria-hidden="true">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="#FFFFFF"><polygon points="9.5,7.5 16.5,12 9.5,16.5"/></svg>
          </div>
        </div>
        <div class="resource-card-content">
          <h3 class="resource-card-title">${safeTitle}</h3>
        </div>
      </button>
    `;
  }).join('');

  const renderChecklistCards = (items) => items.map(item => `
    <div class="resource-card open-inquiry-btn" data-res-type="checklists">
      <div class="resource-thumb-wrapper" style="background-image: url('${item.img}');"></div>
      <div class="resource-card-content">
        <h3 class="resource-card-title">${escapeResHtml(item.title)}</h3>
      </div>
    </div>
  `).join('');

  resTabBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const catKey = btn.getAttribute('data-res-cat');
      resTabBtns.forEach(b => {
        const isActive = b === btn;
        b.classList.toggle('active', isActive);
        b.setAttribute('aria-selected', isActive ? 'true' : 'false');
      });

      if (catKey === 'blogs') {
        if (resGrid) resGrid.style.display = 'none';
        if (resVideosFooter) resVideosFooter.style.display = 'none';
        if (resBlogsShowcase) resBlogsShowcase.style.display = 'block';
      } else {
        if (resBlogsShowcase) resBlogsShowcase.style.display = 'none';
        if (resGrid) {
          resGrid.style.display = 'grid';
          if (catKey === 'videos') {
            resGrid.innerHTML = renderVideoCards(resourceData.videos);
            if (resVideosFooter) resVideosFooter.style.display = 'flex';
          } else {
            resGrid.innerHTML = renderChecklistCards(resourceData[catKey] || resourceData.checklists);
            if (resVideosFooter) resVideosFooter.style.display = 'none';
          }
        }
      }
    });
  });

  // YouTube Video Lightbox Modal Handler
  const ytModal = document.getElementById('yt-video-modal');
  const ytModalTitle = document.getElementById('yt-video-modal-title');
  const ytModalIframe = document.getElementById('yt-video-modal-iframe');
  const ytModalLink = document.getElementById('yt-video-modal-yt-link');
  const ytModalClose = document.getElementById('yt-video-modal-close');
  let lastVideoTrigger = null;

  const closeYtModal = () => {
    if (!ytModal || ytModal.hidden) return;
    ytModal.classList.remove('is-open');
    ytModal.hidden = true;
    if (ytModalIframe) ytModalIframe.src = '';
    document.body.style.overflow = '';
    if (lastVideoTrigger && typeof lastVideoTrigger.focus === 'function') {
      lastVideoTrigger.focus();
      lastVideoTrigger = null;
    }
  };

  const openYtModal = (triggerEl) => {
    if (!ytModal || !ytModalIframe) return;
    const videoId = triggerEl.getAttribute('data-video-id');
    const videoTitle = triggerEl.getAttribute('data-video-title') || 'Nepal Unique Treks Video';
    const videoUrl = triggerEl.getAttribute('data-video-url') || `https://www.youtube.com/watch?v=${videoId}`;
    if (!videoId) return;

    lastVideoTrigger = triggerEl;
    if (ytModalTitle) ytModalTitle.textContent = videoTitle;
    if (ytModalLink) ytModalLink.href = videoUrl;
    ytModalIframe.title = videoTitle;
    ytModalIframe.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(videoId)}?autoplay=1&rel=0`;
    ytModal.hidden = false;
    ytModal.classList.add('is-open');
    document.body.style.overflow = 'hidden';
    if (ytModalClose) ytModalClose.focus();
  };

  if (resGrid) {
    resGrid.addEventListener('click', (e) => {
      const card = e.target.closest('.resource-video-card');
      if (!card) return;
      openYtModal(card);
    });
  }

  if (ytModal) {
    ytModal.addEventListener('click', (e) => {
      if (e.target.closest('[data-yt-close="true"]') || e.target === ytModalClose) {
        closeYtModal();
      }
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !ytModal.hidden) {
        closeYtModal();
      }
    });
  }

  // Non-Auto-Scrolling Customer Reviews Click Carousel (#home-reviews-panel-customer)
  const customerPanel = document.getElementById('home-reviews-panel-customer');
  if (customerPanel) {
    const viewport = customerPanel.querySelector('.home-customer-viewport');
    const track = customerPanel.querySelector('.home-customer-track');
    const cards = track ? Array.from(track.querySelectorAll('.home-customer-card')) : [];
    const prevBtns = Array.from(customerPanel.querySelectorAll('.home-customer-nav-btn--prev, .home-customer-mobile-btn--prev'));
    const nextBtns = Array.from(customerPanel.querySelectorAll('.home-customer-nav-btn--next, .home-customer-mobile-btn--next'));
    const dotsWrap = customerPanel.querySelector('.home-customer-dots');

    if (viewport && track && cards.length > 0) {
      let currentIndex = 0;
      let dots = [];

      const getStepMetrics = () => {
        const cardWidth = cards[0].getBoundingClientRect().width;
        const styles = window.getComputedStyle(track);
        const gap = parseFloat(styles.columnGap || styles.gap || '16') || 16;
        const step = cardWidth + gap;
        const viewportWidth = viewport.clientWidth;
        if (!step || !viewportWidth) {
          return { step: 0, visibleCount: 1, maxIndex: 0, maxOffset: 0 };
        }
        const visibleCount = Math.max(1, Math.min(cards.length, Math.round((viewportWidth + gap) / step)));
        const maxIndex = Math.max(0, cards.length - visibleCount);
        const maxOffset = Math.max(0, track.scrollWidth - viewportWidth);
        return { step, visibleCount, maxIndex, maxOffset };
      };

      const buildDots = (stopCount) => {
        if (!dotsWrap) return [];
        dotsWrap.innerHTML = '';
        const list = [];
        for (let i = 0; i < stopCount; i++) {
          const dot = document.createElement('button');
          dot.type = 'button';
          dot.className = 'home-customer-dot';
          dot.setAttribute('aria-label', `Show customer review ${i + 1} of ${stopCount}`);
          dot.addEventListener('click', () => {
            currentIndex = i;
            renderCarousel();
          });
          dotsWrap.appendChild(dot);
          list.push(dot);
        }
        return list;
      };

      const renderCarousel = () => {
        const { step, maxIndex, maxOffset } = getStepMetrics();
        if (!step) return;

        currentIndex = Math.min(maxIndex, Math.max(0, currentIndex));
        const targetOffset = currentIndex >= maxIndex ? maxOffset : Math.min(maxOffset, currentIndex * step);
        track.style.transform = `translateX(-${targetOffset}px)`;

        const atStart = currentIndex <= 0;
        const atEnd = currentIndex >= maxIndex;
        prevBtns.forEach(btn => {
          btn.disabled = atStart;
          btn.setAttribute('aria-disabled', String(atStart));
        });
        nextBtns.forEach(btn => {
          btn.disabled = atEnd;
          btn.setAttribute('aria-disabled', String(atEnd));
        });

        const stopCount = maxIndex + 1;
        if (dots.length !== stopCount) {
          dots = buildDots(stopCount);
        }
        dots.forEach((dot, idx) => {
          const isActive = idx === currentIndex;
          dot.classList.toggle('is-active', isActive);
          dot.setAttribute('aria-current', isActive ? 'true' : 'false');
        });
      };

      const stepBy = (delta) => {
        const { maxIndex } = getStepMetrics();
        currentIndex = Math.min(maxIndex, Math.max(0, currentIndex + delta));
        renderCarousel();
      };

      prevBtns.forEach(btn => btn.addEventListener('click', () => stepBy(-1)));
      nextBtns.forEach(btn => btn.addEventListener('click', () => stepBy(1)));

      refreshCustomerCarousel = () => {
        dots = [];
        renderCarousel();
      };

      let resizeTimer = null;
      window.addEventListener('resize', () => {
        window.clearTimeout(resizeTimer);
        resizeTimer = window.setTimeout(() => {
          if (customerPanel.classList.contains('active')) {
            refreshCustomerCarousel();
          }
        }, 120);
      });

      if (customerPanel.classList.contains('active')) {
        renderCarousel();
      }
    }
  }
});
