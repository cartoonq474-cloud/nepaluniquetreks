(function () {
  'use strict';

  const SITE_ORIGIN = 'https://www.nepaluniquetreks.com';
  const DIRECTORY_PAGES = new Set(['legal', 'trekking-regions-nepal', 'peak-climbing-nepal', 'restricted-area-treks-nepal']);

  function slugify(text) {
    return String(text || '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 140);
  }

  function resolveMediaSrc(raw) {
    const s = String(raw || '').trim();
    if (!s) return '';
    if (/^https?:\/\//i.test(s) || s.startsWith('data:') || s.startsWith('/')) return s;
    return `/${s.replace(/^(\.\.\/)+/, '').replace(/^\.\//, '')}`;
  }

  function resolvePageHref(pg) {
    if (pg && pg.liveUrl) return pg.liveUrl;
    const slug = (pg && pg.slug) || '';
    if (!slug || slug === 'home') return '/';
    return DIRECTORY_PAGES.has(slug) ? `/${slug}/` : `/${slug}.html`;
  }

  function stripHtml(html) {
    return String(html || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  }

  function sanitizePreviewHtml(html) {
    return String(html || '')
      .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
      .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '');
  }

  function getInitials(name) {
    const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return 'TM';
    return parts.slice(0, 2).map((p) => p[0]).join('').toUpperCase();
  }

  function pageHasSeoIssues(pg) {
    const seo = pg && pg.seo ? pg.seo : {};
    const titleLen = (seo.metaTitle || '').trim().length;
    const descLen = (seo.metaDescription || '').trim().length;
    const hasCanon = Boolean((seo.canonicalUrl || '').trim());
    return titleLen < 15 || descLen < 50 || !hasCanon;
  }

  function memberAvatarPath(m) {
    if (!m || !m.avatarMedia) return '';
    return m.avatarMedia.legacyLocalPath || m.avatarMedia.secureUrl || '';
  }

  function memberIsIncomplete(m) {
    return !memberAvatarPath(m) || !stripHtml(m && m.bioHtml);
  }

  function renderPageSeoPills(seo) {
    const s = seo || {};
    const tOk = (s.metaTitle || '').trim().length >= 15;
    const dOk = (s.metaDescription || '').trim().length >= 50;
    const cOk = Boolean((s.canonicalUrl || '').trim());
    return `
      <div class="be-row-pills">
        <span class="be-mini-pill ${tOk ? 'is-green' : 'is-warn'}">${tOk ? 'Title OK' : 'Weak Title'}</span>
        <span class="be-mini-pill ${dOk ? 'is-green' : 'is-warn'}">${dOk ? 'Desc OK' : 'Missing Desc'}</span>
        <span class="be-mini-pill ${cOk ? 'is-green' : 'is-warn'}">${cOk ? 'Canonical' : 'No Canonical'}</span>
      </div>
    `;
  }

  async function renderPagesView(container, ctx) {
    const { api, toast, esc, fmtDate, statusBadge, openModal, closeModal, state, onReload } = ctx;
    const activeTab = state.pagesTab || 'pages';

    const [pagesRes, teamRes] = await Promise.all([
      api('/pages'),
      api('/pages/team')
    ]);
    const pages = (pagesRes.data && pagesRes.data.pages) || [];
    const members = (teamRes.data && teamRes.data.members) || [];

    const reload = () => {
      if (onReload) return onReload();
      return renderPagesView(container, ctx);
    };

    const pubPagesCount = pages.filter((p) => p.status === 'PUBLISHED').length;
    const draftPagesCount = pages.filter((p) => p.status === 'DRAFT' || p.status === 'REVIEW').length;
    const seoIssuePagesCount = pages.filter(pageHasSeoIssues).length;

    const activeMembersCount = members.filter((m) => m.isActive).length;
    const footerRepsCount = members.filter((m) => m.isFooterRep).length;
    const incompleteMembersCount = members.filter(memberIsIncomplete).length;

    const templateKeys = Array.from(new Set(pages.map((p) => p.templateKey).filter(Boolean))).sort();

    // Filter pages
    const pQuery = String(state.pagesQuery || '').trim().toLowerCase();
    const pStatus = state.pagesStatus || '';
    const pTpl = state.pagesTemplate || '';
    const pSeo = state.pagesSeoFilter || '';

    const filteredPages = pages.filter((pg) => {
      if (pStatus === 'DRAFT_REVIEW') {
        if (pg.status !== 'DRAFT' && pg.status !== 'REVIEW') return false;
      } else if (pStatus && pg.status !== pStatus) {
        return false;
      }
      if (pTpl && pg.templateKey !== pTpl) return false;
      if (pSeo === 'needs_meta' && !pageHasSeoIssues(pg)) return false;
      if (pSeo === 'complete' && pageHasSeoIssues(pg)) return false;
      if (pQuery) {
        const hay = `${pg.title} ${pg.slug} ${pg.templateKey} ${(pg.seo && pg.seo.metaTitle) || ''}`.toLowerCase();
        if (!hay.includes(pQuery)) return false;
      }
      return true;
    });

    // Filter team members
    const tQuery = String(state.teamQuery || '').trim().toLowerCase();
    const tFilter = state.teamFilter || '';

    const filteredMembers = members.filter((m) => {
      if (tFilter === 'active' && !m.isActive) return false;
      if (tFilter === 'inactive' && m.isActive) return false;
      if (tFilter === 'footer' && !m.isFooterRep) return false;
      if (tFilter === 'incomplete' && !memberIsIncomplete(m)) return false;
      if (tQuery) {
        const hay = `${m.name} ${m.slug} ${m.role} ${m.countryBadge || ''} ${m.phone || ''}`.toLowerCase();
        if (!hay.includes(tQuery)) return false;
      }
      return true;
    });

    const hasPageFilters = Boolean(pQuery || pStatus || pTpl || pSeo);
    const hasTeamFilters = Boolean(tQuery || tFilter);
    const canReorderTeam = !hasTeamFilters && members.length > 1;

    container.innerHTML = `
      <div class="pt-topbar">
        <div class="sub-tabs" role="tablist" style="margin-bottom:0;">
          <button type="button" class="sub-tab ${activeTab === 'pages' ? 'active' : ''}" data-ptab="pages">Main Pages (${pages.length})</button>
          <button type="button" class="sub-tab ${activeTab === 'team' ? 'active' : ''}" data-ptab="team">Team Profiles (${members.length})</button>
        </div>
        <div class="actions-row">
          ${activeTab === 'pages'
            ? '<button type="button" id="add-page-btn" class="btn btn-teal btn-sm">+ New Page</button>'
            : '<button type="button" id="add-team-btn" class="btn btn-teal btn-sm">+ Add Team Member</button>'}
        </div>
      </div>

      ${activeTab === 'pages' ? `
        <div class="be-kpi-strip">
          <button type="button" class="be-kpi-chip ${!pStatus && !pSeo ? 'is-active' : ''}" data-pg-kpi="all">
            <span class="be-kpi-k">Total Main Pages</span>
            <strong class="be-kpi-v">${pages.length}</strong>
          </button>
          <button type="button" class="be-kpi-chip ${pStatus === 'PUBLISHED' ? 'is-active' : ''}" data-pg-kpi="published">
            <span class="be-kpi-k">Published Live</span>
            <strong class="be-kpi-v is-green">${pubPagesCount}</strong>
          </button>
          <button type="button" class="be-kpi-chip ${pStatus === 'DRAFT_REVIEW' ? 'is-active' : ''}" data-pg-kpi="draft">
            <span class="be-kpi-k">Drafts &amp; Review</span>
            <strong class="be-kpi-v is-amber">${draftPagesCount}</strong>
          </button>
          <button type="button" class="be-kpi-chip ${pSeo === 'needs_meta' ? 'is-active' : ''}" data-pg-kpi="seo">
            <span class="be-kpi-k">Needs SEO Attention</span>
            <strong class="be-kpi-v is-blue">${seoIssuePagesCount}</strong>
          </button>
        </div>

        <div class="panel">
          <div class="panel-header pkg-list-header">
            <h3 style="margin:0;">Website Main Pages (${filteredPages.length}${filteredPages.length !== pages.length ? ` of ${pages.length}` : ''})</h3>
            <div class="pkg-list-controls">
              <input id="pg-search" type="search" placeholder="Search title, slug, meta..." value="${esc(state.pagesQuery || '')}">
              <select id="pg-tpl-filter" aria-label="Filter by template">
                <option value="">All Templates</option>
                ${templateKeys.map((t) => `<option value="${esc(t)}" ${pTpl === t ? 'selected' : ''}>${esc(t)}</option>`).join('')}
              </select>
              <select id="pg-status-filter" aria-label="Filter by status">
                <option value="">All Statuses</option>
                ${['PUBLISHED', 'DRAFT', 'REVIEW', 'ARCHIVED'].map((s) => `<option value="${s}" ${pStatus === s ? 'selected' : ''}>${s}</option>`).join('')}
              </select>
              <select id="pg-seo-filter" aria-label="Filter by SEO readiness">
                <option value="">All SEO States</option>
                <option value="complete" ${pSeo === 'complete' ? 'selected' : ''}>SEO Complete</option>
                <option value="needs_meta" ${pSeo === 'needs_meta' ? 'selected' : ''}>Needs SEO Meta</option>
              </select>
              ${hasPageFilters ? '<button type="button" id="pg-clear-filters" class="btn btn-outline btn-sm">Clear</button>' : ''}
            </div>
          </div>

          <div class="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Page</th>
                  <th>Template &amp; HTML</th>
                  <th>SEO Meta &amp; Health</th>
                  <th>Status &amp; Updated</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                ${filteredPages.length ? filteredPages.map((pg) => {
                  const href = resolvePageHref(pg);
                  const seo = pg.seo || {};
                  const metaTitle = (seo.metaTitle || '').trim();
                  const metaDesc = (seo.metaDescription || '').trim();
                  return `
                    <tr>
                      <td>
                        <div class="cell-title">${esc(pg.title)}</div>
                        <div class="cell-sub" style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-top:2px;">
                          <a href="${esc(href)}" target="_blank" rel="noopener" class="text-link">${esc(href)} &nearr;</a>
                          ${pg.updatedBy && pg.updatedBy.fullName ? `<span>&bull; by ${esc(pg.updatedBy.fullName)}</span>` : ''}
                        </div>
                      </td>
                      <td>
                        <div style="display:flex;flex-direction:column;align-items:flex-start;gap:5px;">
                          <span class="badge badge-slate">${esc(pg.templateKey)}</span>
                          <span class="be-mini-pill ${pg.hasHtmlFile ? 'is-green' : ''}">${pg.hasHtmlFile ? 'HTML Ready' : 'DB Only'}</span>
                        </div>
                      </td>
                      <td style="max-width:340px;">
                        <div class="cell-title" style="font-size:0.83rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;" title="${esc(metaTitle)}">
                          ${metaTitle ? esc(metaTitle) : '<span style="color:#b45309;">Missing Meta Title</span>'}
                        </div>
                        <div class="cell-sub" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:2px;" title="${esc(metaDesc)}">
                          ${metaDesc ? esc(metaDesc) : 'No meta description set'}
                        </div>
                        ${renderPageSeoPills(seo)}
                      </td>
                      <td>
                        <div>${statusBadge(pg.status)}</div>
                        <div class="cell-sub" style="margin-top:4px;">${fmtDate(pg.updatedAt)}</div>
                      </td>
                      <td>
                        <div class="actions-row">
                          ${pg.hasHtmlFile
                            ? `<button type="button" class="btn btn-primary btn-xs" data-page-sections="${esc(pg.slug)}" data-page-title="${esc(pg.title)}" data-page-url="${esc(href)}" title="Edit page sections, text, images, and cards">Edit Sections</button>`
                            : ''}
                          <button type="button" class="btn ${pg.hasHtmlFile ? 'btn-outline' : 'btn-primary'} btn-xs" data-page-edit="${esc(pg.slug)}">${pg.hasHtmlFile ? 'SEO &amp; Meta' : 'Edit &amp; SEO'}</button>
                          ${pg.status === 'PUBLISHED' && pg.hasHtmlFile
                            ? `<button type="button" class="btn btn-outline btn-xs" data-page-sync="${esc(pg.slug)}" title="Re-sync DB SEO and sections into static HTML">Sync HTML</button>`
                            : ''}
                        </div>
                      </td>
                    </tr>
                  `;
                }).join('') : '<tr><td colspan="5" class="empty-box">No main pages matched your filter criteria.</td></tr>'}
              </tbody>
            </table>
          </div>
        </div>
      ` : `
        <div class="be-kpi-strip">
          <button type="button" class="be-kpi-chip ${!tFilter ? 'is-active' : ''}" data-tm-kpi="all">
            <span class="be-kpi-k">Total Team Profiles</span>
            <strong class="be-kpi-v">${members.length}</strong>
          </button>
          <button type="button" class="be-kpi-chip ${tFilter === 'active' ? 'is-active' : ''}" data-tm-kpi="active">
            <span class="be-kpi-k">Active Profiles</span>
            <strong class="be-kpi-v is-green">${activeMembersCount}</strong>
          </button>
          <button type="button" class="be-kpi-chip ${tFilter === 'footer' ? 'is-active' : ''}" data-tm-kpi="footer">
            <span class="be-kpi-k">Footer Representatives</span>
            <strong class="be-kpi-v is-blue">${footerRepsCount}</strong>
          </button>
          <button type="button" class="be-kpi-chip ${tFilter === 'incomplete' ? 'is-active' : ''}" data-tm-kpi="incomplete">
            <span class="be-kpi-k">Needs Photo / Bio</span>
            <strong class="be-kpi-v is-amber">${incompleteMembersCount}</strong>
          </button>
        </div>

        <div class="panel">
          <div class="panel-header pkg-list-header">
            <h3 style="margin:0;">Team Directory (${filteredMembers.length}${filteredMembers.length !== members.length ? ` of ${members.length}` : ''})</h3>
            <div class="pkg-list-controls">
              <input id="tm-search" type="search" placeholder="Search name, role, country, phone..." value="${esc(state.teamQuery || '')}">
              <select id="tm-filter" aria-label="Filter team profiles">
                <option value="">All Profiles</option>
                <option value="active" ${tFilter === 'active' ? 'selected' : ''}>Active Only</option>
                <option value="inactive" ${tFilter === 'inactive' ? 'selected' : ''}>Inactive Only</option>
                <option value="footer" ${tFilter === 'footer' ? 'selected' : ''}>Footer Reps Only</option>
                <option value="incomplete" ${tFilter === 'incomplete' ? 'selected' : ''}>Missing Photo / Bio</option>
              </select>
              ${hasTeamFilters ? '<button type="button" id="tm-clear-filters" class="btn btn-outline btn-sm">Clear</button>' : ''}
            </div>
          </div>

          <div class="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Team Member</th>
                  <th>Role &amp; Badges</th>
                  <th>Contact</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                ${filteredMembers.length ? filteredMembers.map((m, idx) => {
                  const avPath = memberAvatarPath(m);
                  const avUrl = resolveMediaSrc(avPath);
                  const bioText = stripHtml(m.bioHtml);
                  const authorCount = (m._count && m._count.authorProfiles) || 0;
                  return `
                    <tr>
                      <td>
                        <div class="pt-order-cell">
                          <span class="pt-order-num">${m.sortOrder}</span>
                          ${canReorderTeam ? `
                            <div class="pt-order-btns">
                              <button type="button" class="pt-move-btn" data-team-move="${m.id}" data-dir="-1" title="Move up" ${idx === 0 ? 'disabled' : ''}>&uarr;</button>
                              <button type="button" class="pt-move-btn" data-team-move="${m.id}" data-dir="1" title="Move down" ${idx === filteredMembers.length - 1 ? 'disabled' : ''}>&darr;</button>
                            </div>
                          ` : ''}
                        </div>
                      </td>
                      <td>
                        <div class="pt-member-cell">
                          ${avUrl
                            ? `<img src="${esc(avUrl)}" alt="${esc(m.name)}" class="pt-avatar-img" onerror="this.style.display='none';this.nextElementSibling.style.display='grid';"><div class="pt-avatar-fallback" style="display:none;">${esc(getInitials(m.name))}</div>`
                            : `<div class="pt-avatar-fallback">${esc(getInitials(m.name))}</div>`}
                          <div style="min-width:0;">
                            <div class="cell-title">${esc(m.name)}</div>
                            <div class="cell-sub">${esc(m.slug)}</div>
                            <div class="be-row-pills">
                              <span class="be-mini-pill ${bioText ? 'is-green' : 'is-warn'}">${bioText ? 'Bio Ready' : 'No Bio'}</span>
                              <span class="be-mini-pill ${avUrl ? 'is-green' : 'is-warn'}">${avUrl ? 'Photo' : 'No Photo'}</span>
                            </div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <div style="font-weight:600;font-size:0.84rem;color:var(--text);">${esc(m.role)}</div>
                        <div class="be-row-pills" style="margin-top:5px;">
                          <span class="badge badge-slate">${esc(m.countryBadge || 'NEPAL')}</span>
                          ${m.isFooterRep ? '<span class="badge badge-green">Footer Rep</span>' : ''}
                          ${authorCount > 0 ? `<span class="badge badge-blue">Author (${authorCount})</span>` : ''}
                        </div>
                      </td>
                      <td>
                        ${m.phone ? `<div style="font-size:0.82rem;font-weight:600;">${esc(m.phone)}</div>` : '<div class="cell-sub">No phone</div>'}
                        ${m.whatsappUrl ? `<a href="${esc(m.whatsappUrl)}" target="_blank" rel="noopener" class="text-link" style="font-size:0.75rem;">WhatsApp &nearr;</a>` : ''}
                      </td>
                      <td>${statusBadge(m.isActive ? 'ACTIVE' : 'INACTIVE')}</td>
                      <td>
                        <div class="actions-row">
                          <button type="button" class="btn btn-primary btn-xs" data-team-edit="${m.id}">Edit</button>
                          <button type="button" class="btn btn-outline btn-xs" data-team-toggle-active="${m.id}">${m.isActive ? 'Deactivate' : 'Activate'}</button>
                          <button type="button" class="btn btn-outline btn-xs" data-team-toggle-footer="${m.id}">${m.isFooterRep ? 'Unpin Footer' : 'Pin Footer'}</button>
                          <button type="button" class="btn btn-danger btn-xs" data-team-del="${m.id}">Delete</button>
                        </div>
                      </td>
                    </tr>
                  `;
                }).join('') : '<tr><td colspan="6" class="empty-box">No team members matched your filter criteria.</td></tr>'}
              </tbody>
            </table>
          </div>
        </div>
      `}
    `;

    // Tab switching
    container.querySelectorAll('[data-ptab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.pagesTab = btn.dataset.ptab;
        reload();
      });
    });

    if (activeTab === 'pages') {
      const applyPageFilters = () => {
        state.pagesQuery = container.querySelector('#pg-search').value.trim();
        state.pagesTemplate = container.querySelector('#pg-tpl-filter').value;
        state.pagesStatus = container.querySelector('#pg-status-filter').value;
        state.pagesSeoFilter = container.querySelector('#pg-seo-filter').value;
        reload();
      };

      const searchInput = container.querySelector('#pg-search');
      if (searchInput) {
        searchInput.addEventListener('keydown', (e) => {
          if (e.key === 'Enter') applyPageFilters();
        });
        searchInput.addEventListener('search', applyPageFilters);
      }
      container.querySelector('#pg-tpl-filter')?.addEventListener('change', applyPageFilters);
      container.querySelector('#pg-status-filter')?.addEventListener('change', applyPageFilters);
      container.querySelector('#pg-seo-filter')?.addEventListener('change', applyPageFilters);
      container.querySelector('#pg-clear-filters')?.addEventListener('click', () => {
        state.pagesQuery = '';
        state.pagesTemplate = '';
        state.pagesStatus = '';
        state.pagesSeoFilter = '';
        reload();
      });

      container.querySelectorAll('[data-pg-kpi]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const mode = btn.dataset.pgKpi;
          state.pagesStatus = '';
          state.pagesSeoFilter = '';
          if (mode === 'published') state.pagesStatus = 'PUBLISHED';
          else if (mode === 'draft') state.pagesStatus = 'DRAFT_REVIEW';
          else if (mode === 'seo') state.pagesSeoFilter = 'needs_meta';
          reload();
        });
      });

      container.querySelector('#add-page-btn')?.addEventListener('click', () => openPageModal(null, ctx, reload));

      container.querySelectorAll('[data-page-sections]').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (window.NutSectionEditor && typeof window.NutSectionEditor.renderSectionEditor === 'function') {
            window.NutSectionEditor.renderSectionEditor(container, {
              apiBasePath: `/pages/${encodeURIComponent(btn.dataset.pageSections)}`,
              entityTitle: btn.dataset.pageTitle || btn.dataset.pageSections,
              liveUrl: btn.dataset.pageUrl || '/',
              onBack: reload,
              api,
              toast,
              esc
            });
          } else {
            openPageModal(btn.dataset.pageSections, ctx, reload);
          }
        });
      });

      container.querySelectorAll('[data-page-edit]').forEach((btn) => {
        btn.addEventListener('click', () => openPageModal(btn.dataset.pageEdit, ctx, reload));
      });

      container.querySelectorAll('[data-page-sync]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const slug = btn.dataset.pageSync;
          const orig = btn.textContent;
          btn.disabled = true;
          btn.textContent = 'Syncing...';
          try {
            const out = await api(`/publish/page/${encodeURIComponent(slug)}`, { method: 'POST', body: '{}' });
            const route = (out.data && out.data.route) || `/${slug}.html`;
            toast(`Synced static HTML to ${route}`);
            reload();
          } catch (err) {
            toast(err.message, 'error');
            btn.disabled = false;
            btn.textContent = orig;
          }
        });
      });
    } else {
      const applyTeamFilters = () => {
        state.teamQuery = container.querySelector('#tm-search').value.trim();
        state.teamFilter = container.querySelector('#tm-filter').value;
        reload();
      };

      const tmSearch = container.querySelector('#tm-search');
      if (tmSearch) {
        tmSearch.addEventListener('keydown', (e) => {
          if (e.key === 'Enter') applyTeamFilters();
        });
        tmSearch.addEventListener('search', applyTeamFilters);
      }
      container.querySelector('#tm-filter')?.addEventListener('change', applyTeamFilters);
      container.querySelector('#tm-clear-filters')?.addEventListener('click', () => {
        state.teamQuery = '';
        state.teamFilter = '';
        reload();
      });

      container.querySelectorAll('[data-tm-kpi]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const mode = btn.dataset.tmKpi;
          state.teamFilter = mode === 'all' ? '' : mode;
          reload();
        });
      });

      container.querySelector('#add-team-btn')?.addEventListener('click', () => openTeamModal(null, members.length, ctx, reload));

      container.querySelectorAll('[data-team-edit]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const m = members.find((x) => String(x.id) === btn.dataset.teamEdit);
          if (m) openTeamModal(m, members.length, ctx, reload);
        });
      });

      container.querySelectorAll('[data-team-move]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const id = Number(btn.dataset.teamMove);
          const dir = Number(btn.dataset.dir);
          const idx = members.findIndex((x) => x.id === id);
          const targetIdx = idx + dir;
          if (idx < 0 || targetIdx < 0 || targetIdx >= members.length) return;
          const orderedIds = members.map((x) => x.id);
          const tmp = orderedIds[idx];
          orderedIds[idx] = orderedIds[targetIdx];
          orderedIds[targetIdx] = tmp;
          try {
            await api('/pages/team/reorder', {
              method: 'PATCH',
              body: JSON.stringify({ ids: orderedIds })
            });
            toast('Team display order updated.');
            reload();
          } catch (err) {
            toast(err.message, 'error');
          }
        });
      });

      container.querySelectorAll('[data-team-toggle-active]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const m = members.find((x) => String(x.id) === btn.dataset.teamToggleActive);
          if (!m) return;
          try {
            await api(`/pages/team/${m.id}`, {
              method: 'PATCH',
              body: JSON.stringify({ isActive: !m.isActive })
            });
            toast(`${m.name} marked ${!m.isActive ? 'active' : 'inactive'}.`);
            reload();
          } catch (err) {
            toast(err.message, 'error');
          }
        });
      });

      container.querySelectorAll('[data-team-toggle-footer]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const m = members.find((x) => String(x.id) === btn.dataset.teamToggleFooter);
          if (!m) return;
          try {
            await api(`/pages/team/${m.id}`, {
              method: 'PATCH',
              body: JSON.stringify({ isFooterRep: !m.isFooterRep })
            });
            toast(`${m.name} ${!m.isFooterRep ? 'pinned to' : 'removed from'} footer representatives.`);
            reload();
          } catch (err) {
            toast(err.message, 'error');
          }
        });
      });

      container.querySelectorAll('[data-team-del]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          if (!confirm('Delete this team member profile?')) return;
          try {
            await api(`/pages/team/${btn.dataset.teamDel}`, { method: 'DELETE' });
            toast('Team member deleted.');
            reload();
          } catch (err) {
            toast(err.message, 'error');
          }
        });
      });
    }
  }

  async function openPageModal(slug, ctx, onSaved) {
    const { api, toast, esc, openModal, closeModal } = ctx;
    const isEdit = Boolean(slug);
    let pg = {
      slug: '',
      title: '',
      templateKey: 'standard',
      status: 'DRAFT',
      liveUrl: '/',
      hasHtmlFile: false,
      sectionsJson: { _cmsVersion: 2, sectionOverrides: {} },
      seo: {}
    };

    try {
      if (isEdit) {
        const res = await api(`/pages/${encodeURIComponent(slug)}`);
        pg = res.data.page || pg;
      }
      const seo = pg.seo || {};
      const liveHref = resolvePageHref(pg);
      const defaultCanon = `${SITE_ORIGIN}${liveHref}`;

      openModal(isEdit ? `Page Settings & SEO: ${pg.title}` : 'Create Main Page', `
        <div class="pt-modal-bar">
          <div class="sub-tabs" style="margin-bottom:0;">
            <button type="button" class="sub-tab active" data-pgmtab="seo">Page &amp; SEO Meta</button>
            <button type="button" class="sub-tab" data-pgmtab="json">Sections JSON (Advanced)</button>
          </div>
          ${isEdit && pg.hasHtmlFile ? '<button type="button" id="m-pg-open-sections" class="btn btn-outline btn-xs">Open Visual Section Editor &nearr;</button>' : ''}
        </div>

        <form id="page-edit-form" class="form-stack">
          <div data-pgmpane="seo" class="form-stack">
            <div class="serp-preview">
              <div class="serp-preview-label">Live Google Search Snippet Preview</div>
              <div id="pg-serp-url" class="serp-url">${esc(seo.canonicalUrl || defaultCanon)}</div>
              <div id="pg-serp-title" class="serp-title">${esc(seo.metaTitle || pg.title || 'Page Meta Title')}</div>
              <div id="pg-serp-desc" class="serp-desc">${esc(seo.metaDescription || 'Add a compelling meta description (50–160 characters) to improve organic click-through rate.')}</div>
            </div>

            <div class="form-grid-2">
              <div class="field">
                <label for="m-pg-title">Page Title *</label>
                <input id="m-pg-title" type="text" value="${esc(pg.title)}" required>
              </div>
              <div class="field">
                <label for="m-pg-slug">Slug (lowercase-hyphen) *</label>
                <input id="m-pg-slug" type="text" value="${esc(pg.slug)}" pattern="[a-z0-9-]+" ${isEdit ? 'readonly' : ''} required>
              </div>
            </div>

            <div class="form-grid-2">
              <div class="field">
                <label for="m-pg-tpl">Template Key</label>
                <input id="m-pg-tpl" type="text" list="pg-tpl-suggestions" value="${esc(pg.templateKey || 'standard')}" ${isEdit ? 'readonly' : ''} required>
                <datalist id="pg-tpl-suggestions">
                  <option value="standard"></option>
                  <option value="home"></option>
                  <option value="about"></option>
                  <option value="contact"></option>
                  <option value="catalog"></option>
                  <option value="guide"></option>
                  <option value="legal"></option>
                  <option value="collection-hub"></option>
                </datalist>
              </div>
              <div class="field">
                <label for="m-pg-status">Publish Status</label>
                <select id="m-pg-status">
                  ${['PUBLISHED', 'DRAFT', 'REVIEW', 'ARCHIVED'].map((s) =>
                    `<option value="${s}" ${pg.status === s ? 'selected' : ''}>${s}</option>`
                  ).join('')}
                </select>
              </div>
            </div>

            <div class="field">
              <label for="m-pg-seo-title">SEO Meta Title <span id="m-pg-title-cnt" class="char-counter"></span></label>
              <input id="m-pg-seo-title" type="text" value="${esc(seo.metaTitle || '')}" placeholder="e.g. About Nepal Unique Treks | Local Sherpa Guided Expeditions">
            </div>

            <div class="field">
              <label for="m-pg-seo-desc">SEO Meta Description <span id="m-pg-desc-cnt" class="char-counter"></span></label>
              <textarea id="m-pg-seo-desc" rows="2" placeholder="Concise summary for search engines (50–160 characters)...">${esc(seo.metaDescription || '')}</textarea>
            </div>

            <div class="field">
              <label for="m-pg-seo-canon">Canonical URL</label>
              <div class="input-with-btn">
                <input id="m-pg-seo-canon" type="text" value="${esc(seo.canonicalUrl || '')}" placeholder="${esc(defaultCanon)}">
                <button type="button" id="m-pg-autofill-canon" class="btn btn-outline btn-xs">Auto-fill</button>
              </div>
            </div>

            <div class="form-grid-2">
              <div class="field">
                <label for="m-pg-seo-robots">Robots Directive</label>
                <select id="m-pg-seo-robots">
                  ${['index,follow', 'noindex,follow', 'noindex,nofollow', 'index,nofollow'].map((r) =>
                    `<option value="${r}" ${(seo.robotsDirective || 'index,follow') === r ? 'selected' : ''}>${r}</option>`
                  ).join('')}
                </select>
              </div>
              <div class="field">
                <label for="m-pg-seo-schema">Schema.org Type</label>
                <select id="m-pg-seo-schema">
                  ${['WebPage', 'AboutPage', 'ContactPage', 'CollectionPage', 'FAQPage', 'Organization'].map((st) =>
                    `<option value="${st}" ${(seo.schemaType || 'WebPage') === st ? 'selected' : ''}>${st}</option>`
                  ).join('')}
                </select>
              </div>
            </div>

            <div class="field">
              <label for="m-pg-seo-kw">Focus Keywords (comma-separated)</label>
              <input id="m-pg-seo-kw" type="text" value="${esc(seo.keywords || '')}" placeholder="nepal trekking agency, local sherpa guides...">
            </div>

            <div class="form-grid-2">
              <div class="field">
                <label for="m-pg-og-title">Open Graph Title (optional)</label>
                <input id="m-pg-og-title" type="text" value="${esc(seo.ogTitle || '')}">
              </div>
              <div class="field">
                <label for="m-pg-og-desc">Open Graph Description (optional)</label>
                <input id="m-pg-og-desc" type="text" value="${esc(seo.ogDescription || '')}">
              </div>
            </div>
          </div>

          <div data-pgmpane="json" class="form-stack" hidden>
            <div class="alert" style="background:#fffbeb;border:1px solid #fde68a;color:#92400e;margin-bottom:0;">
              Advanced view: For day-to-day copy and image edits on live pages, use <strong>Edit Sections</strong> instead. Only modify raw JSON if you know the schema structure.
            </div>
            <div style="display:flex;justify-content:space-between;align-items:center;">
              <label for="m-pg-sections" style="font-size:0.82rem;font-weight:600;color:#334155;">Page Sections JSON</label>
              <button type="button" id="m-pg-format-json" class="btn btn-outline btn-xs">Format JSON</button>
            </div>
            <textarea id="m-pg-sections" class="code-textarea" rows="14">${esc(JSON.stringify(pg.sectionsJson || {}, null, 2))}</textarea>
          </div>

          <div class="pt-modal-footer">
            ${isEdit ? `<a href="${esc(liveHref)}" target="_blank" rel="noopener" class="btn btn-outline btn-sm">View Live Page &nearr;</a>` : '<span></span>'}
            <button type="submit" id="m-pg-save-btn" class="btn btn-primary">${isEdit ? 'Save Page & SEO Changes' : 'Create Page'}</button>
          </div>
        </form>
      `, '840px');

      const modalBody = document.getElementById('modal-body');

      const switchModalTab = (tabKey) => {
        modalBody.querySelectorAll('[data-pgmtab]').forEach((b) => b.classList.toggle('active', b.dataset.pgmtab === tabKey));
        modalBody.querySelectorAll('[data-pgmpane]').forEach((p) => { p.hidden = p.dataset.pgmpane !== tabKey; });
      };

      modalBody.querySelectorAll('[data-pgmtab]').forEach((btn) => {
        btn.addEventListener('click', () => switchModalTab(btn.dataset.pgmtab));
      });

      const openSecBtn = modalBody.querySelector('#m-pg-open-sections');
      if (openSecBtn) {
        openSecBtn.addEventListener('click', () => {
          closeModal();
          const viewContainer = document.getElementById('view-container');
          if (viewContainer && window.NutSectionEditor && window.NutSectionEditor.renderSectionEditor) {
            window.NutSectionEditor.renderSectionEditor(viewContainer, {
              apiBasePath: `/pages/${encodeURIComponent(pg.slug)}`,
              entityTitle: pg.title,
              liveUrl: liveHref,
              onBack: () => { if (onSaved) onSaved(); },
              api,
              toast,
              esc
            });
          }
        });
      }

      const titleEl = modalBody.querySelector('#m-pg-title');
      const slugEl = modalBody.querySelector('#m-pg-slug');
      let slugTouched = isEdit;
      titleEl.addEventListener('input', () => {
        if (!slugTouched) slugEl.value = slugify(titleEl.value);
      });
      slugEl.addEventListener('input', () => { slugTouched = true; });

      const seoTitleEl = modalBody.querySelector('#m-pg-seo-title');
      const seoDescEl = modalBody.querySelector('#m-pg-seo-desc');
      const seoCanonEl = modalBody.querySelector('#m-pg-seo-canon');

      const updateSerp = () => {
        const t = seoTitleEl.value.trim();
        const d = seoDescEl.value.trim();
        const c = seoCanonEl.value.trim();
        const curSlug = slugEl.value.trim() || 'page';
        const fallbackCanon = curSlug === 'home' ? `${SITE_ORIGIN}/` : `${SITE_ORIGIN}/${curSlug}.html`;

        modalBody.querySelector('#pg-serp-title').textContent = t || titleEl.value.trim() || 'Page Meta Title';
        modalBody.querySelector('#pg-serp-desc').textContent = d || 'Add a compelling meta description (50–160 characters)...';
        modalBody.querySelector('#pg-serp-url').textContent = c || (isEdit ? defaultCanon : fallbackCanon);

        const tCnt = modalBody.querySelector('#m-pg-title-cnt');
        tCnt.textContent = `(${t.length} / 65)`;
        tCnt.className = `char-counter ${t.length >= 25 && t.length <= 65 ? 'char-ok' : (t.length > 0 ? 'char-warn' : 'char-bad')}`;

        const dCnt = modalBody.querySelector('#m-pg-desc-cnt');
        dCnt.textContent = `(${d.length} / 160)`;
        dCnt.className = `char-counter ${d.length >= 50 && d.length <= 160 ? 'char-ok' : (d.length > 0 ? 'char-warn' : 'char-bad')}`;
      };

      updateSerp();
      titleEl.addEventListener('input', updateSerp);
      slugEl.addEventListener('input', updateSerp);
      seoTitleEl.addEventListener('input', updateSerp);
      seoDescEl.addEventListener('input', updateSerp);
      seoCanonEl.addEventListener('input', updateSerp);

      modalBody.querySelector('#m-pg-autofill-canon').addEventListener('click', () => {
        const curSlug = slugEl.value.trim();
        seoCanonEl.value = isEdit
          ? defaultCanon
          : (curSlug === 'home' ? `${SITE_ORIGIN}/` : `${SITE_ORIGIN}/${curSlug || 'new-page'}.html`);
        updateSerp();
      });

      const sectionsEl = modalBody.querySelector('#m-pg-sections');
      let jsonDirty = false;
      sectionsEl.addEventListener('input', () => { jsonDirty = true; });
      modalBody.querySelector('#m-pg-format-json').addEventListener('click', () => {
        try {
          const parsed = JSON.parse(sectionsEl.value);
          sectionsEl.value = JSON.stringify(parsed, null, 2);
          toast('Sections JSON formatted.');
        } catch (err) {
          toast(`Invalid JSON: ${err.message}`, 'error');
        }
      });

      modalBody.querySelector('#page-edit-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        let parsedSections = pg.sectionsJson;
        if (!isEdit || jsonDirty) {
          try {
            parsedSections = JSON.parse(sectionsEl.value);
          } catch (jsonErr) {
            switchModalTab('json');
            toast(`Invalid Sections JSON: ${jsonErr.message}`, 'error');
            return;
          }
        }

        const saveBtn = modalBody.querySelector('#m-pg-save-btn');
        saveBtn.disabled = true;
        saveBtn.textContent = 'Saving...';

        const seoPayload = {
          metaTitle: seoTitleEl.value.trim() || undefined,
          metaDescription: seoDescEl.value.trim() || null,
          canonicalUrl: seoCanonEl.value.trim() || null,
          robotsDirective: modalBody.querySelector('#m-pg-seo-robots').value,
          schemaType: modalBody.querySelector('#m-pg-seo-schema').value,
          keywords: modalBody.querySelector('#m-pg-seo-kw').value.trim() || null,
          ogTitle: modalBody.querySelector('#m-pg-og-title').value.trim() || null,
          ogDescription: modalBody.querySelector('#m-pg-og-desc').value.trim() || null
        };

        try {
          if (isEdit) {
            const res = await api(`/pages/${encodeURIComponent(slug)}`, {
              method: 'PATCH',
              body: JSON.stringify({
                title: titleEl.value.trim(),
                status: modalBody.querySelector('#m-pg-status').value,
                ...(jsonDirty ? { sectionsJson: parsedSections } : {}),
                seo: seoPayload
              })
            });
            const warn = res.data && res.data.publishWarning;
            toast(warn ? `Saved with warning: ${warn}` : 'Page & SEO updated.');
          } else {
            await api('/pages', {
              method: 'POST',
              body: JSON.stringify({
                slug: slugify(slugEl.value),
                title: titleEl.value.trim(),
                templateKey: modalBody.querySelector('#m-pg-tpl').value.trim() || 'standard',
                status: modalBody.querySelector('#m-pg-status').value,
                sectionsJson: parsedSections,
                seo: seoPayload
              })
            });
            toast('New page created.');
          }
          closeModal();
          if (onSaved) onSaved();
        } catch (err) {
          toast(err.message, 'error');
          saveBtn.disabled = false;
          saveBtn.textContent = isEdit ? 'Save Page & SEO Changes' : 'Create Page';
        }
      });
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  function openTeamModal(member, totalMembers, ctx, onSaved) {
    const { api, toast, esc, openModal, closeModal } = ctx;
    const isEdit = Boolean(member);
    const m = member || {
      name: '',
      slug: '',
      role: 'Senior Trekking Guide',
      countryBadge: 'NEPAL',
      phone: '',
      whatsappUrl: '',
      sortOrder: totalMembers || 0,
      isActive: true,
      isFooterRep: false,
      bioHtml: ''
    };
    const initialAvatarPath = memberAvatarPath(m);

    openModal(isEdit ? `Edit Team Profile: ${m.name}` : 'Add Team Member', `
      <form id="team-edit-form" class="form-stack">
        <div class="pt-avatar-editor-card">
          <div id="m-tm-avatar-preview" class="pt-avatar-preview-box">
            ${initialAvatarPath
              ? `<img src="${esc(resolveMediaSrc(initialAvatarPath))}" alt="${esc(m.name)}">`
              : `<span>${esc(getInitials(m.name || 'TM'))}</span>`}
          </div>
          <div class="form-stack" style="flex:1;gap:8px;min-width:0;">
            <div class="field">
              <label for="m-tm-avatar">Profile Photo Path / URL</label>
              <div class="input-with-btn">
                <input id="m-tm-avatar" type="text" value="${esc(initialAvatarPath)}" placeholder="images/team/team-member.jpg">
                <button type="button" id="m-tm-pick-avatar" class="btn btn-outline btn-xs">Pick Media</button>
                <button type="button" id="m-tm-clear-avatar" class="btn btn-outline btn-xs">Clear</button>
              </div>
            </div>
            <div class="cell-sub">Recommended square portrait (e.g. 400&times;400px). Shown on Team &amp; About pages.</div>
          </div>
        </div>

        <div class="form-grid-2">
          <div class="field">
            <label for="m-tm-name">Full Name *</label>
            <input id="m-tm-name" type="text" value="${esc(m.name)}" placeholder="e.g. Dil Gurung" required>
          </div>
          <div class="field">
            <label for="m-tm-slug">Slug (lowercase-hyphen) *</label>
            <input id="m-tm-slug" type="text" value="${esc(m.slug)}" pattern="[a-z0-9-]+" ${isEdit ? 'readonly' : ''} required>
          </div>
        </div>

        <div class="form-grid-2">
          <div class="field">
            <label for="m-tm-role">Role / Title *</label>
            <input id="m-tm-role" type="text" value="${esc(m.role)}" placeholder="e.g. Founder &amp; Team Leader" required>
          </div>
          <div class="field">
            <label for="m-tm-country">Country Badge</label>
            <input id="m-tm-country" type="text" list="tm-country-list" value="${esc(m.countryBadge || 'NEPAL')}">
            <datalist id="tm-country-list">
              <option value="NEPAL"></option>
              <option value="BHUTAN"></option>
              <option value="TIBET"></option>
              <option value="INDIA"></option>
              <option value="INTERNATIONAL"></option>
            </datalist>
          </div>
        </div>

        <div class="form-grid-2">
          <div class="field">
            <label for="m-tm-phone">Phone Number</label>
            <input id="m-tm-phone" type="text" value="${esc(m.phone || '')}" placeholder="+977-9841234567">
          </div>
          <div class="field">
            <label for="m-tm-wa">WhatsApp URL</label>
            <div class="input-with-btn">
              <input id="m-tm-wa" type="url" value="${esc(m.whatsappUrl || '')}" placeholder="https://wa.me/9779841234567">
              <button type="button" id="m-tm-wa-from-phone" class="btn btn-outline btn-xs" title="Build WhatsApp link from phone">From Phone</button>
            </div>
          </div>
        </div>

        <div class="form-grid-3" style="align-items:end;">
          <div class="field">
            <label for="m-tm-order">Sort Order</label>
            <input id="m-tm-order" type="number" value="${m.sortOrder || 0}">
          </div>
          <label class="checkbox-row">
            <input id="m-tm-active" type="checkbox" ${m.isActive !== false ? 'checked' : ''}> Active Profile
          </label>
          <label class="checkbox-row">
            <input id="m-tm-footer" type="checkbox" ${m.isFooterRep ? 'checked' : ''}> Footer Representative
          </label>
        </div>

        <div class="field">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <label>Biography</label>
            <button type="button" id="m-tm-bio-mode" class="btn btn-outline btn-xs">Edit HTML Source</button>
          </div>
          <div class="pt-rte-box">
            <div id="m-tm-rte-bar" class="pt-rte-toolbar">
              <button type="button" class="pt-rte-btn" data-cmd="bold" title="Bold"><strong>B</strong></button>
              <button type="button" class="pt-rte-btn" data-cmd="italic" title="Italic"><em>I</em></button>
              <button type="button" class="pt-rte-btn" data-cmd="insertUnorderedList" title="Bullet List">&bull; List</button>
              <button type="button" class="pt-rte-btn" data-cmd="createLink" title="Insert Link">Link</button>
              <button type="button" class="pt-rte-btn" data-cmd="removeFormat" title="Clear Formatting">Clear</button>
            </div>
            <div id="m-tm-bio-visual" class="pt-rte-editor" contenteditable="true">${sanitizePreviewHtml(m.bioHtml || '')}</div>
            <textarea id="m-tm-bio-source" class="code-textarea" rows="6" hidden>${esc(m.bioHtml || '')}</textarea>
          </div>
        </div>

        <div class="pt-modal-footer">
          <span></span>
          <button type="submit" id="m-tm-save-btn" class="btn btn-primary">${isEdit ? 'Save Team Profile' : 'Create Team Profile'}</button>
        </div>
      </form>
    `, '760px');

    const modalBody = document.getElementById('modal-body');
    const nameEl = modalBody.querySelector('#m-tm-name');
    const slugEl = modalBody.querySelector('#m-tm-slug');
    const avatarInput = modalBody.querySelector('#m-tm-avatar');
    const avatarPrev = modalBody.querySelector('#m-tm-avatar-preview');
    const visualEl = modalBody.querySelector('#m-tm-bio-visual');
    const sourceEl = modalBody.querySelector('#m-tm-bio-source');
    const rteBar = modalBody.querySelector('#m-tm-rte-bar');
    const modeBtn = modalBody.querySelector('#m-tm-bio-mode');
    let sourceMode = false;

    const refreshAvatarPreview = () => {
      const val = avatarInput.value.trim();
      if (val) {
        const resolved = resolveMediaSrc(val);
        avatarPrev.innerHTML = `<img src="${esc(resolved)}" alt="${esc(nameEl.value || 'Team avatar')}" onerror="this.style.display='none';this.nextElementSibling.style.display='grid';"><span style="display:none;">${esc(getInitials(nameEl.value || 'TM'))}</span>`;
      } else {
        avatarPrev.innerHTML = `<span>${esc(getInitials(nameEl.value || 'TM'))}</span>`;
      }
    };

    if (!isEdit) {
      let tmSlugTouched = false;
      nameEl.addEventListener('input', () => {
        if (!tmSlugTouched) slugEl.value = slugify(nameEl.value);
        if (!avatarInput.value.trim()) refreshAvatarPreview();
      });
      slugEl.addEventListener('input', () => { tmSlugTouched = true; });
    }

    avatarInput.addEventListener('input', refreshAvatarPreview);
    modalBody.querySelector('#m-tm-clear-avatar').addEventListener('click', () => {
      avatarInput.value = '';
      refreshAvatarPreview();
    });

    modalBody.querySelector('#m-tm-pick-avatar').addEventListener('click', () => {
      if (window.NutSectionEditor && window.NutSectionEditor.openMediaPicker) {
        window.NutSectionEditor.openMediaPicker({
          api,
          toast,
          esc,
          onSelect: (picked) => {
            avatarInput.value = String(picked || '').replace(/^\/+/, '');
            refreshAvatarPreview();
          }
        });
      } else {
        toast('Media picker not loaded.', 'error');
      }
    });

    modalBody.querySelector('#m-tm-wa-from-phone').addEventListener('click', () => {
      const digits = modalBody.querySelector('#m-tm-phone').value.replace(/[^\d]/g, '');
      if (!digits) {
        toast('Enter a phone number with country code first.', 'error');
        return;
      }
      modalBody.querySelector('#m-tm-wa').value = `https://wa.me/${digits}`;
    });

    rteBar.querySelectorAll('[data-cmd]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const cmd = btn.dataset.cmd;
        visualEl.focus();
        if (cmd === 'createLink') {
          const url = prompt('Enter link URL (https://...):', 'https://');
          if (url) document.execCommand('createLink', false, url);
        } else {
          document.execCommand(cmd, false, null);
        }
        sourceEl.value = visualEl.innerHTML.trim();
      });
    });

    visualEl.addEventListener('input', () => {
      sourceEl.value = visualEl.innerHTML;
    });

    modeBtn.addEventListener('click', () => {
      sourceMode = !sourceMode;
      if (sourceMode) {
        sourceEl.value = visualEl.innerHTML.trim();
        visualEl.hidden = true;
        rteBar.hidden = true;
        sourceEl.hidden = false;
        modeBtn.textContent = 'Visual Editor';
      } else {
        visualEl.innerHTML = sanitizePreviewHtml(sourceEl.value);
        sourceEl.hidden = true;
        visualEl.hidden = false;
        rteBar.hidden = false;
        modeBtn.textContent = 'Edit HTML Source';
      }
    });

    modalBody.querySelector('#team-edit-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const saveBtn = modalBody.querySelector('#m-tm-save-btn');
      saveBtn.disabled = true;
      saveBtn.textContent = 'Saving...';

      const rawBio = sourceMode ? sourceEl.value.trim() : visualEl.innerHTML.trim();
      const bioClean = stripHtml(rawBio) ? rawBio : null;
      const avatarVal = avatarInput.value.trim();

      const payload = {
        name: nameEl.value.trim(),
        slug: slugify(slugEl.value),
        role: modalBody.querySelector('#m-tm-role').value.trim(),
        countryBadge: modalBody.querySelector('#m-tm-country').value.trim() || 'NEPAL',
        phone: modalBody.querySelector('#m-tm-phone').value.trim() || null,
        whatsappUrl: modalBody.querySelector('#m-tm-wa').value.trim() || null,
        sortOrder: parseInt(modalBody.querySelector('#m-tm-order').value || '0', 10) || 0,
        isActive: modalBody.querySelector('#m-tm-active').checked,
        isFooterRep: modalBody.querySelector('#m-tm-footer').checked,
        bioHtml: bioClean,
        avatarUrl: avatarVal || null,
        ...(!avatarVal ? { avatarMediaId: null } : {})
      };

      try {
        if (isEdit) {
          await api(`/pages/team/${m.id}`, { method: 'PATCH', body: JSON.stringify(payload) });
          toast('Team profile updated.');
        } else {
          await api('/pages/team', { method: 'POST', body: JSON.stringify(payload) });
          toast('Team profile created.');
        }
        closeModal();
        if (onSaved) onSaved();
      } catch (err) {
        toast(err.message, 'error');
        saveBtn.disabled = false;
        saveBtn.textContent = isEdit ? 'Save Team Profile' : 'Create Team Profile';
      }
    });
  }

  window.NutPagesTeam = {
    renderPagesView,
    openPageModal,
    openTeamModal
  };
})();
