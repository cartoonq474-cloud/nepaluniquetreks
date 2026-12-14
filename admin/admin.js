(function () {
  'use strict';

  const API_BASE = '/api/v1/admin';

  const state = {
    user: null,
    csrfToken: null,
    currentView: 'dashboard',
    packagesPage: 1,
    packagesQuery: '',
    packagesType: '',
    packagesStatus: '',
    inquiriesPage: 1,
    inquiriesQuery: '',
    inquiriesStatus: '',
    blogsPage: 1,
    blogsQuery: '',
    blogsStatus: '',
    blogsCategoryId: '',
    blogsFeatured: '',
    blogsSort: 'updated_desc',
    reviewsStatus: '',
    careersStatus: '',
    careersQuery: '',
    newsletterQuery: '',
    pagesTab: 'pages',
    pagesQuery: '',
    pagesStatus: '',
    pagesTemplate: '',
    pagesSeoFilter: '',
    teamQuery: '',
    teamFilter: '',
    mediaPage: 1,
    mediaQuery: '',
    mediaFolder: '',
    mediaType: '',
    mediaUnusedOnly: false,
    mediaSort: 'newest',
    seoTab: 'meta',
    seoPage: 1,
    seoQuery: '',
    seoType: '',
    auditSeverity: '',
    auditType: '',
    auditQuery: '',
    auditPage: 1,
    redirectsQuery: '',
    redirectsCode: ''
  };

  const VIEW_META = {
    dashboard: ['Dashboard', 'Live overview of leads, packages, and website content'],
    inquiries: ['Customer Inquiries', 'Manage trip inquiries, custom plans, and follow-up notes'],
    packages: ['Treks & Tours', 'Edit prices, durations, difficulty, featured flags, and publishing status'],
    destinations: ['Destinations', 'Manage Nepal trekking region hubs and seasonal summaries'],
    blogs: ['Blog Articles', 'Create, edit, preview, and publish rich travel guides, FAQs, and SEO metadata'],
    pages: ['Main Pages & Team', 'Manage website page sections, SEO & SERP previews, HTML sync, and team profiles'],
    media: ['Media Library', 'Browse, upload, edit metadata, and copy URLs for site images and videos'],
    reviews: ['Reviews Moderation', 'Approve, reject, or feature verified traveler testimonials'],
    careers: ['Career Applications', 'Review guide & staff applications submitted via the Careers page'],
    newsletter: ['Newsletter Subscribers', 'View and export subscribers from the website newsletter'],
    seo: ['SEO Management', 'Manage meta tags, SERP previews, SEO health audits, redirects, and sitemap'],
    settings: ['Website Settings', 'Update company phone, WhatsApp, email, address, and social links'],
    staff: ['Staff & Audit Logs', 'Inspect CMS users, team profiles, and recent audit activity']
  };

  const $ = (sel) => document.querySelector(sel);

  function esc(val) {
    if (val === null || val === undefined) return '';
    return String(val)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  function fmtDate(iso) {
    if (!iso) return '—';
    try {
      return new Date(iso).toLocaleString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch (_e) {
      return String(iso);
    }
  }

  function statusBadge(val) {
    const s = String(val || '').toUpperCase();
    if (['PUBLISHED', 'APPROVED', 'BOOKED', 'HIRED', 'ACTIVE', 'TRUE'].includes(s)) {
      return `<span class="badge badge-green">${esc(s)}</span>`;
    }
    if (['NEW', 'PENDING', 'REVIEWING', 'REVIEW'].includes(s)) {
      return `<span class="badge badge-amber">${esc(s)}</span>`;
    }
    if (['CONTACTED', 'QUOTED', 'NEGOTIATING', 'SHORTLISTED'].includes(s)) {
      return `<span class="badge badge-blue">${esc(s)}</span>`;
    }
    if (['REJECTED', 'SPAM', 'ARCHIVED', 'INACTIVE', 'FALSE'].includes(s)) {
      return `<span class="badge badge-red">${esc(s)}</span>`;
    }
    return `<span class="badge badge-slate">${esc(s || '—')}</span>`;
  }

  function toast(message, kind = 'success') {
    const container = $('#toast-container');
    if (!container) return;
    const el = document.createElement('div');
    el.className = `toast ${kind === 'error' ? 'toast-error' : 'toast-success'}`;
    el.textContent = message;
    container.appendChild(el);
    setTimeout(() => {
      el.remove();
    }, 3800);
  }

  async function api(path, options = {}) {
    const method = (options.method || 'GET').toUpperCase();
    const headers = { Accept: 'application/json', ...(options.headers || {}) };
    if (options.body !== undefined && !headers['Content-Type']) {
      headers['Content-Type'] = 'application/json';
    }
    if (!['GET', 'HEAD', 'OPTIONS'].includes(method) && state.csrfToken) {
      headers['X-CSRF-Token'] = state.csrfToken;
    }

    const res = await fetch(`${API_BASE}${path}`, {
      ...options,
      method,
      headers,
      credentials: 'include'
    });

    const json = await res.json().catch(() => null);
    if (!res.ok || (json && json.success === false)) {
      if (res.status === 401 && path !== '/auth/login' && path !== '/auth/me') {
        showLogin();
      }
      const err = new Error((json && json.error && json.error.message) || `Request failed (${res.status})`);
      err.status = res.status;
      err.code = json && json.error && json.error.code;
      throw err;
    }

    return json;
  }

  function openModal(title, html, maxWidth) {
    $('#modal-title').textContent = title;
    $('#modal-body').innerHTML = html;
    const dialog = document.querySelector('#admin-modal .modal-dialog');
    if (dialog) {
      dialog.style.maxWidth = maxWidth || '680px';
      dialog.classList.toggle('pe-wide-modal', maxWidth === '1180px' || maxWidth === '1200px' || maxWidth === '1280px');
    }
    $('#admin-modal').hidden = false;
  }

  function closeModal() {
    $('#admin-modal').hidden = true;
    $('#modal-body').innerHTML = '';
    const dialog = document.querySelector('#admin-modal .modal-dialog');
    if (dialog) {
      dialog.style.maxWidth = '680px';
      dialog.classList.remove('pe-wide-modal');
    }
  }

  function setViewHeader(viewKey) {
    const [title, sub] = VIEW_META[viewKey] || ['Admin CMS', ''];
    $('#view-title').textContent = title;
    $('#view-subtitle').textContent = sub;
    document.querySelectorAll('#sidebar-nav .nav-item').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.view === viewKey);
    });
  }

  function closeMobileSidebar() {
    $('#sidebar').classList.remove('open');
    $('#sidebar-backdrop').hidden = true;
  }

  function showLogin(errorMsg = '') {
    state.user = null;
    state.csrfToken = null;
    $('#app-view').hidden = true;
    $('#login-view').hidden = false;
    const errEl = $('#login-error');
    if (errorMsg) {
      errEl.textContent = errorMsg;
      errEl.hidden = false;
    } else {
      errEl.hidden = true;
    }
  }

  function showApp(user, csrfToken) {
    state.user = user;
    state.csrfToken = csrfToken;
    $('#login-view').hidden = true;
    $('#app-view').hidden = false;
    $('#user-display-name').textContent = user.fullName || user.email;
    $('#user-display-role').textContent = (user.role && user.role.displayName) || 'Staff';
    const initials = (user.fullName || user.email || 'AD')
      .split(/\s+/)
      .map((w) => w[0] || '')
      .join('')
      .slice(0, 2)
      .toUpperCase();
    $('#user-avatar-initials').textContent = initials || 'AD';
    loadView(state.currentView || 'dashboard');
  }

  function updateSidebarBadges(metrics) {
    if (!metrics) return;
    const setBadge = (id, count) => {
      const el = $(id);
      if (!el) return;
      if (count > 0) {
        el.textContent = count;
        el.hidden = false;
      } else {
        el.hidden = true;
      }
    };
    setBadge('#badge-inquiries', metrics.inquiries ? metrics.inquiries.openNew : 0);
    setBadge('#badge-reviews', metrics.reviews ? metrics.reviews.pending : 0);
    setBadge('#badge-careers', metrics.careers ? metrics.careers.openNew : 0);
  }

  async function refreshSeoBadge() {
    try {
      const audit = await api('/seo/audit?limit=1');
      const crit = audit && audit.data && audit.data.summary ? audit.data.summary.criticalCount : 0;
      const el = $('#badge-seo');
      if (!el) return;
      if (crit > 0) {
        el.textContent = crit;
        el.hidden = false;
      } else {
        el.hidden = true;
      }
    } catch (_e) {
      // ignore if user lacks seo:read
    }
  }

  async function loadView(viewKey) {
    state.currentView = viewKey;
    setViewHeader(viewKey);
    closeMobileSidebar();
    const container = $('#view-container');
    container.innerHTML = '<div class="loading-box">Loading data from PostgreSQL...</div>';

    try {
      if (viewKey === 'dashboard') return await renderDashboard(container);
      if (viewKey === 'inquiries') return await renderInquiries(container);
      if (viewKey === 'packages') return await renderPackages(container);
      if (viewKey === 'destinations') return await renderDestinations(container);
      if (viewKey === 'blogs') return await renderBlogs(container);
      if (viewKey === 'pages') return await renderPages(container);
      if (viewKey === 'media') return await renderMedia(container);
      if (viewKey === 'reviews') return await renderReviews(container);
      if (viewKey === 'careers') return await renderCareers(container);
      if (viewKey === 'newsletter') return await renderNewsletter(container);
      if (viewKey === 'seo') return await renderSeo(container);
      if (viewKey === 'settings') return await renderSettings(container);
      if (viewKey === 'staff') return await renderStaff(container);
    } catch (err) {
      container.innerHTML = `<div class="alert alert-error">${esc(err.message)}</div>`;
    }
  }

  // ---------------------------------------------------------------------------
  // 1. Dashboard
  // ---------------------------------------------------------------------------
  const CORE_DASH_PAGE_ORDER = [
    'home',
    'about',
    'contact',
    'custom-plan',
    'team',
    'reviews',
    'blogs',
    'careers',
    'nepal-trekking-packages',
    'nepal-tour-packages',
    'legal',
    'nepal-travel-guide'
  ];

  async function renderDashboard(container) {
    const [res, pagesRes, teamRes] = await Promise.all([
      api('/dashboard/summary'),
      api('/pages').catch(() => null),
      api('/pages/team').catch(() => null)
    ]);
    const { metrics, recentInquiries, recentAuditLogs } = res.data;
    const rawPages = (pagesRes && pagesRes.data && pagesRes.data.pages) || [];
    const teamMembers = (teamRes && teamRes.data && teamRes.data.members) || [];
    const pages = [...rawPages].sort((a, b) => {
      const ia = CORE_DASH_PAGE_ORDER.indexOf(a.slug);
      const ib = CORE_DASH_PAGE_ORDER.indexOf(b.slug);
      if (ia !== -1 && ib !== -1) return ia - ib;
      if (ia !== -1) return -1;
      if (ib !== -1) return 1;
      return String(a.title || a.slug).localeCompare(String(b.title || b.slug));
    });

    updateSidebarBadges(metrics);
    refreshSeoBadge();

    const firstName = ((state.user && (state.user.fullName || state.user.email)) || 'Admin')
      .split(/[\s@]+/)[0];

    const renderDashPagesCards = (list, query, showAll) => {
      const q = String(query || '').trim().toLowerCase();
      const matched = q
        ? list.filter((pg) => `${pg.title} ${pg.slug} ${pg.templateKey} ${pg.liveUrl || ''}`.toLowerCase().includes(q))
        : list;
      const visible = q || showAll ? matched : matched.slice(0, 8);
      if (!visible.length) {
        return '<div class="empty-box">No main pages matched your search.</div>';
      }
      return `
        <div class="dash-pages-grid">
          ${visible.map((pg) => {
            const href = pg.liveUrl || (pg.slug === 'home' ? '/' : `/${pg.slug}.html`);
            return `
              <div class="dash-page-card">
                <div class="dash-page-card-top">
                  <div style="min-width:0;">
                    <div class="dash-page-title" title="${esc(pg.title)}">${esc(pg.title)}</div>
                    <a href="${esc(href)}" target="_blank" rel="noopener" class="text-link dash-page-url">${esc(href)} &nearr;</a>
                  </div>
                  ${statusBadge(pg.status)}
                </div>
                <div class="dash-page-meta">
                  <span class="badge badge-slate">${esc(pg.templateKey || 'standard')}</span>
                  <span class="be-mini-pill ${pg.hasHtmlFile ? 'is-green' : ''}">${pg.hasHtmlFile ? 'HTML Ready' : 'DB Only'}</span>
                </div>
                <div class="dash-page-actions">
                  ${pg.hasHtmlFile
                    ? `<button type="button" class="btn btn-primary btn-xs" data-dash-page-edit="${esc(pg.slug)}" data-dash-page-title="${esc(pg.title)}" data-dash-page-url="${esc(href)}">Edit Sections</button>`
                    : ''}
                  <button type="button" class="btn ${pg.hasHtmlFile ? 'btn-outline' : 'btn-primary'} btn-xs" data-dash-page-seo="${esc(pg.slug)}">${pg.hasHtmlFile ? 'SEO &amp; Meta' : 'Edit &amp; SEO'}</button>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      `;
    };

    const getTeamInitials = (name) => {
      const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
      if (!parts.length) return 'TM';
      return parts.slice(0, 2).map((p) => p[0]).join('').toUpperCase();
    };

    const renderDashTeamCards = (list, query, showAll) => {
      const q = String(query || '').trim().toLowerCase();
      const matched = q
        ? list.filter((m) => `${m.name} ${m.slug} ${m.role} ${m.countryBadge || ''}`.toLowerCase().includes(q))
        : list;
      const visible = q || showAll ? matched : matched.slice(0, 8);
      if (!visible.length) {
        return `<div class="empty-box">${list.length ? 'No team members matched your search.' : 'No team members added yet.'}</div>`;
      }
      return `
        <div class="dash-pages-grid">
          ${visible.map((m) => {
            const avRaw = (m.avatarMedia && (m.avatarMedia.legacyLocalPath || m.avatarMedia.secureUrl)) || '';
            const avUrl = resolveAdminMediaSrc(avRaw);
            return `
              <div class="dash-page-card">
                <div class="dash-team-card-top">
                  <div class="dash-team-identity">
                    ${avUrl
                      ? `<img src="${esc(avUrl)}" alt="${esc(m.name)}" class="pt-avatar-img" onerror="this.style.display='none';this.nextElementSibling.style.display='grid';"><div class="pt-avatar-fallback" style="display:none;">${esc(getTeamInitials(m.name))}</div>`
                      : `<div class="pt-avatar-fallback">${esc(getTeamInitials(m.name))}</div>`}
                    <div style="min-width:0;">
                      <div class="dash-page-title" title="${esc(m.name)}">${esc(m.name)}</div>
                      <div class="cell-sub" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;" title="${esc(m.role)}">${esc(m.role)}</div>
                    </div>
                  </div>
                  ${statusBadge(m.isActive ? 'ACTIVE' : 'INACTIVE')}
                </div>
                <div class="dash-page-meta">
                  <span class="badge badge-slate">${esc(m.countryBadge || 'NEPAL')}</span>
                  ${m.isFooterRep ? '<span class="badge badge-green">Footer Rep</span>' : ''}
                </div>
                <div class="dash-page-actions">
                  <button type="button" class="btn btn-primary btn-xs" data-dash-team-edit="${m.id}">Edit</button>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      `;
    };

    let dashShowAllPages = false;
    let dashShowAllTeam = false;

    container.innerHTML = `
      <section class="dash-hero" aria-label="Operations Overview">
        <div class="dash-hero-copy">
          <div class="dash-hero-kicker">
            <span class="dash-hero-dot" aria-hidden="true"></span>
            HIMALAYAN EXPEDITION WORKSPACE
          </div>
          <h3 class="dash-hero-title">Welcome back, ${esc(firstName)}</h3>
          <p class="dash-hero-sub">
            <strong>${metrics.packages.published}</strong> live packages across Nepal &bull;
            <strong>${metrics.inquiries.openNew}</strong> new inquiries awaiting reply &bull;
            <strong>${metrics.reviews.pending}</strong> traveler reviews pending approval
          </p>
        </div>
        <div class="dash-hero-actions">
          <button type="button" id="dash-quick-pkg" class="btn btn-dash-gold btn-sm">+ New Package</button>
          <button type="button" id="dash-edit-pages-btn" class="btn btn-dash-glass btn-sm">Edit Main Pages</button>
          <button type="button" id="dash-edit-team-btn" class="btn btn-dash-glass btn-sm">Edit Team</button>
          <button type="button" class="btn btn-dash-glass btn-sm" data-goto="inquiries">Inbox (${metrics.inquiries.openNew})</button>
          <button type="button" class="btn btn-dash-glass btn-sm" data-goto="seo">SEO Audit</button>
          <button type="button" class="btn btn-dash-glass btn-sm" data-goto="media">Media Library</button>
        </div>
      </section>

      <div class="kpi-grid">
        <div class="kpi-card kpi-clickable" data-goto="packages" role="button" tabindex="0">
          <div class="kpi-top">
            <span class="kpi-label">Treks &amp; Tours</span>
            <span class="kpi-icon kpi-icon-green" aria-hidden="true">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 3l4 8 5-5 5 15H2L8 3z"/></svg>
            </span>
          </div>
          <div class="kpi-value">${metrics.packages.total}</div>
          <div class="kpi-foot"><span class="kpi-sub">${metrics.packages.published} published live</span><span class="kpi-arrow">&rarr;</span></div>
        </div>

        <div class="kpi-card kpi-clickable" data-goto="inquiries" role="button" tabindex="0">
          <div class="kpi-top">
            <span class="kpi-label">Open Inquiries</span>
            <span class="kpi-icon kpi-icon-amber" aria-hidden="true">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>
            </span>
          </div>
          <div class="kpi-value">${metrics.inquiries.openNew}</div>
          <div class="kpi-foot"><span class="kpi-sub">${metrics.inquiries.total} total trip leads</span><span class="kpi-arrow">&rarr;</span></div>
        </div>

        <div class="kpi-card kpi-clickable" data-goto="reviews" role="button" tabindex="0">
          <div class="kpi-top">
            <span class="kpi-label">Pending Reviews</span>
            <span class="kpi-icon kpi-icon-amber" aria-hidden="true">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>
            </span>
          </div>
          <div class="kpi-value">${metrics.reviews.pending}</div>
          <div class="kpi-foot"><span class="kpi-sub">${metrics.reviews.approved} approved stories</span><span class="kpi-arrow">&rarr;</span></div>
        </div>

        <div class="kpi-card kpi-clickable" data-goto="careers" role="button" tabindex="0">
          <div class="kpi-top">
            <span class="kpi-label">Career Applications</span>
            <span class="kpi-icon kpi-icon-blue" aria-hidden="true">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/></svg>
            </span>
          </div>
          <div class="kpi-value">${metrics.careers ? metrics.careers.openNew : 0}</div>
          <div class="kpi-foot"><span class="kpi-sub">${metrics.careers ? metrics.careers.total : 0} total applicants</span><span class="kpi-arrow">&rarr;</span></div>
        </div>

        <div class="kpi-card kpi-clickable" data-goto="newsletter" role="button" tabindex="0">
          <div class="kpi-top">
            <span class="kpi-label">Newsletter</span>
            <span class="kpi-icon kpi-icon-green" aria-hidden="true">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 2L11 13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>
            </span>
          </div>
          <div class="kpi-value">${metrics.newsletter ? metrics.newsletter.active : 0}</div>
          <div class="kpi-foot"><span class="kpi-sub">Active subscribers</span><span class="kpi-arrow">&rarr;</span></div>
        </div>

        <div class="kpi-card kpi-clickable" data-goto="blogs" role="button" tabindex="0">
          <div class="kpi-top">
            <span class="kpi-label">Regions &amp; Blogs</span>
            <span class="kpi-icon kpi-icon-blue" aria-hidden="true">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/></svg>
            </span>
          </div>
          <div class="kpi-value">${metrics.destinations.total} <span class="kpi-sep">/</span> ${metrics.blogs.total}</div>
          <div class="kpi-foot"><span class="kpi-sub">Destinations / Articles</span><span class="kpi-arrow">&rarr;</span></div>
        </div>

        <div class="kpi-card kpi-clickable" data-goto="pages" role="button" tabindex="0">
          <div class="kpi-top">
            <span class="kpi-label">Main Pages</span>
            <span class="kpi-icon kpi-icon-green" aria-hidden="true">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="9" y1="21" x2="9" y2="9"/></svg>
            </span>
          </div>
          <div class="kpi-value">${metrics.pages.total}</div>
          <div class="kpi-foot"><span class="kpi-sub">Edit page sections &amp; SEO</span><span class="kpi-arrow">&rarr;</span></div>
        </div>

        <div class="kpi-card kpi-clickable" data-goto="media" role="button" tabindex="0">
          <div class="kpi-top">
            <span class="kpi-label">Media Library</span>
            <span class="kpi-icon kpi-icon-pine" aria-hidden="true">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
            </span>
          </div>
          <div class="kpi-value">${metrics.media.total}</div>
          <div class="kpi-foot"><span class="kpi-sub">Images, videos &amp; uploads</span><span class="kpi-arrow">&rarr;</span></div>
        </div>
      </div>

      ${pages.length ? `
        <div class="panel dash-pages-panel">
          <div class="panel-header">
            <div class="panel-title-wrap">
              <span class="panel-title-dot panel-dot-green" aria-hidden="true"></span>
              <h3>Edit Main Pages</h3>
              <span class="badge badge-slate">${pages.length}</span>
            </div>
            <div class="dash-pages-controls">
              <input id="dash-pages-search" type="search" placeholder="Filter pages (home, about, contact...)" aria-label="Filter main pages">
              ${pages.length > 8 ? '<button type="button" id="dash-pages-toggle-all" class="btn btn-outline btn-sm">Show All (' + pages.length + ')</button>' : ''}
              <button type="button" id="dash-open-pages-view" class="btn btn-outline btn-sm">All Pages &amp; Team &rarr;</button>
            </div>
          </div>
          <div id="dash-pages-body" class="panel-body">
            ${renderDashPagesCards(pages, '', false)}
          </div>
        </div>
      ` : ''}

      <div class="panel dash-pages-panel">
        <div class="panel-header">
          <div class="panel-title-wrap">
            <span class="panel-title-dot panel-dot-blue" aria-hidden="true"></span>
            <h3>Edit Team Profiles</h3>
            <span class="badge badge-slate">${teamMembers.length}</span>
          </div>
          <div class="dash-pages-controls">
            <input id="dash-team-search" type="search" placeholder="Filter team (name, role, country...)" aria-label="Filter team profiles">
            ${teamMembers.length > 8 ? '<button type="button" id="dash-team-toggle-all" class="btn btn-outline btn-sm">Show All (' + teamMembers.length + ')</button>' : ''}
            <button type="button" id="dash-team-add-btn" class="btn btn-teal btn-sm">+ Add Team Member</button>
            <button type="button" id="dash-open-team-view" class="btn btn-outline btn-sm">Manage Team &rarr;</button>
          </div>
        </div>
        <div id="dash-team-body" class="panel-body">
          ${renderDashTeamCards(teamMembers, '', false)}
        </div>
      </div>

      <div class="split-grid">
        <div class="panel">
          <div class="panel-header">
            <div class="panel-title-wrap">
              <span class="panel-title-dot panel-dot-green" aria-hidden="true"></span>
              <h3>Recent Inquiries</h3>
            </div>
            <button type="button" class="btn btn-outline btn-sm" data-goto="inquiries">View All</button>
          </div>
          <div class="table-wrap">
            <table>
              <thead><tr><th>Ref</th><th>Traveler</th><th>Subject</th><th>Status</th></tr></thead>
              <tbody>
                ${recentInquiries.length ? recentInquiries.map((inq) => `
                  <tr>
                    <td><strong>${esc(inq.referenceCode)}</strong></td>
                    <td><div class="cell-title">${esc(inq.name)}</div><div class="cell-sub">${esc(inq.email)}</div></td>
                    <td>${esc(inq.subject)}</td>
                    <td>${statusBadge(inq.status)}</td>
                  </tr>
                `).join('') : '<tr><td colspan="4" class="empty-box">No inquiries yet.</td></tr>'}
              </tbody>
            </table>
          </div>
        </div>

        <div class="panel">
          <div class="panel-header">
            <div class="panel-title-wrap">
              <span class="panel-title-dot panel-dot-blue" aria-hidden="true"></span>
              <h3>Recent Audit Activity</h3>
            </div>
            <button type="button" class="btn btn-outline btn-sm" data-goto="staff">Full Log</button>
          </div>
          <div class="table-wrap">
            <table>
              <thead><tr><th>Action</th><th>Summary</th><th>When</th></tr></thead>
              <tbody>
                ${recentAuditLogs.length ? recentAuditLogs.map((log) => `
                  <tr>
                    <td><span class="badge badge-slate">${esc(log.action)}</span></td>
                    <td><div class="cell-title">${esc(log.summary || log.entityType)}</div><div class="cell-sub">${esc((log.user && log.user.fullName) || 'System')}</div></td>
                    <td class="cell-sub">${fmtDate(log.createdAt)}</td>
                  </tr>
                `).join('') : '<tr><td colspan="3" class="empty-box">No audit activity yet.</td></tr>'}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;

    const quickPkgBtn = $('#dash-quick-pkg');
    if (quickPkgBtn) {
      quickPkgBtn.addEventListener('click', () => openPackageModal(null));
    }

    const goPages = () => {
      state.pagesTab = 'pages';
      loadView('pages');
    };
    const goTeam = () => {
      state.pagesTab = 'team';
      loadView('pages');
    };
    $('#dash-edit-pages-btn')?.addEventListener('click', goPages);
    $('#dash-open-pages-view')?.addEventListener('click', goPages);
    $('#dash-edit-team-btn')?.addEventListener('click', goTeam);
    $('#dash-open-team-view')?.addEventListener('click', goTeam);

    const openDashTeamEditor = (member) => {
      if (window.NutPagesTeam && typeof window.NutPagesTeam.openTeamModal === 'function') {
        window.NutPagesTeam.openTeamModal(
          member,
          teamMembers.length,
          { api, toast, esc, fmtDate, statusBadge, openModal, closeModal, state },
          () => loadView('dashboard')
        );
      } else {
        openTeamModal(member);
      }
    };

    $('#dash-team-add-btn')?.addEventListener('click', () => openDashTeamEditor(null));

    const bindDashPageActions = () => {
      container.querySelectorAll('[data-dash-page-edit]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const slug = btn.dataset.dashPageEdit;
          if (window.NutSectionEditor && typeof window.NutSectionEditor.renderSectionEditor === 'function') {
            window.NutSectionEditor.renderSectionEditor(container, {
              apiBasePath: `/pages/${encodeURIComponent(slug)}`,
              entityTitle: btn.dataset.dashPageTitle || slug,
              liveUrl: btn.dataset.dashPageUrl || '/',
              onBack: () => loadView('dashboard'),
              api,
              toast,
              esc
            });
          } else if (window.NutPagesTeam && typeof window.NutPagesTeam.openPageModal === 'function') {
            window.NutPagesTeam.openPageModal(
              slug,
              { api, toast, esc, fmtDate, statusBadge, openModal, closeModal, state },
              () => loadView('dashboard')
            );
          } else {
            openPageModal(slug);
          }
        });
      });

      container.querySelectorAll('[data-dash-page-seo]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const slug = btn.dataset.dashPageSeo;
          if (window.NutPagesTeam && typeof window.NutPagesTeam.openPageModal === 'function') {
            window.NutPagesTeam.openPageModal(
              slug,
              { api, toast, esc, fmtDate, statusBadge, openModal, closeModal, state },
              () => loadView('dashboard')
            );
          } else {
            openPageModal(slug);
          }
        });
      });
    };

    const bindDashTeamActions = () => {
      container.querySelectorAll('[data-dash-team-edit]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const member = teamMembers.find((x) => String(x.id) === btn.dataset.dashTeamEdit);
          if (member) openDashTeamEditor(member);
        });
      });
    };

    if (pages.length) {
      bindDashPageActions();
      const dashSearch = $('#dash-pages-search');
      const dashBody = $('#dash-pages-body');
      const dashToggle = $('#dash-pages-toggle-all');
      const refreshDashPages = () => {
        if (!dashBody) return;
        dashBody.innerHTML = renderDashPagesCards(pages, dashSearch ? dashSearch.value : '', dashShowAllPages);
        bindDashPageActions();
      };
      dashSearch?.addEventListener('input', refreshDashPages);
      dashToggle?.addEventListener('click', () => {
        dashShowAllPages = !dashShowAllPages;
        dashToggle.textContent = dashShowAllPages ? 'Show Core Only' : `Show All (${pages.length})`;
        refreshDashPages();
      });
    }

    bindDashTeamActions();
    const dashTeamSearch = $('#dash-team-search');
    const dashTeamBody = $('#dash-team-body');
    const dashTeamToggle = $('#dash-team-toggle-all');
    const refreshDashTeam = () => {
      if (!dashTeamBody) return;
      dashTeamBody.innerHTML = renderDashTeamCards(teamMembers, dashTeamSearch ? dashTeamSearch.value : '', dashShowAllTeam);
      bindDashTeamActions();
    };
    dashTeamSearch?.addEventListener('input', refreshDashTeam);
    dashTeamToggle?.addEventListener('click', () => {
      dashShowAllTeam = !dashShowAllTeam;
      dashTeamToggle.textContent = dashShowAllTeam ? 'Show Top 8' : `Show All (${teamMembers.length})`;
      refreshDashTeam();
    });

    container.querySelectorAll('[data-goto]').forEach((el) => {
      el.addEventListener('click', () => loadView(el.dataset.goto));
      if (el.getAttribute('role') === 'button') {
        el.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            loadView(el.dataset.goto);
          }
        });
      }
    });
  }

  // ---------------------------------------------------------------------------
  // 2. Inquiries
  // ---------------------------------------------------------------------------
  async function renderInquiries(container) {
    const qs = new URLSearchParams({
      page: String(state.inquiriesPage),
      limit: '25',
      ...(state.inquiriesStatus ? { status: state.inquiriesStatus } : {}),
      ...(state.inquiriesQuery ? { q: state.inquiriesQuery } : {})
    });
    const res = await api(`/inquiries?${qs.toString()}`);
    const { inquiries } = res.data;
    const meta = res.meta || { page: 1, totalPages: 1, total: inquiries.length };

    container.innerHTML = `
      <div class="toolbar">
        <input id="inq-search" type="search" placeholder="Search ref, name, email, or trip..." value="${esc(state.inquiriesQuery)}">
        <select id="inq-status-filter">
          <option value="">All Statuses</option>
          ${['NEW', 'CONTACTED', 'QUOTED', 'NEGOTIATING', 'BOOKED', 'ARCHIVED', 'SPAM'].map((s) =>
            `<option value="${s}" ${state.inquiriesStatus === s ? 'selected' : ''}>${s}</option>`
          ).join('')}
        </select>
        <button type="button" id="inq-filter-btn" class="btn btn-primary btn-sm">Apply</button>
        <a href="${API_BASE}/inquiries/export.csv" class="btn btn-outline btn-sm">Export CSV</a>
      </div>

      <div class="panel">
        <div class="table-wrap">
          <table>
            <thead>
              <tr><th>Reference</th><th>Traveler</th><th>Trip / Subject</th><th>Source</th><th>Status</th><th>Received</th><th>Actions</th></tr>
            </thead>
            <tbody>
              ${inquiries.length ? inquiries.map((inq) => `
                <tr>
                  <td><strong>${esc(inq.referenceCode)}</strong><div class="cell-sub">${esc(inq.priority)}</div></td>
                  <td><div class="cell-title">${esc(inq.name)}</div><div class="cell-sub">${esc(inq.email)} &bull; ${esc(inq.phone)}</div></td>
                  <td><div class="cell-title">${esc(inq.packageTitleSnapshot || inq.subject)}</div><div class="cell-sub">${esc(inq.preferredDate || 'Flexible')} &bull; ${esc(inq.travelersLabel || '—')}</div></td>
                  <td><span class="badge badge-slate">${esc(inq.source)}</span></td>
                  <td>${statusBadge(inq.status)}</td>
                  <td class="cell-sub">${fmtDate(inq.createdAt)}</td>
                  <td>
                    <div class="actions-row">
                      <button type="button" class="btn btn-outline btn-xs" data-inq-view="${inq.id}">Inspect</button>
                      <button type="button" class="btn btn-danger btn-xs" data-inq-del="${inq.id}">Delete</button>
                    </div>
                  </td>
                </tr>
              `).join('') : '<tr><td colspan="7" class="empty-box">No inquiries match the current filter.</td></tr>'}
            </tbody>
          </table>
        </div>
        <div class="pagination-bar">
          <span>Showing page ${meta.page} of ${meta.totalPages} (${meta.total} total)</span>
          <div class="actions-row">
            <button type="button" id="inq-prev" class="btn btn-outline btn-xs" ${meta.page <= 1 ? 'disabled' : ''}>Prev</button>
            <button type="button" id="inq-next" class="btn btn-outline btn-xs" ${meta.page >= meta.totalPages ? 'disabled' : ''}>Next</button>
          </div>
        </div>
      </div>
    `;

    $('#inq-filter-btn').addEventListener('click', () => {
      state.inquiriesQuery = $('#inq-search').value.trim();
      state.inquiriesStatus = $('#inq-status-filter').value;
      state.inquiriesPage = 1;
      loadView('inquiries');
    });
    $('#inq-search').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') $('#inq-filter-btn').click();
    });
    $('#inq-prev').addEventListener('click', () => { state.inquiriesPage--; loadView('inquiries'); });
    $('#inq-next').addEventListener('click', () => { state.inquiriesPage++; loadView('inquiries'); });

    container.querySelectorAll('[data-inq-view]').forEach((btn) => {
      btn.addEventListener('click', () => openInquiryModal(btn.dataset.inqView));
    });
    container.querySelectorAll('[data-inq-del]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (!confirm('Delete this inquiry permanently?')) return;
        try {
          await api(`/inquiries/${btn.dataset.inqDel}`, { method: 'DELETE' });
          toast('Inquiry deleted.');
          loadView('inquiries');
        } catch (err) {
          toast(err.message, 'error');
        }
      });
    });
  }

  async function openInquiryModal(id) {
    try {
      const res = await api(`/inquiries/${id}`);
      const inq = res.data.inquiry;
      const customPlan = inq.customPlanJson ? JSON.stringify(inq.customPlanJson, null, 2) : null;

      openModal(`Inquiry ${inq.referenceCode}`, `
        <div class="detail-grid">
          <div class="detail-item"><strong>Traveler</strong>${esc(inq.name)}</div>
          <div class="detail-item"><strong>Email</strong>${esc(inq.email)}</div>
          <div class="detail-item"><strong>Phone / WhatsApp</strong>${esc(inq.phone)}</div>
          <div class="detail-item"><strong>Preferred Channel</strong>${esc(inq.preferredChannel || '—')}</div>
          <div class="detail-item"><strong>Travelers</strong>${esc(inq.travelersLabel || '—')}</div>
          <div class="detail-item"><strong>Preferred Date</strong>${esc(inq.preferredDate || 'Flexible')}</div>
        </div>

        <div class="field" style="margin-bottom:14px;">
          <label>Message</label>
          <div style="padding:12px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;font-size:0.88rem;white-space:pre-wrap;">${esc(inq.message)}</div>
        </div>

        ${customPlan ? `<div class="field" style="margin-bottom:14px;"><label>Custom Plan Details</label><pre style="padding:10px;background:#0f172a;color:#e2e8f0;border-radius:8px;font-size:0.78rem;overflow:auto;">${esc(customPlan)}</pre></div>` : ''}

        <form id="inq-update-form" class="form-stack" style="margin-bottom:18px;padding-bottom:18px;border-bottom:1px solid #e2e8f0;">
          <div class="form-grid-2">
            <div class="field">
              <label for="m-inq-status">Status</label>
              <select id="m-inq-status">
                ${['NEW', 'CONTACTED', 'QUOTED', 'NEGOTIATING', 'BOOKED', 'ARCHIVED', 'SPAM'].map((s) =>
                  `<option value="${s}" ${inq.status === s ? 'selected' : ''}>${s}</option>`
                ).join('')}
              </select>
            </div>
            <div class="field">
              <label for="m-inq-priority">Priority</label>
              <select id="m-inq-priority">
                ${['LOW', 'NORMAL', 'HIGH', 'URGENT'].map((p) =>
                  `<option value="${p}" ${inq.priority === p ? 'selected' : ''}>${p}</option>`
                ).join('')}
              </select>
            </div>
          </div>
          <button type="submit" class="btn btn-primary btn-sm">Save Status &amp; Priority</button>
        </form>

        <div>
          <strong style="font-size:0.85rem;">Internal Follow-Up Notes (${(inq.notes || []).length})</strong>
          <div class="note-list">
            ${(inq.notes || []).map((n) => `
              <div class="note-card">
                <div>${esc(n.noteText)}</div>
                <div class="cell-sub">${esc((n.author && n.author.fullName) || 'Staff')} &bull; ${fmtDate(n.createdAt)}</div>
              </div>
            `).join('') || '<p class="cell-sub">No notes yet.</p>'}
          </div>
          <form id="inq-note-form" class="form-stack">
            <div class="field">
              <textarea id="m-inq-note" rows="2" placeholder="Add follow-up note..." required></textarea>
            </div>
            <button type="submit" class="btn btn-outline btn-sm">Add Internal Note</button>
          </form>
        </div>
      `);

      $('#inq-update-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        try {
          await api(`/inquiries/${id}`, {
            method: 'PATCH',
            body: JSON.stringify({
              status: $('#m-inq-status').value,
              priority: $('#m-inq-priority').value
            })
          });
          toast('Inquiry updated.');
          closeModal();
          loadView('inquiries');
        } catch (err) {
          toast(err.message, 'error');
        }
      });

      $('#inq-note-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const noteText = $('#m-inq-note').value.trim();
        if (noteText.length < 2) return;
        try {
          await api(`/inquiries/${id}/notes`, {
            method: 'POST',
            body: JSON.stringify({ noteText })
          });
          toast('Note added.');
          openInquiryModal(id);
        } catch (err) {
          toast(err.message, 'error');
        }
      });
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  // ---------------------------------------------------------------------------
  // 3. Packages
  // ---------------------------------------------------------------------------
  async function renderPackages(container) {
    const qs = new URLSearchParams({
      page: String(state.packagesPage),
      limit: '25',
      ...(state.packagesType ? { type: state.packagesType } : {}),
      ...(state.packagesStatus ? { status: state.packagesStatus } : {}),
      ...(state.packagesQuery ? { q: state.packagesQuery } : {})
    });
    const res = await api(`/packages?${qs.toString()}`);
    const { packages } = res.data;
    const meta = res.meta || { page: 1, totalPages: 1, total: packages.length };

    const applyFilters = () => {
      state.packagesQuery = $('#pkg-search').value.trim();
      state.packagesType = $('#pkg-type-filter').value;
      state.packagesStatus = $('#pkg-status-filter').value;
      state.packagesPage = 1;
      loadView('packages');
    };

    container.innerHTML = `
      <div class="panel">
        <div class="panel-header pkg-list-header">
          <h3 style="margin:0;">Trekking &amp; Tour Packages (${meta.total})</h3>
          <div class="pkg-list-controls">
            <input id="pkg-search" type="search" placeholder="Search title or slug..." value="${esc(state.packagesQuery)}">
            <select id="pkg-type-filter">
              <option value="">All Types</option>
              <option value="TREK" ${state.packagesType === 'TREK' ? 'selected' : ''}>TREK</option>
              <option value="TOUR" ${state.packagesType === 'TOUR' ? 'selected' : ''}>TOUR</option>
              <option value="PEAK_CLIMB" ${state.packagesType === 'PEAK_CLIMB' ? 'selected' : ''}>PEAK_CLIMB</option>
            </select>
            <select id="pkg-status-filter">
              <option value="">All Statuses</option>
              ${['PUBLISHED', 'DRAFT', 'REVIEW', 'ARCHIVED'].map((s) =>
                `<option value="${s}" ${state.packagesStatus === s ? 'selected' : ''}>${s}</option>`
              ).join('')}
            </select>
            <button type="button" id="pkg-new-btn" class="btn btn-teal btn-sm">+ New Package</button>
          </div>
        </div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr><th>TITLE / SLUG</th><th>REGION</th><th>DAYS / ALT</th><th>PRICE</th><th>STATUS</th><th>ACTIONS</th></tr>
            </thead>
            <tbody>
              ${packages.length ? packages.map((p) => {
                const folder = p.type === 'TOUR' ? 'tour' : 'trek';
                const daysCount = (p._count && p._count.itineraryDays) || 0;
                const faqsCount = (p._count && p._count.faqs) || 0;
                const isPub = p.status === 'PUBLISHED';
                return `
                <tr>
                  <td>
                    <div class="cell-title">${esc(p.title)} ${p.isFeatured ? '<span class="badge badge-amber">Featured</span>' : ''}</div>
                    <div class="cell-sub">/${folder}/${esc(p.slug)} (${daysCount} days, ${faqsCount} FAQs)</div>
                  </td>
                  <td class="cell-sub">${esc((p.destination && p.destination.name) || '—')}</td>
                  <td>${p.durationDays}d${p.maxAltitudeM ? ` &bull;<br>${p.maxAltitudeM}m` : ''}</td>
                  <td><strong>$${Number(p.startingPriceUsd || 0).toLocaleString()}</strong></td>
                  <td>${statusBadge(p.status)}</td>
                  <td>
                    <div class="pkg-actions-grid">
                      <div class="pkg-actions-row">
                        <button type="button" class="btn btn-outline btn-xs" data-pkg-edit="${p.id}">Edit</button>
                        <button type="button" class="btn btn-outline btn-xs" data-pkg-toggle-pub="${p.id}">${isPub ? 'Unpublish' : 'Publish'}</button>
                        <button type="button" class="btn btn-teal btn-xs" data-pkg-render="${p.id}">Render HTML</button>
                      </div>
                      <div class="pkg-actions-row">
                        <a class="btn btn-outline btn-xs" href="/${folder}/${esc(p.slug)}/" target="_blank" rel="noopener">View &#8599;</a>
                      </div>
                    </div>
                  </td>
                </tr>`;
              }).join('') : '<tr><td colspan="6" class="empty-box">No packages found.</td></tr>'}
            </tbody>
          </table>
        </div>
        <div class="pagination-bar">
          <span>Showing page ${meta.page} of ${meta.totalPages} (${meta.total} total)</span>
          <div class="actions-row">
            <button type="button" id="pkg-prev" class="btn btn-outline btn-xs" ${meta.page <= 1 ? 'disabled' : ''}>Prev</button>
            <button type="button" id="pkg-next" class="btn btn-outline btn-xs" ${meta.page >= meta.totalPages ? 'disabled' : ''}>Next</button>
          </div>
        </div>
      </div>
    `;

    $('#pkg-type-filter').addEventListener('change', applyFilters);
    $('#pkg-status-filter').addEventListener('change', applyFilters);
    $('#pkg-search').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') applyFilters();
    });
    $('#pkg-search').addEventListener('search', applyFilters);
    $('#pkg-new-btn').addEventListener('click', () => openPackageModal(null));
    $('#pkg-prev').addEventListener('click', () => { state.packagesPage--; loadView('packages'); });
    $('#pkg-next').addEventListener('click', () => { state.packagesPage++; loadView('packages'); });

    container.querySelectorAll('[data-pkg-edit]').forEach((btn) => {
      btn.addEventListener('click', () => openPackageModal(btn.dataset.pkgEdit));
    });

    container.querySelectorAll('[data-pkg-toggle-pub]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const pkgId = btn.dataset.pkgTogglePub;
        btn.disabled = true;
        try {
          const out = await api(`/packages/${pkgId}/publish`, { method: 'POST' });
          const st = out.data && out.data.package && out.data.package.status;
          toast(st === 'PUBLISHED' ? 'Package published.' : 'Package unpublished.');
          loadView('packages');
        } catch (err) {
          toast(err.message, 'error');
          btn.disabled = false;
        }
      });
    });

    container.querySelectorAll('[data-pkg-render]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const pkgId = btn.dataset.pkgRender;
        const origLabel = btn.textContent;
        btn.disabled = true;
        btn.textContent = 'Rendering...';
        try {
          const out = await api(`/publish/package/${pkgId}`, { method: 'POST' });
          const route = (out.data && out.data.route) || 'static HTML';
          toast(`Rendered HTML to ${route}`);
        } catch (err) {
          toast(err.message, 'error');
        } finally {
          btn.disabled = false;
          btn.textContent = origLabel;
        }
      });
    });
  }

  async function openPackageModal(id) {
    if (window.NutContentEditors && window.NutContentEditors.openFullPackageEditor) {
      return window.NutContentEditors.openFullPackageEditor(id, {
        api,
        toast,
        esc,
        openModal,
        closeModal,
        onSaved: () => loadView('packages'),
        onOpenSections: (pkg) => {
          closeModal();
          if (window.NutSectionEditor && window.NutSectionEditor.renderSectionEditor) {
            window.NutSectionEditor.renderSectionEditor($('#view-container'), {
              apiBasePath: `/packages/${pkg.id}`,
              entityTitle: pkg.title,
              liveUrl: `/${pkg.type === 'TOUR' ? 'tour' : 'trek'}/${pkg.slug}/`,
              onBack: () => loadView('packages'),
              api,
              toast,
              esc
            });
          }
        }
      });
    }
    try {
      const res = await api(`/packages/${id}`);
      const p = res.data.package;

      openModal(`Edit Package: ${p.title}`, `
        <form id="pkg-edit-form" class="form-stack">
          <div class="field">
            <label for="m-pkg-title">Title</label>
            <input id="m-pkg-title" type="text" value="${esc(p.title)}" required>
          </div>
          <div class="form-grid-2">
            <div class="field">
              <label for="m-pkg-days">Duration (Days)</label>
              <input id="m-pkg-days" type="number" min="1" max="365" value="${p.durationDays}" required>
            </div>
            <div class="field">
              <label for="m-pkg-alt">Max Altitude (m)</label>
              <input id="m-pkg-alt" type="number" min="0" max="9000" value="${p.maxAltitudeM || ''}">
            </div>
          </div>
          <div class="form-grid-2">
            <div class="field">
              <label for="m-pkg-price">Starting Price (USD)</label>
              <input id="m-pkg-price" type="number" min="0" step="1" value="${Number(p.startingPriceUsd || 0)}" required>
            </div>
            <div class="field">
              <label for="m-pkg-diff">Difficulty</label>
              <select id="m-pkg-diff">
                ${['EASY', 'MODERATE', 'CHALLENGING', 'STRENUOUS'].map((d) =>
                  `<option value="${d}" ${p.difficulty === d ? 'selected' : ''}>${d}</option>`
                ).join('')}
              </select>
            </div>
          </div>
          <div class="form-grid-2">
            <div class="field">
              <label for="m-pkg-status">Status</label>
              <select id="m-pkg-status">
                ${['PUBLISHED', 'DRAFT', 'REVIEW', 'ARCHIVED'].map((s) =>
                  `<option value="${s}" ${p.status === s ? 'selected' : ''}>${s}</option>`
                ).join('')}
              </select>
            </div>
            <div class="field">
              <label>&nbsp;</label>
              <label class="checkbox-row">
                <input id="m-pkg-featured" type="checkbox" ${p.isFeatured ? 'checked' : ''}> Featured Package
              </label>
            </div>
          </div>
          <div class="field">
            <label for="m-pkg-summary">Hero Summary</label>
            <textarea id="m-pkg-summary" rows="3">${esc(p.heroSummary || '')}</textarea>
          </div>
          <button type="submit" class="btn btn-primary">Save Package Changes</button>
        </form>
      `);

      $('#pkg-edit-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const altRaw = $('#m-pkg-alt').value.trim();
        try {
          await api(`/packages/${id}`, {
            method: 'PATCH',
            body: JSON.stringify({
              title: $('#m-pkg-title').value.trim(),
              durationDays: parseInt($('#m-pkg-days').value, 10),
              maxAltitudeM: altRaw ? parseInt(altRaw, 10) : null,
              startingPriceUsd: parseFloat($('#m-pkg-price').value),
              difficulty: $('#m-pkg-diff').value,
              status: $('#m-pkg-status').value,
              isFeatured: $('#m-pkg-featured').checked,
              heroSummary: $('#m-pkg-summary').value.trim()
            })
          });
          toast('Package updated.');
          closeModal();
          loadView('packages');
        } catch (err) {
          toast(err.message, 'error');
        }
      });
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  // ---------------------------------------------------------------------------
  // 4. Destinations
  // ---------------------------------------------------------------------------
  async function renderDestinations(container) {
    const res = await api('/destinations');
    const { destinations } = res.data;

    container.innerHTML = `
      <div class="toolbar" style="justify-content:space-between;">
        <div class="cell-sub">
          Edit all 11 sections of each regional trekking hub (Hero, Filter Cards, Best Treks Grid, Compare Table, Map, Experience Cards, 3-Col Guide, Travel Info, Feature Banner, FAQs, Other Regions &amp; SEO).
        </div>
        <button type="button" id="dest-new-btn" class="btn btn-teal btn-sm">+ New Destination Hub</button>
      </div>

      <div class="panel">
        <div class="table-wrap">
          <table>
            <thead><tr><th>Order</th><th>Region Name</th><th>Slug &amp; Live URL</th><th>Packages</th><th>Status</th><th>Actions</th></tr></thead>
            <tbody>
              ${destinations.map((d) => `
                <tr>
                  <td>${d.displayOrder}</td>
                  <td>
                    <div class="cell-title">${esc(d.name)}</div>
                    <div class="cell-sub">${esc(d.tagline || d.bestSeasonSummary || '')}</div>
                  </td>
                  <td class="cell-sub">
                    <a href="/${esc(d.slug)}/" target="_blank" rel="noopener" class="text-link">/${esc(d.slug)}/</a>
                    ${d.hasLiveHtml ? '<span class="badge badge-green" style="margin-left:6px;">HTML Ready</span>' : '<span class="badge badge-amber" style="margin-left:6px;">No Static File</span>'}
                  </td>
                  <td>${(d._count && d._count.packages) || 0}</td>
                  <td>${statusBadge(d.status)}</td>
                  <td>
                    <div class="actions-row">
                      <button type="button" class="btn btn-primary btn-xs" data-dest-edit="${d.id}">Visual Hub Builder</button>
                      <button type="button" class="btn btn-outline btn-xs" data-dest-sections="${d.id}" data-dest-title="${esc(d.name)}" data-dest-slug="${esc(d.slug)}">DOM Sections</button>
                      <button type="button" class="btn btn-teal btn-xs" data-dest-render="${d.id}">Render HTML</button>
                      <a class="btn btn-outline btn-xs" href="/${esc(d.slug)}/" target="_blank" rel="noopener">View &#8599;</a>
                    </div>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    const newBtn = $('#dest-new-btn');
    if (newBtn) {
      newBtn.addEventListener('click', () => openDestinationModal(null));
    }

    container.querySelectorAll('[data-dest-edit]').forEach((btn) => {
      btn.addEventListener('click', () => openDestinationModal(btn.dataset.destEdit));
    });

    container.querySelectorAll('[data-dest-sections]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!window.NutSectionEditor || !window.NutSectionEditor.renderSectionEditor) {
          toast('Section editor not loaded.', 'error');
          return;
        }
        window.NutSectionEditor.renderSectionEditor(container, {
          apiBasePath: `/destinations/${btn.dataset.destSections}`,
          entityTitle: btn.dataset.destTitle,
          liveUrl: `/${btn.dataset.destSlug}/`,
          onBack: () => loadView('destinations'),
          api,
          toast,
          esc
        });
      });
    });

    container.querySelectorAll('[data-dest-render]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const destId = btn.dataset.destRender;
        const origLabel = btn.textContent;
        btn.disabled = true;
        btn.textContent = 'Rendering...';
        try {
          const out = await api(`/publish/destination/${destId}`, { method: 'POST' });
          const route = (out.data && out.data.route) || 'static HTML';
          toast(`Rendered destination HTML to ${route}`);
          loadView('destinations');
        } catch (err) {
          toast(err.message, 'error');
          btn.disabled = false;
          btn.textContent = origLabel;
        }
      });
    });
  }

  async function openDestinationModal(id) {
    if (window.NutDestinationEditor && typeof window.NutDestinationEditor.openDestinationEditor === 'function') {
      return window.NutDestinationEditor.openDestinationEditor(id, {
        api,
        toast,
        esc,
        openModal,
        closeModal,
        onSaved: () => loadView('destinations'),
        onOpenSections: (dest) => {
          closeModal();
          if (window.NutSectionEditor && window.NutSectionEditor.renderSectionEditor) {
            window.NutSectionEditor.renderSectionEditor($('#view-container'), {
              apiBasePath: `/destinations/${dest.id}`,
              entityTitle: dest.name,
              liveUrl: `/${dest.slug}/`,
              onBack: () => loadView('destinations'),
              api,
              toast,
              esc
            });
          }
        }
      });
    }
    try {
      const res = await api(`/destinations/${id}`);
      const d = res.data.destination;

      openModal(`Edit Destination: ${d.name}`, `
        <form id="dest-edit-form" class="form-stack">
          <div class="form-grid-2">
            <div class="field">
              <label for="m-dest-name">Region Name</label>
              <input id="m-dest-name" type="text" value="${esc(d.name)}" required>
            </div>
            <div class="field">
              <label for="m-dest-status">Status</label>
              <select id="m-dest-status">
                ${['PUBLISHED', 'DRAFT', 'REVIEW', 'ARCHIVED'].map((s) =>
                  `<option value="${s}" ${d.status === s ? 'selected' : ''}>${s}</option>`
                ).join('')}
              </select>
            </div>
          </div>
          <div class="field">
            <label for="m-dest-tagline">Tagline</label>
            <input id="m-dest-tagline" type="text" value="${esc(d.tagline || '')}">
          </div>
          <div class="field">
            <label for="m-dest-season">Best Season Summary</label>
            <input id="m-dest-season" type="text" value="${esc(d.bestSeasonSummary || '')}" placeholder="e.g. March–May & September–November">
          </div>
          <div class="field">
            <label for="m-dest-summary">Summary</label>
            <textarea id="m-dest-summary" rows="3">${esc(d.summary || '')}</textarea>
          </div>
          <button type="submit" class="btn btn-primary">Save Destination</button>
        </form>
      `);

      $('#dest-edit-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        try {
          await api(`/destinations/${id}`, {
            method: 'PATCH',
            body: JSON.stringify({
              name: $('#m-dest-name').value.trim(),
              status: $('#m-dest-status').value,
              tagline: $('#m-dest-tagline').value.trim() || null,
              bestSeasonSummary: $('#m-dest-season').value.trim() || null,
              summary: $('#m-dest-summary').value.trim() || null
            })
          });
          toast('Destination updated.');
          closeModal();
          loadView('destinations');
        } catch (err) {
          toast(err.message, 'error');
        }
      });
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  // ---------------------------------------------------------------------------
  // 5. Blogs
  // ---------------------------------------------------------------------------
  function resolveAdminMediaSrc(raw) {
    const s = String(raw || '').trim();
    if (!s) return '';
    if (/^https?:\/\//i.test(s) || s.startsWith('data:') || s.startsWith('/')) return s;
    return `/${s.replace(/^(\.\.\/)+/, '').replace(/^\.\//, '')}`;
  }

  async function renderBlogs(container) {
    const qs = new URLSearchParams({
      page: String(state.blogsPage),
      limit: '25',
      sort: state.blogsSort || 'updated_desc',
      ...(state.blogsStatus ? { status: state.blogsStatus } : {}),
      ...(state.blogsCategoryId ? { categoryId: state.blogsCategoryId } : {}),
      ...(state.blogsFeatured ? { featured: state.blogsFeatured } : {}),
      ...(state.blogsQuery ? { q: state.blogsQuery } : {})
    });

    const [res, optRes] = await Promise.all([
      api(`/blogs?${qs.toString()}`),
      api('/blogs/options').catch(() => ({ data: { categories: [], authors: [] } }))
    ]);
    const { posts, summary } = res.data;
    const sum = summary || { total: posts.length, published: 0, draft: 0, review: 0, archived: 0, featured: 0 };
    const categories = (optRes.data && optRes.data.categories) || [];
    const authors = (optRes.data && optRes.data.authors) || [];
    const meta = res.meta || { page: 1, totalPages: 1, total: posts.length };

    const applyFilters = () => {
      state.blogsQuery = $('#blog-search').value.trim();
      state.blogsStatus = $('#blog-status-filter').value;
      state.blogsCategoryId = $('#blog-cat-filter').value;
      state.blogsFeatured = $('#blog-feat-filter').value;
      state.blogsSort = $('#blog-sort-filter').value;
      state.blogsPage = 1;
      loadView('blogs');
    };

    const hasActiveFilter = Boolean(state.blogsQuery || state.blogsStatus || state.blogsCategoryId || state.blogsFeatured);

    container.innerHTML = `
      <div class="be-kpi-strip">
        <button type="button" class="be-kpi-chip ${!state.blogsStatus && !state.blogsFeatured ? 'is-active' : ''}" data-blog-quick="all">
          <span class="be-kpi-k">Total Articles</span>
          <strong class="be-kpi-v">${sum.total}</strong>
        </button>
        <button type="button" class="be-kpi-chip ${state.blogsStatus === 'PUBLISHED' ? 'is-active' : ''}" data-blog-quick="published">
          <span class="be-kpi-k">Published Live</span>
          <strong class="be-kpi-v is-green">${sum.published}</strong>
        </button>
        <button type="button" class="be-kpi-chip ${state.blogsStatus === 'DRAFT' ? 'is-active' : ''}" data-blog-quick="draft">
          <span class="be-kpi-k">Drafts &amp; Review</span>
          <strong class="be-kpi-v is-amber">${(sum.draft || 0) + (sum.review || 0)}</strong>
        </button>
        <button type="button" class="be-kpi-chip ${state.blogsFeatured === 'true' ? 'is-active' : ''}" data-blog-quick="featured">
          <span class="be-kpi-k">Featured Posts</span>
          <strong class="be-kpi-v is-blue">${sum.featured}</strong>
        </button>
      </div>

      <div class="panel">
        <div class="panel-header pkg-list-header">
          <h3 style="margin:0;">Blog Articles (${meta.total})</h3>
          <div class="pkg-list-controls">
            <input id="blog-search" type="search" placeholder="Search title, H1, or slug..." value="${esc(state.blogsQuery)}">
            <select id="blog-status-filter" aria-label="Filter by status">
              <option value="">All Statuses</option>
              ${['PUBLISHED', 'DRAFT', 'REVIEW', 'ARCHIVED'].map((s) =>
                `<option value="${s}" ${state.blogsStatus === s ? 'selected' : ''}>${s}</option>`
              ).join('')}
            </select>
            <select id="blog-cat-filter" aria-label="Filter by category">
              <option value="">All Categories</option>
              ${categories.map((c) =>
                `<option value="${c.id}" ${String(state.blogsCategoryId) === String(c.id) ? 'selected' : ''}>${esc(c.name)} (${(c._count && c._count.posts) || 0})</option>`
              ).join('')}
            </select>
            <select id="blog-feat-filter" aria-label="Filter by featured">
              <option value="">All Posts</option>
              <option value="true" ${state.blogsFeatured === 'true' ? 'selected' : ''}>Featured Only</option>
              <option value="false" ${state.blogsFeatured === 'false' ? 'selected' : ''}>Standard Only</option>
            </select>
            <select id="blog-sort-filter" aria-label="Sort articles">
              <option value="updated_desc" ${state.blogsSort === 'updated_desc' ? 'selected' : ''}>Recently Updated</option>
              <option value="published_desc" ${state.blogsSort === 'published_desc' ? 'selected' : ''}>Newest Published</option>
              <option value="title_asc" ${state.blogsSort === 'title_asc' ? 'selected' : ''}>Title A–Z</option>
              <option value="words_desc" ${state.blogsSort === 'words_desc' ? 'selected' : ''}>Longest First</option>
            </select>
            ${hasActiveFilter ? '<button type="button" id="blog-clear-filters" class="btn btn-outline btn-sm">Clear</button>' : ''}
            <button type="button" id="blog-cats-btn" class="btn btn-outline btn-sm">Categories (${categories.length})</button>
            <button type="button" id="blog-authors-btn" class="btn btn-outline btn-sm">Authors (${authors.length})</button>
            <button type="button" id="blog-new-btn" class="btn btn-teal btn-sm">+ New Article</button>
          </div>
        </div>

        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Article</th>
                <th>Category &amp; Author</th>
                <th>Depth &amp; SEO</th>
                <th>Status &amp; Updated</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              ${posts.length ? posts.map((post) => {
                const heroRaw = post.heroMedia && (post.heroMedia.legacyLocalPath || post.heroMedia.secureUrl);
                const heroUrl = resolveAdminMediaSrc(heroRaw);
                const isPub = post.status === 'PUBLISHED';
                return `
                <tr>
                  <td>
                    <div class="be-row-article">
                      ${heroUrl
                        ? `<img src="${esc(heroUrl)}" alt="" class="be-row-thumb" loading="lazy">`
                        : '<div class="be-row-thumb be-row-thumb-empty">No Img</div>'}
                      <div style="min-width:0;">
                        <div class="cell-title">
                          ${esc(post.title)}
                          ${post.isFeatured ? '<span class="badge badge-amber">Featured</span>' : ''}
                        </div>
                        <div class="cell-sub">
                          <a href="/blog/${esc(post.slug)}/" target="_blank" rel="noopener" class="text-link">/blog/${esc(post.slug)}/</a>
                        </div>
                        <div class="be-row-pills">
                          <span class="be-mini-pill">${post.sectionsCount || 0} sec</span>
                          <span class="be-mini-pill">${post.faqCount || 0} FAQs</span>
                          ${post.hasQuickAnswer ? '<span class="be-mini-pill is-green">Quick Answer</span>' : ''}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td>
                    <div class="cell-title" style="font-size:0.84rem;">${esc((post.category && post.category.name) || 'Uncategorized')}</div>
                    ${post.subCategory ? `<div class="cell-sub">${esc(post.subCategory)}</div>` : ''}
                    <div class="cell-sub">By ${esc((post.author && post.author.name) || 'Dil Gurung')}</div>
                  </td>
                  <td>
                    <div class="cell-title" style="font-size:0.84rem;">${(post.wordCount || 0).toLocaleString()} words</div>
                    <div class="cell-sub">${post.readingMinutes || 5} min read</div>
                    <div style="margin-top:4px;display:flex;gap:4px;flex-wrap:wrap;align-items:center;">
                      ${post.hasSeoMeta
                        ? '<span class="badge badge-green" style="font-size:0.65rem;">SEO Ready</span>'
                        : '<span class="badge badge-amber" style="font-size:0.65rem;">Needs Meta</span>'}
                      <button type="button" class="badge ${(post.healthScore || 0) >= 5 ? 'badge-green' : 'badge-amber'}" style="font-size:0.65rem;border:none;cursor:pointer;" data-blog-audit="${post.id}" title="Open Section-by-Section Audit">Health ${post.healthScore || 0}/${post.healthMax || 6}</button>
                    </div>
                  </td>
                  <td>
                    <div>${statusBadge(post.status)}</div>
                    <div class="cell-sub" style="margin-top:4px;">${fmtDate(post.updatedAt)}</div>
                  </td>
                  <td>
                    <div class="pkg-actions-grid">
                      <div class="pkg-actions-row">
                        <button type="button" class="btn btn-outline btn-xs" data-blog-edit="${post.id}">Edit</button>
                        <button type="button" class="btn btn-outline btn-xs" data-blog-toggle-pub="${post.id}">${isPub ? 'Unpublish' : 'Publish'}</button>
                        <button type="button" class="btn btn-teal btn-xs" data-blog-render="${post.id}">Render HTML</button>
                      </div>
                      <div class="pkg-actions-row">
                        <button type="button" class="btn btn-outline btn-xs" data-blog-feat="${post.id}" data-cur-feat="${post.isFeatured ? '1' : '0'}" title="Toggle Featured">${post.isFeatured ? '&#9733; Featured' : '&#9734; Feature'}</button>
                        <button type="button" class="btn btn-outline btn-xs" data-blog-dup="${post.id}">Duplicate</button>
                        <a class="btn btn-outline btn-xs" href="/blog/${esc(post.slug)}/" target="_blank" rel="noopener">View &#8599;</a>
                        <button type="button" class="btn btn-danger btn-xs" data-blog-del="${post.id}">Delete</button>
                      </div>
                    </div>
                  </td>
                </tr>`;
              }).join('') : '<tr><td colspan="5" class="empty-box">No blog posts match your filters.</td></tr>'}
            </tbody>
          </table>
        </div>
        <div class="pagination-bar">
          <span>Showing page ${meta.page} of ${meta.totalPages} (${meta.total} total)</span>
          <div class="actions-row">
            <button type="button" id="blog-prev" class="btn btn-outline btn-xs" ${meta.page <= 1 ? 'disabled' : ''}>Prev</button>
            <button type="button" id="blog-next" class="btn btn-outline btn-xs" ${meta.page >= meta.totalPages ? 'disabled' : ''}>Next</button>
          </div>
        </div>
      </div>
    `;

    container.querySelectorAll('[data-blog-quick]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const mode = btn.dataset.blogQuick;
        state.blogsPage = 1;
        state.blogsStatus = mode === 'published' ? 'PUBLISHED' : (mode === 'draft' ? 'DRAFT' : '');
        state.blogsFeatured = mode === 'featured' ? 'true' : '';
        loadView('blogs');
      });
    });

    $('#blog-status-filter').addEventListener('change', applyFilters);
    $('#blog-cat-filter').addEventListener('change', applyFilters);
    $('#blog-feat-filter').addEventListener('change', applyFilters);
    $('#blog-sort-filter').addEventListener('change', applyFilters);
    $('#blog-search').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') applyFilters();
    });
    $('#blog-search').addEventListener('search', applyFilters);
    if ($('#blog-clear-filters')) {
      $('#blog-clear-filters').addEventListener('click', () => {
        state.blogsQuery = '';
        state.blogsStatus = '';
        state.blogsCategoryId = '';
        state.blogsFeatured = '';
        state.blogsPage = 1;
        loadView('blogs');
      });
    }

    $('#blog-new-btn').addEventListener('click', () => openBlogModal(null));
    $('#blog-cats-btn').addEventListener('click', () => openBlogCategoriesModal(categories));
    $('#blog-authors-btn').addEventListener('click', () => openBlogAuthorsModal(authors));
    $('#blog-prev').addEventListener('click', () => { state.blogsPage--; loadView('blogs'); });
    $('#blog-next').addEventListener('click', () => { state.blogsPage++; loadView('blogs'); });

    container.querySelectorAll('[data-blog-edit]').forEach((btn) => {
      btn.addEventListener('click', () => openBlogModal(btn.dataset.blogEdit));
    });
    container.querySelectorAll('[data-blog-audit]').forEach((btn) => {
      btn.addEventListener('click', () => openBlogModal(btn.dataset.blogAudit, 'audit'));
    });

    container.querySelectorAll('[data-blog-toggle-pub]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const blogId = btn.dataset.blogTogglePub;
        btn.disabled = true;
        try {
          const out = await api(`/blogs/${blogId}/publish`, { method: 'POST' });
          const st = out.data && out.data.post && out.data.post.status;
          toast(st === 'PUBLISHED' ? 'Blog article published.' : 'Blog article moved to Draft.');
          loadView('blogs');
        } catch (err) {
          toast(err.message, 'error');
          btn.disabled = false;
        }
      });
    });

    container.querySelectorAll('[data-blog-feat]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const blogId = btn.dataset.blogFeat;
        const nextFeat = btn.dataset.curFeat !== '1';
        btn.disabled = true;
        try {
          await api(`/blogs/${blogId}`, {
            method: 'PATCH',
            body: JSON.stringify({ isFeatured: nextFeat })
          });
          toast(nextFeat ? 'Marked as Featured article.' : 'Removed Featured flag.');
          loadView('blogs');
        } catch (err) {
          toast(err.message, 'error');
          btn.disabled = false;
        }
      });
    });

    container.querySelectorAll('[data-blog-render]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const blogId = btn.dataset.blogRender;
        const origLabel = btn.textContent;
        btn.disabled = true;
        btn.textContent = 'Rendering...';
        try {
          const out = await api(`/publish/blog/${blogId}`, { method: 'POST' });
          const route = (out.data && out.data.route) || 'static HTML';
          toast(`Rendered static HTML to ${route}`);
        } catch (err) {
          toast(err.message, 'error');
        } finally {
          btn.disabled = false;
          btn.textContent = origLabel;
        }
      });
    });

    container.querySelectorAll('[data-blog-dup]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const blogId = btn.dataset.blogDup;
        btn.disabled = true;
        try {
          const out = await api(`/blogs/${blogId}/duplicate`, { method: 'POST' });
          toast('Blog article duplicated as Draft.');
          loadView('blogs');
          if (out.data && out.data.post && out.data.post.id) {
            openBlogModal(out.data.post.id);
          }
        } catch (err) {
          toast(err.message, 'error');
          btn.disabled = false;
        }
      });
    });

    container.querySelectorAll('[data-blog-del]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (!confirm('Delete this blog article permanently?')) return;
        try {
          await api(`/blogs/${btn.dataset.blogDel}`, { method: 'DELETE' });
          toast('Blog article deleted.');
          loadView('blogs');
        } catch (err) {
          toast(err.message, 'error');
        }
      });
    });
  }

  function openBlogCategoriesModal(categories) {
    const slugifyCat = (t) => String(t || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 120);
    openModal('Manage Blog Categories', `
      <div class="form-stack">
        <div class="table-wrap">
          <table>
            <thead><tr><th>Category Name</th><th>Slug</th><th>Articles</th></tr></thead>
            <tbody>
              ${categories.length ? categories.map((c) => `
                <tr>
                  <td><strong>${esc(c.name)}</strong></td>
                  <td class="cell-sub">${esc(c.slug)}</td>
                  <td><span class="badge badge-slate">${(c._count && c._count.posts) || 0}</span></td>
                </tr>
              `).join('') : '<tr><td colspan="3" class="empty-box">No categories yet.</td></tr>'}
            </tbody>
          </table>
        </div>
        <form id="blog-new-cat-form" class="repeater-card form-stack" style="gap:10px;">
          <strong style="font-size:0.88rem;">Add New Blog Category</strong>
          <div class="form-grid-2">
            <div class="field">
              <label for="m-bcat-name">Category Name *</label>
              <input id="m-bcat-name" type="text" placeholder="e.g. Altitude &amp; Safety" required>
            </div>
            <div class="field">
              <label for="m-bcat-slug">Slug *</label>
              <input id="m-bcat-slug" type="text" placeholder="altitude-and-safety" pattern="[a-z0-9-]+" required>
            </div>
          </div>
          <button type="submit" class="btn btn-teal btn-sm" style="align-self:flex-start;">+ Create Category</button>
        </form>
      </div>
    `);

    const nameEl = $('#m-bcat-name');
    const slugEl = $('#m-bcat-slug');
    let catSlugTouched = false;
    nameEl.addEventListener('input', () => {
      if (!catSlugTouched) slugEl.value = slugifyCat(nameEl.value);
    });
    slugEl.addEventListener('input', () => { catSlugTouched = true; });

    $('#blog-new-cat-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        await api('/blogs/categories', {
          method: 'POST',
          body: JSON.stringify({ name: nameEl.value.trim(), slug: slugifyCat(slugEl.value) })
        });
        toast('Blog category created.');
        closeModal();
        loadView('blogs');
      } catch (err) {
        toast(err.message, 'error');
      }
    });
  }

  function openBlogAuthorsModal(authors) {
    const slugifyAuth = (t) => String(t || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 120);
    let editingAuthor = null;

    function renderAuthorsModal() {
      const a = editingAuthor || { id: null, name: '', slug: '', roleTitle: '', experience: '', summits: '', bio: '', avatarUrl: '' };
      const isEdit = Boolean(a.id);
      const avatarVal = a.avatarMedia
        ? (a.avatarMedia.legacyLocalPath || a.avatarMedia.secureUrl || '')
        : (a.avatarUrl || '');

      openModal('Manage Blog Authors', `
        <div class="form-stack">
          <div class="table-wrap">
            <table>
              <thead><tr><th>Author</th><th>Role &amp; Credentials</th><th>Bio</th><th>Posts</th><th>Actions</th></tr></thead>
              <tbody>
                ${authors.length ? authors.map((au) => {
                  const av = au.avatarMedia ? resolveAdminMediaSrc(au.avatarMedia.legacyLocalPath || au.avatarMedia.secureUrl) : '/images/dil-gurung.jpg';
                  return `
                  <tr>
                    <td>
                      <div style="display:flex;align-items:center;gap:8px;">
                        <img src="${esc(av)}" alt="" class="be-author-avatar">
                        <div>
                          <strong>${esc(au.name)}</strong>
                          <div class="cell-sub">${esc(au.slug)}</div>
                        </div>
                      </div>
                    </td>
                    <td>
                      <div style="font-size:0.82rem;">${esc(au.roleTitle || '—')}</div>
                      <div class="cell-sub">${esc([au.experience, au.summits].filter(Boolean).join(' · '))}</div>
                    </td>
                    <td>${au.bio ? '<span class="badge badge-green">Complete</span>' : '<span class="badge badge-amber">Missing Bio</span>'}</td>
                    <td><span class="badge badge-slate">${(au._count && au._count.posts) || 0}</span></td>
                    <td>
                      <div class="actions-row">
                        <button type="button" class="btn btn-outline btn-xs" data-auth-edit="${au.id}">Edit</button>
                        <button type="button" class="btn btn-danger btn-xs" data-auth-del="${au.id}">Delete</button>
                      </div>
                    </td>
                  </tr>`;
                }).join('') : '<tr><td colspan="5" class="empty-box">No authors configured yet.</td></tr>'}
              </tbody>
            </table>
          </div>

          <form id="blog-author-form" class="repeater-card form-stack" style="gap:10px;">
            <div style="display:flex;justify-content:space-between;align-items:center;">
              <strong style="font-size:0.9rem;">${isEdit ? `Edit Author: ${esc(a.name)}` : 'Add New Blog Author'}</strong>
              ${isEdit ? '<button type="button" id="m-auth-reset" class="btn btn-outline btn-xs">+ Add New Instead</button>' : ''}
            </div>
            <div class="form-grid-2">
              <div class="field">
                <label for="m-auth-name">Full Name *</label>
                <input id="m-auth-name" type="text" value="${esc(a.name)}" placeholder="e.g. Pasang Sherpa" required>
              </div>
              <div class="field">
                <label for="m-auth-slug">Slug *</label>
                <input id="m-auth-slug" type="text" value="${esc(a.slug)}" placeholder="pasang-sherpa" pattern="[a-z0-9-]+" required>
              </div>
            </div>
            <div class="form-grid-3">
              <div class="field">
                <label for="m-auth-role">Role Title</label>
                <input id="m-auth-role" type="text" value="${esc(a.roleTitle || '')}" placeholder="Senior Lead Guide">
              </div>
              <div class="field">
                <label for="m-auth-exp">Experience Badge</label>
                <input id="m-auth-exp" type="text" value="${esc(a.experience || '')}" placeholder="15+ Yrs Leadership">
              </div>
              <div class="field">
                <label for="m-auth-sum">Credential Badge</label>
                <input id="m-auth-sum" type="text" value="${esc(a.summits || '')}" placeholder="380+ Expeditions Led">
              </div>
            </div>
            <div class="field">
              <label for="m-auth-avatar">Avatar Image Path / URL</label>
              <div class="input-with-btn">
                <input id="m-auth-avatar" type="text" value="${esc(avatarVal)}" placeholder="images/dil-gurung.jpg">
                <button type="button" id="m-auth-pick-avatar" class="btn btn-outline btn-xs">Pick Media</button>
              </div>
            </div>
            <div class="field">
              <label for="m-auth-bio">Author Bio (shown in Author Box at bottom of articles)</label>
              <textarea id="m-auth-bio" rows="3" placeholder="Brief field bio and Himalayan guiding background...">${esc(a.bio || '')}</textarea>
            </div>
            <button type="submit" class="btn btn-teal btn-sm" style="align-self:flex-start;">${isEdit ? 'Save Author Changes' : '+ Create Author'}</button>
          </form>
        </div>
      `, '860px');

      const nameEl = $('#m-auth-name');
      const slugEl = $('#m-auth-slug');
      let slugTouched = isEdit;
      nameEl.addEventListener('input', () => {
        if (!slugTouched) slugEl.value = slugifyAuth(nameEl.value);
      });
      slugEl.addEventListener('input', () => { slugTouched = true; });

      const resetBtn = $('#m-auth-reset');
      if (resetBtn) resetBtn.addEventListener('click', () => { editingAuthor = null; renderAuthorsModal(); });

      const pickAvBtn = $('#m-auth-pick-avatar');
      if (pickAvBtn && window.NutSectionEditor && window.NutSectionEditor.openMediaPicker) {
        pickAvBtn.addEventListener('click', () => {
          window.NutSectionEditor.openMediaPicker({
            api,
            toast,
            esc,
            onSelect: (picked) => {
              const inp = $('#m-auth-avatar');
              if (inp) inp.value = String(picked || '').replace(/^\/+/, '');
            }
          });
        });
      }

      document.querySelectorAll('[data-auth-edit]').forEach((btn) => {
        btn.addEventListener('click', () => {
          editingAuthor = authors.find((x) => String(x.id) === String(btn.dataset.authEdit)) || null;
          renderAuthorsModal();
        });
      });

      document.querySelectorAll('[data-auth-del]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          if (!confirm('Delete this author profile?')) return;
          try {
            await api(`/blogs/authors/${btn.dataset.authDel}`, { method: 'DELETE' });
            toast('Author deleted.');
            closeModal();
            loadView('blogs');
          } catch (err) {
            toast(err.message, 'error');
          }
        });
      });

      $('#blog-author-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const bodyPayload = {
          name: nameEl.value.trim(),
          slug: slugifyAuth(slugEl.value),
          roleTitle: $('#m-auth-role').value.trim() || null,
          experience: $('#m-auth-exp').value.trim() || null,
          summits: $('#m-auth-sum').value.trim() || null,
          bio: $('#m-auth-bio').value.trim() || null,
          avatarUrl: $('#m-auth-avatar').value.trim() || null
        };
        try {
          await api(isEdit ? `/blogs/authors/${a.id}` : '/blogs/authors', {
            method: isEdit ? 'PATCH' : 'POST',
            body: JSON.stringify(bodyPayload)
          });
          toast(isEdit ? 'Author profile updated.' : 'Author profile created.');
          closeModal();
          loadView('blogs');
        } catch (err) {
          toast(err.message, 'error');
        }
      });
    }

    renderAuthorsModal();
  }

  async function openBlogModal(id, initialStep) {
    if (window.NutBlogEditor && typeof window.NutBlogEditor.openBlogEditor === 'function') {
      return window.NutBlogEditor.openBlogEditor(id, {
        api,
        toast,
        esc,
        openModal,
        closeModal,
        initialStep,
        onSaved: () => loadView('blogs'),
        onOpenSections: (post) => {
          closeModal();
          if (window.NutSectionEditor && window.NutSectionEditor.renderSectionEditor) {
            window.NutSectionEditor.renderSectionEditor($('#view-container'), {
              apiBasePath: `/blogs/${post.id}`,
              entityTitle: post.title,
              liveUrl: `/blog/${post.slug}/`,
              onBack: () => loadView('blogs'),
              api,
              toast,
              esc
            });
          }
        }
      });
    }
    if (!id) {
      toast('Blog editor failed to load.', 'error');
      return;
    }
    try {
      const res = await api(`/blogs/${id}`);
      const post = res.data.post;
      const heroPath = (post.heroMedia && (post.heroMedia.legacyLocalPath || post.heroMedia.secureUrl)) || '';

      openModal(`Edit Blog Post`, `
        <form id="blog-edit-form" class="form-stack">
          <div class="field">
            <label for="m-blog-title">Title</label>
            <input id="m-blog-title" type="text" value="${esc(post.title)}" required>
          </div>
          <div class="form-grid-2">
            <div class="field">
              <label for="m-blog-status">Status</label>
              <select id="m-blog-status">
                ${['PUBLISHED', 'DRAFT', 'REVIEW', 'ARCHIVED'].map((s) =>
                  `<option value="${s}" ${post.status === s ? 'selected' : ''}>${s}</option>`
                ).join('')}
              </select>
            </div>
            <div class="field">
              <label>&nbsp;</label>
              <label class="checkbox-row">
                <input id="m-blog-featured" type="checkbox" ${post.isFeatured ? 'checked' : ''}> Featured Article
              </label>
            </div>
          </div>
          <div class="field">
            <label for="m-blog-hero">Hero Image Path</label>
            <div class="input-with-btn">
              <input id="m-blog-hero" type="text" value="${esc(heroPath)}" placeholder="images/blog/example.webp">
              <button type="button" id="m-blog-pick-hero" class="btn btn-outline btn-xs">Pick Media</button>
            </div>
          </div>
          <div class="field">
            <label for="m-blog-lead">Lead Intro</label>
            <textarea id="m-blog-lead" rows="2">${esc(post.lead || '')}</textarea>
          </div>
          <div class="field">
            <label for="m-blog-excerpt">Excerpt</label>
            <textarea id="m-blog-excerpt" rows="3">${esc(post.excerpt || '')}</textarea>
          </div>
          <button type="submit" class="btn btn-primary">Save Blog Post</button>
        </form>
      `);

      const pickHeroBtn = $('#m-blog-pick-hero');
      if (pickHeroBtn && window.NutSectionEditor && window.NutSectionEditor.openMediaPicker) {
        pickHeroBtn.addEventListener('click', () => {
          window.NutSectionEditor.openMediaPicker({
            api,
            toast,
            esc,
            onSelect: (picked) => {
              const inp = $('#m-blog-hero');
              if (inp) inp.value = picked;
            }
          });
        });
      }

      $('#blog-edit-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        try {
          await api(`/blogs/${id}`, {
            method: 'PATCH',
            body: JSON.stringify({
              title: $('#m-blog-title').value.trim(),
              h1: $('#m-blog-title').value.trim(),
              status: $('#m-blog-status').value,
              isFeatured: $('#m-blog-featured').checked,
              heroImageUrl: $('#m-blog-hero').value.trim() || null,
              lead: $('#m-blog-lead').value.trim() || null,
              excerpt: $('#m-blog-excerpt').value.trim() || null
            })
          });
          toast('Blog post updated.');
          closeModal();
          loadView('blogs');
        } catch (err) {
          toast(err.message, 'error');
        }
      });
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  // ---------------------------------------------------------------------------
  // 5b. Main Pages & Team Profiles
  // ---------------------------------------------------------------------------
  async function renderPages(container) {
    if (window.NutPagesTeam && typeof window.NutPagesTeam.renderPagesView === 'function') {
      return window.NutPagesTeam.renderPagesView(container, {
        api,
        toast,
        esc,
        fmtDate,
        statusBadge,
        openModal,
        closeModal,
        state,
        onReload: () => loadView('pages')
      });
    }
    const activeTab = state.pagesTab || 'pages';
    const [pagesRes, teamRes] = await Promise.all([
      api('/pages'),
      api('/pages/team')
    ]);
    const pages = (pagesRes.data && pagesRes.data.pages) || [];
    const members = (teamRes.data && teamRes.data.members) || [];

    const DIRECTORY_PAGES = new Set(['legal', 'trekking-regions-nepal', 'peak-climbing-nepal', 'restricted-area-treks-nepal']);
    const pageLiveHref = (slug) => (slug === 'home' ? '/' : DIRECTORY_PAGES.has(slug) ? `/${slug}/` : `/${slug}.html`);

    container.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:12px;">
        <div class="sub-tabs" role="tablist">
          <button type="button" class="sub-tab ${activeTab === 'pages' ? 'active' : ''}" data-ptab="pages">Main Pages (${pages.length})</button>
          <button type="button" class="sub-tab ${activeTab === 'team' ? 'active' : ''}" data-ptab="team">Team Profiles (${members.length})</button>
        </div>
        ${activeTab === 'team' ? '<button type="button" id="add-team-btn" class="btn btn-primary btn-sm">+ Add Team Member</button>' : ''}
      </div>

      ${activeTab === 'pages' ? `
        <div class="panel">
          <div class="table-wrap">
            <table>
              <thead><tr><th>Page</th><th>Template</th><th>SEO Meta Title</th><th>Status</th><th>Updated</th><th>Actions</th></tr></thead>
              <tbody>
                ${pages.length ? pages.map((pg) => `
                  <tr>
                    <td>
                      <div class="cell-title">${esc(pg.title)}</div>
                      <div class="cell-sub"><a href="${esc(pageLiveHref(pg.slug))}" target="_blank" rel="noopener" class="text-link">${esc(pageLiveHref(pg.slug))}</a></div>
                    </td>
                    <td><span class="badge badge-slate">${esc(pg.templateKey)}</span></td>
                    <td class="cell-sub" style="max-width:300px;">${esc((pg.seo && pg.seo.metaTitle) || '—')}</td>
                    <td>${statusBadge(pg.status)}</td>
                    <td class="cell-sub">${fmtDate(pg.updatedAt)}</td>
                    <td>
                      <div class="actions-row">
                        ${pg.hasHtmlFile
                          ? `<button type="button" class="btn btn-primary btn-xs" data-page-sections="${esc(pg.slug)}" data-page-title="${esc(pg.title)}" data-page-url="${esc(pageLiveHref(pg.slug))}">Edit Sections</button>`
                          : ''}
                        <button type="button" class="btn ${pg.hasHtmlFile ? 'btn-outline' : 'btn-primary'} btn-xs" data-page-edit="${esc(pg.slug)}">${pg.hasHtmlFile ? 'SEO &amp; Meta' : 'Edit &amp; SEO'}</button>
                      </div>
                    </td>
                  </tr>
                `).join('') : '<tr><td colspan="6" class="empty-box">No main pages found.</td></tr>'}
              </tbody>
            </table>
          </div>
        </div>
      ` : `
        <div class="panel">
          <div class="table-wrap">
            <table>
              <thead><tr><th>Order</th><th>Name</th><th>Role</th><th>Country</th><th>Status</th><th>Actions</th></tr></thead>
              <tbody>
                ${members.length ? members.map((m) => `
                  <tr>
                    <td>${m.sortOrder}</td>
                    <td><div class="cell-title">${esc(m.name)}</div><div class="cell-sub">${esc(m.slug)}</div></td>
                    <td class="cell-sub">${esc(m.role)}</td>
                    <td><span class="badge badge-slate">${esc(m.countryBadge || 'NEPAL')}</span></td>
                    <td>${statusBadge(m.isActive ? 'ACTIVE' : 'INACTIVE')}</td>
                    <td>
                      <div class="actions-row">
                        <button type="button" class="btn btn-outline btn-xs" data-team-edit="${m.id}">Edit</button>
                        <button type="button" class="btn btn-danger btn-xs" data-team-del="${m.id}">Delete</button>
                      </div>
                    </td>
                  </tr>
                `).join('') : '<tr><td colspan="6" class="empty-box">No team members found.</td></tr>'}
              </tbody>
            </table>
          </div>
        </div>
      `}
    `;

    container.querySelectorAll('[data-ptab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.pagesTab = btn.dataset.ptab;
        loadView('pages');
      });
    });

    container.querySelectorAll('[data-page-sections]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (window.NutSectionEditor && typeof window.NutSectionEditor.renderSectionEditor === 'function') {
          window.NutSectionEditor.renderSectionEditor(container, {
            apiBasePath: `/pages/${encodeURIComponent(btn.dataset.pageSections)}`,
            entityTitle: btn.dataset.pageTitle || btn.dataset.pageSections,
            liveUrl: btn.dataset.pageUrl || '/',
            onBack: () => loadView('pages'),
            api,
            toast,
            esc
          });
        } else {
          openPageModal(btn.dataset.pageSections);
        }
      });
    });

    container.querySelectorAll('[data-page-edit]').forEach((btn) => {
      btn.addEventListener('click', () => openPageModal(btn.dataset.pageEdit));
    });

    const addTeamBtn = $('#add-team-btn');
    if (addTeamBtn) {
      addTeamBtn.addEventListener('click', () => openTeamModal(null));
    }

    container.querySelectorAll('[data-team-edit]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const m = members.find((x) => String(x.id) === btn.dataset.teamEdit);
        if (m) openTeamModal(m);
      });
    });

    container.querySelectorAll('[data-team-del]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (!confirm('Delete this team member profile?')) return;
        try {
          await api(`/pages/team/${btn.dataset.teamDel}`, { method: 'DELETE' });
          toast('Team member deleted.');
          loadView('pages');
        } catch (err) {
          toast(err.message, 'error');
        }
      });
    });
  }

  async function openPageModal(slug) {
    try {
      const res = await api(`/pages/${encodeURIComponent(slug)}`);
      const pg = res.data.page;
      const seo = pg.seo || {};

      openModal(`Edit Page: ${pg.slug}`, `
        <form id="page-edit-form" class="form-stack">
          <div class="form-grid-2">
            <div class="field">
              <label for="m-pg-title">Page Title</label>
              <input id="m-pg-title" type="text" value="${esc(pg.title)}" required>
            </div>
            <div class="field">
              <label for="m-pg-status">Status</label>
              <select id="m-pg-status">
                ${['PUBLISHED', 'DRAFT', 'REVIEW', 'ARCHIVED'].map((s) =>
                  `<option value="${s}" ${pg.status === s ? 'selected' : ''}>${s}</option>`
                ).join('')}
              </select>
            </div>
          </div>
          <div class="field">
            <label for="m-pg-seo-title">SEO Meta Title</label>
            <input id="m-pg-seo-title" type="text" value="${esc(seo.metaTitle || '')}">
          </div>
          <div class="field">
            <label for="m-pg-seo-desc">SEO Meta Description</label>
            <textarea id="m-pg-seo-desc" rows="2">${esc(seo.metaDescription || '')}</textarea>
          </div>
          <div class="field">
            <label for="m-pg-seo-canon">Canonical URL</label>
            <input id="m-pg-seo-canon" type="text" value="${esc(seo.canonicalUrl || '')}">
          </div>
          <div class="field">
            <label for="m-pg-sections">Page Sections JSON</label>
            <textarea id="m-pg-sections" class="code-textarea" rows="8">${esc(JSON.stringify(pg.sectionsJson || {}, null, 2))}</textarea>
          </div>
          <button type="submit" class="btn btn-primary">Save Page Changes</button>
        </form>
      `);

      $('#page-edit-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        let parsedSections;
        try {
          parsedSections = JSON.parse($('#m-pg-sections').value);
        } catch (jsonErr) {
          toast(`Invalid Sections JSON: ${jsonErr.message}`, 'error');
          return;
        }
        try {
          await api(`/pages/${encodeURIComponent(slug)}`, {
            method: 'PATCH',
            body: JSON.stringify({
              title: $('#m-pg-title').value.trim(),
              status: $('#m-pg-status').value,
              sectionsJson: parsedSections,
              seo: {
                metaTitle: $('#m-pg-seo-title').value.trim() || undefined,
                metaDescription: $('#m-pg-seo-desc').value.trim() || null,
                canonicalUrl: $('#m-pg-seo-canon').value.trim() || null
              }
            })
          });
          toast('Page updated.');
          closeModal();
          loadView('pages');
        } catch (err) {
          toast(err.message, 'error');
        }
      });
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  function openTeamModal(member) {
    const isEdit = Boolean(member);
    const m = member || {
      name: '',
      slug: '',
      role: 'Trekking Guide',
      countryBadge: 'NEPAL',
      phone: '',
      whatsappUrl: '',
      sortOrder: 0,
      isActive: true,
      bioHtml: ''
    };

    openModal(isEdit ? `Edit Team Member: ${m.name}` : 'Add Team Member', `
      <form id="team-edit-form" class="form-stack">
        <div class="form-grid-2">
          <div class="field">
            <label for="m-tm-name">Full Name</label>
            <input id="m-tm-name" type="text" value="${esc(m.name)}" required>
          </div>
          <div class="field">
            <label for="m-tm-slug">Slug (lowercase-hyphen)</label>
            <input id="m-tm-slug" type="text" value="${esc(m.slug)}" ${isEdit ? 'readonly' : ''} required>
          </div>
        </div>
        <div class="form-grid-2">
          <div class="field">
            <label for="m-tm-role">Role / Title</label>
            <input id="m-tm-role" type="text" value="${esc(m.role)}" required>
          </div>
          <div class="field">
            <label for="m-tm-country">Country Badge</label>
            <input id="m-tm-country" type="text" value="${esc(m.countryBadge || 'NEPAL')}">
          </div>
        </div>
        <div class="form-grid-2">
          <div class="field">
            <label for="m-tm-order">Sort Order</label>
            <input id="m-tm-order" type="number" value="${m.sortOrder || 0}">
          </div>
          <div class="field">
            <label>&nbsp;</label>
            <label class="checkbox-row">
              <input id="m-tm-active" type="checkbox" ${m.isActive !== false ? 'checked' : ''}> Active Profile
            </label>
          </div>
        </div>
        <div class="field">
          <label for="m-tm-bio">Biography HTML</label>
          <textarea id="m-tm-bio" rows="4">${esc(m.bioHtml || '')}</textarea>
        </div>
        <button type="submit" class="btn btn-primary">${isEdit ? 'Save Profile' : 'Create Profile'}</button>
      </form>
    `);

    if (!isEdit) {
      $('#m-tm-name').addEventListener('input', () => {
        const s = $('#m-tm-name').value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
        $('#m-tm-slug').value = s;
      });
    }

    $('#team-edit-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const payload = {
        name: $('#m-tm-name').value.trim(),
        slug: $('#m-tm-slug').value.trim(),
        role: $('#m-tm-role').value.trim(),
        countryBadge: $('#m-tm-country').value.trim() || 'NEPAL',
        sortOrder: parseInt($('#m-tm-order').value || '0', 10) || 0,
        isActive: $('#m-tm-active').checked,
        bioHtml: $('#m-tm-bio').value.trim() || null
      };
      try {
        if (isEdit) {
          await api(`/pages/team/${m.id}`, { method: 'PATCH', body: JSON.stringify(payload) });
          toast('Team member updated.');
        } else {
          await api('/pages/team', { method: 'POST', body: JSON.stringify(payload) });
          toast('Team member created.');
        }
        closeModal();
        loadView('pages');
      } catch (err) {
        toast(err.message, 'error');
      }
    });
  }

  // ---------------------------------------------------------------------------
  // 5c. Media Library
  // ---------------------------------------------------------------------------
  function resolveMediaUrl(asset) {
    const raw = (asset && (asset.secureUrl || asset.legacyLocalPath)) || '';
    if (!raw) return '/images/hero-himalayas.jpg';
    if (/^https?:\/\//i.test(raw) || raw.startsWith('data:') || raw.startsWith('/')) return raw;
    return `/${raw}`;
  }

  async function renderMedia(container) {
    const qs = new URLSearchParams({
      page: String(state.mediaPage),
      limit: '24',
      sort: state.mediaSort || 'newest',
      ...(state.mediaFolder ? { folder: state.mediaFolder } : {}),
      ...(state.mediaType ? { resourceType: state.mediaType } : {}),
      ...(state.mediaUnusedOnly ? { unusedOnly: 'true' } : {}),
      ...(state.mediaQuery ? { q: state.mediaQuery } : {})
    });

    const [statusRes, listRes] = await Promise.all([
      api('/media/status'),
      api(`/media?${qs.toString()}`)
    ]);

    const status = statusRes.data || {};
    const summary = status.summary || {};
    const folders = status.folders || [];
    const assets = (listRes.data && listRes.data.assets) || [];
    const meta = listRes.meta || { page: 1, totalPages: 1, total: assets.length };

    container.innerHTML = `
      <div class="media-summary-strip">
        <div class="media-stat-pill"><strong>${summary.totalAssets || 0}</strong> Total Assets</div>
        <div class="media-stat-pill"><strong>${summary.imageCount || 0}</strong> Images</div>
        <div class="media-stat-pill"><strong>${summary.videoCount || 0}</strong> Videos</div>
        <div class="media-stat-pill"><strong>${summary.referencedCount || 0}</strong> Referenced</div>
        <div class="media-stat-pill"><strong>${summary.unusedCount || 0}</strong> Unused</div>
        <div class="media-stat-pill">Storage: <strong>${status.cloudinaryConfigured ? 'Cloudinary + Local' : 'Local Disk'}</strong></div>
      </div>

      <div class="toolbar">
        <input id="med-search" type="search" placeholder="Search title, alt text, path..." value="${esc(state.mediaQuery)}">
        <select id="med-folder">
          <option value="">All Folders (${folders.length})</option>
          ${folders.map((f) =>
            `<option value="${esc(f.folder)}" ${state.mediaFolder === f.folder ? 'selected' : ''}>${esc(f.folder)} (${f.count})</option>`
          ).join('')}
        </select>
        <select id="med-type">
          <option value="">All Types</option>
          <option value="IMAGE" ${state.mediaType === 'IMAGE' ? 'selected' : ''}>Images</option>
          <option value="VIDEO" ${state.mediaType === 'VIDEO' ? 'selected' : ''}>Videos</option>
        </select>
        <select id="med-sort">
          <option value="newest" ${state.mediaSort === 'newest' ? 'selected' : ''}>Newest</option>
          <option value="oldest" ${state.mediaSort === 'oldest' ? 'selected' : ''}>Oldest</option>
          <option value="name_asc" ${state.mediaSort === 'name_asc' ? 'selected' : ''}>Name A-Z</option>
          <option value="largest" ${state.mediaSort === 'largest' ? 'selected' : ''}>Largest</option>
        </select>
        <label style="display:inline-flex;align-items:center;gap:6px;font-size:0.84rem;">
          <input id="med-unused" type="checkbox" ${state.mediaUnusedOnly ? 'checked' : ''}> Unused only
        </label>
        <button type="button" id="med-filter-btn" class="btn btn-outline btn-sm">Apply</button>
        <button type="button" id="med-upload-btn" class="btn btn-primary btn-sm">+ Upload Media</button>
      </div>

      <div class="panel">
        ${assets.length ? `
          <div class="media-grid">
            ${assets.map((a) => {
              const url = resolveMediaUrl(a);
              const isVideo = a.resourceType === 'VIDEO';
              return `
                <div class="media-card">
                  <div class="media-thumb-box">
                    ${isVideo
                      ? `<video src="${esc(url)}" muted preload="metadata"></video>`
                      : `<img src="${esc(url)}" alt="${esc(a.altText || a.title || 'Media')}" loading="lazy">`}
                    <span class="media-type-badge">${esc(a.resourceType)}</span>
                    <span class="media-usage-badge">${a.usageCount || 0} used</span>
                  </div>
                  <div class="media-card-body">
                    <div class="media-card-title" title="${esc(a.title || a.cloudinaryPublicId)}">${esc(a.title || a.cloudinaryPublicId)}</div>
                    <div class="media-card-meta">${esc(a.folder)} &bull; ${esc(url)}</div>
                    <div class="media-card-actions">
                      <button type="button" class="btn btn-outline btn-xs" data-med-copy="${esc(url)}">Copy URL</button>
                      <button type="button" class="btn btn-outline btn-xs" data-med-edit="${a.id}">Edit</button>
                      <button type="button" class="btn btn-danger btn-xs" data-med-del="${a.id}" data-med-used="${a.usageCount || 0}">Del</button>
                    </div>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        ` : '<div class="empty-box">No media assets match your filters.</div>'}
        <div class="pagination-bar">
          <span>Showing page ${meta.page} of ${meta.totalPages} (${meta.total} total)</span>
          <div class="actions-row">
            <button type="button" id="med-prev" class="btn btn-outline btn-xs" ${meta.page <= 1 ? 'disabled' : ''}>Prev</button>
            <button type="button" id="med-next" class="btn btn-outline btn-xs" ${meta.page >= meta.totalPages ? 'disabled' : ''}>Next</button>
          </div>
        </div>
      </div>
    `;

    $('#med-filter-btn').addEventListener('click', () => {
      state.mediaQuery = $('#med-search').value.trim();
      state.mediaFolder = $('#med-folder').value;
      state.mediaType = $('#med-type').value;
      state.mediaSort = $('#med-sort').value;
      state.mediaUnusedOnly = $('#med-unused').checked;
      state.mediaPage = 1;
      loadView('media');
    });
    $('#med-search').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') $('#med-filter-btn').click();
    });
    $('#med-prev').addEventListener('click', () => { state.mediaPage--; loadView('media'); });
    $('#med-next').addEventListener('click', () => { state.mediaPage++; loadView('media'); });
    $('#med-upload-btn').addEventListener('click', openMediaUploadModal);

    container.querySelectorAll('[data-med-copy]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(btn.dataset.medCopy);
          toast(`Copied: ${btn.dataset.medCopy}`);
        } catch (_e) {
          toast(btn.dataset.medCopy);
        }
      });
    });

    container.querySelectorAll('[data-med-edit]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const asset = assets.find((x) => String(x.id) === btn.dataset.medEdit);
        if (asset) openMediaEditModal(asset);
      });
    });

    container.querySelectorAll('[data-med-del]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const used = parseInt(btn.dataset.medUsed || '0', 10);
        const msg = used > 0
          ? `This media asset is referenced ${used} time(s). Delete it anyway?`
          : 'Delete this media asset permanently?';
        if (!confirm(msg)) return;
        try {
          await api(`/media/${btn.dataset.medDel}`, { method: 'DELETE' });
          toast('Media asset deleted.');
          loadView('media');
        } catch (err) {
          toast(err.message, 'error');
        }
      });
    });
  }

  function openMediaUploadModal() {
    openModal('Upload Media Asset', `
      <form id="media-upload-form" class="form-stack">
        <div class="field">
          <label for="m-up-file">Select Image or Video (Max 10 MB)</label>
          <input id="m-up-file" type="file" accept="image/*,video/*" required>
        </div>
        <div class="form-grid-2">
          <div class="field">
            <label for="m-up-folder">Folder</label>
            <input id="m-up-folder" type="text" value="images/uploads" placeholder="images/uploads">
          </div>
          <div class="field">
            <label for="m-up-title">Title (optional)</label>
            <input id="m-up-title" type="text" placeholder="e.g. Everest Sunrise">
          </div>
        </div>
        <div class="field">
          <label for="m-up-alt">Alt Text (SEO)</label>
          <input id="m-up-alt" type="text" placeholder="Descriptive alt text">
        </div>
        <button id="m-up-submit" type="submit" class="btn btn-primary">Upload to Media Library</button>
      </form>
    `);

    $('#media-upload-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const fileInput = $('#m-up-file');
      const file = fileInput && fileInput.files && fileInput.files[0];
      if (!file) return;
      if (file.size > 10 * 1024 * 1024) {
        toast('File exceeds 10 MB limit.', 'error');
        return;
      }

      const btn = $('#m-up-submit');
      btn.disabled = true;
      btn.textContent = 'Uploading...';

      const reader = new FileReader();
      reader.onload = async () => {
        try {
          await api('/media/upload-local', {
            method: 'POST',
            body: JSON.stringify({
              filename: file.name,
              dataBase64: reader.result,
              folder: $('#m-up-folder').value.trim() || 'images/uploads',
              title: $('#m-up-title').value.trim() || null,
              altText: $('#m-up-alt').value.trim() || null
            })
          });
          toast('Media uploaded successfully.');
          closeModal();
          loadView('media');
        } catch (err) {
          toast(err.message, 'error');
          btn.disabled = false;
          btn.textContent = 'Upload to Media Library';
        }
      };
      reader.onerror = () => {
        toast('Failed to read selected file.', 'error');
        btn.disabled = false;
        btn.textContent = 'Upload to Media Library';
      };
      reader.readAsDataURL(file);
    });
  }

  function openMediaEditModal(asset) {
    const url = resolveMediaUrl(asset);
    openModal(`Edit Media #${asset.id}`, `
      <form id="media-edit-form" class="form-stack">
        <div class="field">
          <label>Asset URL</label>
          <input type="text" value="${esc(url)}" readonly>
        </div>
        <div class="form-grid-2">
          <div class="field">
            <label for="m-med-title">Title</label>
            <input id="m-med-title" type="text" value="${esc(asset.title || '')}">
          </div>
          <div class="field">
            <label for="m-med-folder">Folder</label>
            <input id="m-med-folder" type="text" value="${esc(asset.folder || 'general')}" required>
          </div>
        </div>
        <div class="field">
          <label for="m-med-alt">Alt Text</label>
          <input id="m-med-alt" type="text" value="${esc(asset.altText || '')}">
        </div>
        <div class="field">
          <label for="m-med-caption">Caption</label>
          <textarea id="m-med-caption" rows="2">${esc(asset.caption || '')}</textarea>
        </div>
        <button type="submit" class="btn btn-primary">Save Media Metadata</button>
      </form>
    `);

    $('#media-edit-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        await api(`/media/${asset.id}`, {
          method: 'PATCH',
          body: JSON.stringify({
            title: $('#m-med-title').value.trim() || null,
            folder: $('#m-med-folder').value.trim() || 'general',
            altText: $('#m-med-alt').value.trim() || null,
            caption: $('#m-med-caption').value.trim() || null
          })
        });
        toast('Media metadata updated.');
        closeModal();
        loadView('media');
      } catch (err) {
        toast(err.message, 'error');
      }
    });
  }

  // ---------------------------------------------------------------------------
  // 6. Reviews
  // ---------------------------------------------------------------------------
  async function renderReviews(container) {
    const qs = new URLSearchParams({
      limit: '50',
      ...(state.reviewsStatus ? { status: state.reviewsStatus } : {})
    });
    const res = await api(`/reviews?${qs.toString()}`);
    const { reviews } = res.data;

    container.innerHTML = `
      <div class="toolbar">
        <select id="rev-status-filter">
          <option value="">All Statuses</option>
          ${['PENDING', 'APPROVED', 'REJECTED'].map((s) =>
            `<option value="${s}" ${state.reviewsStatus === s ? 'selected' : ''}>${s}</option>`
          ).join('')}
        </select>
        <button type="button" id="rev-filter-btn" class="btn btn-primary btn-sm">Filter</button>
      </div>

      <div class="panel">
        <div class="table-wrap">
          <table>
            <thead><tr><th>Traveler</th><th>Rating &amp; Story</th><th>Trip / Guide</th><th>Status</th><th>Actions</th></tr></thead>
            <tbody>
              ${reviews.length ? reviews.map((r) => `
                <tr>
                  <td><div class="cell-title">${esc(r.authorName)}</div><div class="cell-sub">${esc(r.authorCountry || '—')}</div></td>
                  <td style="max-width:360px;">
                    <div class="cell-title">${'★'.repeat(r.rating || 5)} ${esc(r.title || '')}</div>
                    <div class="cell-sub">${esc((r.body || '').slice(0, 140))}${r.body && r.body.length > 140 ? '…' : ''}</div>
                  </td>
                  <td class="cell-sub">${esc((r.package && r.package.title) || 'General')}${r.guideName ? `<br>Guide: ${esc(r.guideName)}` : ''}</td>
                  <td>${statusBadge(r.status)} ${r.isFeaturedHome ? '<span class="badge badge-blue">Home</span>' : ''}</td>
                  <td>
                    <div class="actions-row">
                      ${r.status !== 'APPROVED' ? `<button type="button" class="btn btn-primary btn-xs" data-rev-status="${r.id}:APPROVED">Approve</button>` : ''}
                      ${r.status !== 'REJECTED' ? `<button type="button" class="btn btn-outline btn-xs" data-rev-status="${r.id}:REJECTED">Reject</button>` : ''}
                      <button type="button" class="btn btn-outline btn-xs" data-rev-feat="${r.id}:${!r.isFeaturedHome}">${r.isFeaturedHome ? 'Unfeature' : 'Feature'}</button>
                      <button type="button" class="btn btn-danger btn-xs" data-rev-del="${r.id}">Delete</button>
                    </div>
                  </td>
                </tr>
              `).join('') : '<tr><td colspan="5" class="empty-box">No reviews found.</td></tr>'}
            </tbody>
          </table>
        </div>
      </div>
    `;

    $('#rev-filter-btn').addEventListener('click', () => {
      state.reviewsStatus = $('#rev-status-filter').value;
      loadView('reviews');
    });

    container.querySelectorAll('[data-rev-status]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const [id, status] = btn.dataset.revStatus.split(':');
        try {
          await api(`/reviews/${id}`, {
            method: 'PATCH',
            body: JSON.stringify({ status, isVerified: status === 'APPROVED' })
          });
          toast(`Review ${status.toLowerCase()}.`);
          loadView('reviews');
        } catch (err) {
          toast(err.message, 'error');
        }
      });
    });

    container.querySelectorAll('[data-rev-feat]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const [id, next] = btn.dataset.revFeat.split(':');
        try {
          await api(`/reviews/${id}`, {
            method: 'PATCH',
            body: JSON.stringify({ isFeaturedHome: next === 'true' })
          });
          toast('Featured status updated.');
          loadView('reviews');
        } catch (err) {
          toast(err.message, 'error');
        }
      });
    });

    container.querySelectorAll('[data-rev-del]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (!confirm('Delete this review permanently?')) return;
        try {
          await api(`/reviews/${btn.dataset.revDel}`, { method: 'DELETE' });
          toast('Review deleted.');
          loadView('reviews');
        } catch (err) {
          toast(err.message, 'error');
        }
      });
    });
  }

  // ---------------------------------------------------------------------------
  // 7. Careers
  // ---------------------------------------------------------------------------
  async function renderCareers(container) {
    const qs = new URLSearchParams({
      ...(state.careersStatus ? { status: state.careersStatus } : {}),
      ...(state.careersQuery ? { q: state.careersQuery } : {})
    });
    const res = await api(`/careers?${qs.toString()}`);
    const { applications } = res.data;

    container.innerHTML = `
      <div class="toolbar">
        <input id="car-search" type="search" placeholder="Search applicant name, email, or role..." value="${esc(state.careersQuery)}">
        <select id="car-status-filter">
          <option value="">All Statuses</option>
          ${['NEW', 'REVIEWING', 'SHORTLISTED', 'REJECTED', 'HIRED'].map((s) =>
            `<option value="${s}" ${state.careersStatus === s ? 'selected' : ''}>${s}</option>`
          ).join('')}
        </select>
        <button type="button" id="car-filter-btn" class="btn btn-primary btn-sm">Filter</button>
      </div>

      <div class="panel">
        <div class="table-wrap">
          <table>
            <thead><tr><th>Ref</th><th>Applicant</th><th>Position &amp; Experience</th><th>Status</th><th>Submitted</th><th>Actions</th></tr></thead>
            <tbody>
              ${applications.length ? applications.map((a) => `
                <tr>
                  <td><strong>${esc(a.referenceCode)}</strong></td>
                  <td><div class="cell-title">${esc(a.name)}</div><div class="cell-sub">${esc(a.email)} &bull; ${esc(a.phone)}</div></td>
                  <td>
                    <div class="cell-title">${esc(a.position)}</div>
                    <div class="cell-sub">${esc(a.experience || '—')}${a.cvUrl ? ` &bull; <a href="${esc(a.cvUrl)}" target="_blank" rel="noopener">CV Link</a>` : ''}</div>
                  </td>
                  <td>
                    <select class="career-status-select" data-car-id="${a.id}" style="padding:5px 8px;border-radius:6px;border:1px solid #cbd5e1;font-size:0.8rem;">
                      ${['NEW', 'REVIEWING', 'SHORTLISTED', 'REJECTED', 'HIRED'].map((s) =>
                        `<option value="${s}" ${a.status === s ? 'selected' : ''}>${s}</option>`
                      ).join('')}
                    </select>
                  </td>
                  <td class="cell-sub">${fmtDate(a.createdAt)}</td>
                  <td>
                    <div class="actions-row">
                      <button type="button" class="btn btn-outline btn-xs" data-car-notes="${a.id}">Notes</button>
                      <button type="button" class="btn btn-danger btn-xs" data-car-del="${a.id}">Delete</button>
                    </div>
                  </td>
                </tr>
              `).join('') : '<tr><td colspan="6" class="empty-box">No career applications yet.</td></tr>'}
            </tbody>
          </table>
        </div>
      </div>
    `;

    $('#car-filter-btn').addEventListener('click', () => {
      state.careersQuery = $('#car-search').value.trim();
      state.careersStatus = $('#car-status-filter').value;
      loadView('careers');
    });

    container.querySelectorAll('.career-status-select').forEach((sel) => {
      sel.addEventListener('change', async () => {
        try {
          await api(`/careers/${sel.dataset.carId}`, {
            method: 'PATCH',
            body: JSON.stringify({ status: sel.value })
          });
          toast('Application status updated.');
        } catch (err) {
          toast(err.message, 'error');
        }
      });
    });

    container.querySelectorAll('[data-car-notes]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const appItem = applications.find((x) => String(x.id) === btn.dataset.carNotes);
        if (!appItem) return;
        openModal(`Applicant: ${appItem.name}`, `
          <div class="detail-grid">
            <div class="detail-item"><strong>Position</strong>${esc(appItem.position)}</div>
            <div class="detail-item"><strong>Experience</strong>${esc(appItem.experience || '—')}</div>
            <div class="detail-item"><strong>Email</strong>${esc(appItem.email)}</div>
            <div class="detail-item"><strong>Phone</strong>${esc(appItem.phone)}</div>
          </div>
          <div class="field">
            <label>Certifications &amp; Notes</label>
            <div style="padding:12px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;white-space:pre-wrap;">${esc(appItem.notes || 'No notes provided.')}</div>
          </div>
        `);
      });
    });

    container.querySelectorAll('[data-car-del]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (!confirm('Delete this career application?')) return;
        try {
          await api(`/careers/${btn.dataset.carDel}`, { method: 'DELETE' });
          toast('Application deleted.');
          loadView('careers');
        } catch (err) {
          toast(err.message, 'error');
        }
      });
    });
  }

  // ---------------------------------------------------------------------------
  // 8. Newsletter
  // ---------------------------------------------------------------------------
  async function renderNewsletter(container) {
    const qs = new URLSearchParams(state.newsletterQuery ? { q: state.newsletterQuery } : {});
    const res = await api(`/newsletter?${qs.toString()}`);
    const { subscribers } = res.data;

    container.innerHTML = `
      <div class="toolbar">
        <input id="news-search" type="search" placeholder="Filter subscriber email..." value="${esc(state.newsletterQuery)}">
        <button type="button" id="news-filter-btn" class="btn btn-primary btn-sm">Filter</button>
        <button type="button" id="news-export-btn" class="btn btn-outline btn-sm">Download CSV</button>
      </div>

      <div class="panel">
        <div class="table-wrap">
          <table>
            <thead><tr><th>Email</th><th>Status</th><th>Subscribed On</th><th>Actions</th></tr></thead>
            <tbody>
              ${subscribers.length ? subscribers.map((s) => `
                <tr>
                  <td><strong>${esc(s.email)}</strong></td>
                  <td>${statusBadge(s.isActive ? 'ACTIVE' : 'INACTIVE')}</td>
                  <td class="cell-sub">${fmtDate(s.createdAt)}</td>
                  <td><button type="button" class="btn btn-danger btn-xs" data-news-del="${s.id}">Remove</button></td>
                </tr>
              `).join('') : '<tr><td colspan="4" class="empty-box">No newsletter subscribers yet.</td></tr>'}
            </tbody>
          </table>
        </div>
      </div>
    `;

    $('#news-filter-btn').addEventListener('click', () => {
      state.newsletterQuery = $('#news-search').value.trim();
      loadView('newsletter');
    });

    $('#news-export-btn').addEventListener('click', () => {
      const csv = ['email,isActive,createdAt', ...subscribers.map((s) => `"${s.email}",${s.isActive},${s.createdAt}`)].join('\n');
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'nepal-unique-treks-newsletter.csv';
      a.click();
      URL.revokeObjectURL(url);
    });

    container.querySelectorAll('[data-news-del]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (!confirm('Remove this subscriber?')) return;
        try {
          await api(`/newsletter/${btn.dataset.newsDel}`, { method: 'DELETE' });
          toast('Subscriber removed.');
          loadView('newsletter');
        } catch (err) {
          toast(err.message, 'error');
        }
      });
    });
  }

  // ---------------------------------------------------------------------------
  // 8b. SEO Management
  // ---------------------------------------------------------------------------
  function charLenBadge(len, min, max) {
    if (!len) return '<span class="badge badge-red">0 chars</span>';
    if (len >= min && len <= max) return `<span class="badge badge-green">${len} chars</span>`;
    return `<span class="badge badge-amber">${len} chars</span>`;
  }

  function isCanonicalWrongDomain(canon) {
    if (!canon || !/^https:\/\/.+/i.test(canon)) return true;
    try {
      const h = new URL(canon).hostname.toLowerCase();
      return h !== 'www.nepaluniquetreks.com' && h !== 'nepaluniquetreks.com';
    } catch (_e) {
      return true;
    }
  }

  async function renderSeo(container) {
    const tab = state.seoTab || 'meta';

    const tabBar = `
      <div class="sub-tabs" role="tablist">
        <button type="button" class="sub-tab ${tab === 'meta' ? 'active' : ''}" data-seotab="meta">Meta Tags</button>
        <button type="button" class="sub-tab ${tab === 'audit' ? 'active' : ''}" data-seotab="audit">Health Audit</button>
        <button type="button" class="sub-tab ${tab === 'redirects' ? 'active' : ''}" data-seotab="redirects">301 / 302 Redirects</button>
        <button type="button" class="sub-tab ${tab === 'tools' ? 'active' : ''}" data-seotab="tools">Sitemap &amp; Verification</button>
      </div>
    `;

    let bodyHtml = '';

    if (tab === 'meta') {
      const qs = new URLSearchParams({
        page: String(state.seoPage),
        limit: '25',
        ...(state.seoType ? { entityType: state.seoType } : {}),
        ...(state.seoQuery ? { q: state.seoQuery } : {})
      });
      const res = await api(`/seo?${qs.toString()}`);
      const records = res.data.records || [];
      const meta = res.meta || { page: 1, totalPages: 1, total: records.length };

      bodyHtml = `
        <div class="toolbar">
          <input id="seo-search" type="search" placeholder="Search title, slug, meta title, or canonical..." value="${esc(state.seoQuery)}">
          <select id="seo-type-filter">
            <option value="">All Types</option>
            ${['Package', 'Destination', 'BlogPost', 'Page'].map((t) =>
              `<option value="${t}" ${state.seoType === t ? 'selected' : ''}>${t}</option>`
            ).join('')}
          </select>
          <button type="button" id="seo-filter-btn" class="btn btn-primary btn-sm">Filter</button>
        </div>

        <div class="panel">
          <div class="table-wrap">
            <table>
              <thead>
                <tr><th>Entity</th><th>Meta Title</th><th>Meta Description</th><th>Canonical URL</th><th>Robots / Schema</th><th>Actions</th></tr>
              </thead>
              <tbody>
                ${records.length ? records.map((r) => {
                  const titleLen = (r.metaTitle || '').trim().length;
                  const descLen = (r.metaDescription || '').trim().length;
                  const badCanon = isCanonicalWrongDomain(r.canonicalUrl);
                  return `
                    <tr>
                      <td>
                        <div class="cell-title">${esc(r.entityTitle || r.entitySlug || `#${r.id}`)}</div>
                        <div class="cell-sub"><span class="badge badge-slate">${esc(r.entityType)}</span> ${r.liveUrl ? esc(r.liveUrl) : ''}</div>
                      </td>
                      <td style="max-width:250px;">
                        <div class="cell-title" style="font-size:0.82rem;">${esc((r.metaTitle || '').slice(0, 75))}${(r.metaTitle || '').length > 75 ? '…' : ''}</div>
                        <div style="margin-top:4px;">${charLenBadge(titleLen, 25, 65)}</div>
                      </td>
                      <td style="max-width:270px;">
                        <div class="cell-sub">${esc((r.metaDescription || 'Missing').slice(0, 95))}${(r.metaDescription || '').length > 95 ? '…' : ''}</div>
                        <div style="margin-top:4px;">${charLenBadge(descLen, 50, 160)}</div>
                      </td>
                      <td style="max-width:230px;">
                        <div class="cell-sub" style="word-break:break-all;color:${badCanon ? '#b91c1c' : '#059669'};">${esc(r.canonicalUrl || 'Missing canonical')}</div>
                      </td>
                      <td>
                        <div><span class="badge ${/noindex/i.test(r.robotsDirective || '') ? 'badge-red' : 'badge-green'}">${esc(r.robotsDirective || 'index,follow')}</span></div>
                        <div class="cell-sub" style="margin-top:4px;">${esc(r.schemaType || 'WebPage')}</div>
                      </td>
                      <td>
                        <button type="button" class="btn btn-outline btn-xs" data-seo-edit="${r.id}">Edit SEO</button>
                      </td>
                    </tr>
                  `;
                }).join('') : '<tr><td colspan="6" class="empty-box">No SEO records found.</td></tr>'}
              </tbody>
            </table>
          </div>
          <div class="pagination-bar">
            <span>Showing page ${meta.page} of ${meta.totalPages} (${meta.total} records)</span>
            <div class="actions-row">
              <button type="button" id="seo-prev" class="btn btn-outline btn-xs" ${meta.page <= 1 ? 'disabled' : ''}>Prev</button>
              <button type="button" id="seo-next" class="btn btn-outline btn-xs" ${meta.page >= meta.totalPages ? 'disabled' : ''}>Next</button>
            </div>
          </div>
        </div>
      `;

      container.innerHTML = tabBar + bodyHtml;
      bindSeoTabClicks(container);

      $('#seo-filter-btn').addEventListener('click', () => {
        state.seoQuery = $('#seo-search').value.trim();
        state.seoType = $('#seo-type-filter').value;
        state.seoPage = 1;
        loadView('seo');
      });
      $('#seo-search').addEventListener('keydown', (e) => {
        if (e.key === 'Enter') $('#seo-filter-btn').click();
      });
      $('#seo-prev').addEventListener('click', () => { state.seoPage--; loadView('seo'); });
      $('#seo-next').addEventListener('click', () => { state.seoPage++; loadView('seo'); });

      container.querySelectorAll('[data-seo-edit]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const rec = records.find((x) => String(x.id) === btn.dataset.seoEdit);
          if (rec) openSeoEditModal(rec);
        });
      });
      return;
    }

    if (tab === 'audit') {
      const qs = new URLSearchParams({
        page: String(state.auditPage),
        limit: '50',
        ...(state.auditSeverity ? { severity: state.auditSeverity } : {}),
        ...(state.auditType ? { entityType: state.auditType } : {}),
        ...(state.auditQuery ? { q: state.auditQuery } : {})
      });
      const res = await api(`/seo/audit?${qs.toString()}`);
      const d = res.data;
      const s = d.summary || {};
      const issues = d.issues || [];
      const meta = res.meta || { page: 1, totalPages: 1, total: issues.length };

      bodyHtml = `
        <div class="kpi-grid">
          <div class="kpi-card"><div class="kpi-label">Records Audited</div><div class="kpi-value">${d.totalRecords || 0}</div><div class="kpi-sub">${d.totalIssueCount || 0} with issues</div></div>
          <div class="kpi-card"><div class="kpi-label">Critical Issues</div><div class="kpi-value" style="color:${s.criticalCount ? '#dc2626' : '#059669'};">${s.criticalCount || 0}</div><div class="kpi-sub">${s.wrongDomainCanonicals || 0} wrong-domain canonicals</div></div>
          <div class="kpi-card"><div class="kpi-label">Warnings</div><div class="kpi-value" style="color:#d97706;">${s.warningCount || 0}</div><div class="kpi-sub">Title/description length</div></div>
          <div class="kpi-card"><div class="kpi-label">Duplicate Titles</div><div class="kpi-value">${s.duplicateTitles || 0}</div><div class="kpi-sub">${s.missingDescriptions || 0} missing descriptions</div></div>
        </div>

        <div class="toolbar">
          <input id="aud-search" type="search" placeholder="Filter issues by title, slug, canonical..." value="${esc(state.auditQuery)}">
          <select id="aud-sev">
            <option value="">All Severities</option>
            <option value="critical" ${state.auditSeverity === 'critical' ? 'selected' : ''}>Critical Only</option>
            <option value="warning" ${state.auditSeverity === 'warning' ? 'selected' : ''}>Warnings Only</option>
          </select>
          <select id="aud-type">
            <option value="">All Types</option>
            ${['Package', 'Destination', 'BlogPost', 'Page'].map((t) =>
              `<option value="${t}" ${state.auditType === t ? 'selected' : ''}>${t}</option>`
            ).join('')}
          </select>
          <button type="button" id="aud-filter-btn" class="btn btn-outline btn-sm">Filter</button>
          <button type="button" id="aud-fix-canon-btn" class="btn btn-primary btn-sm">Fix Legacy Canonicals</button>
        </div>

        <div class="panel">
          <div class="table-wrap">
            <table>
              <thead><tr><th>Severity</th><th>Page / Entity</th><th>Issues Detected</th><th>Actions</th></tr></thead>
              <tbody>
                ${issues.length ? issues.map((iss) => `
                  <tr>
                    <td>${iss.severity === 'critical' ? '<span class="badge badge-red">CRITICAL</span>' : '<span class="badge badge-amber">WARNING</span>'}</td>
                    <td>
                      <div class="cell-title">${esc(iss.entityTitle || iss.entitySlug)}</div>
                      <div class="cell-sub"><span class="badge badge-slate">${esc(iss.entityType)}</span> ${esc(iss.liveUrl || '')}</div>
                    </td>
                    <td>
                      <div class="problem-list">
                        ${(iss.problems || []).map((p) =>
                          `<span class="problem-pill ${iss.severity === 'warning' ? 'problem-pill-warn' : ''}">${esc(p)}</span>`
                        ).join('')}
                      </div>
                    </td>
                    <td><button type="button" class="btn btn-outline btn-xs" data-aud-fix="${iss.id}">Fix</button></td>
                  </tr>
                `).join('') : '<tr><td colspan="4" class="empty-box">No SEO issues found matching the filter!</td></tr>'}
              </tbody>
            </table>
          </div>
          <div class="pagination-bar">
            <span>Showing page ${meta.page} of ${meta.totalPages} (${meta.total} issues)</span>
            <div class="actions-row">
              <button type="button" id="aud-prev" class="btn btn-outline btn-xs" ${meta.page <= 1 ? 'disabled' : ''}>Prev</button>
              <button type="button" id="aud-next" class="btn btn-outline btn-xs" ${meta.page >= meta.totalPages ? 'disabled' : ''}>Next</button>
            </div>
          </div>
        </div>
      `;

      container.innerHTML = tabBar + bodyHtml;
      bindSeoTabClicks(container);

      $('#aud-filter-btn').addEventListener('click', () => {
        state.auditQuery = $('#aud-search').value.trim();
        state.auditSeverity = $('#aud-sev').value;
        state.auditType = $('#aud-type').value;
        state.auditPage = 1;
        loadView('seo');
      });
      $('#aud-prev').addEventListener('click', () => { state.auditPage--; loadView('seo'); });
      $('#aud-next').addEventListener('click', () => { state.auditPage++; loadView('seo'); });

      $('#aud-fix-canon-btn').addEventListener('click', async () => {
        if (!confirm('Normalize all missing or legacy-domain canonical URLs (e.g. namastehikingtrek.com) to https://www.nepaluniquetreks.com/...?')) return;
        const btn = $('#aud-fix-canon-btn');
        btn.disabled = true;
        btn.textContent = 'Fixing Canonicals...';
        try {
          const fixRes = await api('/seo/fix-canonicals', { method: 'POST', body: '{}' });
          toast(`Normalized ${fixRes.data.fixedCount} canonical URL(s) to https://www.nepaluniquetreks.com.`);
          refreshSeoBadge();
          loadView('seo');
        } catch (err) {
          toast(err.message, 'error');
          btn.disabled = false;
          btn.textContent = 'Fix Legacy Canonicals';
        }
      });

      container.querySelectorAll('[data-aud-fix]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const iss = issues.find((x) => String(x.id) === btn.dataset.audFix);
          if (iss) openSeoEditModal(iss);
        });
      });
      return;
    }

    if (tab === 'redirects') {
      const qs = new URLSearchParams({
        limit: '100',
        ...(state.redirectsCode ? { statusCode: state.redirectsCode } : {}),
        ...(state.redirectsQuery ? { q: state.redirectsQuery } : {})
      });
      const res = await api(`/seo/redirects?${qs.toString()}`);
      const redirects = res.data.redirects || [];

      bodyHtml = `
        <div class="toolbar">
          <input id="red-search" type="search" placeholder="Search from/to path or note..." value="${esc(state.redirectsQuery)}">
          <select id="red-code">
            <option value="">All Codes</option>
            <option value="301" ${state.redirectsCode === '301' ? 'selected' : ''}>301 Permanent</option>
            <option value="302" ${state.redirectsCode === '302' ? 'selected' : ''}>302 Temporary</option>
          </select>
          <button type="button" id="red-filter-btn" class="btn btn-outline btn-sm">Filter</button>
          <button type="button" id="red-add-btn" class="btn btn-primary btn-sm">+ Add Redirect</button>
          <button type="button" id="red-sync-btn" class="btn btn-outline btn-sm">Sync _redirects File</button>
        </div>

        <div class="panel">
          <div class="table-wrap">
            <table>
              <thead><tr><th>From Path</th><th>To Path</th><th>Code</th><th>Status</th><th>Note</th><th>Actions</th></tr></thead>
              <tbody>
                ${redirects.length ? redirects.map((r) => `
                  <tr>
                    <td><strong>${esc(r.fromPath)}</strong></td>
                    <td class="cell-sub">${esc(r.toPath)}</td>
                    <td><span class="badge badge-blue">${r.statusCode}</span></td>
                    <td>${statusBadge(r.isActive ? 'ACTIVE' : 'INACTIVE')}</td>
                    <td class="cell-sub">${esc(r.note || '—')}</td>
                    <td>
                      <div class="actions-row">
                        <button type="button" class="btn btn-outline btn-xs" data-red-edit="${r.id}">Edit</button>
                        <button type="button" class="btn btn-danger btn-xs" data-red-del="${r.id}">Delete</button>
                      </div>
                    </td>
                  </tr>
                `).join('') : '<tr><td colspan="6" class="empty-box">No redirect rules configured yet.</td></tr>'}
              </tbody>
            </table>
          </div>
        </div>
      `;

      container.innerHTML = tabBar + bodyHtml;
      bindSeoTabClicks(container);

      $('#red-filter-btn').addEventListener('click', () => {
        state.redirectsQuery = $('#red-search').value.trim();
        state.redirectsCode = $('#red-code').value;
        loadView('seo');
      });
      $('#red-add-btn').addEventListener('click', () => openRedirectModal(null));
      $('#red-sync-btn').addEventListener('click', async () => {
        try {
          const syncRes = await api('/publish/redirects', { method: 'POST', body: '{}' });
          toast(`Synced ${syncRes.data.count} redirect rules.`);
        } catch (err) {
          toast(err.message, 'error');
        }
      });

      container.querySelectorAll('[data-red-edit]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const rule = redirects.find((x) => String(x.id) === btn.dataset.redEdit);
          if (rule) openRedirectModal(rule);
        });
      });
      container.querySelectorAll('[data-red-del]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          if (!confirm('Delete this redirect rule?')) return;
          try {
            await api(`/seo/redirects/${btn.dataset.redDel}`, { method: 'DELETE' });
            toast('Redirect deleted.');
            loadView('seo');
          } catch (err) {
            toast(err.message, 'error');
          }
        });
      });
      return;
    }

    // Tab 4: Sitemap & Global Verification
    const settingsRes = await api('/settings');
    const s = (settingsRes.data && settingsRes.data.settings) || {};

    bodyHtml = `
      <div class="split-grid">
        <div class="panel">
          <div class="panel-header"><h3>XML Sitemap</h3></div>
          <div class="panel-body">
            <p class="cell-sub" style="margin-bottom:16px;font-size:0.88rem;">
              <code>/sitemap.xml</code> is generated dynamically from PostgreSQL for all published packages, destinations, blog posts, and pages (automatically excluding any page set to <code>noindex</code>). You can also rebuild the static <code>sitemap.xml</code> file below.
            </p>
            <div class="actions-row">
              <button type="button" id="seo-rebuild-sitemap" class="btn btn-primary">Rebuild sitemap.xml</button>
              <a href="/sitemap.xml" target="_blank" rel="noopener" class="btn btn-outline">Open /sitemap.xml &nearr;</a>
            </div>
          </div>
        </div>

        <div class="panel">
          <div class="panel-header"><h3>Search Console &amp; Analytics</h3></div>
          <div class="panel-body">
            <form id="seo-verify-form" class="form-stack">
              <div class="field">
                <label for="seo-gsv">Google Site Verification Code</label>
                <input id="seo-gsv" type="text" value="${esc(s.googleSiteVerification || '')}" placeholder="google-site-verification token">
              </div>
              <div class="field">
                <label for="seo-ga4">Google Analytics (GA4 Measurement ID)</label>
                <input id="seo-ga4" type="text" value="${esc(s.analyticsId || '')}" placeholder="G-XXXXXXXXXX">
              </div>
              <div>
                <button type="submit" class="btn btn-primary">Save Verification Settings</button>
              </div>
            </form>
          </div>
        </div>
      </div>
    `;

    container.innerHTML = tabBar + bodyHtml;
    bindSeoTabClicks(container);

    $('#seo-rebuild-sitemap').addEventListener('click', async () => {
      const btn = $('#seo-rebuild-sitemap');
      btn.disabled = true;
      btn.textContent = 'Building...';
      try {
        const res = await api('/publish/sitemap', { method: 'POST', body: '{}' });
        toast(`Sitemap ready with ${res.data.count} published URLs.`);
      } catch (err) {
        toast(err.message, 'error');
      } finally {
        btn.disabled = false;
        btn.textContent = 'Rebuild sitemap.xml';
      }
    });

    $('#seo-verify-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        await api('/settings', {
          method: 'PATCH',
          body: JSON.stringify({
            googleSiteVerification: $('#seo-gsv').value.trim() || null,
            analyticsId: $('#seo-ga4').value.trim() || null
          })
        });
        toast('Search Console & Analytics settings saved.');
      } catch (err) {
        toast(err.message, 'error');
      }
    });
  }

  function bindSeoTabClicks(container) {
    container.querySelectorAll('[data-seotab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.seoTab = btn.dataset.seotab;
        loadView('seo');
      });
    });
  }

  function openSeoEditModal(rec) {
    const schemaJsonStr = rec.schemaOverrideJson ? JSON.stringify(rec.schemaOverrideJson, null, 2) : '';

    openModal(`Edit SEO: ${rec.entityTitle || rec.entitySlug || `#${rec.id}`}`, `
      <div class="serp-preview">
        <div class="serp-preview-label">Google Search Snippet Preview</div>
        <div id="serp-url-prev" class="serp-url">${esc(rec.canonicalUrl || `https://www.nepaluniquetreks.com${rec.liveUrl || '/'}`)}</div>
        <div id="serp-title-prev" class="serp-title">${esc(rec.metaTitle || 'Page Title')}</div>
        <div id="serp-desc-prev" class="serp-desc">${esc(rec.metaDescription || 'Add a compelling meta description (50-160 characters) to improve organic click-through rate.')}</div>
      </div>

      <form id="seo-edit-form" class="form-stack">
        <div class="field">
          <label for="m-seo-title">Meta Title <span id="m-seo-title-cnt" class="char-counter"></span></label>
          <input id="m-seo-title" type="text" value="${esc(rec.metaTitle || '')}" required>
        </div>
        <div class="field">
          <label for="m-seo-desc">Meta Description <span id="m-seo-desc-cnt" class="char-counter"></span></label>
          <textarea id="m-seo-desc" rows="3">${esc(rec.metaDescription || '')}</textarea>
        </div>
        <div class="field">
          <label for="m-seo-canon">Canonical URL</label>
          <input id="m-seo-canon" type="url" value="${esc(rec.canonicalUrl || '')}" placeholder="https://www.nepaluniquetreks.com/...">
        </div>
        <div class="form-grid-2">
          <div class="field">
            <label for="m-seo-robots">Robots Directive</label>
            <select id="m-seo-robots">
              ${['index,follow', 'noindex,follow', 'noindex,nofollow', 'index,nofollow'].map((r) =>
                `<option value="${r}" ${(rec.robotsDirective || 'index,follow') === r ? 'selected' : ''}>${r}</option>`
              ).join('')}
            </select>
          </div>
          <div class="field">
            <label for="m-seo-schema-type">Schema.org Type</label>
            <select id="m-seo-schema-type">
              ${['TouristTrip', 'Article', 'CollectionPage', 'WebPage', 'Organization'].map((st) =>
                `<option value="${st}" ${(rec.schemaType || 'WebPage') === st ? 'selected' : ''}>${st}</option>`
              ).join('')}
            </select>
          </div>
        </div>
        <div class="field">
          <label for="m-seo-kw">Focus Keywords (comma-separated)</label>
          <input id="m-seo-kw" type="text" value="${esc(rec.keywords || '')}">
        </div>
        <div class="form-grid-2">
          <div class="field">
            <label for="m-seo-og-title">Open Graph Title (optional)</label>
            <input id="m-seo-og-title" type="text" value="${esc(rec.ogTitle || '')}">
          </div>
          <div class="field">
            <label for="m-seo-tw">Twitter Card</label>
            <select id="m-seo-tw">
              <option value="summary_large_image" ${(rec.twitterCard || 'summary_large_image') === 'summary_large_image' ? 'selected' : ''}>summary_large_image</option>
              <option value="summary" ${rec.twitterCard === 'summary' ? 'selected' : ''}>summary</option>
            </select>
          </div>
        </div>
        <div class="field">
          <label for="m-seo-og-desc">Open Graph Description (optional)</label>
          <textarea id="m-seo-og-desc" rows="2">${esc(rec.ogDescription || '')}</textarea>
        </div>
        <div class="field">
          <label for="m-seo-jsonld">Custom JSON-LD Override (optional JSON)</label>
          <textarea id="m-seo-jsonld" class="code-textarea" rows="3" placeholder='{"@type":"TouristTrip"}'>${esc(schemaJsonStr)}</textarea>
        </div>
        <button type="submit" class="btn btn-primary">Save SEO Metadata</button>
      </form>
    `);

    const updateCounters = () => {
      const tVal = $('#m-seo-title').value.trim();
      const dVal = $('#m-seo-desc').value.trim();
      const cVal = $('#m-seo-canon').value.trim();

      $('#serp-title-prev').textContent = tVal || 'Page Title';
      $('#serp-desc-prev').textContent = dVal || 'Add a meta description...';
      $('#serp-url-prev').textContent = cVal || `https://www.nepaluniquetreks.com${rec.liveUrl || '/'}`;

      const tCnt = $('#m-seo-title-cnt');
      tCnt.textContent = `(${tVal.length} / 65)`;
      tCnt.className = `char-counter ${tVal.length >= 25 && tVal.length <= 65 ? 'char-ok' : (tVal.length > 0 ? 'char-warn' : 'char-bad')}`;

      const dCnt = $('#m-seo-desc-cnt');
      dCnt.textContent = `(${dVal.length} / 160)`;
      dCnt.className = `char-counter ${dVal.length >= 50 && dVal.length <= 160 ? 'char-ok' : (dVal.length > 0 ? 'char-warn' : 'char-bad')}`;
    };

    updateCounters();
    $('#m-seo-title').addEventListener('input', updateCounters);
    $('#m-seo-desc').addEventListener('input', updateCounters);
    $('#m-seo-canon').addEventListener('input', updateCounters);

    $('#seo-edit-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const rawJsonLd = $('#m-seo-jsonld').value.trim();
      let schemaOverrideJson = null;
      if (rawJsonLd) {
        try {
          schemaOverrideJson = JSON.parse(rawJsonLd);
        } catch (jsonErr) {
          toast(`Invalid JSON-LD: ${jsonErr.message}`, 'error');
          return;
        }
      }

      try {
        const res = await api(`/seo/${rec.id}`, {
          method: 'PATCH',
          body: JSON.stringify({
            metaTitle: $('#m-seo-title').value.trim(),
            metaDescription: $('#m-seo-desc').value.trim() || null,
            canonicalUrl: $('#m-seo-canon').value.trim() || null,
            robotsDirective: $('#m-seo-robots').value,
            schemaType: $('#m-seo-schema-type').value,
            keywords: $('#m-seo-kw').value.trim() || null,
            ogTitle: $('#m-seo-og-title').value.trim() || null,
            ogDescription: $('#m-seo-og-desc').value.trim() || null,
            twitterCard: $('#m-seo-tw').value,
            schemaOverrideJson
          })
        });
        toast(res.data && res.data.publishWarning ? `Saved with warning: ${res.data.publishWarning}` : 'SEO metadata updated.');
        closeModal();
        refreshSeoBadge();
        loadView('seo');
      } catch (err) {
        toast(err.message, 'error');
      }
    });
  }

  function openRedirectModal(rule) {
    const isEdit = Boolean(rule);
    const r = rule || { fromPath: '', toPath: '', statusCode: 301, isActive: true, note: '' };

    openModal(isEdit ? `Edit Redirect #${r.id}` : 'Add Redirect Rule', `
      <form id="redirect-form" class="form-stack">
        <div class="field">
          <label for="m-red-from">From Path (starts with /)</label>
          <input id="m-red-from" type="text" value="${esc(r.fromPath)}" placeholder="/old-trek-url" required>
        </div>
        <div class="field">
          <label for="m-red-to">To Path (starts with / or https://)</label>
          <input id="m-red-to" type="text" value="${esc(r.toPath)}" placeholder="/trek/everest-base-camp-trek/" required>
        </div>
        <div class="form-grid-2">
          <div class="field">
            <label for="m-red-code">HTTP Status Code</label>
            <select id="m-red-code">
              <option value="301" ${Number(r.statusCode) === 301 ? 'selected' : ''}>301 Permanent</option>
              <option value="302" ${Number(r.statusCode) === 302 ? 'selected' : ''}>302 Temporary</option>
            </select>
          </div>
          <div class="field">
            <label>&nbsp;</label>
            <label class="checkbox-row">
              <input id="m-red-active" type="checkbox" ${r.isActive !== false ? 'checked' : ''}> Active Rule
            </label>
          </div>
        </div>
        <div class="field">
          <label for="m-red-note">Note (optional)</label>
          <input id="m-red-note" type="text" value="${esc(r.note || '')}" placeholder="Reason for redirect">
        </div>
        <button type="submit" class="btn btn-primary">${isEdit ? 'Save Redirect' : 'Create Redirect'}</button>
      </form>
    `);

    $('#redirect-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const payload = {
        fromPath: $('#m-red-from').value.trim(),
        toPath: $('#m-red-to').value.trim(),
        statusCode: parseInt($('#m-red-code').value, 10),
        isActive: $('#m-red-active').checked,
        note: $('#m-red-note').value.trim() || null
      };

      try {
        const res = isEdit
          ? await api(`/seo/redirects/${r.id}`, { method: 'PATCH', body: JSON.stringify(payload) })
          : await api('/seo/redirects', { method: 'POST', body: JSON.stringify(payload) });
        if (res.data && res.data.chainWarning) {
          toast(res.data.chainWarning, 'error');
        } else {
          toast(isEdit ? 'Redirect updated.' : 'Redirect created.');
        }
        closeModal();
        loadView('seo');
      } catch (err) {
        toast(err.message, 'error');
      }
    });
  }

  // ---------------------------------------------------------------------------
  // 9. Website Settings
  // ---------------------------------------------------------------------------
  async function renderSettings(container) {
    const res = await api('/settings');
    const s = res.data.settings || {};
    const menus = res.data.menus || [];
    const availableMenuLocations = res.data.availableMenuLocations || [];
    const socials = s.socialLinksJson || {};
    const awardObj = (s.tripadvisorAwardJson && typeof s.tripadvisorAwardJson === 'object') ? s.tripadvisorAwardJson : {};
    const chrome = awardObj.chromeOverrides || {};
    const activeTab = state.settingsTab || 'company';

    container.innerHTML = `
      <div class="sub-tabs" role="tablist" style="margin-bottom:14px;">
        <button type="button" class="sub-tab ${activeTab === 'company' ? 'active' : ''}" data-stab="company">Company &amp; Contact</button>
        <button type="button" class="sub-tab ${activeTab === 'menus' ? 'active' : ''}" data-stab="menus">Header &amp; Footer Menus</button>
        <button type="button" class="sub-tab ${activeTab === 'chrome' ? 'active' : ''}" data-stab="chrome">Footer CTA Copy</button>
      </div>

      ${activeTab === 'company' ? `
        <div class="panel">
          <div class="panel-header"><h3>Global Company &amp; Contact Settings</h3></div>
          <div class="panel-body">
            <form id="settings-form" class="form-stack">
              <div class="form-grid-2">
                <div class="field">
                  <label for="set-company">Company Name</label>
                  <input id="set-company" type="text" value="${esc(s.companyName || '')}" required>
                </div>
                <div class="field">
                  <label for="set-legal">Legal Name</label>
                  <input id="set-legal" type="text" value="${esc(s.legalName || '')}" required>
                </div>
              </div>
              <div class="field">
                <label for="set-tagline">Tagline</label>
                <input id="set-tagline" type="text" value="${esc(s.tagline || '')}">
              </div>
              <div class="form-grid-2">
                <div class="field">
                  <label for="set-phone">Primary Phone</label>
                  <input id="set-phone" type="text" value="${esc(s.phonePrimary || '')}" required>
                </div>
                <div class="field">
                  <label for="set-wa">WhatsApp Digits</label>
                  <input id="set-wa" type="text" value="${esc(s.whatsappNumber || '')}" required>
                </div>
              </div>
              <div class="form-grid-2">
                <div class="field">
                  <label for="set-email1">Primary Email</label>
                  <input id="set-email1" type="email" value="${esc(s.emailPrimary || '')}" required>
                </div>
                <div class="field">
                  <label for="set-email2">Secondary Email</label>
                  <input id="set-email2" type="email" value="${esc(s.emailSecondary || '')}">
                </div>
              </div>
              <div class="form-grid-2">
                <div class="field">
                  <label for="set-addr">Office Address</label>
                  <input id="set-addr" type="text" value="${esc(s.officeAddress || '')}" required>
                </div>
                <div class="field">
                  <label for="set-hours">Office Hours</label>
                  <input id="set-hours" type="text" value="${esc(s.officeHours || '')}">
                </div>
              </div>
              <div class="form-grid-2">
                <div class="field">
                  <label for="set-fb">Facebook URL</label>
                  <input id="set-fb" type="url" value="${esc(socials.facebook || '')}">
                </div>
                <div class="field">
                  <label for="set-ig">Instagram URL</label>
                  <input id="set-ig" type="url" value="${esc(socials.instagram || '')}">
                </div>
              </div>
              <div class="field">
                <label for="set-copy">Copyright Text</label>
                <input id="set-copy" type="text" value="${esc(s.copyrightText || '')}" required>
              </div>
              <div>
                <button type="submit" class="btn btn-primary">Save Settings</button>
              </div>
            </form>
          </div>
        </div>
      ` : activeTab === 'menus' ? `
        <div id="menus-manager-host"></div>
      ` : `
        <div class="panel">
          <div class="panel-header"><h3>Global Footer CTA &amp; Brand Copy Overrides</h3></div>
          <div class="panel-body">
            <p class="cell-sub" style="margin-bottom:12px;">Leave any field blank to keep the page template's default wording.</p>
            <form id="chrome-settings-form" class="form-stack">
              <div class="field">
                <label for="chr-eyebrow">Footer CTA Eyebrow</label>
                <input id="chr-eyebrow" type="text" value="${esc(chrome.footerCtaEyebrow || '')}" placeholder="e.g. Ready for the Himalaya?">
              </div>
              <div class="field">
                <label for="chr-heading">Footer CTA Heading</label>
                <input id="chr-heading" type="text" value="${esc(chrome.footerCtaHeading || '')}" placeholder="e.g. Plan Your Custom Nepal Adventure">
              </div>
              <div class="field">
                <label for="chr-subcopy">Footer CTA Subcopy</label>
                <textarea id="chr-subcopy" rows="2">${esc(chrome.footerCtaSubcopy || '')}</textarea>
              </div>
              <div class="field">
                <label for="chr-brand">Footer Brand Description</label>
                <textarea id="chr-brand" rows="3">${esc(chrome.footerBrandDesc || '')}</textarea>
              </div>
              <div>
                <button type="submit" class="btn btn-primary">Save Footer CTA Copy</button>
              </div>
            </form>
          </div>
        </div>
      `}
    `;

    container.querySelectorAll('[data-stab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.settingsTab = btn.dataset.stab;
        renderSettings(container);
      });
    });

    if (activeTab === 'company') {
      $('#settings-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        try {
          await api('/settings', {
            method: 'PATCH',
            body: JSON.stringify({
              companyName: $('#set-company').value.trim(),
              legalName: $('#set-legal').value.trim(),
              tagline: $('#set-tagline').value.trim() || null,
              phonePrimary: $('#set-phone').value.trim(),
              whatsappNumber: $('#set-wa').value.trim(),
              emailPrimary: $('#set-email1').value.trim(),
              emailSecondary: $('#set-email2').value.trim() || null,
              officeAddress: $('#set-addr').value.trim(),
              officeHours: $('#set-hours').value.trim() || null,
              socialLinksJson: {
                ...socials,
                facebook: $('#set-fb').value.trim(),
                instagram: $('#set-ig').value.trim()
              },
              copyrightText: $('#set-copy').value.trim()
            })
          });
          toast('Website settings saved.');
        } catch (err) {
          toast(err.message, 'error');
        }
      });
    } else if (activeTab === 'menus') {
      const host = $('#menus-manager-host');
      if (host && window.NutContentEditors && window.NutContentEditors.renderMenusManager) {
        window.NutContentEditors.renderMenusManager(host, menus, availableMenuLocations, {
          api,
          toast,
          esc,
          onReload: () => renderSettings(container)
        });
      }
    } else if (activeTab === 'chrome') {
      $('#chrome-settings-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        try {
          const nextChrome = {
            footerCtaEyebrow: $('#chr-eyebrow').value.trim(),
            footerCtaHeading: $('#chr-heading').value.trim(),
            footerCtaSubcopy: $('#chr-subcopy').value.trim(),
            footerBrandDesc: $('#chr-brand').value.trim()
          };
          await api('/settings', {
            method: 'PATCH',
            body: JSON.stringify({
              tripadvisorAwardJson: {
                ...awardObj,
                chromeOverrides: nextChrome
              }
            })
          });
          toast('Footer CTA copy saved.');
        } catch (err) {
          toast(err.message, 'error');
        }
      });
    }
  }

  // ---------------------------------------------------------------------------
  // 10. Staff & Audit Logs
  // ---------------------------------------------------------------------------
  async function renderStaff(container) {
    const [usersRes, logsRes] = await Promise.all([
      api('/users').catch(() => ({ data: { users: [] } })),
      api('/audit-logs?limit=25').catch(() => ({ data: { logs: [] } }))
    ]);

    const users = usersRes.data.users || [];
    const logs = logsRes.data.logs || [];

    container.innerHTML = `
      <div class="split-grid">
        <div class="panel">
          <div class="panel-header"><h3>CMS Admin &amp; Staff Accounts</h3></div>
          <div class="table-wrap">
            <table>
              <thead><tr><th>Name</th><th>Role</th><th>Status</th><th>Last Login</th></tr></thead>
              <tbody>
                ${users.length ? users.map((u) => `
                  <tr>
                    <td><div class="cell-title">${esc(u.fullName)}</div><div class="cell-sub">${esc(u.email)}</div></td>
                    <td><span class="badge badge-slate">${esc((u.role && u.role.displayName) || 'Staff')}</span></td>
                    <td>${statusBadge(u.isActive ? 'ACTIVE' : 'INACTIVE')}</td>
                    <td class="cell-sub">${fmtDate(u.lastLoginAt)}</td>
                  </tr>
                `).join('') : '<tr><td colspan="4" class="empty-box">No user list permission or no users.</td></tr>'}
              </tbody>
            </table>
          </div>
        </div>

        <div class="panel">
          <div class="panel-header"><h3>Recent Audit Logs</h3></div>
          <div class="table-wrap">
            <table>
              <thead><tr><th>Action</th><th>Summary</th><th>Time</th></tr></thead>
              <tbody>
                ${logs.length ? logs.map((l) => `
                  <tr>
                    <td><span class="badge badge-slate">${esc(l.action)}</span></td>
                    <td><div class="cell-title">${esc(l.summary || l.entityType)}</div><div class="cell-sub">${esc((l.user && l.user.email) || 'System')}</div></td>
                    <td class="cell-sub">${fmtDate(l.createdAt)}</td>
                  </tr>
                `).join('') : '<tr><td colspan="3" class="empty-box">No audit logs available.</td></tr>'}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;
  }

  // ---------------------------------------------------------------------------
  // Auth & Boot
  // ---------------------------------------------------------------------------
  function openChangePasswordModal() {
    openModal('Change Password', `
      <form id="change-pw-form" class="form-stack">
        <div class="field">
          <label for="pw-cur">Current Password</label>
          <input id="pw-cur" type="password" required>
        </div>
        <div class="field">
          <label for="pw-new">New Password (10+ chars, upper, lower, number)</label>
          <input id="pw-new" type="password" minlength="10" required>
        </div>
        <button type="submit" class="btn btn-primary">Update Password</button>
      </form>
    `);

    $('#change-pw-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        await api('/auth/change-password', {
          method: 'POST',
          body: JSON.stringify({
            currentPassword: $('#pw-cur').value,
            newPassword: $('#pw-new').value
          })
        });
        toast('Password updated successfully.');
        closeModal();
      } catch (err) {
        toast(err.message, 'error');
      }
    });
  }

  async function init() {
    $('#login-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = $('#login-submit-btn');
      const errEl = $('#login-error');
      const email = $('#login-email').value.trim();
      const password = $('#login-password').value;

      errEl.hidden = true;
      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        errEl.textContent = 'Please enter a valid admin email address.';
        errEl.hidden = false;
        $('#login-email').focus();
        return;
      }
      if (!password || password.length < 6) {
        errEl.textContent = 'Please enter your password (at least 6 characters).';
        errEl.hidden = false;
        $('#login-password').focus();
        return;
      }

      btn.disabled = true;
      btn.textContent = 'Signing in...';

      try {
        const res = await api('/auth/login', {
          method: 'POST',
          body: JSON.stringify({ email, password })
        });
        showApp(res.data.user, res.data.csrfToken);
      } catch (err) {
        errEl.textContent = err.message || 'Sign in failed.';
        errEl.hidden = false;
      } finally {
        btn.disabled = false;
        btn.textContent = 'Sign In to Dashboard';
      }
    });

    const togglePwBtn = $('#toggle-login-pw');
    const loginPwInput = $('#login-password');
    if (togglePwBtn && loginPwInput) {
      togglePwBtn.addEventListener('click', () => {
        const isHidden = loginPwInput.type === 'password';
        loginPwInput.type = isHidden ? 'text' : 'password';
        togglePwBtn.textContent = isHidden ? 'Hide' : 'Show';
        togglePwBtn.setAttribute('aria-label', isHidden ? 'Hide password' : 'Show password');
      });
    }

    if (['localhost', '127.0.0.1'].includes(window.location.hostname)) {
      const hint = $('#login-dev-hint');
      if (hint) hint.hidden = false;
      const emailInput = $('#login-email');
      if (emailInput && !emailInput.value) {
        emailInput.value = 'admin@nepaluniquetreks.com';
      }
    }

    $('#sidebar-nav').addEventListener('click', (e) => {
      const item = e.target.closest('.nav-item[data-view]');
      if (item) loadView(item.dataset.view);
    });

    $('#logout-btn').addEventListener('click', async () => {
      try {
        await api('/auth/logout', { method: 'POST', body: '{}' });
      } catch (_e) {}
      showLogin();
    });

    $('#open-change-pw-btn').addEventListener('click', openChangePasswordModal);
    $('#modal-close-btn').addEventListener('click', closeModal);
    $('#admin-modal').addEventListener('click', (e) => {
      if (e.target.id === 'admin-modal') closeModal();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !$('#admin-modal').hidden) closeModal();
    });

    $('#mobile-menu-btn').addEventListener('click', () => {
      $('#sidebar').classList.toggle('open');
      $('#sidebar-backdrop').hidden = !$('#sidebar').classList.contains('open');
    });
    $('#sidebar-backdrop').addEventListener('click', closeMobileSidebar);

    const topRefresh = $('#topbar-refresh-btn');
    if (topRefresh) {
      topRefresh.addEventListener('click', () => loadView(state.currentView || 'dashboard'));
    }
    const topNewPkg = $('#topbar-new-pkg-btn');
    if (topNewPkg) {
      topNewPkg.addEventListener('click', () => openPackageModal(null));
    }

    try {
      const me = await api('/auth/me');
      showApp(me.data.user, me.data.csrfToken);
    } catch (_err) {
      showLogin();
    }
  }

  document.addEventListener('DOMContentLoaded', init);
})();
