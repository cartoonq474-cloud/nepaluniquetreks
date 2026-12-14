(function () {
  'use strict';

  const FILTER_ICON_PRESETS = {
    mountain: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 22L12 2l8 20H4z"/><path d="M9 22l3-7 3 7H9z" fill="currentColor"/></svg>',
    waves: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 6c.6.5 1.2 1 2.5 1C7 7 7 5 9.5 5c2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1"/><path d="M2 12c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1"/><path d="M2 18c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1"/></svg>',
    compass: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/></svg>',
    passes: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m8 3 4 8 5-5 5 15H2L8 3z"/><path d="M4.14 15.08c2.62-1.57 5.24-1.43 7.86.42 2.74 1.94 5.49 2 8.23.19"/></svg>',
    clock: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>',
    diamond: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="6 3 18 3 22 9 12 22 2 9 6 3"/><path d="M2 9h20"/></svg>',
    flag: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><line x1="4" y1="22" x2="4" y2="15"/></svg>'
  };

  function resolveImgUrl(raw) {
    const s = String(raw || '').trim();
    if (!s) return '/images/regions/everest-region.jpg';
    if (/^https?:\/\//i.test(s) || s.startsWith('data:') || s.startsWith('/')) return s;
    return `/${s.replace(/^(\.\.\/)+/, '').replace(/^\.\//, '')}`;
  }

  function slugify(text) {
    return String(text || '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 140);
  }

  function pickMedia(ctx, onPicked) {
    if (window.NutSectionEditor && typeof window.NutSectionEditor.openMediaPicker === 'function') {
      window.NutSectionEditor.openMediaPicker({
        api: ctx.api,
        toast: ctx.toast,
        esc: ctx.esc,
        onSelect: (chosen) => onPicked(String(chosen || '').replace(/^\/+/, ''))
      });
    } else {
      ctx.toast('Media picker not loaded.', 'error');
    }
  }

  function buildDefaultDestinationDraft() {
    return {
      id: null,
      name: '',
      slug: '',
      regionKey: '',
      status: 'DRAFT',
      displayOrder: 0,
      tagline: '',
      bestSeasonSummary: 'March–May & September–November',
      summary: '',
      packages: [],
      seo: {
        metaTitle: '',
        metaDescription: '',
        keywords: '',
        canonicalUrl: '',
        ogTitle: '',
        ogDescription: '',
        ogImage: ''
      },
      sections: {
        _schemaVersion: 2,
        hero: {
          title: '',
          subtitle: '',
          bgImageUrl: 'images/regions/everest-region.jpg',
          primaryCtaText: 'Explore Treks ↓',
          primaryCtaHref: '#best-treks',
          secondaryCtaText: 'Plan Your Trek'
        },
        filterSection: {
          heading: 'Find the Right Trek',
          intro: 'Choose from classic base camp routes, high passes, scenic lakes, and short itineraries.',
          cards: [
            { title: 'Base Camp Treks', desc: 'Classic routes and panoramic viewpoints', href: '#best-treks', iconSvg: FILTER_ICON_PRESETS.mountain },
            { title: 'Alpine Lakes', desc: 'Glacial lakes and quieter scenic trails', href: '#best-treks', iconSvg: FILTER_ICON_PRESETS.waves },
            { title: 'High Passes', desc: 'Demanding circuits for seasoned trekkers', href: '#best-treks', iconSvg: FILTER_ICON_PRESETS.compass },
            { title: 'Short Treks', desc: 'Ideal for limited schedules', href: '#best-treks', iconSvg: FILTER_ICON_PRESETS.clock }
          ]
        },
        treksSection: {
          heading: 'Best Treks in the Region',
          subtitle: 'Handcrafted itineraries guided by licensed local Sherpa experts.',
          cards: []
        },
        compareSection: {
          heading: 'Compare Region Treks',
          subtitle: 'See how each trek differs in terms of experience, terrain and highlights.',
          rows: [
            { trek: 'Classic Base Camp', experience: 'Classic', terrain: 'Moderate to challenging', highlights: 'Panoramic peaks & local villages' }
          ],
          ctaText: 'View All Treks →',
          ctaHref: '../nepal-trekking-packages/'
        },
        mapSection: {
          heading: 'Region Trekking Map',
          subtitle: 'Explore the key trekking routes and major highlights in this region.',
          imageUrl: '',
          svgHtml: '',
          legend: [
            { label: '● Classic Route', bg: '#EAF3F5', color: '#08789F' },
            { label: '● High Pass Variant', bg: '#F0F7F1', color: '#066A45' }
          ],
          ctaText: 'View Detailed Map →',
          ctaHref: '../nepal-trekking-packages/'
        },
        experienceSection: {
          heading: 'Choose Your Trek by Experience',
          subtitle: 'Match your personal travel style, timeline, and physical goals.',
          cards: [
            { title: 'First-Time Trekkers', desc: 'Well-paced routes ideal for first-time Himalayan adventurers.', imageUrl: 'images/hero-himalayas.jpg', imageAlt: 'First-Time Trekkers', ctaText: 'View Treks →', href: '#best-treks' },
            { title: 'Experienced Trekkers', desc: 'Challenging high-pass circuits for seasoned mountain hikers.', imageUrl: 'images/hero-himalayas.jpg', imageAlt: 'Experienced Trekkers', ctaText: 'View Treks →', href: '#best-treks' }
          ]
        },
        guideSection: {
          whyTitle: 'Why Trek in This Region?',
          whyItems: [
            'Close-up views of towering Himalayan peaks',
            'Authentic local villages and cultural monasteries',
            'Protected national park & conservation trails'
          ],
          seasonTitle: 'Best Time to Trek',
          seasons: [
            { season: 'Spring (Mar–May)', desc: 'Warm days, blooming rhododendrons.', badgeText: 'Excellent', badgeType: 'excellent' },
            { season: 'Autumn (Sep–Nov)', desc: 'Clear skies, stable weather.', badgeText: 'Excellent', badgeType: 'excellent' },
            { season: 'Winter (Dec–Feb)', desc: 'Cold, snow, warm layers required.', badgeText: 'Need 5-6 layers', badgeType: 'good' },
            { season: 'Monsoon (Jun–Aug)', desc: 'Rain in lower elevations.', badgeText: 'Rainy', badgeType: 'rainy' }
          ],
          seasonCtaText: 'View Detailed Season Guide →',
          seasonCtaHref: '../nepal-travel-guide/',
          altitudeTitle: 'Altitude & Acclimatization',
          altitudeItems: [
            'Gradual ascent schedule with planned rest days',
            'Daily hydration & high-altitude nutrition',
            'Daily pulse oximeter monitoring by guides'
          ],
          altitudeCtaText: 'Learn More →',
          altitudeCtaHref: '../nepal-travel-guide/'
        },
        travelInfoCards: [
          { title: 'Permits & Regulations', bullets: ['National park / conservation entry', 'Rural municipality permit', 'Arranged by our team'], ctaText: 'View Permit Details →', href: '../nepal-travel-guide/' },
          { title: 'Accommodation & Food', bullets: ['Teahouses & mountain lodges', 'Dal bhat, noodles, soup, rice', 'Tea, coffee & hot drinks'], ctaText: 'What to Expect →', href: '../nepal-travel-guide/' },
          { title: 'Getting to the Trailhead', bullets: ['Domestic mountain flights or jeep transfer', 'Private Kathmandu pickup', 'Experienced local logistics'], ctaText: 'Travel Guide →', href: '../nepal-travel-guide/' },
          { title: 'Peak Climbing', bullets: ['6,000m+ trekking peaks', 'Certified climbing Sherpas', 'Full technical gear support'], ctaText: 'View All Peaks →', href: '../peak-climbing-nepal/' }
        ],
        featureBanner: {
          bgImageUrl: 'images/regions/everest-region.jpg',
          eyebrow: 'TREK WITH NEPAL UNIQUE TREKS',
          heading: 'Experienced Guides. Proven Support. Real Adventures.',
          body: 'From planning to the summit, we are with you every step of the way.',
          ctaText: 'Request a Custom Itinerary →',
          pillars: [
            { title: 'Sherpa Guides', desc: 'Experienced local high-altitude experts.' },
            { title: 'Safe Itineraries', desc: 'Safe & well-planned acclimatization schedules.' },
            { title: 'Emergency Support', desc: 'Full safety monitoring & rescue backing.' },
            { title: 'Authentic Experience', desc: '100% locally operated Nepal agency.' }
          ]
        },
        faqSection: {
          heading: 'Frequently Asked Questions',
          subtitle: 'Quick answers on routes, permits, altitude, and planning.',
          faqs: [],
          plannerHeading: 'Ready to Plan Your Trek?',
          plannerBody: 'Get expert advice and a custom itinerary tailored for your next adventure.',
          plannerCtaText: 'Talk to a Trek Specialist →'
        },
        otherRegionsSection: {
          heading: 'Explore Other Trekking Regions of Nepal',
          links: [
            { name: 'Everest Region', href: '../everest-region-treks/' },
            { name: 'Annapurna Region', href: '../annapurna-region-treks/' },
            { name: 'Langtang Region', href: '../langtang-region-treks/' },
            { name: 'Manaslu Region', href: '../manaslu-region-treks/' },
            { name: 'Mustang Region', href: '../mustang-region-treks/' }
          ]
        },
        inquiryModal: {
          title: 'Plan Your Himalayan Expedition',
          subtitle: 'Fill out this quick form and our lead trekking guide will respond within 4 hours.'
        }
      }
    };
  }

  function hydrateDraftFromApi(d) {
    const def = buildDefaultDestinationDraft();
    const p = (d.permitInfoJson && typeof d.permitInfoJson === 'object' && !Array.isArray(d.permitInfoJson))
      ? d.permitInfoJson
      : {};
    const faqsFromDb = Array.isArray(d.faqJson) && d.faqJson.length > 0
      ? d.faqJson
      : (p.faqSection && Array.isArray(p.faqSection.faqs) ? p.faqSection.faqs : []);

    const sections = {
      ...def.sections,
      ...p,
      _schemaVersion: 2,
      hero: { ...def.sections.hero, ...(p.hero || {}) },
      filterSection: {
        ...def.sections.filterSection,
        ...(p.filterSection || {}),
        cards: Array.isArray(p.filterSection && p.filterSection.cards)
          ? p.filterSection.cards.map((c) => ({ ...c }))
          : def.sections.filterSection.cards
      },
      treksSection: {
        ...def.sections.treksSection,
        ...(p.treksSection || {}),
        cards: Array.isArray(p.treksSection && p.treksSection.cards)
          ? p.treksSection.cards.map((c) => ({ ...c }))
          : []
      },
      compareSection: {
        ...def.sections.compareSection,
        ...(p.compareSection || {}),
        rows: Array.isArray(p.compareSection && p.compareSection.rows)
          ? p.compareSection.rows.map((r) => ({ ...r }))
          : def.sections.compareSection.rows
      },
      mapSection: {
        ...def.sections.mapSection,
        ...(p.mapSection || {}),
        legend: Array.isArray(p.mapSection && p.mapSection.legend)
          ? p.mapSection.legend.map((l) => ({ ...l }))
          : def.sections.mapSection.legend
      },
      experienceSection: {
        ...def.sections.experienceSection,
        ...(p.experienceSection || {}),
        cards: Array.isArray(p.experienceSection && p.experienceSection.cards)
          ? p.experienceSection.cards.map((c) => ({ ...c }))
          : def.sections.experienceSection.cards
      },
      guideSection: {
        ...def.sections.guideSection,
        ...(p.guideSection || {}),
        whyItems: Array.isArray(p.guideSection && p.guideSection.whyItems)
          ? [...p.guideSection.whyItems]
          : def.sections.guideSection.whyItems,
        seasons: Array.isArray(p.guideSection && p.guideSection.seasons)
          ? p.guideSection.seasons.map((s) => ({ ...s }))
          : def.sections.guideSection.seasons,
        altitudeItems: Array.isArray(p.guideSection && p.guideSection.altitudeItems)
          ? [...p.guideSection.altitudeItems]
          : def.sections.guideSection.altitudeItems
      },
      travelInfoCards: Array.isArray(p.travelInfoCards)
        ? p.travelInfoCards.map((c) => ({ ...c, bullets: Array.isArray(c.bullets) ? [...c.bullets] : [] }))
        : def.sections.travelInfoCards,
      featureBanner: {
        ...def.sections.featureBanner,
        ...(p.featureBanner || {}),
        pillars: Array.isArray(p.featureBanner && p.featureBanner.pillars)
          ? p.featureBanner.pillars.map((pl) => ({ ...pl }))
          : def.sections.featureBanner.pillars
      },
      faqSection: {
        ...def.sections.faqSection,
        ...(p.faqSection || {}),
        faqs: faqsFromDb.map((f) => ({ question: f.question || '', answer: f.answer || '' }))
      },
      otherRegionsSection: {
        ...def.sections.otherRegionsSection,
        ...(p.otherRegionsSection || {}),
        links: Array.isArray(p.otherRegionsSection && p.otherRegionsSection.links)
          ? p.otherRegionsSection.links.map((l) => ({ ...l }))
          : def.sections.otherRegionsSection.links
      },
      inquiryModal: { ...def.sections.inquiryModal, ...(p.inquiryModal || {}) }
    };

    if (!sections.hero.title) sections.hero.title = d.name || '';
    if (!sections.hero.subtitle) sections.hero.subtitle = d.summary || '';

    const seoObj = d.seo || {};
    const pSeo = p.seo || {};

    return {
      id: d.id,
      name: d.name || '',
      slug: d.slug || '',
      regionKey: d.regionKey || '',
      status: d.status || 'DRAFT',
      displayOrder: Number(d.displayOrder || 0),
      tagline: d.tagline || '',
      bestSeasonSummary: d.bestSeasonSummary || '',
      summary: d.summary || sections.hero.subtitle || '',
      hasLiveHtml: Boolean(d.hasLiveHtml),
      packages: Array.isArray(d.packages) ? d.packages : [],
      seo: {
        metaTitle: seoObj.metaTitle || pSeo.metaTitle || '',
        metaDescription: seoObj.metaDescription || pSeo.metaDescription || '',
        keywords: seoObj.keywords || pSeo.keywords || '',
        canonicalUrl: seoObj.canonicalUrl || pSeo.canonicalUrl || '',
        ogTitle: seoObj.ogTitle || pSeo.ogTitle || '',
        ogDescription: seoObj.ogDescription || pSeo.ogDescription || '',
        ogImage: seoObj.ogImage || pSeo.ogImage || sections.hero.bgImageUrl || ''
      },
      sections
    };
  }

  function meterInfo(len, min, max, hardMax) {
    if (!len) return { cls: 'is-muted', text: 'Empty', pct: 0 };
    const pct = Math.min(100, Math.round((len / hardMax) * 100));
    if (len < min) return { cls: 'is-warn', text: 'Too short', pct };
    if (len <= max) return { cls: 'is-ok', text: 'Optimal', pct };
    return { cls: 'is-over', text: 'Too long', pct };
  }

  function moveArrItem(arr, idx, dir) {
    const next = idx + dir;
    if (next < 0 || next >= arr.length) return;
    const tmp = arr[idx];
    arr[idx] = arr[next];
    arr[next] = tmp;
  }

  async function openDestinationEditor(id, ctx) {
    const { api, toast, esc, openModal, closeModal, onSaved, onOpenSections } = ctx;
    const isNew = !id;

    let draft;
    try {
      if (isNew) {
        draft = buildDefaultDestinationDraft();
      } else {
        const res = await api(`/destinations/${id}`);
        draft = hydrateDraftFromApi(res.data.destination);
      }
    } catch (err) {
      toast(err.message, 'error');
      return;
    }

    let activeStep = 'hero';
    let slugTouched = !isNew;
    let serpDevice = 'desktop';

    const STEPS = [
      { key: 'hero', num: '0', group: 'Header & Hero', label: 'Basics & Hero', title: 'Region Basics & Hero Banner', desc: 'Identity, status, regional summary, and full-width hero banner with background photo & dual CTAs.' },
      { key: 'filters', num: '1', group: 'Page Sections', label: 'Quick Filter Cards', title: 'Section 1: Quick Filter Category Cards', desc: 'The 7 quick-filter category cards beneath the hero ("Find the Right Trek").' },
      { key: 'treks', num: '2', group: null, label: 'Best Treks Grid', title: 'Section 2: Best Treks Package Grid (#best-treks)', desc: 'Photo cards for all region packages (also feeds Schema.org ItemList JSON-LD).' },
      { key: 'compare', num: '3', group: null, label: 'Compare & Map', title: 'Section 3: Compare Treks Table & Interactive Map', desc: 'Side-by-side comparison matrix and schematic/image trekking map with legend pills.' },
      { key: 'experience', num: '4', group: null, label: 'Experience Cards', title: 'Section 4: Choose Your Trek by Experience', desc: 'Visual travel-style cards (First-Timers, Lakes, High Passes, Short, Luxury, Peaks).' },
      { key: 'guide', num: '5', group: null, label: '3-Column Guide', title: 'Section 5: Why Trek, Best Time & Altitude Guide', desc: 'Three-column regional guide: key highlights, seasonal badges, and acclimatization protocol.' },
      { key: 'travel', num: '6', group: null, label: 'Travel Info Grid', title: 'Section 6: 4-Column Travel Information Grid', desc: 'Permits, accommodation & food, trailhead logistics, and peak climbing cards.' },
      { key: 'banner', num: '7', group: null, label: 'Feature CTA Banner', title: 'Section 7: Full-Width Feature CTA Banner', desc: 'Dark atmospheric banner with headline, inquiry CTA, and 4 trust/service pillars.' },
      { key: 'faq', num: '8', group: null, label: 'FAQs & Planner', title: 'Section 8: FAQ Accordions & Ready-to-Plan Box', desc: 'Interactive FAQ questions (also feeds FAQPage JSON-LD) and sticky specialist callout box.' },
      { key: 'other', num: '9', group: null, label: 'Other Regions & Modal', title: 'Section 9 & 10: Other Regions Banner & Inquiry Modal', desc: 'Bottom cross-region navigation pills and custom inquiry modal heading/subtitle.' },
      { key: 'seo', num: '10', group: 'Search & Schema', label: 'SEO & JSON-LD', title: 'SEO Meta, OpenGraph & Google SERP Studio', desc: 'Meta tags, social sharing cards, canonical URL, and structured data status.' }
    ];

    function stepCountBadge(key) {
      const s = draft.sections;
      if (key === 'filters') return (s.filterSection.cards || []).length;
      if (key === 'treks') return (s.treksSection.cards || []).length;
      if (key === 'compare') return (s.compareSection.rows || []).length;
      if (key === 'experience') return (s.experienceSection.cards || []).length;
      if (key === 'guide') return (s.guideSection.seasons || []).length;
      if (key === 'travel') return (s.travelInfoCards || []).length;
      if (key === 'banner') return (s.featureBanner.pillars || []).length;
      if (key === 'faq') return (s.faqSection.faqs || []).length;
      if (key === 'other') return (s.otherRegionsSection.links || []).length;
      return null;
    }

    function computeSeoChecks() {
      const seo = draft.seo;
      const mt = (seo.metaTitle || '').trim();
      const md = (seo.metaDescription || '').trim();
      const kw = (seo.keywords || '').split(',').map((k) => k.trim()).filter(Boolean);
      const checks = [
        { label: 'Meta title set (30–70 chars)', ok: mt.length >= 30 && mt.length <= 70 },
        { label: 'Meta description set (110–160 chars)', ok: md.length >= 110 && md.length <= 160 },
        { label: 'Focus keywords added (2+ phrases)', ok: kw.length >= 2 },
        { label: 'OpenGraph share image selected', ok: Boolean((seo.ogImage || '').trim()) },
        { label: 'At least 3 FAQs for FAQPage schema', ok: (draft.sections.faqSection.faqs || []).length >= 3 }
      ];
      return { mt, md, kw, checks, score: checks.filter((c) => c.ok).length };
    }

    function renderWorkspace() {
      const s = draft.sections;
      const curStep = STEPS.find((st) => st.key === activeStep) || STEPS[0];
      const curIdx = STEPS.findIndex((st) => st.key === activeStep);
      const livePath = draft.slug ? `/${draft.slug}/` : '/new-region-treks/';
      const sm = computeSeoChecks();
      const mtM = meterInfo(sm.mt.length, 30, 70, 80);
      const mdM = meterInfo(sm.md.length, 110, 160, 180);
      const serpTitle = sm.mt || `${draft.name || 'Region'} Treks — Nepal Unique Treks`;
      const serpDesc = sm.md || draft.summary || 'Explore curated trekking routes, maps, permits, and seasonal guides.';
      const serpUrl = (draft.seo.canonicalUrl || '').trim() || `https://www.nepaluniquetreks.com${livePath}`;

      const paneHtml = buildStepPaneHtml(activeStep, {
        draft,
        s,
        isNew,
        esc,
        sm,
        mtM,
        mdM,
        serpTitle,
        serpDesc,
        serpUrl,
        serpDevice
      });

      const bodyHtml = `
        <div class="pe-shell">
          <div class="pe-workspace">
            <aside class="pe-outline-rail" aria-label="Destination Page Sections">
              <div class="pe-outline-head">
                <span class="pe-outline-kicker">DESTINATION HUB BUILDER</span>
                ${draft.slug
                  ? `<a href="${esc(livePath)}" target="_blank" rel="noopener" class="pe-outline-url" title="Open live page">${esc(livePath)} &nearr;</a>`
                  : `<span class="pe-outline-url">/new-region-treks/</span>`}
              </div>
              <nav class="pe-outline-nav">
                ${STEPS.map((st) => {
                  const cnt = stepCountBadge(st.key);
                  return `
                    ${st.group ? `<div class="pe-outline-group">${esc(st.group)}</div>` : ''}
                    <button type="button" class="pe-outline-item ${st.key === activeStep ? 'active' : ''}" data-dest-step="${st.key}">
                      <span class="pe-outline-num">${esc(st.num)}</span>
                      <span class="pe-outline-label">${esc(st.label)}</span>
                      ${cnt !== null ? `<span class="pe-outline-count">${cnt}</span>` : ''}
                    </button>
                  `;
                }).join('')}
              </nav>
            </aside>

            <div class="pe-workspace-main">
              <div class="pe-section-banner">
                <div>
                  <div class="pe-section-step-tag">STEP ${curIdx + 1} OF ${STEPS.length}</div>
                  <h3 class="pe-section-banner-title">${esc(curStep.title)}</h3>
                  <p class="pe-section-banner-desc">${esc(curStep.desc)}</p>
                </div>
                <div class="pe-section-banner-nav">
                  ${!isNew && onOpenSections ? `<button type="button" id="de-raw-sections-btn" class="btn btn-outline btn-xs" title="Open raw DOM section inspector">DOM Sections &nearr;</button>` : ''}
                  <button type="button" id="de-prev-step" class="btn btn-outline btn-xs" ${curIdx === 0 ? 'disabled' : ''}>&larr; Prev</button>
                  <button type="button" id="de-next-step" class="btn btn-outline btn-xs" ${curIdx === STEPS.length - 1 ? 'disabled' : ''}>Next &rarr;</button>
                </div>
              </div>

              <div class="pe-scroll-body" id="de-scroll-body">
                ${paneHtml}
              </div>

              <div class="pe-footer">
                <span class="pe-footer-step">${esc(draft.name || 'New Destination')} &bull; ${esc(draft.status)} &bull; ${s.treksSection.cards.length} treks &bull; ${s.faqSection.faqs.length} FAQs</span>
                <div class="actions-row">
                  <button type="button" id="de-cancel-btn" class="btn btn-outline btn-sm">Cancel</button>
                  ${!isNew ? `<button type="button" id="de-save-publish-btn" class="btn btn-teal btn-sm">Save &amp; Render HTML</button>` : ''}
                  <button type="button" id="de-save-btn" class="btn btn-primary btn-sm">${isNew ? 'Create Destination' : 'Save All Changes'}</button>
                </div>
              </div>
            </div>
          </div>
        </div>
      `;

      openModal(isNew ? 'Create Destination Hub' : `Edit Destination Hub: ${draft.name}`, bodyHtml, '1280px');
      bindStepEvents();
    }

    function buildPayload(forcePublish = false) {
      const s = draft.sections;
      const cleanFaqs = (s.faqSection.faqs || [])
        .map((f) => ({ question: String(f.question || '').trim(), answer: String(f.answer || '').trim() }))
        .filter((f) => f.question || f.answer);

      const cleanPermitInfo = {
        ...s,
        _schemaVersion: 2,
        seo: { ...draft.seo },
        faqSection: {
          ...s.faqSection,
          faqs: cleanFaqs
        }
      };

      const status = forcePublish ? 'PUBLISHED' : draft.status;
      return {
        name: draft.name.trim(),
        slug: draft.slug.trim(),
        regionKey: draft.regionKey.trim() || draft.slug.trim(),
        status,
        displayOrder: Number(draft.displayOrder) || 0,
        tagline: draft.tagline.trim() || null,
        bestSeasonSummary: draft.bestSeasonSummary.trim() || null,
        summary: draft.summary.trim() || null,
        faqJson: cleanFaqs,
        permitInfoJson: cleanPermitInfo,
        seo: {
          metaTitle: draft.seo.metaTitle.trim() || `${draft.name.trim()} — Nepal Unique Treks`,
          metaDescription: draft.seo.metaDescription.trim() || null,
          keywords: draft.seo.keywords.trim() || null,
          canonicalUrl: draft.seo.canonicalUrl.trim() || null,
          ogTitle: draft.seo.ogTitle.trim() || null,
          ogDescription: draft.seo.ogDescription.trim() || null,
          ogImage: draft.seo.ogImage.trim() || null
        }
      };
    }

    async function handleSave(andPublish = false) {
      if (!draft.name.trim()) {
        toast('Region Name is required.', 'error');
        activeStep = 'hero';
        renderWorkspace();
        return;
      }
      if (!draft.slug.trim() || !/^[a-z0-9-]+$/.test(draft.slug.trim())) {
        toast('Valid URL slug (lowercase letters, numbers, hyphens) is required.', 'error');
        activeStep = 'hero';
        renderWorkspace();
        return;
      }

      const saveBtn = document.getElementById('de-save-btn');
      const pubBtn = document.getElementById('de-save-publish-btn');
      if (saveBtn) saveBtn.disabled = true;
      if (pubBtn) pubBtn.disabled = true;

      try {
        const payload = buildPayload(andPublish);
        let savedId = draft.id;
        let out;
        if (isNew) {
          out = await api('/destinations', { method: 'POST', body: JSON.stringify(payload) });
          savedId = out.data && out.data.destination && out.data.destination.id;
        } else {
          out = await api(`/destinations/${draft.id}`, { method: 'PATCH', body: JSON.stringify(payload) });
        }

        if (andPublish && savedId) {
          await api(`/publish/destination/${savedId}`, { method: 'POST' });
          toast('Destination saved & static HTML rendered!');
        } else if (out && out.data && out.data.staticSynced) {
          toast('Destination updated & synced to live HTML.');
        } else {
          toast('Destination saved.');
        }

        closeModal();
        if (onSaved) onSaved();
      } catch (err) {
        toast(err.message, 'error');
        if (saveBtn) saveBtn.disabled = false;
        if (pubBtn) pubBtn.disabled = false;
      }
    }

    function bindStepEvents() {
      const modalBody = document.getElementById('modal-body');
      if (!modalBody) return;
      const s = draft.sections;

      modalBody.querySelectorAll('[data-dest-step]').forEach((btn) => {
        btn.addEventListener('click', () => {
          activeStep = btn.dataset.destStep;
          renderWorkspace();
        });
      });

      const prevBtn = modalBody.querySelector('#de-prev-step');
      const nextBtn = modalBody.querySelector('#de-next-step');
      if (prevBtn) {
        prevBtn.addEventListener('click', () => {
          const i = STEPS.findIndex((st) => st.key === activeStep);
          if (i > 0) {
            activeStep = STEPS[i - 1].key;
            renderWorkspace();
          }
        });
      }
      if (nextBtn) {
        nextBtn.addEventListener('click', () => {
          const i = STEPS.findIndex((st) => st.key === activeStep);
          if (i < STEPS.length - 1) {
            activeStep = STEPS[i + 1].key;
            renderWorkspace();
          }
        });
      }

      const rawSecBtn = modalBody.querySelector('#de-raw-sections-btn');
      if (rawSecBtn && onOpenSections) {
        rawSecBtn.addEventListener('click', () => onOpenSections(draft));
      }

      const cancelBtn = modalBody.querySelector('#de-cancel-btn');
      if (cancelBtn) cancelBtn.addEventListener('click', closeModal);

      const saveBtn = modalBody.querySelector('#de-save-btn');
      if (saveBtn) saveBtn.addEventListener('click', () => handleSave(false));

      const pubBtn = modalBody.querySelector('#de-save-publish-btn');
      if (pubBtn) pubBtn.addEventListener('click', () => handleSave(true));

      // Step-specific bindings
      if (activeStep === 'hero') {
        const nameEl = modalBody.querySelector('#de-name');
        const slugEl = modalBody.querySelector('#de-slug');
        const regKeyEl = modalBody.querySelector('#de-region-key');
        const statusEl = modalBody.querySelector('#de-status');
        const orderEl = modalBody.querySelector('#de-order');
        const tagEl = modalBody.querySelector('#de-tagline');
        const seasonEl = modalBody.querySelector('#de-season');
        const sumEl = modalBody.querySelector('#de-summary');
        const hTitleEl = modalBody.querySelector('#de-hero-title');
        const hSubEl = modalBody.querySelector('#de-hero-sub');
        const hImgEl = modalBody.querySelector('#de-hero-img');
        const hCta1T = modalBody.querySelector('#de-hero-cta1-t');
        const hCta1H = modalBody.querySelector('#de-hero-cta1-h');
        const hCta2T = modalBody.querySelector('#de-hero-cta2-t');
        const prevBox = modalBody.querySelector('#de-hero-preview');

        const syncHeroPreview = () => {
          if (!prevBox) return;
          const imgUrl = resolveImgUrl(s.hero.bgImageUrl);
          prevBox.style.background = `linear-gradient(rgba(16, 39, 31, 0.72), rgba(16, 39, 31, 0.86)), url('${imgUrl}') center/cover no-repeat`;
          const pt = prevBox.querySelector('[data-prev-title]');
          const ps = prevBox.querySelector('[data-prev-sub]');
          const pc1 = prevBox.querySelector('[data-prev-cta1]');
          const pc2 = prevBox.querySelector('[data-prev-cta2]');
          if (pt) pt.textContent = s.hero.title || draft.name || 'Region Treks';
          if (ps) ps.textContent = s.hero.subtitle || draft.summary || 'Hero overview copy...';
          if (pc1) pc1.textContent = s.hero.primaryCtaText || 'Explore Treks ↓';
          if (pc2) pc2.textContent = s.hero.secondaryCtaText || 'Plan Your Trek';
        };

        nameEl.addEventListener('input', () => {
          draft.name = nameEl.value;
          if (!slugTouched && isNew) {
            const base = slugify(draft.name);
            draft.slug = base ? `${base}-treks` : '';
            draft.regionKey = base.replace(/-region.*$/, '') || base;
            slugEl.value = draft.slug;
            regKeyEl.value = draft.regionKey;
          }
          if (!s.hero.title) syncHeroPreview();
        });
        slugEl.addEventListener('input', () => { slugTouched = true; draft.slug = slugEl.value.trim(); });
        regKeyEl.addEventListener('input', () => { draft.regionKey = regKeyEl.value.trim(); });
        statusEl.addEventListener('change', () => { draft.status = statusEl.value; });
        orderEl.addEventListener('input', () => { draft.displayOrder = parseInt(orderEl.value || '0', 10) || 0; });
        tagEl.addEventListener('input', () => { draft.tagline = tagEl.value; });
        seasonEl.addEventListener('input', () => { draft.bestSeasonSummary = seasonEl.value; });
        sumEl.addEventListener('input', () => {
          draft.summary = sumEl.value;
          syncHeroPreview();
        });
        hTitleEl.addEventListener('input', () => { s.hero.title = hTitleEl.value; syncHeroPreview(); });
        hSubEl.addEventListener('input', () => { s.hero.subtitle = hSubEl.value; syncHeroPreview(); });
        hImgEl.addEventListener('input', () => { s.hero.bgImageUrl = hImgEl.value; syncHeroPreview(); });
        hCta1T.addEventListener('input', () => { s.hero.primaryCtaText = hCta1T.value; syncHeroPreview(); });
        hCta1H.addEventListener('input', () => { s.hero.primaryCtaHref = hCta1H.value; });
        hCta2T.addEventListener('input', () => { s.hero.secondaryCtaText = hCta2T.value; syncHeroPreview(); });

        const pickHeroBtn = modalBody.querySelector('#de-hero-pick');
        if (pickHeroBtn) {
          pickHeroBtn.addEventListener('click', () => {
            pickMedia(ctx, (url) => {
              s.hero.bgImageUrl = url;
              hImgEl.value = url;
              syncHeroPreview();
            });
          });
        }
      }

      if (activeStep === 'filters') {
        const headEl = modalBody.querySelector('#de-flt-head');
        const introEl = modalBody.querySelector('#de-flt-intro');
        headEl.addEventListener('input', () => { s.filterSection.heading = headEl.value; });
        introEl.addEventListener('input', () => { s.filterSection.intro = introEl.value; });

        modalBody.querySelector('#de-flt-add').addEventListener('click', () => {
          s.filterSection.cards.push({
            title: 'New Category',
            desc: 'Short description for this trek category',
            href: '#best-treks',
            iconSvg: FILTER_ICON_PRESETS.mountain
          });
          renderWorkspace();
        });

        modalBody.querySelectorAll('[data-flt-row]').forEach((row) => {
          const i = Number(row.dataset.fltRow);
          const card = s.filterSection.cards[i];
          if (!card) return;
          row.querySelector('.flt-title').addEventListener('input', (e) => { card.title = e.target.value; });
          row.querySelector('.flt-desc').addEventListener('input', (e) => { card.desc = e.target.value; });
          row.querySelector('.flt-href').addEventListener('input', (e) => { card.href = e.target.value; });
          row.querySelector('.flt-preset').addEventListener('change', (e) => {
            const key = e.target.value;
            if (key && FILTER_ICON_PRESETS[key]) {
              card.iconSvg = FILTER_ICON_PRESETS[key];
              const prev = row.querySelector('.de-svg-preview');
              if (prev) prev.innerHTML = card.iconSvg;
            }
          });
          row.querySelector('[data-move-up]').addEventListener('click', () => { moveArrItem(s.filterSection.cards, i, -1); renderWorkspace(); });
          row.querySelector('[data-move-dn]').addEventListener('click', () => { moveArrItem(s.filterSection.cards, i, 1); renderWorkspace(); });
          row.querySelector('[data-del]').addEventListener('click', () => { s.filterSection.cards.splice(i, 1); renderWorkspace(); });
        });
      }

      if (activeStep === 'treks') {
        const headEl = modalBody.querySelector('#de-trk-head');
        const subEl = modalBody.querySelector('#de-trk-sub');
        headEl.addEventListener('input', () => { s.treksSection.heading = headEl.value; });
        subEl.addEventListener('input', () => { s.treksSection.subtitle = subEl.value; });

        modalBody.querySelector('#de-trk-add').addEventListener('click', () => {
          s.treksSection.cards.unshift({
            title: 'New Trek Package',
            duration: '12 Days',
            rating: '5.0',
            reviewCount: '',
            priceLabel: 'Starting from',
            price: 'USD 1,295',
            isQuote: false,
            ctaText: 'VIEW TRIP',
            imageUrl: 'images/hero-himalayas.jpg',
            imageAlt: 'New Trek Package — Nepal Unique Treks',
            href: '../trek/'
          });
          renderWorkspace();
        });

        const importBtn = modalBody.querySelector('#de-trk-import');
        if (importBtn) {
          importBtn.addEventListener('click', () => {
            const existingHrefs = new Set((s.treksSection.cards || []).map((c) => String(c.href || '').replace(/\/+$/, '')));
            let added = 0;
            (draft.packages || []).filter((p) => p.status === 'PUBLISHED').forEach((p) => {
              const folder = p.type === 'TOUR' ? 'tour' : 'trek';
              const href = `../${folder}/${p.slug}/`;
              if (existingHrefs.has(href.replace(/\/+$/, ''))) return;
              const heroMedia = p.galleries && p.galleries[0] && p.galleries[0].media;
              const imgUrl = (heroMedia && (heroMedia.legacyLocalPath || heroMedia.secureUrl)) || 'images/hero-himalayas.jpg';
              const priceNum = Number(p.startingPriceUsd || 0);
              const isQuote = !priceNum;
              s.treksSection.cards.push({
                title: p.title,
                duration: `${p.durationDays} ${p.durationDays === 1 ? 'Day' : 'Days'}`,
                rating: '5.0',
                reviewCount: '',
                priceLabel: isQuote ? 'Custom quote' : 'Starting from',
                price: isQuote ? 'Price on Request' : `USD ${priceNum.toLocaleString()}`,
                isQuote,
                ctaText: 'VIEW TRIP',
                imageUrl: String(imgUrl).replace(/^\/+/, ''),
                imageAlt: (heroMedia && heroMedia.altText) || `${p.title} — Nepal Unique Treks`,
                href
              });
              added++;
            });
            if (added > 0) {
              toast(`Imported ${added} published package(s) from this region.`);
              renderWorkspace();
            } else {
              toast('All published region packages are already in the grid.');
            }
          });
        }

        modalBody.querySelectorAll('[data-trk-row]').forEach((row) => {
          const i = Number(row.dataset.trkRow);
          const card = s.treksSection.cards[i];
          if (!card) return;
          row.querySelector('.trk-title').addEventListener('input', (e) => { card.title = e.target.value; });
          row.querySelector('.trk-href').addEventListener('input', (e) => { card.href = e.target.value; });
          row.querySelector('.trk-dur').addEventListener('input', (e) => { card.duration = e.target.value; });
          row.querySelector('.trk-rating').addEventListener('input', (e) => { card.rating = e.target.value; });
          row.querySelector('.trk-revs').addEventListener('input', (e) => { card.reviewCount = e.target.value; });
          row.querySelector('.trk-plabel').addEventListener('input', (e) => { card.priceLabel = e.target.value; });
          row.querySelector('.trk-price').addEventListener('input', (e) => {
            card.price = e.target.value;
            card.isQuote = /price on request/i.test(card.price);
          });
          row.querySelector('.trk-cta').addEventListener('input', (e) => { card.ctaText = e.target.value; });
          row.querySelector('.trk-img').addEventListener('input', (e) => {
            card.imageUrl = e.target.value;
            const im = row.querySelector('.de-card-thumb');
            if (im) im.src = resolveImgUrl(card.imageUrl);
          });
          row.querySelector('.trk-alt').addEventListener('input', (e) => { card.imageAlt = e.target.value; });
          row.querySelector('.trk-pick').addEventListener('click', () => {
            pickMedia(ctx, (url) => {
              card.imageUrl = url;
              row.querySelector('.trk-img').value = url;
              const im = row.querySelector('.de-card-thumb');
              if (im) im.src = resolveImgUrl(url);
            });
          });
          row.querySelector('[data-move-up]').addEventListener('click', () => { moveArrItem(s.treksSection.cards, i, -1); renderWorkspace(); });
          row.querySelector('[data-move-dn]').addEventListener('click', () => { moveArrItem(s.treksSection.cards, i, 1); renderWorkspace(); });
          row.querySelector('[data-del]').addEventListener('click', () => { s.treksSection.cards.splice(i, 1); renderWorkspace(); });
        });
      }

      if (activeStep === 'compare') {
        modalBody.querySelector('#de-cmp-head').addEventListener('input', (e) => { s.compareSection.heading = e.target.value; });
        modalBody.querySelector('#de-cmp-sub').addEventListener('input', (e) => { s.compareSection.subtitle = e.target.value; });
        modalBody.querySelector('#de-cmp-ctat').addEventListener('input', (e) => { s.compareSection.ctaText = e.target.value; });
        modalBody.querySelector('#de-cmp-ctah').addEventListener('input', (e) => { s.compareSection.ctaHref = e.target.value; });

        modalBody.querySelector('#de-cmp-add').addEventListener('click', () => {
          s.compareSection.rows.push({ trek: 'New Trek', experience: 'Classic', terrain: 'Moderate', highlights: 'Key alpine viewpoints' });
          renderWorkspace();
        });

        modalBody.querySelectorAll('[data-cmp-row]').forEach((row) => {
          const i = Number(row.dataset.cmpRow);
          const item = s.compareSection.rows[i];
          if (!item) return;
          row.querySelector('.cmp-trek').addEventListener('input', (e) => { item.trek = e.target.value; });
          row.querySelector('.cmp-exp').addEventListener('input', (e) => { item.experience = e.target.value; });
          row.querySelector('.cmp-ter').addEventListener('input', (e) => { item.terrain = e.target.value; });
          row.querySelector('.cmp-hi').addEventListener('input', (e) => { item.highlights = e.target.value; });
          row.querySelector('[data-move-up]').addEventListener('click', () => { moveArrItem(s.compareSection.rows, i, -1); renderWorkspace(); });
          row.querySelector('[data-move-dn]').addEventListener('click', () => { moveArrItem(s.compareSection.rows, i, 1); renderWorkspace(); });
          row.querySelector('[data-del]').addEventListener('click', () => { s.compareSection.rows.splice(i, 1); renderWorkspace(); });
        });

        modalBody.querySelector('#de-map-head').addEventListener('input', (e) => { s.mapSection.heading = e.target.value; });
        modalBody.querySelector('#de-map-sub').addEventListener('input', (e) => { s.mapSection.subtitle = e.target.value; });
        modalBody.querySelector('#de-map-ctat').addEventListener('input', (e) => { s.mapSection.ctaText = e.target.value; });
        modalBody.querySelector('#de-map-ctah').addEventListener('input', (e) => { s.mapSection.ctaHref = e.target.value; });
        modalBody.querySelector('#de-map-img').addEventListener('input', (e) => { s.mapSection.imageUrl = e.target.value; });
        modalBody.querySelector('#de-map-pick').addEventListener('click', () => {
          pickMedia(ctx, (url) => {
            s.mapSection.imageUrl = url;
            renderWorkspace();
          });
        });
        modalBody.querySelector('#de-map-clear-img').addEventListener('click', () => {
          s.mapSection.imageUrl = '';
          renderWorkspace();
        });
        modalBody.querySelector('#de-leg-add').addEventListener('click', () => {
          s.mapSection.legend.push({ label: '● New Route', bg: '#EAF3F5', color: '#08789F' });
          renderWorkspace();
        });
        modalBody.querySelectorAll('[data-leg-row]').forEach((row) => {
          const i = Number(row.dataset.legRow);
          const leg = s.mapSection.legend[i];
          if (!leg) return;
          row.querySelector('.leg-lbl').addEventListener('input', (e) => { leg.label = e.target.value; });
          row.querySelector('.leg-bg').addEventListener('input', (e) => { leg.bg = e.target.value; });
          row.querySelector('.leg-col').addEventListener('input', (e) => { leg.color = e.target.value; });
          row.querySelector('[data-del]').addEventListener('click', () => { s.mapSection.legend.splice(i, 1); renderWorkspace(); });
        });
      }

      if (activeStep === 'experience') {
        modalBody.querySelector('#de-exp-head').addEventListener('input', (e) => { s.experienceSection.heading = e.target.value; });
        modalBody.querySelector('#de-exp-sub').addEventListener('input', (e) => { s.experienceSection.subtitle = e.target.value; });
        modalBody.querySelector('#de-exp-add').addEventListener('click', () => {
          s.experienceSection.cards.push({
            title: 'New Travel Style',
            desc: 'Describe who this trek style is tailored for.',
            imageUrl: 'images/hero-himalayas.jpg',
            imageAlt: 'New Travel Style',
            ctaText: 'View Treks →',
            href: '#best-treks'
          });
          renderWorkspace();
        });
        modalBody.querySelectorAll('[data-exp-row]').forEach((row) => {
          const i = Number(row.dataset.expRow);
          const card = s.experienceSection.cards[i];
          if (!card) return;
          row.querySelector('.exp-title').addEventListener('input', (e) => { card.title = e.target.value; });
          row.querySelector('.exp-desc').addEventListener('input', (e) => { card.desc = e.target.value; });
          row.querySelector('.exp-cta').addEventListener('input', (e) => { card.ctaText = e.target.value; });
          row.querySelector('.exp-href').addEventListener('input', (e) => { card.href = e.target.value; });
          row.querySelector('.exp-img').addEventListener('input', (e) => {
            card.imageUrl = e.target.value;
            const im = row.querySelector('.de-card-thumb');
            if (im) im.src = resolveImgUrl(card.imageUrl);
          });
          row.querySelector('.exp-alt').addEventListener('input', (e) => { card.imageAlt = e.target.value; });
          row.querySelector('.exp-pick').addEventListener('click', () => {
            pickMedia(ctx, (url) => {
              card.imageUrl = url;
              row.querySelector('.exp-img').value = url;
              const im = row.querySelector('.de-card-thumb');
              if (im) im.src = resolveImgUrl(url);
            });
          });
          row.querySelector('[data-move-up]').addEventListener('click', () => { moveArrItem(s.experienceSection.cards, i, -1); renderWorkspace(); });
          row.querySelector('[data-move-dn]').addEventListener('click', () => { moveArrItem(s.experienceSection.cards, i, 1); renderWorkspace(); });
          row.querySelector('[data-del]').addEventListener('click', () => { s.experienceSection.cards.splice(i, 1); renderWorkspace(); });
        });
      }

      if (activeStep === 'guide') {
        const toLines = (val) => String(val || '').split(/\r?\n/).map((x) => x.trim()).filter(Boolean);
        modalBody.querySelector('#de-g-why-t').addEventListener('input', (e) => { s.guideSection.whyTitle = e.target.value; });
        modalBody.querySelector('#de-g-why-items').addEventListener('input', (e) => { s.guideSection.whyItems = toLines(e.target.value); });

        modalBody.querySelector('#de-g-sea-t').addEventListener('input', (e) => { s.guideSection.seasonTitle = e.target.value; });
        modalBody.querySelector('#de-g-sea-ctat').addEventListener('input', (e) => { s.guideSection.seasonCtaText = e.target.value; });
        modalBody.querySelector('#de-g-sea-ctah').addEventListener('input', (e) => { s.guideSection.seasonCtaHref = e.target.value; });
        modalBody.querySelector('#de-g-sea-add').addEventListener('click', () => {
          s.guideSection.seasons.push({ season: 'New Season', desc: 'Weather notes', badgeText: 'Good', badgeType: 'good' });
          renderWorkspace();
        });
        modalBody.querySelectorAll('[data-sea-row]').forEach((row) => {
          const i = Number(row.dataset.seaRow);
          const sc = s.guideSection.seasons[i];
          if (!sc) return;
          row.querySelector('.sea-name').addEventListener('input', (e) => { sc.season = e.target.value; });
          row.querySelector('.sea-desc').addEventListener('input', (e) => { sc.desc = e.target.value; });
          row.querySelector('.sea-badge').addEventListener('input', (e) => { sc.badgeText = e.target.value; });
          row.querySelector('.sea-type').addEventListener('change', (e) => { sc.badgeType = e.target.value; });
          row.querySelector('[data-del]').addEventListener('click', () => { s.guideSection.seasons.splice(i, 1); renderWorkspace(); });
        });

        modalBody.querySelector('#de-g-alt-t').addEventListener('input', (e) => { s.guideSection.altitudeTitle = e.target.value; });
        modalBody.querySelector('#de-g-alt-items').addEventListener('input', (e) => { s.guideSection.altitudeItems = toLines(e.target.value); });
        modalBody.querySelector('#de-g-alt-ctat').addEventListener('input', (e) => { s.guideSection.altitudeCtaText = e.target.value; });
        modalBody.querySelector('#de-g-alt-ctah').addEventListener('input', (e) => { s.guideSection.altitudeCtaHref = e.target.value; });
      }

      if (activeStep === 'travel') {
        const toLines = (val) => String(val || '').split(/\r?\n/).map((x) => x.trim()).filter(Boolean);
        modalBody.querySelector('#de-trv-add').addEventListener('click', () => {
          s.travelInfoCards.push({
            title: 'New Travel Info Card',
            bullets: ['Detail item 1', 'Detail item 2'],
            ctaText: 'Learn More →',
            href: '../nepal-travel-guide/'
          });
          renderWorkspace();
        });
        modalBody.querySelectorAll('[data-trv-row]').forEach((row) => {
          const i = Number(row.dataset.trvRow);
          const c = s.travelInfoCards[i];
          if (!c) return;
          row.querySelector('.trv-title').addEventListener('input', (e) => { c.title = e.target.value; });
          row.querySelector('.trv-bullets').addEventListener('input', (e) => { c.bullets = toLines(e.target.value); });
          row.querySelector('.trv-ctat').addEventListener('input', (e) => { c.ctaText = e.target.value; });
          row.querySelector('.trv-href').addEventListener('input', (e) => { c.href = e.target.value; });
          row.querySelector('[data-move-up]').addEventListener('click', () => { moveArrItem(s.travelInfoCards, i, -1); renderWorkspace(); });
          row.querySelector('[data-move-dn]').addEventListener('click', () => { moveArrItem(s.travelInfoCards, i, 1); renderWorkspace(); });
          row.querySelector('[data-del]').addEventListener('click', () => { s.travelInfoCards.splice(i, 1); renderWorkspace(); });
        });
      }

      if (activeStep === 'banner') {
        modalBody.querySelector('#de-ban-eye').addEventListener('input', (e) => { s.featureBanner.eyebrow = e.target.value; });
        modalBody.querySelector('#de-ban-head').addEventListener('input', (e) => { s.featureBanner.heading = e.target.value; });
        modalBody.querySelector('#de-ban-body').addEventListener('input', (e) => { s.featureBanner.body = e.target.value; });
        modalBody.querySelector('#de-ban-cta').addEventListener('input', (e) => { s.featureBanner.ctaText = e.target.value; });
        modalBody.querySelector('#de-ban-img').addEventListener('input', (e) => {
          s.featureBanner.bgImageUrl = e.target.value;
          const im = modalBody.querySelector('#de-ban-thumb');
          if (im) im.src = resolveImgUrl(s.featureBanner.bgImageUrl);
        });
        modalBody.querySelector('#de-ban-pick').addEventListener('click', () => {
          pickMedia(ctx, (url) => {
            s.featureBanner.bgImageUrl = url;
            modalBody.querySelector('#de-ban-img').value = url;
            const im = modalBody.querySelector('#de-ban-thumb');
            if (im) im.src = resolveImgUrl(url);
          });
        });
        modalBody.querySelector('#de-pil-add').addEventListener('click', () => {
          s.featureBanner.pillars.push({ title: 'New Pillar', desc: 'Short trust highlight' });
          renderWorkspace();
        });
        modalBody.querySelectorAll('[data-pil-row]').forEach((row) => {
          const i = Number(row.dataset.pilRow);
          const p = s.featureBanner.pillars[i];
          if (!p) return;
          row.querySelector('.pil-title').addEventListener('input', (e) => { p.title = e.target.value; });
          row.querySelector('.pil-desc').addEventListener('input', (e) => { p.desc = e.target.value; });
          row.querySelector('[data-del]').addEventListener('click', () => { s.featureBanner.pillars.splice(i, 1); renderWorkspace(); });
        });
      }

      if (activeStep === 'faq') {
        modalBody.querySelector('#de-faq-head').addEventListener('input', (e) => { s.faqSection.heading = e.target.value; });
        modalBody.querySelector('#de-faq-sub').addEventListener('input', (e) => { s.faqSection.subtitle = e.target.value; });
        modalBody.querySelector('#de-pln-head').addEventListener('input', (e) => { s.faqSection.plannerHeading = e.target.value; });
        modalBody.querySelector('#de-pln-body').addEventListener('input', (e) => { s.faqSection.plannerBody = e.target.value; });
        modalBody.querySelector('#de-pln-cta').addEventListener('input', (e) => { s.faqSection.plannerCtaText = e.target.value; });

        modalBody.querySelector('#de-faq-add').addEventListener('click', () => {
          s.faqSection.faqs.push({ question: '', answer: '' });
          renderWorkspace();
        });
        modalBody.querySelectorAll('[data-faq-row]').forEach((row) => {
          const i = Number(row.dataset.faqRow);
          const f = s.faqSection.faqs[i];
          if (!f) return;
          row.querySelector('.faq-q').addEventListener('input', (e) => { f.question = e.target.value; });
          row.querySelector('.faq-a').addEventListener('input', (e) => { f.answer = e.target.value; });
          row.querySelector('[data-move-up]').addEventListener('click', () => { moveArrItem(s.faqSection.faqs, i, -1); renderWorkspace(); });
          row.querySelector('[data-move-dn]').addEventListener('click', () => { moveArrItem(s.faqSection.faqs, i, 1); renderWorkspace(); });
          row.querySelector('[data-del]').addEventListener('click', () => { s.faqSection.faqs.splice(i, 1); renderWorkspace(); });
        });
      }

      if (activeStep === 'other') {
        modalBody.querySelector('#de-oth-head').addEventListener('input', (e) => { s.otherRegionsSection.heading = e.target.value; });
        modalBody.querySelector('#de-mod-title').addEventListener('input', (e) => { s.inquiryModal.title = e.target.value; });
        modalBody.querySelector('#de-mod-sub').addEventListener('input', (e) => { s.inquiryModal.subtitle = e.target.value; });
        modalBody.querySelector('#de-oth-add').addEventListener('click', () => {
          s.otherRegionsSection.links.push({ name: 'New Region', href: '../nepal-trekking-packages/' });
          renderWorkspace();
        });
        modalBody.querySelectorAll('[data-oth-row]').forEach((row) => {
          const i = Number(row.dataset.othRow);
          const lnk = s.otherRegionsSection.links[i];
          if (!lnk) return;
          row.querySelector('.oth-name').addEventListener('input', (e) => { lnk.name = e.target.value; });
          row.querySelector('.oth-href').addEventListener('input', (e) => { lnk.href = e.target.value; });
          row.querySelector('[data-move-up]').addEventListener('click', () => { moveArrItem(s.otherRegionsSection.links, i, -1); renderWorkspace(); });
          row.querySelector('[data-move-dn]').addEventListener('click', () => { moveArrItem(s.otherRegionsSection.links, i, 1); renderWorkspace(); });
          row.querySelector('[data-del]').addEventListener('click', () => { s.otherRegionsSection.links.splice(i, 1); renderWorkspace(); });
        });
      }

      if (activeStep === 'seo') {
        const refreshSeoUi = () => {
          const sm2 = computeSeoChecks();
          const mt2 = meterInfo(sm2.mt.length, 30, 70, 80);
          const md2 = meterInfo(sm2.md.length, 110, 160, 180);
          const mtLen = modalBody.querySelector('#de-mt-len');
          const mtState = modalBody.querySelector('#de-mt-state');
          const mtPill = modalBody.querySelector('#de-mt-pill');
          const mtBar = modalBody.querySelector('#de-mt-bar');
          if (mtLen) mtLen.textContent = String(sm2.mt.length);
          if (mtState) mtState.textContent = mt2.text;
          if (mtPill) mtPill.className = `pe-count-pill ${mt2.cls}`;
          if (mtBar) { mtBar.className = `pe-meter-fill ${mt2.cls}`; mtBar.style.width = `${mt2.pct}%`; }

          const mdLen = modalBody.querySelector('#de-md-len');
          const mdState = modalBody.querySelector('#de-md-state');
          const mdPill = modalBody.querySelector('#de-md-pill');
          const mdBar = modalBody.querySelector('#de-md-bar');
          if (mdLen) mdLen.textContent = String(sm2.md.length);
          if (mdState) mdState.textContent = md2.text;
          if (mdPill) mdPill.className = `pe-count-pill ${md2.cls}`;
          if (mdBar) { mdBar.className = `pe-meter-fill ${md2.cls}`; mdBar.style.width = `${md2.pct}%`; }

          const serpT = modalBody.querySelector('#de-serp-title');
          const serpD = modalBody.querySelector('#de-serp-desc');
          const serpU = modalBody.querySelector('#de-serp-url');
          if (serpT) serpT.textContent = sm2.mt || `${draft.name || 'Region'} Treks — Nepal Unique Treks`;
          if (serpD) serpD.textContent = sm2.md || draft.summary || 'Explore curated trekking routes...';
          if (serpU) serpU.textContent = (draft.seo.canonicalUrl || '').trim() || `https://www.nepaluniquetreks.com/${draft.slug || 'region'}/`;

          const badge = modalBody.querySelector('#de-seo-head-badge');
          if (badge) badge.textContent = `${sm2.score}/5 Ready`;
          const kwChips = modalBody.querySelector('#de-kw-chips');
          if (kwChips) {
            kwChips.innerHTML = sm2.kw.length
              ? sm2.kw.map((k) => `<span class="pe-kw-chip">${esc(k)}</span>`).join('')
              : '<span class="cell-sub">Add 2–6 target search phrases separated by commas.</span>';
          }
          const chkList = modalBody.querySelector('#de-seo-checklist');
          if (chkList) {
            chkList.innerHTML = sm2.checks.map((c) => `
              <li class="${c.ok ? 'is-ok' : 'is-pending'}">
                <span class="pe-seo-chk-ico">${c.ok ? '&#10003;' : '&bull;'}</span>
                <span>${esc(c.label)}</span>
              </li>
            `).join('');
          }
        };

        modalBody.querySelector('#de-seo-title').addEventListener('input', (e) => { draft.seo.metaTitle = e.target.value; refreshSeoUi(); });
        modalBody.querySelector('#de-seo-desc').addEventListener('input', (e) => { draft.seo.metaDescription = e.target.value; refreshSeoUi(); });
        modalBody.querySelector('#de-seo-canon').addEventListener('input', (e) => { draft.seo.canonicalUrl = e.target.value; refreshSeoUi(); });
        modalBody.querySelector('#de-seo-kw').addEventListener('input', (e) => { draft.seo.keywords = e.target.value; refreshSeoUi(); });
        modalBody.querySelector('#de-og-title').addEventListener('input', (e) => { draft.seo.ogTitle = e.target.value; });
        modalBody.querySelector('#de-og-desc').addEventListener('input', (e) => { draft.seo.ogDescription = e.target.value; });
        modalBody.querySelector('#de-og-img').addEventListener('input', (e) => { draft.seo.ogImage = e.target.value; refreshSeoUi(); });
        modalBody.querySelector('#de-og-pick').addEventListener('click', () => {
          pickMedia(ctx, (url) => {
            draft.seo.ogImage = url;
            modalBody.querySelector('#de-og-img').value = url;
            refreshSeoUi();
          });
        });
        modalBody.querySelectorAll('[data-serp-dev]').forEach((b) => {
          b.addEventListener('click', () => {
            serpDevice = b.dataset.serpDev;
            const card = modalBody.querySelector('#de-serp-card');
            if (card) card.classList.toggle('is-mobile', serpDevice === 'mobile');
            modalBody.querySelectorAll('[data-serp-dev]').forEach((x) => x.classList.toggle('active', x.dataset.serpDev === serpDevice));
          });
        });
        modalBody.querySelector('#de-seo-autofill').addEventListener('click', () => {
          draft.seo.metaTitle = `${draft.name} Treks 2026: Routes, Maps, Packages & Complete Guide — Nepal Unique Treks`;
          draft.seo.metaDescription = (draft.summary || `Explore ${draft.name} trekking routes, maps, permits, best seasons, and expert Sherpa-guided itineraries.`).slice(0, 158);
          draft.seo.ogTitle = draft.seo.metaTitle;
          draft.seo.ogDescription = draft.seo.metaDescription;
          if (!draft.seo.ogImage) draft.seo.ogImage = s.hero.bgImageUrl || '';
          renderWorkspace();
        });
      }
    }

    renderWorkspace();
  }

  function buildStepPaneHtml(stepKey, ctx) {
    const { draft, s, isNew, esc, sm, mtM, mdM, serpTitle, serpDesc, serpUrl, serpDevice } = ctx;

    if (stepKey === 'hero') {
      const bgUrl = resolveImgUrl(s.hero.bgImageUrl);
      return `
        <div class="pe-basic-grid">
          <div class="pe-basic-left">
            <div class="pe-card">
              <div class="pe-card-head">
                <div class="pe-card-title-row">
                  <h4 class="pe-card-title">Region Identity &amp; Publishing</h4>
                </div>
                <span class="pe-sky-pill">${isNew ? 'New Region' : `ID #${draft.id}`}</span>
              </div>
              <div class="pe-form-rows">
                <div class="form-grid-2">
                  <div class="field">
                    <label for="de-name">Region Name</label>
                    <input id="de-name" type="text" value="${esc(draft.name)}" placeholder="e.g. Everest Region" required>
                  </div>
                  <div class="field">
                    <label for="de-status">Status</label>
                    <select id="de-status">
                      ${['PUBLISHED', 'DRAFT', 'REVIEW', 'ARCHIVED'].map((st) =>
                        `<option value="${st}" ${draft.status === st ? 'selected' : ''}>${st}</option>`
                      ).join('')}
                    </select>
                  </div>
                </div>
                <div class="form-grid-3">
                  <div class="field">
                    <label for="de-slug">URL Slug</label>
                    <input id="de-slug" type="text" value="${esc(draft.slug)}" placeholder="everest-region-treks" ${isNew ? '' : 'readonly'}>
                  </div>
                  <div class="field">
                    <label for="de-region-key">Region Key</label>
                    <input id="de-region-key" type="text" value="${esc(draft.regionKey)}" placeholder="everest">
                  </div>
                  <div class="field">
                    <label for="de-order">Display Order</label>
                    <input id="de-order" type="number" value="${draft.displayOrder}">
                  </div>
                </div>
                <div class="form-grid-2">
                  <div class="field">
                    <label for="de-tagline">Tagline (Dashboard &amp; Hub Cards)</label>
                    <input id="de-tagline" type="text" value="${esc(draft.tagline)}" placeholder="Khumbu &amp; Sagarmatha High-Altitude Classics">
                  </div>
                  <div class="field">
                    <label for="de-season">Best Season Summary</label>
                    <input id="de-season" type="text" value="${esc(draft.bestSeasonSummary)}" placeholder="March–May &amp; September–November">
                  </div>
                </div>
                <div class="field">
                  <label for="de-summary">Region Summary (Catalog &amp; Fallback Overview)</label>
                  <textarea id="de-summary" rows="3">${esc(draft.summary)}</textarea>
                </div>
              </div>
            </div>

            <div class="pe-card">
              <div class="pe-card-head">
                <div class="pe-card-title-row">
                  <h4 class="pe-card-title">Hero Banner Content &amp; Background</h4>
                </div>
              </div>
              <div class="pe-form-rows">
                <div class="field">
                  <label for="de-hero-title">Hero H1 Headline</label>
                  <input id="de-hero-title" type="text" value="${esc(s.hero.title)}" placeholder="Everest Region Treks">
                </div>
                <div class="field">
                  <label for="de-hero-sub">Hero Lead Paragraph</label>
                  <textarea id="de-hero-sub" rows="3">${esc(s.hero.subtitle)}</textarea>
                </div>
                <div class="field">
                  <label for="de-hero-img">Hero Background Image Path</label>
                  <div class="de-img-row">
                    <input id="de-hero-img" type="text" value="${esc(s.hero.bgImageUrl)}" placeholder="images/regions/everest-region.jpg">
                    <button type="button" id="de-hero-pick" class="btn btn-outline btn-sm">Choose Media</button>
                  </div>
                </div>
                <div class="form-grid-3">
                  <div class="field">
                    <label for="de-hero-cta1-t">Primary CTA Text</label>
                    <input id="de-hero-cta1-t" type="text" value="${esc(s.hero.primaryCtaText)}">
                  </div>
                  <div class="field">
                    <label for="de-hero-cta1-h">Primary CTA Href</label>
                    <input id="de-hero-cta1-h" type="text" value="${esc(s.hero.primaryCtaHref)}">
                  </div>
                  <div class="field">
                    <label for="de-hero-cta2-t">Secondary CTA Button</label>
                    <input id="de-hero-cta2-t" type="text" value="${esc(s.hero.secondaryCtaText)}">
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div class="pe-basic-right">
            <div class="pe-card">
              <div class="pe-prev-head">
                <span class="pe-live-pill"><span class="pe-live-dot"></span> LIVE HERO PREVIEW</span>
              </div>
              <div id="de-hero-preview" class="de-hero-preview-box" style="background: linear-gradient(rgba(16, 39, 31, 0.72), rgba(16, 39, 31, 0.86)), url('${esc(bgUrl)}') center/cover no-repeat;">
                <h3 data-prev-title>${esc(s.hero.title || draft.name || 'Region Treks')}</h3>
                <p data-prev-sub>${esc(s.hero.subtitle || draft.summary || 'Hero overview copy...')}</p>
                <div class="de-hero-prev-ctas">
                  <span class="de-prev-btn-green" data-prev-cta1>${esc(s.hero.primaryCtaText || 'Explore Treks ↓')}</span>
                  <span class="de-prev-btn-glass" data-prev-cta2>${esc(s.hero.secondaryCtaText || 'Plan Your Trek')}</span>
                </div>
              </div>
              <div class="pe-info-banner">
                <span class="pe-info-icon">i</span>
                <span>Matches the full-bleed hero section at the top of <strong>/${esc(draft.slug || 'everest-region-treks')}/</strong>.</span>
              </div>
            </div>
          </div>
        </div>
      `;
    }

    if (stepKey === 'filters') {
      const cards = s.filterSection.cards || [];
      return `
        <div class="pe-card">
          <div class="pe-card-head">
            <div class="pe-card-title-row">
              <h4 class="pe-card-title">Section Heading &amp; Intro</h4>
            </div>
          </div>
          <div class="form-grid-2">
            <div class="field">
              <label for="de-flt-head">Section H2 Heading</label>
              <input id="de-flt-head" type="text" value="${esc(s.filterSection.heading)}">
            </div>
            <div class="field">
              <label for="de-flt-intro">Intro Subtitle</label>
              <input id="de-flt-intro" type="text" value="${esc(s.filterSection.intro)}">
            </div>
          </div>
        </div>

        <div class="pe-card">
          <div class="pe-card-head">
            <div class="pe-card-title-row">
              <h4 class="pe-card-title">Quick Filter Category Cards</h4>
              <span class="pe-count-badge">${cards.length} cards</span>
            </div>
            <button type="button" id="de-flt-add" class="btn btn-teal btn-xs">+ Add Filter Card</button>
          </div>
          <div class="pe-repeater-stack">
            ${cards.length ? cards.map((c, i) => `
              <div class="repeater-card form-stack" data-flt-row="${i}">
                <div class="de-row-head">
                  <div class="de-row-title-wrap">
                    <span class="de-svg-preview">${c.iconSvg || ''}</span>
                    <strong>Card #${i + 1}: ${esc(c.title || 'Untitled')}</strong>
                  </div>
                  <div class="actions-row">
                    <button type="button" class="btn btn-outline btn-xs" data-move-up ${i === 0 ? 'disabled' : ''}>&uarr;</button>
                    <button type="button" class="btn btn-outline btn-xs" data-move-dn ${i === cards.length - 1 ? 'disabled' : ''}>&darr;</button>
                    <button type="button" class="btn btn-danger btn-xs" data-del>Remove</button>
                  </div>
                </div>
                <div class="form-grid-3">
                  <div class="field"><label>Title</label><input type="text" class="flt-title" value="${esc(c.title || '')}"></div>
                  <div class="field"><label>Link URL (Href)</label><input type="text" class="flt-href" value="${esc(c.href || '#best-treks')}"></div>
                  <div class="field">
                    <label>Icon Preset</label>
                    <select class="flt-preset">
                      <option value="">Keep Current SVG</option>
                      <option value="mountain">Mountain Peak</option>
                      <option value="waves">Alpine Lakes / Waves</option>
                      <option value="compass">Compass / High Passes</option>
                      <option value="passes">Mountain Pass</option>
                      <option value="clock">Clock / Short Trek</option>
                      <option value="diamond">Diamond / Luxury</option>
                      <option value="flag">Flag / Peak Climbing</option>
                    </select>
                  </div>
                </div>
                <div class="field"><label>Short Description</label><input type="text" class="flt-desc" value="${esc(c.desc || '')}"></div>
              </div>
            `).join('') : '<div class="pe-empty-strip">No filter cards added yet.</div>'}
          </div>
        </div>
      `;
    }

    if (stepKey === 'treks') {
      const cards = s.treksSection.cards || [];
      return `
        <div class="pe-card">
          <div class="pe-card-head">
            <div class="pe-card-title-row">
              <h4 class="pe-card-title">Section Heading &amp; Subtitle</h4>
            </div>
            ${!isNew ? `<button type="button" id="de-trk-import" class="btn btn-outline btn-xs">Import Published Region Packages (${(draft.packages || []).filter((p) => p.status === 'PUBLISHED').length})</button>` : ''}
          </div>
          <div class="form-grid-2">
            <div class="field">
              <label for="de-trk-head">Section H2 Heading</label>
              <input id="de-trk-head" type="text" value="${esc(s.treksSection.heading)}">
            </div>
            <div class="field">
              <label for="de-trk-sub">Subtitle</label>
              <input id="de-trk-sub" type="text" value="${esc(s.treksSection.subtitle)}">
            </div>
          </div>
        </div>

        <div class="pe-card">
          <div class="pe-card-head">
            <div class="pe-card-title-row">
              <h4 class="pe-card-title">Trek &amp; Expedition Cards</h4>
              <span class="pe-count-badge">${cards.length} packages</span>
            </div>
            <button type="button" id="de-trk-add" class="btn btn-teal btn-xs">+ Add Trek Card</button>
          </div>
          <div class="pe-repeater-stack">
            ${cards.length ? cards.map((c, i) => `
              <div class="repeater-card de-trek-card-row" data-trk-row="${i}">
                <div class="de-trek-thumb-col">
                  <img src="${esc(resolveImgUrl(c.imageUrl))}" alt="${esc(c.imageAlt || c.title || '')}" class="de-card-thumb">
                  <button type="button" class="btn btn-outline btn-xs trk-pick" style="width:100%;margin-top:6px;">Change Photo</button>
                </div>
                <div class="form-stack" style="gap:8px;flex:1;min-width:0;">
                  <div class="de-row-head">
                    <strong>#${i + 1} &bull; ${esc(c.title || 'Untitled Package')}</strong>
                    <div class="actions-row">
                      <button type="button" class="btn btn-outline btn-xs" data-move-up ${i === 0 ? 'disabled' : ''}>&uarr;</button>
                      <button type="button" class="btn btn-outline btn-xs" data-move-dn ${i === cards.length - 1 ? 'disabled' : ''}>&darr;</button>
                      <button type="button" class="btn btn-danger btn-xs" data-del>Remove</button>
                    </div>
                  </div>
                  <div class="form-grid-2">
                    <div class="field"><label>Package Title</label><input type="text" class="trk-title" value="${esc(c.title || '')}"></div>
                    <div class="field"><label>Package URL (Href)</label><input type="text" class="trk-href" value="${esc(c.href || '')}"></div>
                  </div>
                  <div class="form-grid-4">
                    <div class="field"><label>Duration</label><input type="text" class="trk-dur" value="${esc(c.duration || '')}" placeholder="15 Days"></div>
                    <div class="field"><label>Rating</label><input type="text" class="trk-rating" value="${esc(c.rating || '5.0')}"></div>
                    <div class="field"><label>Review Count</label><input type="text" class="trk-revs" value="${esc(c.reviewCount || '')}" placeholder="e.g. 142"></div>
                    <div class="field"><label>CTA Label</label><input type="text" class="trk-cta" value="${esc(c.ctaText || 'VIEW TRIP')}"></div>
                  </div>
                  <div class="form-grid-4">
                    <div class="field"><label>Price Label</label><input type="text" class="trk-plabel" value="${esc(c.priceLabel || 'Starting from')}"></div>
                    <div class="field"><label>Price Value</label><input type="text" class="trk-price" value="${esc(c.price || '')}" placeholder="USD 1,395"></div>
                    <div class="field"><label>Image Path</label><input type="text" class="trk-img" value="${esc(c.imageUrl || '')}"></div>
                    <div class="field"><label>Image Alt</label><input type="text" class="trk-alt" value="${esc(c.imageAlt || '')}"></div>
                  </div>
                </div>
              </div>
            `).join('') : '<div class="pe-empty-strip">No trek cards yet. Click "Add Trek Card" or "Import Published Region Packages".</div>'}
          </div>
        </div>
      `;
    }

    if (stepKey === 'compare') {
      const rows = s.compareSection.rows || [];
      const legend = s.mapSection.legend || [];
      return `
        <div class="pe-card">
          <div class="pe-card-head">
            <div class="pe-card-title-row">
              <h4 class="pe-card-title">Left Column: Compare Treks Table</h4>
              <span class="pe-count-badge">${rows.length} rows</span>
            </div>
            <button type="button" id="de-cmp-add" class="btn btn-teal btn-xs">+ Add Comparison Row</button>
          </div>
          <div class="form-grid-2" style="margin-bottom:12px;">
            <div class="field"><label>Table Heading</label><input id="de-cmp-head" type="text" value="${esc(s.compareSection.heading)}"></div>
            <div class="field"><label>Table Subtitle</label><input id="de-cmp-sub" type="text" value="${esc(s.compareSection.subtitle)}"></div>
          </div>
          <div class="form-grid-2" style="margin-bottom:14px;">
            <div class="field"><label>Button Text</label><input id="de-cmp-ctat" type="text" value="${esc(s.compareSection.ctaText)}"></div>
            <div class="field"><label>Button Href</label><input id="de-cmp-ctah" type="text" value="${esc(s.compareSection.ctaHref)}"></div>
          </div>
          <div class="pe-repeater-stack">
            ${rows.map((r, i) => `
              <div class="repeater-card de-cmp-row" data-cmp-row="${i}">
                <input type="text" class="cmp-trek" value="${esc(r.trek || '')}" placeholder="Trek Name">
                <input type="text" class="cmp-exp" value="${esc(r.experience || '')}" placeholder="Experience">
                <input type="text" class="cmp-ter" value="${esc(r.terrain || '')}" placeholder="Terrain / Challenge">
                <input type="text" class="cmp-hi" value="${esc(r.highlights || '')}" placeholder="Main Highlights">
                <div class="actions-row">
                  <button type="button" class="btn btn-outline btn-xs" data-move-up ${i === 0 ? 'disabled' : ''}>&uarr;</button>
                  <button type="button" class="btn btn-outline btn-xs" data-move-dn ${i === rows.length - 1 ? 'disabled' : ''}>&darr;</button>
                  <button type="button" class="btn btn-danger btn-xs" data-del>&times;</button>
                </div>
              </div>
            `).join('')}
          </div>
        </div>

        <div class="pe-card">
          <div class="pe-card-head">
            <div class="pe-card-title-row">
              <h4 class="pe-card-title">Right Column: Region Trekking Map &amp; Legend</h4>
            </div>
          </div>
          <div class="form-grid-2" style="margin-bottom:12px;">
            <div class="field"><label>Map Heading</label><input id="de-map-head" type="text" value="${esc(s.mapSection.heading)}"></div>
            <div class="field"><label>Map Subtitle</label><input id="de-map-sub" type="text" value="${esc(s.mapSection.subtitle)}"></div>
          </div>
          <div class="form-grid-2" style="margin-bottom:12px;">
            <div class="field">
              <label>Custom Map Image Path (optional — overrides SVG)</label>
              <div class="de-img-row">
                <input id="de-map-img" type="text" value="${esc(s.mapSection.imageUrl || '')}" placeholder="Leave empty to use schematic SVG">
                <button type="button" id="de-map-pick" class="btn btn-outline btn-xs">Pick</button>
                <button type="button" id="de-map-clear-img" class="btn btn-outline btn-xs">Use SVG</button>
              </div>
            </div>
            <div class="form-grid-2">
              <div class="field"><label>Map CTA Text</label><input id="de-map-ctat" type="text" value="${esc(s.mapSection.ctaText)}"></div>
              <div class="field"><label>Map CTA Href</label><input id="de-map-ctah" type="text" value="${esc(s.mapSection.ctaHref)}"></div>
            </div>
          </div>
          <div class="field" style="margin-bottom:14px;">
            <label>Live Map Visual Preview</label>
            <div class="de-map-preview-box">
              ${s.mapSection.imageUrl
                ? `<img src="${esc(resolveImgUrl(s.mapSection.imageUrl))}" alt="Map Preview" style="max-width:100%;max-height:175px;border-radius:8px;object-fit:contain;">`
                : (s.mapSection.svgHtml || '<span class="cell-sub">No map SVG or image set.</span>')}
            </div>
          </div>
          <div class="pe-card-head" style="margin-top:8px;">
            <span class="pe-subcaption" style="margin:0;">Map Legend Pills (${legend.length})</span>
            <button type="button" id="de-leg-add" class="btn btn-outline btn-xs">+ Add Legend Pill</button>
          </div>
          <div class="pe-repeater-stack">
            ${legend.map((l, i) => `
              <div class="repeater-card form-grid-4" data-leg-row="${i}" style="align-items:end;">
                <div class="field"><label>Label</label><input type="text" class="leg-lbl" value="${esc(l.label || '')}"></div>
                <div class="field"><label>Background Hex</label><input type="text" class="leg-bg" value="${esc(l.bg || '#EAF3F5')}"></div>
                <div class="field"><label>Text Color Hex</label><input type="text" class="leg-col" value="${esc(l.color || '#08789F')}"></div>
                <button type="button" class="btn btn-danger btn-xs" data-del>Remove</button>
              </div>
            `).join('')}
          </div>
        </div>
      `;
    }

    if (stepKey === 'experience') {
      const cards = s.experienceSection.cards || [];
      return `
        <div class="pe-card">
          <div class="pe-card-head"><h4 class="pe-card-title">Section Heading &amp; Subtitle</h4></div>
          <div class="form-grid-2">
            <div class="field"><label>Section H2 Heading</label><input id="de-exp-head" type="text" value="${esc(s.experienceSection.heading)}"></div>
            <div class="field"><label>Subtitle</label><input id="de-exp-sub" type="text" value="${esc(s.experienceSection.subtitle)}"></div>
          </div>
        </div>
        <div class="pe-card">
          <div class="pe-card-head">
            <div class="pe-card-title-row">
              <h4 class="pe-card-title">Experience Style Cards</h4>
              <span class="pe-count-badge">${cards.length} cards</span>
            </div>
            <button type="button" id="de-exp-add" class="btn btn-teal btn-xs">+ Add Experience Card</button>
          </div>
          <div class="pe-repeater-stack">
            ${cards.map((c, i) => `
              <div class="repeater-card de-trek-card-row" data-exp-row="${i}">
                <div class="de-trek-thumb-col">
                  <img src="${esc(resolveImgUrl(c.imageUrl))}" alt="${esc(c.imageAlt || c.title || '')}" class="de-card-thumb">
                  <button type="button" class="btn btn-outline btn-xs exp-pick" style="width:100%;margin-top:6px;">Change Photo</button>
                </div>
                <div class="form-stack" style="gap:8px;flex:1;min-width:0;">
                  <div class="de-row-head">
                    <strong>Card #${i + 1}: ${esc(c.title || 'Untitled')}</strong>
                    <div class="actions-row">
                      <button type="button" class="btn btn-outline btn-xs" data-move-up ${i === 0 ? 'disabled' : ''}>&uarr;</button>
                      <button type="button" class="btn btn-outline btn-xs" data-move-dn ${i === cards.length - 1 ? 'disabled' : ''}>&darr;</button>
                      <button type="button" class="btn btn-danger btn-xs" data-del>Remove</button>
                    </div>
                  </div>
                  <div class="form-grid-2">
                    <div class="field"><label>Card Title</label><input type="text" class="exp-title" value="${esc(c.title || '')}"></div>
                    <div class="field"><label>Link URL (Href)</label><input type="text" class="exp-href" value="${esc(c.href || '')}"></div>
                  </div>
                  <div class="field"><label>Description</label><textarea class="exp-desc" rows="2">${esc(c.desc || '')}</textarea></div>
                  <div class="form-grid-3">
                    <div class="field"><label>CTA Text</label><input type="text" class="exp-cta" value="${esc(c.ctaText || 'View Treks →')}"></div>
                    <div class="field"><label>Image Path</label><input type="text" class="exp-img" value="${esc(c.imageUrl || '')}"></div>
                    <div class="field"><label>Image Alt</label><input type="text" class="exp-alt" value="${esc(c.imageAlt || '')}"></div>
                  </div>
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      `;
    }

    if (stepKey === 'guide') {
      const g = s.guideSection;
      const seasons = g.seasons || [];
      return `
        <div class="pe-2col-cards">
          <div class="pe-card">
            <div class="pe-card-head"><h4 class="pe-card-title">Column 1: Why Trek in This Region?</h4></div>
            <div class="pe-form-rows">
              <div class="field"><label>Column Title</label><input id="de-g-why-t" type="text" value="${esc(g.whyTitle || '')}"></div>
              <div class="field">
                <label>Checklist Bullets (one per line)</label>
                <textarea id="de-g-why-items" rows="8">${esc((g.whyItems || []).join('\n'))}</textarea>
              </div>
            </div>
          </div>

          <div class="pe-card">
            <div class="pe-card-head"><h4 class="pe-card-title">Column 3: Altitude &amp; Acclimatization</h4></div>
            <div class="pe-form-rows">
              <div class="field"><label>Column Title</label><input id="de-g-alt-t" type="text" value="${esc(g.altitudeTitle || '')}"></div>
              <div class="field">
                <label>Protocol Bullets (one per line)</label>
                <textarea id="de-g-alt-items" rows="6">${esc((g.altitudeItems || []).join('\n'))}</textarea>
              </div>
              <div class="form-grid-2">
                <div class="field"><label>CTA Text</label><input id="de-g-alt-ctat" type="text" value="${esc(g.altitudeCtaText || '')}"></div>
                <div class="field"><label>CTA Href</label><input id="de-g-alt-ctah" type="text" value="${esc(g.altitudeCtaHref || '')}"></div>
              </div>
            </div>
          </div>
        </div>

        <div class="pe-card">
          <div class="pe-card-head">
            <div class="pe-card-title-row">
              <h4 class="pe-card-title">Column 2: Best Time to Trek (Seasonal Matrix)</h4>
              <span class="pe-count-badge">${seasons.length} seasons</span>
            </div>
            <button type="button" id="de-g-sea-add" class="btn btn-teal btn-xs">+ Add Season</button>
          </div>
          <div class="form-grid-3" style="margin-bottom:12px;">
            <div class="field"><label>Column Title</label><input id="de-g-sea-t" type="text" value="${esc(g.seasonTitle || '')}"></div>
            <div class="field"><label>Season Guide CTA Text</label><input id="de-g-sea-ctat" type="text" value="${esc(g.seasonCtaText || '')}"></div>
            <div class="field"><label>Season Guide CTA Href</label><input id="de-g-sea-ctah" type="text" value="${esc(g.seasonCtaHref || '')}"></div>
          </div>
          <div class="pe-repeater-stack">
            ${seasons.map((sc, i) => `
              <div class="repeater-card de-season-row" data-sea-row="${i}">
                <input type="text" class="sea-name" value="${esc(sc.season || '')}" placeholder="Spring (Mar–May)">
                <input type="text" class="sea-desc" value="${esc(sc.desc || '')}" placeholder="Warm days, blooming rhododendrons.">
                <input type="text" class="sea-badge" value="${esc(sc.badgeText || '')}" placeholder="Excellent">
                <select class="sea-type">
                  <option value="excellent" ${sc.badgeType === 'excellent' ? 'selected' : ''}>Excellent (Green)</option>
                  <option value="good" ${sc.badgeType === 'good' ? 'selected' : ''}>Good / Layers (Amber)</option>
                  <option value="rainy" ${sc.badgeType === 'rainy' ? 'selected' : ''}>Rainy / Off-Season (Red)</option>
                </select>
                <button type="button" class="btn btn-danger btn-xs" data-del>&times;</button>
              </div>
            `).join('')}
          </div>
        </div>
      `;
    }

    if (stepKey === 'travel') {
      const cards = s.travelInfoCards || [];
      return `
        <div class="pe-card">
          <div class="pe-card-head">
            <div class="pe-card-title-row">
              <h4 class="pe-card-title">4-Column Travel Information Cards</h4>
              <span class="pe-count-badge">${cards.length} cards</span>
            </div>
            <button type="button" id="de-trv-add" class="btn btn-teal btn-xs">+ Add Info Card</button>
          </div>
          <div class="pe-2col-cards">
            ${cards.length ? cards.map((c, i) => `
              <div class="repeater-card form-stack" data-trv-row="${i}">
                <div class="de-row-head">
                  <strong>Card #${i + 1}: ${esc(c.title || 'Untitled')}</strong>
                  <div class="actions-row">
                    <button type="button" class="btn btn-outline btn-xs" data-move-up ${i === 0 ? 'disabled' : ''}>&uarr;</button>
                    <button type="button" class="btn btn-outline btn-xs" data-move-dn ${i === cards.length - 1 ? 'disabled' : ''}>&darr;</button>
                    <button type="button" class="btn btn-danger btn-xs" data-del>Remove</button>
                  </div>
                </div>
                <div class="field"><label>Card Title</label><input type="text" class="trv-title" value="${esc(c.title || '')}"></div>
                <div class="field"><label>Bullets (one per line)</label><textarea class="trv-bullets" rows="4">${esc((c.bullets || []).join('\n'))}</textarea></div>
                <div class="form-grid-2">
                  <div class="field"><label>CTA Text</label><input type="text" class="trv-ctat" value="${esc(c.ctaText || '')}"></div>
                  <div class="field"><label>Link URL (Href)</label><input type="text" class="trv-href" value="${esc(c.href || '')}"></div>
                </div>
              </div>
            `).join('') : '<div class="pe-empty-strip" style="grid-column:1/-1;">No travel information cards yet.</div>'}
          </div>
        </div>
      `;
    }

    if (stepKey === 'banner') {
      const b = s.featureBanner;
      const pillars = b.pillars || [];
      return `
        <div class="pe-card">
          <div class="pe-card-head"><h4 class="pe-card-title">Banner Copy &amp; Background</h4></div>
          <div class="de-trek-card-row" style="border:none;padding:0;background:transparent;">
            <div class="de-trek-thumb-col">
              <img id="de-ban-thumb" src="${esc(resolveImgUrl(b.bgImageUrl))}" alt="Banner background" class="de-card-thumb">
              <button type="button" id="de-ban-pick" class="btn btn-outline btn-xs" style="width:100%;margin-top:6px;">Change Photo</button>
            </div>
            <div class="form-stack" style="flex:1;min-width:0;">
              <div class="form-grid-2">
                <div class="field"><label>Eyebrow Badge</label><input id="de-ban-eye" type="text" value="${esc(b.eyebrow || '')}"></div>
                <div class="field"><label>Background Image Path</label><input id="de-ban-img" type="text" value="${esc(b.bgImageUrl || '')}"></div>
              </div>
              <div class="field"><label>Main H2 Heading</label><input id="de-ban-head" type="text" value="${esc(b.heading || '')}"></div>
              <div class="field"><label>Body Copy</label><textarea id="de-ban-body" rows="2">${esc(b.body || '')}</textarea></div>
              <div class="field"><label>CTA Button Text</label><input id="de-ban-cta" type="text" value="${esc(b.ctaText || '')}"></div>
            </div>
          </div>
        </div>

        <div class="pe-card">
          <div class="pe-card-head">
            <div class="pe-card-title-row">
              <h4 class="pe-card-title">Right-Side Highlight Pillars</h4>
              <span class="pe-count-badge">${pillars.length} pillars</span>
            </div>
            <button type="button" id="de-pil-add" class="btn btn-teal btn-xs">+ Add Pillar</button>
          </div>
          <div class="pe-2col-cards">
            ${pillars.map((p, i) => `
              <div class="repeater-card form-stack" data-pil-row="${i}">
                <div class="de-row-head">
                  <strong>Pillar #${i + 1}</strong>
                  <button type="button" class="btn btn-danger btn-xs" data-del>Remove</button>
                </div>
                <div class="field"><label>Title</label><input type="text" class="pil-title" value="${esc(p.title || '')}"></div>
                <div class="field"><label>Description</label><input type="text" class="pil-desc" value="${esc(p.desc || '')}"></div>
              </div>
            `).join('')}
          </div>
        </div>
      `;
    }

    if (stepKey === 'faq') {
      const faqs = s.faqSection.faqs || [];
      return `
        <div class="pe-basic-grid">
          <div class="pe-basic-left">
            <div class="pe-card">
              <div class="pe-card-head">
                <div class="pe-card-title-row">
                  <h4 class="pe-card-title">Regional FAQ Accordions</h4>
                  <span class="pe-count-badge">${faqs.length} FAQs</span>
                </div>
                <button type="button" id="de-faq-add" class="btn btn-teal btn-xs">+ Add Question</button>
              </div>
              <div class="form-grid-2" style="margin-bottom:14px;">
                <div class="field"><label>FAQ Section H2</label><input id="de-faq-head" type="text" value="${esc(s.faqSection.heading || '')}"></div>
                <div class="field"><label>FAQ Subtitle</label><input id="de-faq-sub" type="text" value="${esc(s.faqSection.subtitle || '')}"></div>
              </div>
              <div class="pe-repeater-stack">
                ${faqs.length ? faqs.map((f, i) => `
                  <div class="repeater-card form-stack" data-faq-row="${i}">
                    <div class="de-row-head">
                      <strong>Q${i + 1}</strong>
                      <div class="actions-row">
                        <button type="button" class="btn btn-outline btn-xs" data-move-up ${i === 0 ? 'disabled' : ''}>&uarr;</button>
                        <button type="button" class="btn btn-outline btn-xs" data-move-dn ${i === faqs.length - 1 ? 'disabled' : ''}>&darr;</button>
                        <button type="button" class="btn btn-danger btn-xs" data-del>Remove</button>
                      </div>
                    </div>
                    <div class="field"><label>Question</label><input type="text" class="faq-q" value="${esc(f.question || '')}"></div>
                    <div class="field"><label>Answer</label><textarea class="faq-a" rows="3">${esc(f.answer || '')}</textarea></div>
                  </div>
                `).join('') : '<div class="pe-empty-strip">No FAQs added yet.</div>'}
              </div>
            </div>
          </div>

          <div class="pe-basic-right">
            <div class="pe-card">
              <div class="pe-card-head"><h4 class="pe-card-title">Sticky "Ready to Plan" Box</h4></div>
              <div class="pe-form-rows">
                <div class="field"><label>Callout Heading</label><input id="de-pln-head" type="text" value="${esc(s.faqSection.plannerHeading || '')}"></div>
                <div class="field"><label>Callout Description</label><textarea id="de-pln-body" rows="3">${esc(s.faqSection.plannerBody || '')}</textarea></div>
                <div class="field"><label>CTA Button Text</label><input id="de-pln-cta" type="text" value="${esc(s.faqSection.plannerCtaText || '')}"></div>
              </div>
            </div>
          </div>
        </div>
      `;
    }

    if (stepKey === 'other') {
      const links = s.otherRegionsSection.links || [];
      return `
        <div class="pe-card">
          <div class="pe-card-head">
            <div class="pe-card-title-row">
              <h4 class="pe-card-title">Section 9: Explore Other Trekking Regions Banner</h4>
              <span class="pe-count-badge">${links.length} pills</span>
            </div>
            <button type="button" id="de-oth-add" class="btn btn-teal btn-xs">+ Add Region Pill</button>
          </div>
          <div class="field" style="margin-bottom:14px;">
            <label>Banner Heading</label>
            <input id="de-oth-head" type="text" value="${esc(s.otherRegionsSection.heading || '')}">
          </div>
          <div class="pe-repeater-stack">
            ${links.map((l, i) => `
              <div class="repeater-card de-other-row" data-oth-row="${i}">
                <input type="text" class="oth-name" value="${esc(l.name || '')}" placeholder="Region Name">
                <input type="text" class="oth-href" value="${esc(l.href || '')}" placeholder="../annapurna-region-treks/">
                <div class="actions-row">
                  <button type="button" class="btn btn-outline btn-xs" data-move-up ${i === 0 ? 'disabled' : ''}>&uarr;</button>
                  <button type="button" class="btn btn-outline btn-xs" data-move-dn ${i === links.length - 1 ? 'disabled' : ''}>&darr;</button>
                  <button type="button" class="btn btn-danger btn-xs" data-del>&times;</button>
                </div>
              </div>
            `).join('')}
          </div>
        </div>

        <div class="pe-card">
          <div class="pe-card-head"><h4 class="pe-card-title">Section 10: Quick Inquiry Modal Copy</h4></div>
          <div class="pe-form-rows">
            <div class="field"><label>Modal Heading</label><input id="de-mod-title" type="text" value="${esc(s.inquiryModal.title || '')}"></div>
            <div class="field"><label>Modal Subtitle</label><textarea id="de-mod-sub" rows="2">${esc(s.inquiryModal.subtitle || '')}</textarea></div>
          </div>
        </div>
      `;
    }

    // Step 10: SEO & JSON-LD
    const seo = draft.seo;
    return `
      <div class="pe-card">
        <div class="pe-card-head">
          <div class="pe-card-title-row">
            <h4 class="pe-card-title">Search Engine Optimization &amp; Google SERP Studio</h4>
            <span class="pe-count-badge" id="de-seo-head-badge">${sm.score}/5 Ready</span>
          </div>
          <button type="button" id="de-seo-autofill" class="btn btn-outline btn-xs">Auto-Fill from Region</button>
        </div>

        <div class="pe-seo-studio-grid">
          <div class="pe-form-rows">
            <div class="field">
              <div class="pe-meter-head">
                <label for="de-seo-title">Meta Title</label>
                <span class="pe-count-pill ${mtM.cls}" id="de-mt-pill"><span id="de-mt-len">${sm.mt.length}</span>/70 &bull; <span id="de-mt-state">${mtM.text}</span></span>
              </div>
              <input id="de-seo-title" type="text" value="${esc(seo.metaTitle || '')}" placeholder="${esc(serpTitle)}">
              <div class="pe-meter-track"><div class="pe-meter-fill ${mtM.cls}" id="de-mt-bar" style="width:${mtM.pct}%;"></div></div>
            </div>

            <div class="field">
              <div class="pe-meter-head">
                <label for="de-seo-desc">Meta Description</label>
                <span class="pe-count-pill ${mdM.cls}" id="de-md-pill"><span id="de-md-len">${sm.md.length}</span>/160 &bull; <span id="de-md-state">${mdM.text}</span></span>
              </div>
              <textarea id="de-seo-desc" rows="3" placeholder="${esc(serpDesc)}">${esc(seo.metaDescription || '')}</textarea>
              <div class="pe-meter-track"><div class="pe-meter-fill ${mdM.cls}" id="de-md-bar" style="width:${mdM.pct}%;"></div></div>
            </div>

            <div class="field">
              <label for="de-seo-canon">Canonical URL</label>
              <input id="de-seo-canon" type="url" value="${esc(seo.canonicalUrl || '')}" placeholder="${esc(serpUrl)}">
            </div>

            <div class="field">
              <label for="de-seo-kw">Focus Keywords <span class="cell-sub">(comma-separated)</span></label>
              <input id="de-seo-kw" type="text" value="${esc(seo.keywords || '')}" placeholder="everest region treks, khumbu trekking, ebc trek">
              <div class="pe-kw-chips" id="de-kw-chips">
                ${sm.kw.length ? sm.kw.map((k) => `<span class="pe-kw-chip">${esc(k)}</span>`).join('') : '<span class="cell-sub">Add 2–6 target search phrases separated by commas.</span>'}
              </div>
            </div>

            <div class="form-grid-2">
              <div class="field"><label for="de-og-title">OpenGraph Title</label><input id="de-og-title" type="text" value="${esc(seo.ogTitle || '')}"></div>
              <div class="field">
                <label for="de-og-img">OpenGraph / Twitter Image</label>
                <div class="de-img-row">
                  <input id="de-og-img" type="text" value="${esc(seo.ogImage || '')}">
                  <button type="button" id="de-og-pick" class="btn btn-outline btn-xs">Pick</button>
                </div>
              </div>
            </div>

            <div class="field"><label for="de-og-desc">OpenGraph Description</label><textarea id="de-og-desc" rows="2">${esc(seo.ogDescription || '')}</textarea></div>
          </div>

          <div class="pe-seo-preview-col">
            <div class="pe-serp-card ${serpDevice === 'mobile' ? 'is-mobile' : ''}" id="de-serp-card">
              <div class="pe-serp-card-top">
                <span class="pe-live-pill"><span class="pe-live-dot"></span> GOOGLE SERP PREVIEW</span>
                <div class="pe-serp-device-switch" role="group" aria-label="SERP Preview Device">
                  <button type="button" class="pe-serp-dev-btn ${serpDevice === 'desktop' ? 'active' : ''}" data-serp-dev="desktop">Desktop</button>
                  <button type="button" class="pe-serp-dev-btn ${serpDevice === 'mobile' ? 'active' : ''}" data-serp-dev="mobile">Mobile</button>
                </div>
              </div>
              <div class="pe-serp-result-box">
                <div class="pe-serp-site-row">
                  <span class="pe-serp-favicon" aria-hidden="true">N</span>
                  <div class="pe-serp-site-meta">
                    <div class="pe-serp-site-name">Nepal Unique Treks</div>
                    <div class="pe-serp-breadcrumb" id="de-serp-url">${esc(serpUrl)}</div>
                  </div>
                </div>
                <div class="pe-serp-title" id="de-serp-title">${esc(serpTitle)}</div>
                <div class="pe-serp-desc" id="de-serp-desc">${esc(serpDesc)}</div>
              </div>
            </div>

            <div class="pe-seo-checklist-box">
              <div class="pe-seo-checklist-title">SEO &amp; JSON-LD Readiness</div>
              <ul class="pe-seo-checklist" id="de-seo-checklist">
                ${sm.checks.map((c) => `
                  <li class="${c.ok ? 'is-ok' : 'is-pending'}">
                    <span class="pe-seo-chk-ico">${c.ok ? '&#10003;' : '&bull;'}</span>
                    <span>${esc(c.label)}</span>
                  </li>
                `).join('')}
              </ul>
              <div class="pe-info-banner" style="margin-top:10px;">
                <span class="pe-info-icon">i</span>
                <span>Auto-syncs <strong>CollectionPage</strong>, <strong>ItemList</strong> (${(s.treksSection.cards || []).length} treks), and <strong>FAQPage</strong> (${(s.faqSection.faqs || []).length} Q&amp;As) JSON-LD.</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  window.NutDestinationEditor = {
    openDestinationEditor
  };
})();
