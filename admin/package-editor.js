(function () {
  'use strict';

  const HERO_SLOT_META = [
    { slot: 'HERO_MAIN', shortLabel: 'Tile 1 • Main', title: 'Tile 1 — Main Hero Photo', sub: 'Primary cover image (also feeds og:image & twitter:image)' },
    { slot: 'HERO_TILE_1', shortLabel: 'Tile 2', title: 'Tile 2 — Top Middle (Sub-Tile 1)', sub: 'Panoramic ridge, valley, or trail vista' },
    { slot: 'HERO_TILE_2', shortLabel: 'Tile 3', title: 'Tile 3 — Top Right (Sub-Tile 2 • See All Photos)', sub: 'Hosts the "See all photos" lightbox trigger on desktop' },
    { slot: 'HERO_TILE_3', shortLabel: 'Tile 4', title: 'Tile 4 — Bottom Middle (Sub-Tile 3)', sub: 'Local villages, homestays, or teahouses' },
    { slot: 'HERO_TILE_4', shortLabel: 'Tile 5', title: 'Tile 5 — Bottom Right (Sub-Tile 4)', sub: 'Cultural heritage, passes, or alpine highlights' }
  ];

  const RIBBON_PRESETS = ['BEST SELLER', 'TEST ROUTE', 'NEW ROUTE', 'POPULAR', 'LIMITED SPOTS'];
  const SEASON_CHIPS = ['Spring (Mar–May)', 'Autumn (Sep–Nov)', 'Winter (Dec–Feb)', 'Monsoon (Jun–Aug)'];

  function resolveUrl(raw) {
    const s = String(raw || '').trim();
    if (!s) return '';
    if (/^https?:\/\//i.test(s) || s.startsWith('data:') || s.startsWith('/')) return s;
    return `/${s.replace(/^(\.\.\/)+/, '').replace(/^\.\//, '')}`;
  }

  function slugify(text) {
    return String(text || '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 160);
  }

  function trekKeyify(text) {
    return String(text || '')
      .toLowerCase()
      .replace(/[^a-z0-9_-]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 100);
  }

  function countWordsChars(str) {
    const clean = String(str || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    return {
      words: clean ? clean.split(' ').filter(Boolean).length : 0,
      chars: String(str || '').length
    };
  }

  function normIncExcList(arr) {
    if (!Array.isArray(arr)) return [];
    return arr.map((item) => (typeof item === 'string'
      ? { title: item, text: '' }
      : { title: (item && item.title) || '', text: (item && item.text) || '' }));
  }

  function buildStandardFacts(draft, options) {
    const destObj = (options.destinations || []).find((d) => String(d.id) === String(draft.destinationId));
    const destName = (destObj && destObj.name) || 'Nepal Himalayas';
    const altM = Number(draft.maxAltitudeM || 0);
    const altFt = altM ? Math.round(altM * 3.28084) : 0;
    const days = Math.max(1, Number(draft.durationDays || 7));
    const dayLabel = `${days} ${days === 1 ? 'Day' : 'Days'}`;
    const isTour = draft.type === 'TOUR';
    const diffStr = String(draft.difficulty || 'MODERATE').replace(/_/g, ' ');
    return [
      { category: 'Duration', value: dayLabel, subtitle: 'Kathmandu to departure' },
      { category: 'Max Altitude', value: altM ? `${altM.toLocaleString()} m (${altFt.toLocaleString()} ft)` : 'Moderate Altitude', subtitle: 'Highest trail elevation' },
      { category: 'Difficulty', value: diffStr, subtitle: 'Balanced trail & scenic pace' },
      { category: 'Best Season', value: 'Spring & Autumn', subtitle: 'Mar–May & Sep–Nov' },
      { category: 'Destination', value: 'Nepal', subtitle: 'Himalayan trekking corridor' },
      { category: 'Activity', value: isTour ? 'Cultural & Overland Tour' : 'Trekking', subtitle: 'Guided alpine route' },
      { category: 'Accommodation', value: isTour ? '3-Star & Heritage Hotels' : 'Hotel, Lodge & Tea House', subtitle: 'City hotels & mountain lodges' },
      { category: 'Transport', value: 'Private Vehicle / Domestic Flights', subtitle: 'All transfers included' },
      { category: 'Meals', value: isTour ? 'Daily Breakfasts' : 'B.L.D. during trek', subtitle: 'Trek meals + city breakfasts' },
      { category: 'Trip Type', value: isTour ? 'Private Guided' : 'Teahouse', subtitle: 'Lodge-to-lodge support' },
      { category: 'Trek Region', value: destName, subtitle: 'Conservation area route' },
      { category: 'Route Start Point', value: 'Tribhuvan Int’l Airport', subtitle: 'Trailhead entry point' },
      { category: 'Package Start Point', value: 'Kathmandu', subtitle: 'Airport arrival welcome' },
      { category: 'Package End Point', value: 'Kathmandu', subtitle: 'Departure transfer included' },
      { category: 'Group Size', value: '1–12 Trekkers', subtitle: 'Private departures available' },
      { category: 'Crew Support', value: 'English Guide + Porter', subtitle: 'Licensed guide, 1:2 porter' }
    ];
  }

  function buildStandardTiers(priceNum) {
    const p = Math.max(0, Number(priceNum || 995));
    return [
      { label: '1 person (Solo Traveller)', price: `USD ${Math.round(p * 1.15).toLocaleString()} / person` },
      { label: '2–4 people', price: `USD ${p.toLocaleString()} / person` },
      { label: '5–9 people', price: `USD ${Math.round(p * 0.92).toLocaleString()} / person (Best Rate)` },
      { label: '10+ people', price: 'Request a quote' }
    ];
  }

  function buildStandardBullets() {
    return [
      'Trek Leading by well trained Team',
      'Hassle-Free & Instant Booking',
      '100% Customers Satisfaction',
      'Reasonable Price & Best Service',
      'No Hidden Cost & Secure Payment'
    ];
  }

  function buildStandardIncludes() {
    return [
      { title: 'Airport Pickups & Drop-offs', text: 'Private tourist vehicle transfers between Tribhuvan International Airport and your hotel.' },
      { title: 'Kathmandu Hotel Accommodation', text: '2 nights in a comfortable 3-star boutique hotel with daily breakfast.' },
      { title: 'Mountain Teahouse Lodges & Meals', text: 'Twin-share teahouse accommodation plus freshly prepared Breakfast, Lunch & Dinner along the route.' },
      { title: 'Licensed Guide & Experienced Porters', text: 'Government-certified English-speaking guide + porters (1 porter for 2 trekkers), wages, meals, and insurance.' },
      { title: 'All Required Permits & Conservation Fees', text: 'TIMS Card, National Park / Conservation Area fees, and regional rural municipality permits.' },
      { title: 'Complimentary Trekking Kit on Loan', text: '4-season down jacket, -15°C sleeping bag, duffel bag, and route map for the trek.' }
    ];
  }

  function buildStandardExcludes() {
    return [
      { title: 'International Airfare & Nepal Visa', text: 'Flights to/from Kathmandu and Nepal on-arrival tourist visa fee ($30–$50 USD).' },
      { title: 'Travel & Evacuation Insurance', text: 'Personal policy covering medical treatment and emergency helicopter rescue at trip altitude.' },
      { title: 'Personal Expenses & Drinks', text: 'Hot showers, Wi-Fi, battery charging, bottled/boiled water, snacks, and bar bills.' },
      { title: 'Lunch & Dinner in Kathmandu', text: 'Welcome/farewell independent dining in Kathmandu outside the trek trail.' },
      { title: 'Crew Gratuities', text: 'Optional tipping for your guide and porter team at trip completion.' }
    ];
  }

  function buildStandardDepartures(priceNum, durationDays) {
    const days = Math.max(1, Number(durationDays || 10));
    const pText = `$${Math.max(0, Number(priceNum || 995)).toLocaleString()} pp`;
    const mNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const seeds = [
      { month: 'MAR', day: '08', m: 2, d: 8, status: 'AVAILABLE' },
      { month: 'MAR', day: '18', m: 2, d: 18, status: 'GUARANTEED' },
      { month: 'APR', day: '04', m: 3, d: 4, status: 'GUARANTEED' },
      { month: 'APR', day: '16', m: 3, d: 16, status: 'AVAILABLE' },
      { month: 'MAY', day: '05', m: 4, d: 5, status: 'AVAILABLE' },
      { month: 'MAY', day: '20', m: 4, d: 20, status: 'LIMITED' },
      { month: 'SEP', day: '06', m: 8, d: 6, status: 'GUARANTEED' },
      { month: 'SEP', day: '19', m: 8, d: 19, status: 'AVAILABLE' },
      { month: 'OCT', day: '03', m: 9, d: 3, status: 'GUARANTEED' },
      { month: 'OCT', day: '17', m: 9, d: 17, status: 'AVAILABLE' },
      { month: 'NOV', day: '04', m: 10, d: 4, status: 'AVAILABLE' },
      { month: 'DEC', day: '02', m: 11, d: 2, status: 'AVAILABLE' }
    ];
    return seeds.map((s) => {
      const endDt = new Date(2026, s.m, s.d + days - 1);
      return {
        month: s.month,
        day: s.day,
        title: `${mNames[s.m]} ${s.d} – ${mNames[endDt.getMonth()]} ${endDt.getDate()}, ${endDt.getFullYear()}`,
        duration: `${String(days).padStart(2, '0')} Days`,
        price: pText,
        status: s.status
      };
    });
  }

  function buildStandardPackingCategories() {
    return [
      {
        title: 'Hiking Gear',
        items: [
          { label: 'Waterproof trekking boots', qty: '1 pair', desc: 'Broken-in with ankle support' },
          { label: 'Daypack (25–35 L)', qty: '1 pack', desc: 'With waterproof rain cover' },
          { label: 'Adjustable trekking poles', qty: '1 pair', desc: 'Helpful on steep descents' },
          { label: 'UV sunglasses & headlamp', qty: '1 each', desc: 'Glacier UV protection + spare batteries' }
        ]
      },
      {
        title: 'Clothing & Layers',
        items: [
          { label: 'Moisture-wicking base layers', qty: '3–4 pcs', desc: 'Merino wool or synthetic' },
          { label: 'Fleece mid-layer & down jacket', qty: '1 each', desc: 'Warm insulation above 3,000 m' },
          { label: 'Waterproof shell jacket & pants', qty: '1 set', desc: 'Windproof outer membrane' }
        ]
      },
      {
        title: 'Sleeping & Cold Weather',
        items: [
          { label: '4-season sleeping bag (-15°C)', qty: '1 bag', desc: 'Complimentary on loan' },
          { label: 'Warm wool hat, buff & gloves', qty: '1 set', desc: 'Insulated + liner gloves' }
        ]
      },
      {
        title: 'Toiletries & First Aid',
        items: [
          { label: 'SPF 50+ sunscreen & lip balm', qty: '1 each', desc: 'Strong mountain UV protection' },
          { label: 'Personal meds & blister kit', qty: '1 kit', desc: 'Compeed, ORS, altitude tablets' }
        ]
      },
      {
        title: 'Electronics & Power',
        items: [
          { label: 'Power bank (10,000–20,000 mAh)', qty: '1–2 pcs', desc: 'Charging costs extra at higher lodges' },
          { label: 'Universal adapter & camera', qty: '1 set', desc: 'Type C / D / M plugs (230V)' }
        ]
      },
      {
        title: 'Travel Documents',
        items: [
          { label: 'Passport + 4 PP-size photos', qty: '1 + 4', desc: '6+ months validity for Nepal permits' },
          { label: 'High-altitude insurance copy', qty: '1 copy', desc: 'Showing helicopter rescue coverage' }
        ]
      }
    ];
  }

  function buildStandardReadBeforeTopics(draft) {
    const maxStr = draft.maxAltitudeM ? `${Number(draft.maxAltitudeM).toLocaleString()} m` : 'high mountain sections';
    return [
      { id: 'difficulty', title: 'Trip Difficulty & Physical Fitness', contentHtml: '<p>Steady 5–6 hours walking per day. Cardio conditioning 4–6 weeks before arrival is recommended.</p>' },
      { id: 'altitude', title: `Altitude & Acclimatisation (Up to ${maxStr})`, contentHtml: '<p>Gradual elevation profile with hydration breaks and experienced altitude-trained Sherpa monitoring.</p>' },
      { id: 'accommodation', title: 'Hotels in Kathmandu & Mountain Teahouses', contentHtml: '<p>3-star heritage hotel in Kathmandu plus clean, family-run mountain lodges along the route.</p>' },
      { id: 'meals', title: 'Meals, Drinking Water & Dietary Needs', contentHtml: '<p>Freshly cooked Dal Bhat, soups, pasta, and eggs daily. Vegetarian/vegan/gluten-free options readily arranged.</p>' },
      { id: 'crew', title: 'Guides, Porters & Luggage Policy', contentHtml: '<p>Licensed English-speaking guide plus optional porters (80L complimentary duffel up to 12–15 kg per person).</p>' },
      { id: 'permits', title: 'Permits & Documentation', contentHtml: '<p>All TIMS, National Park, and Restricted Area permits arranged by our Kathmandu operations team.</p>' },
      { id: 'insurance', title: 'Mandatory Travel & Helicopter Insurance', contentHtml: `<p>Medical + emergency helicopter evacuation coverage up to ${maxStr} is required before trail departure.</p>` },
      { id: 'booking', title: 'Flexible Booking & Free Amendments', contentHtml: '<p>Adjust departure dates free of charge up to 14 days prior to trek start with transparent local pricing.</p>' }
    ];
  }

  function getFaqCategoryIconSvg(key, label) {
    const raw = `${String(key || '')} ${String(label || '')}`.toLowerCase();
    if (/(permit|logistic|visa|document|flight|transport)/.test(raw)) {
      return '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line></svg>';
    }
    if (/(accomm|lodge|hotel|food|meal|tea ?house|stay|dining)/.test(raw)) {
      return '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path><polyline points="9 22 9 12 15 12 15 22"></polyline></svg>';
    }
    if (/(health|safety|altitude|insur|medical|rescue|acclimat)/.test(raw)) {
      return '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path><line x1="12" y1="8" x2="12" y2="16"></line><line x1="8" y1="12" x2="16" y2="12"></line></svg>';
    }
    if (/(pay|cost|price|book|deposit|tip|extra|money|refund|cancel)/.test(raw)) {
      return '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="1" y="4" width="22" height="16" rx="2" ry="2"></rect><line x1="1" y1="10" x2="23" y2="10"></line></svg>';
    }
    if (/(cultur|etiquette|local|custom|sherpa|guide|heritage|insight)/.test(raw)) {
      return '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"></circle><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"></polygon></svg>';
    }
    if (/(gear|pack|equip|bag|boot|cloth|porter)/.test(raw)) {
      return '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"></path><line x1="3" y1="6" x2="21" y2="6"></line><path d="M16 10a4 4 0 0 1-8 0"></path></svg>';
    }
    return '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg>';
  }

  function buildStandardFaqGroups(draft) {
    const title = (draft && draft.title) || 'this trip';
    const maxAlt = (draft && draft.maxAltitudeM) ? `${Number(draft.maxAltitudeM).toLocaleString()} m` : 'high mountain altitudes';
    return [
      {
        key: 'general',
        label: 'General Information',
        enumKey: 'GENERAL',
        items: [
          {
            question: `How difficult is the ${title}?`,
            answerHtml: '<p>This itinerary is well-paced with gradual elevation gain. Moderate fitness and regular cardio preparation 4–6 weeks before departure make the journey comfortable and enjoyable.</p>'
          },
          {
            question: `What is the best time for the ${title}?`,
            answerHtml: '<p>Spring (March–May) and Autumn (September–November) offer the clearest mountain views and stable weather. Winter and Monsoon departures can also be arranged on request.</p>'
          }
        ]
      },
      {
        key: 'permits',
        label: 'Permits and Logistics',
        enumKey: 'BOOKING',
        items: [
          {
            question: 'What trekking permits are required and are they arranged for me?',
            answerHtml: '<p>Yes, our Kathmandu operations team arranges all required national park, conservation area, TIMS, or restricted-area permits plus private airport pickups and drop-offs ahead of departure.</p>'
          }
        ]
      },
      {
        key: 'accommodation',
        label: 'Accommodation and Food',
        enumKey: 'GENERAL',
        items: [
          {
            question: 'What kind of accommodation and food are available during the trip?',
            answerHtml: '<p>We include 3-star boutique hotels in Kathmandu and clean, family-run tea houses and mountain lodges along the trail serving freshly cooked Dal Bhat, soups, noodles, eggs, and hot drinks.</p>'
          }
        ]
      },
      {
        key: 'health',
        label: 'Health and Safety',
        enumKey: 'HEALTH',
        items: [
          {
            question: `Is travel insurance covering ${maxAlt} necessary?`,
            answerHtml: `<p>Yes, comprehensive travel insurance explicitly covering high-altitude trekking up to ${maxAlt}, emergency medical treatment, and helicopter evacuation is mandatory before departure.</p>`
          }
        ]
      },
      {
        key: 'payments',
        label: 'Payments & Extra Costs',
        enumKey: 'BOOKING',
        items: [
          {
            question: 'How much deposit confirms a booking and how is the balance paid?',
            answerHtml: '<p>A 20% advance deposit secures your guide assignment, hotels, flights, and permit processing, with the remaining balance payable upon arrival in Kathmandu via cash (USD/NPR) or card.</p>'
          }
        ]
      },
      {
        key: 'cultural',
        label: 'Cultural Insights',
        enumKey: 'GENERAL',
        items: [
          {
            question: 'What local customs and trail etiquette should I follow?',
            answerHtml: '<p>Walk clockwise around Buddhist stupas, mani stone walls, and prayer wheels; remove shoes before entering shrines or temples; wear modest clothing inside sacred sites; and always ask warmly before photographing villagers.</p>'
          }
        ]
      }
    ];
  }

  function createDraft(pkg, options) {
    const isNew = !pkg;
    const rawTags = (pkg && pkg.tagsJson && typeof pkg.tagsJson === 'object' && !Array.isArray(pkg.tagsJson))
      ? JSON.parse(JSON.stringify(pkg.tagsJson))
      : {};
    const rawPricing = (pkg && pkg.groupPricingJson && !Array.isArray(pkg.groupPricingJson))
      ? JSON.parse(JSON.stringify(pkg.groupPricingJson))
      : {};
    const rawPacking = (pkg && pkg.packingListJson && !Array.isArray(pkg.packingListJson))
      ? JSON.parse(JSON.stringify(pkg.packingListJson))
      : {};
    const rawReadBefore = (pkg && pkg.readBeforeBookJson && !Array.isArray(pkg.readBeforeBookJson))
      ? JSON.parse(JSON.stringify(pkg.readBeforeBookJson))
      : (Array.isArray(pkg && pkg.readBeforeBookJson) ? { items: pkg.readBeforeBookJson } : {});
    const rawAlt = (pkg && pkg.altitudeProfileJson && typeof pkg.altitudeProfileJson === 'object')
      ? JSON.parse(JSON.stringify(pkg.altitudeProfileJson))
      : {};
    const rawWeather = (pkg && pkg.weatherProfileJson && typeof pkg.weatherProfileJson === 'object')
      ? JSON.parse(JSON.stringify(pkg.weatherProfileJson))
      : {};

    const galleries = (pkg && Array.isArray(pkg.galleries)) ? pkg.galleries : [];
    const pickSlot = (slot, idx) => {
      const hit = galleries.find((g) => g.slot === slot)
        || (galleries[idx] && galleries[idx].slot !== 'GALLERY' ? galleries[idx] : null);
      if (!hit || !hit.media) return { slot, imageUrl: '', altText: '' };
      return {
        slot,
        imageUrl: hit.media.legacyLocalPath || hit.media.secureUrl || '',
        altText: hit.caption || hit.media.altText || ''
      };
    };

    const heroTiles = HERO_SLOT_META.map((m, idx) => pickSlot(m.slot, idx));
    const heroUrlSet = new Set(heroTiles.map((t) => t.imageUrl).filter(Boolean));
    const heroSlotNames = new Set(HERO_SLOT_META.map((m) => m.slot));
    const extraGallery = galleries
      .filter((g) => g && g.media && (g.slot === 'GALLERY' || !heroSlotNames.has(g.slot)))
      .filter((g) => {
        const u = g.media.legacyLocalPath || g.media.secureUrl || '';
        return u && !heroUrlSet.has(u);
      })
      .map((g) => ({
        imageUrl: g.media.legacyLocalPath || g.media.secureUrl || '',
        altText: g.caption || g.media.altText || ''
      }));

    const startPrice = pkg ? Number(pkg.startingPriceUsd || 995) : 995;
    const days = pkg ? Number(pkg.durationDays || 7) : 7;
    const defaultDest = (options.destinations && options.destinations[0] && options.destinations[0].id) || null;

    return {
      isNew,
      id: pkg ? pkg.id : null,
      title: pkg ? (pkg.title || '') : '',
      subtitle: pkg ? (pkg.subtitle || '') : '',
      slug: pkg ? (pkg.slug || '') : '',
      trekKey: pkg ? (pkg.trekKey || '') : '',
      slugDirty: !isNew,
      trekKeyDirty: !isNew,
      type: pkg ? (pkg.type || 'TREK') : 'TREK',
      difficulty: pkg ? (pkg.difficulty || 'MODERATE') : 'MODERATE',
      destinationId: pkg ? (pkg.destinationId || '') : (defaultDest || ''),
      categoryId: pkg && pkg.categoryId ? String(pkg.categoryId) : '',
      status: pkg ? (pkg.status || 'DRAFT') : 'DRAFT',
      isFeatured: pkg ? Boolean(pkg.isFeatured) : false,
      durationDays: days,
      maxAltitudeM: pkg && pkg.maxAltitudeM ? pkg.maxAltitudeM : '',
      startingPriceUsd: startPrice,
      discountPriceUsd: pkg && pkg.discountPriceUsd !== null && pkg.discountPriceUsd !== undefined ? Number(pkg.discountPriceUsd) : '',
      luxuryPriceUsd: pkg && pkg.luxuryPriceUsd !== null && pkg.luxuryPriceUsd !== undefined ? Number(pkg.luxuryPriceUsd) : '',
      priceOnRequest: pkg ? Boolean(pkg.priceOnRequest) : false,

      tagsJson: {
        ...rawTags,
        heroMoreText: rawTags.heroMoreText || '',
        heroTileCaptions: Array.from({ length: 5 }, (_, idx) => {
          const cap = Array.isArray(rawTags.heroTileCaptions) ? rawTags.heroTileCaptions[idx] : null;
          return {
            title: (cap && cap.title) || '',
            sub: (cap && cap.sub) || ''
          };
        }),
        sectionHeadings: {
          overviewTitle: (rawTags.sectionHeadings && rawTags.sectionHeadings.overviewTitle) || '',
          itineraryTitle: (rawTags.sectionHeadings && rawTags.sectionHeadings.itineraryTitle) || '',
          includesTitle: (rawTags.sectionHeadings && rawTags.sectionHeadings.includesTitle) || '',
          datesTitle: (rawTags.sectionHeadings && rawTags.sectionHeadings.datesTitle) || '',
          packingTitle: (rawTags.sectionHeadings && rawTags.sectionHeadings.packingTitle) || '',
          reviewsTitle: (rawTags.sectionHeadings && rawTags.sectionHeadings.reviewsTitle) || '',
          faqsTitle: (rawTags.sectionHeadings && rawTags.sectionHeadings.faqsTitle) || '',
          ymlTitle: (rawTags.sectionHeadings && rawTags.sectionHeadings.ymlTitle) || ''
        },
        pageReviews: Array.isArray(rawTags.pageReviews)
          ? rawTags.pageReviews.map((r) => ({
              name: (r && r.name) || '',
              country: (r && r.country) || '',
              date: (r && r.date) || '',
              badge: (r && r.badge) || 'Verified Traveler',
              title: (r && r.title) || '',
              tripTitle: (r && r.tripTitle) || '',
              body: (r && r.body) || '',
              guideName: (r && r.guideName) || '',
              votes: Number((r && r.votes) || 0)
            }))
          : [],
        faqGroups: Array.isArray(rawTags.faqGroups) && rawTags.faqGroups.length > 0
          ? rawTags.faqGroups.map((g, gi) => ({
              key: (g && g.key) || `cat-${gi + 1}`,
              label: (g && g.label) || `Category ${gi + 1}`,
              enumKey: (g && g.enumKey) || 'GENERAL',
              items: Array.isArray(g && g.items)
                ? g.items.map((it) => ({
                    question: (it && it.question) || '',
                    answerHtml: (it && it.answerHtml) || ''
                  }))
                : []
            }))
          : ((pkg && Array.isArray(pkg.faqs) && pkg.faqs.length > 0)
              ? [{
                  key: 'general',
                  label: 'General Information',
                  enumKey: 'GENERAL',
                  items: pkg.faqs.map((f) => ({
                    question: f.question || '',
                    answerHtml: f.answerHtml || ''
                  }))
                }]
              : []),
        sidebarBadge: rawTags.sidebarBadge || 'BEST SELLER',
        groupDiscountLabel: rawTags.groupDiscountLabel || 'WE OFFER GROUP DISCOUNT',
        highlightsTitle: rawTags.highlightsTitle || '',
        highlightsSubtitle: rawTags.highlightsSubtitle || '',
        whyBookTitle: rawTags.whyBookTitle || '',
        whyBookIntro: rawTags.whyBookIntro || '',
        whyBookCards: Array.isArray(rawTags.whyBookCards)
          ? rawTags.whyBookCards.map((c) => ({ title: (c && c.title) || '', desc: (c && c.desc) || '' }))
          : [],
        itineraryIntro: rawTags.itineraryIntro || '',
        includesIntro: rawTags.includesIntro || '',
        includesSub: rawTags.includesSub || '',
        excludesSub: rawTags.excludesSub || '',
        protectionTitle: rawTags.protectionTitle || '',
        protectionBody: rawTags.protectionBody || '',
        bookingTrustItems: Array.isArray(rawTags.bookingTrustItems) && rawTags.bookingTrustItems.length > 0
          ? rawTags.bookingTrustItems.slice(0, 3)
          : ['100% Guaranteed Departures', '2–4 Hr Response Time', 'Licensed Local Nepal Guides'],
        routeMap: {
          title: (rawTags.routeMap && rawTags.routeMap.title) || '',
          subtitle: (rawTags.routeMap && rawTags.routeMap.subtitle) || '',
          imageUrl: (rawTags.routeMap && rawTags.routeMap.imageUrl) || ''
        },
        bookingBanner: {
          title: (rawTags.bookingBanner && rawTags.bookingBanner.title) || '',
          body: (rawTags.bookingBanner && rawTags.bookingBanner.body) || ''
        },
        bottomCta: {
          badge: (rawTags.bottomCta && rawTags.bottomCta.badge) || 'PLAN YOUR HIMALAYAN EXPEDITION',
          title: (rawTags.bottomCta && rawTags.bottomCta.title) || '',
          body: (rawTags.bottomCta && rawTags.bottomCta.body) || ''
        }
      },
      routeMapUrl: (pkg && pkg.routeMapMedia && (pkg.routeMapMedia.legacyLocalPath || pkg.routeMapMedia.secureUrl))
        || (rawTags.routeMap && rawTags.routeMap.imageUrl)
        || '',

      groupPricingJson: {
        intro: '',
        sidebarTiers: Array.isArray(rawPricing.sidebarTiers) ? rawPricing.sidebarTiers : [],
        sidebarBullets: Array.isArray(rawPricing.sidebarBullets) ? rawPricing.sidebarBullets : [],
        tiers: [],
        tableRows: []
      },

      heroSummary: (pkg && pkg.heroSummary) || '',
      heroTiles,
      extraGallery,

      tripFactsJson: (pkg && Array.isArray(pkg.tripFactsJson)) ? JSON.parse(JSON.stringify(pkg.tripFactsJson)) : [],
      overviewHtml: (pkg && pkg.overviewHtml) || '',
      highlightsJson: (pkg && Array.isArray(pkg.highlightsJson))
        ? pkg.highlightsJson.map((h) => (typeof h === 'string'
            ? { title: h, text: '' }
            : { title: (h && h.title) || '', text: (h && h.text) || '' }))
        : [],

      itineraryDays: (pkg && Array.isArray(pkg.itineraryDays))
        ? pkg.itineraryDays.map((d, i) => ({
            dayNumber: d.dayNumber || i + 1,
            title: d.title || '',
            subtitle: d.subtitle || '',
            altitudeM: d.altitudeM !== null && d.altitudeM !== undefined ? d.altitudeM : '',
            durationHours: d.durationHours || '',
            distanceKm: d.distanceKm || '',
            meals: d.meals || '',
            accommodation: d.accommodation || '',
            locationName: d.locationName || '',
            descriptionHtml: d.descriptionHtml || ''
          }))
        : [],

      inclusionsJson: normIncExcList(pkg && pkg.inclusionsJson),
      exclusionsJson: normIncExcList(pkg && pkg.exclusionsJson),
      departureDatesJson: (pkg && Array.isArray(pkg.departureDatesJson)) ? JSON.parse(JSON.stringify(pkg.departureDatesJson)) : [],

      packingListJson: {
        intro: rawPacking.intro || '',
        bannerTitle: rawPacking.bannerTitle || '',
        bannerDesc: rawPacking.bannerDesc || '',
        concludingNote: rawPacking.concludingNote || '',
        categories: Array.isArray(rawPacking.categories)
          ? rawPacking.categories.map((c) => ({
              title: c.title || '',
              items: Array.isArray(c.items)
                ? c.items.map((it) => ({ label: it.label || '', qty: it.qty || '', desc: it.desc || '' }))
                : []
            }))
          : []
      },

      readBeforeBookJson: {
        title: rawReadBefore.title || 'Read Before You Book',
        subtitle: rawReadBefore.subtitle || '',
        secondarySubtitle: rawReadBefore.secondarySubtitle || '',
        items: Array.isArray(rawReadBefore.items)
          ? rawReadBefore.items.map((it, idx) => ({
              id: it.id || `topic-${idx + 1}`,
              title: it.title || '',
              contentHtml: it.contentHtml || ''
            }))
          : []
      },

      altitudeProfileJson: {
        sectionTitle: rawAlt.sectionTitle || '',
        intro: '',
        overnightTable: Array.isArray(rawAlt.overnightTable)
          ? rawAlt.overnightTable.map((r) => ({ day: r.day || '', stop: r.stop || '', altitude: r.altitude || '' }))
          : [],
        higherPlaces: []
      },

      bestSeasonsJson: (pkg && Array.isArray(pkg.bestSeasonsJson)) ? [...pkg.bestSeasonsJson] : [],
      weatherProfileJson: {
        sectionTitle: rawWeather.sectionTitle || '',
        weatherTitle: rawWeather.weatherTitle || '',
        baseDailyData: Array.isArray(rawWeather.baseDailyData)
          ? rawWeather.baseDailyData.map((d, idx) => ({
              label: d.label || `Day ${idx + 1}`,
              min: Number.isFinite(Number(d.min)) ? Number(d.min) : 0,
              max: Number.isFinite(Number(d.max)) ? Number(d.max) : 15
            }))
          : [],
        monthData: Array.isArray(rawWeather.monthData)
          ? rawWeather.monthData.map((m) => ({
              name: m.name || m.month || 'Month',
              min: Number.isFinite(Number(m.min)) ? Number(m.min) : 0,
              max: Number.isFinite(Number(m.max)) ? Number(m.max) : 15
            }))
          : []
      },

      faqs: (pkg && Array.isArray(pkg.faqs))
        ? pkg.faqs.map((f, idx) => ({
            category: f.category || 'GENERAL',
            question: f.question || '',
            answerHtml: f.answerHtml || '',
            sortOrder: f.sortOrder !== undefined ? f.sortOrder : idx
          }))
        : [],

      seo: {
        metaTitle: (pkg && pkg.seo && pkg.seo.metaTitle) || '',
        metaDescription: (pkg && pkg.seo && pkg.seo.metaDescription) || '',
        canonicalUrl: (pkg && pkg.seo && pkg.seo.canonicalUrl) || '',
        keywords: (pkg && pkg.seo && pkg.seo.keywords) || ''
      },

      recommendedPackageIds: (pkg && Array.isArray(pkg.recommendations))
        ? pkg.recommendations.map((r) => r.recommendedPackageId).filter(Boolean)
        : []
    };
  }

  /**
   * Opens the 9-tab Visual Package Editor for creating (`id = null`) or editing (`id = number/string`) a Package.
   */
  async function openPackageEditor(id, ctx) {
    const { api, toast, esc, openModal, closeModal, onSaved } = ctx;
    try {
      const [optRes, pkgRes] = await Promise.all([
        api('/packages/options'),
        id ? api(`/packages/${id}`) : Promise.resolve({ data: { package: null } })
      ]);
      const options = (optRes && optRes.data) || { destinations: [], categories: [], packages: [] };
      const pkg = pkgRes && pkgRes.data ? pkgRes.data.package : null;
      const draft = createDraft(pkg, options);
      let activeTab = 'basic';
      let sidebarPreviewTiersOpen = true;
      let activeHeroTileIdx = 0;
      let expandedItineraryDays = new Set([0]);
      let expandedPackingCats = new Set([0]);
      let activeDepMode = 'group';
      let activeDepMonth = 'ALL';
      let expandedReviews = new Set([0]);
      let dayRteSourceModes = new Set();
      let expandedRbbTopics = new Set([0]);
      let rbbRteSourceModes = new Set();
      let altPreviewUnit = 'm';
      let weatherPreviewTab = 'daily';
      let weatherPreviewUnit = 'c';
      let weatherPreviewMonth = 'January';
      let activeFaqCatIdx = 0;
      let expandedFaqIndices = new Set([0]);
      let faqCatSettingsOpen = false;
      let serpDevice = 'desktop';
      let recSearchQuery = '';
      let recTypeFilter = 'ALL';
      let rteSourceMode = false;

      const modalTitle = draft.isNew
        ? 'Create New Trekking / Tour Package'
        : `Edit Package: ${draft.title}`;

      openModal(modalTitle, '<div id="pe-root" class="pe-shell"><div class="loading-box">Preparing visual editor...</div></div>', '1280px');
      const root = document.getElementById('pe-root');

      function getFolder() {
        return draft.type === 'TOUR' ? 'tour' : 'trek';
      }

      function getListingPathHint() {
        const cat = (options.categories || []).find((c) => String(c.id) === String(draft.categoryId));
        if (cat && cat.listingPage === 'tours') return '/nepal-tour-packages';
        return draft.type === 'TOUR' ? '/nepal-tour-packages' : '/nepal-trekking-packages';
      }

      function getRegionName() {
        const dest = (options.destinations || []).find((d) => String(d.id) === String(draft.destinationId));
        return (dest && dest.name) || 'Nepal Himalayas';
      }

      function buildRichTextEditorHtml(key, htmlValue, sourceMode, extraClass = '') {
        const raw = String(htmlValue || '');
        const visualHtml = raw.trim()
          ? (raw.trim().startsWith('<') ? raw : `<p>${esc(raw).replace(/\n+/g, '</p><p>')}</p>`)
          : '<p></p>';
        return `
          <div class="pe-rte-wrap ${extraClass}" data-rte-wrap="${esc(key)}">
            <div class="pe-rte-toolbar">
              <div class="pe-rte-row">
                <button type="button" class="pe-rte-btn" data-rte-cmd="undo" title="Undo" aria-label="Undo">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 14L4 9l5-5"/><path d="M20 20v-7a4 4 0 0 0-4-4H4"/></svg>
                </button>
                <button type="button" class="pe-rte-btn" data-rte-cmd="redo" title="Redo" aria-label="Redo">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 14l5-5-5-5"/><path d="M4 20v-7a4 4 0 0 1 4-4h12"/></svg>
                </button>
                <span class="pe-rte-sep"></span>
                <select class="pe-rte-select" data-rte-block-sel title="Block Format" aria-label="Text Format">
                  <option value="P">Paragraph</option>
                  <option value="H2">Heading 2</option>
                  <option value="H3">Heading 3</option>
                  <option value="H4">Heading 4</option>
                </select>
                <span class="pe-rte-sep"></span>
                <button type="button" class="pe-rte-btn pe-rte-txt" data-rte-cmd="bold" title="Bold" aria-label="Bold"><strong>B</strong></button>
                <button type="button" class="pe-rte-btn pe-rte-txt" data-rte-cmd="italic" title="Italic" aria-label="Italic"><em>I</em></button>
                <button type="button" class="pe-rte-btn pe-rte-txt" data-rte-cmd="underline" title="Underline" aria-label="Underline"><u>U</u></button>
                <button type="button" class="pe-rte-btn pe-rte-txt" data-rte-cmd="strikeThrough" title="Strikethrough" aria-label="Strikethrough"><s>S</s></button>
                <button type="button" class="pe-rte-btn" data-rte-cmd="removeFormat" title="Clear Formatting" aria-label="Clear Formatting">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7V4h16v3"/><path d="M9 20h6"/><path d="M12 4v16"/><path d="M15 15l5 5"/><path d="M20 15l-5 5"/></svg>
                </button>
                <span class="pe-rte-sep"></span>
                <label class="pe-rte-color-btn" title="Text Color" aria-label="Text Color">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="13.5" cy="6.5" r="1" fill="currentColor"/><circle cx="17.5" cy="10.5" r="1" fill="currentColor"/><circle cx="8.5" cy="7.5" r="1" fill="currentColor"/><circle cx="6.5" cy="12.5" r="1" fill="currentColor"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z"/></svg>
                  <input type="color" data-rte-fore value="#10271F">
                </label>
                <label class="pe-rte-color-btn" title="Highlight Color" aria-label="Highlight Color">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 11l-8-8-8.6 8.6a2 2 0 0 0 0 2.8l5.2 5.2c.8.8 2 .8 2.8 0L19 11z"/><path d="M5 2l5 5"/><path d="M2 13h15"/><path d="M22 20a2 2 0 1 1-4 0c0-1.6 1.7-2.4 2-4 .3 1.6 2 2.4 2 4z"/></svg>
                  <input type="color" data-rte-bg value="#FEF08A">
                </label>
                <span class="pe-rte-sep"></span>
                <button type="button" class="pe-rte-btn" data-rte-cmd="justifyLeft" title="Align Left" aria-label="Align Left">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="15" y2="12"/><line x1="3" y1="18" x2="18" y2="18"/></svg>
                </button>
                <button type="button" class="pe-rte-btn" data-rte-cmd="justifyCenter" title="Align Center" aria-label="Align Center">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><line x1="3" y1="6" x2="21" y2="6"/><line x1="6" y1="12" x2="18" y2="12"/><line x1="4" y1="18" x2="20" y2="18"/></svg>
                </button>
                <button type="button" class="pe-rte-btn" data-rte-cmd="justifyRight" title="Align Right" aria-label="Align Right">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><line x1="3" y1="6" x2="21" y2="6"/><line x1="9" y1="12" x2="21" y2="12"/><line x1="6" y1="18" x2="21" y2="18"/></svg>
                </button>
                <button type="button" class="pe-rte-btn" data-rte-cmd="justifyFull" title="Justify" aria-label="Justify">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>
                </button>
                <span class="pe-rte-sep"></span>
                <button type="button" class="pe-rte-btn" data-rte-cmd="insertUnorderedList" title="Bullet List" aria-label="Bullet List">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><line x1="9" y1="6" x2="20" y2="6"/><line x1="9" y1="12" x2="20" y2="12"/><line x1="9" y1="18" x2="20" y2="18"/><circle cx="4.5" cy="6" r="1.2" fill="currentColor" stroke="none"/><circle cx="4.5" cy="12" r="1.2" fill="currentColor" stroke="none"/><circle cx="4.5" cy="18" r="1.2" fill="currentColor" stroke="none"/></svg>
                </button>
                <button type="button" class="pe-rte-btn" data-rte-cmd="insertOrderedList" title="Numbered List" aria-label="Numbered List">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="10" y1="6" x2="21" y2="6"/><line x1="10" y1="12" x2="21" y2="12"/><line x1="10" y1="18" x2="21" y2="18"/><path d="M4 6h1v4"/><path d="M4 10h2"/><path d="M6 18H4c0-1 2-2 2-3s-1-1.5-2-1"/></svg>
                </button>
              </div>
              <div class="pe-rte-row">
                <button type="button" class="pe-rte-btn" data-rte-block="BLOCKQUOTE" title="Blockquote" aria-label="Blockquote">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 21c3 0 7-1 7-8V5c0-1.25-.756-2.017-2-2H4c-1.25 0-2 .75-2 1.972V11c0 1.25.75 2 2 2 1 0 1 0 1 1v1c0 1-1 2-2 2s-1 .008-1 1.031V21z"/><path d="M15 21c3 0 7-1 7-8V5c0-1.25-.757-2.017-2-2h-4c-1.25 0-2 .75-2 1.972V11c0 1.25.75 2 2 2h.75c0 2.25.25 4-2.75 4v3z"/></svg>
                </button>
                <button type="button" class="pe-rte-btn" data-rte-action="callout" title="Insert Note Box" aria-label="Insert Note Box">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>
                </button>
                <span class="pe-rte-sep"></span>
                <button type="button" class="pe-rte-btn" data-rte-action="link" title="Insert Link" aria-label="Insert Link">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>
                </button>
                <button type="button" class="pe-rte-btn" data-rte-action="image" title="Insert Image from Media Library" aria-label="Insert Image">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
                </button>
                <button type="button" class="pe-rte-btn" data-rte-action="video" title="Insert Video URL" aria-label="Insert Video">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="4" width="20" height="16" rx="2.5"/><polygon points="10 9 15 12 10 15 10 9" fill="currentColor" stroke="none"/></svg>
                </button>
                <button type="button" class="pe-rte-btn" data-rte-action="embed" title="Insert Embed Snippet" aria-label="Insert Embed">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg>
                </button>
                <button type="button" class="pe-rte-btn pe-rte-btn-caret" data-rte-action="table" title="Insert Table" aria-label="Insert Table">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="3" y1="15" x2="21" y2="15"/><line x1="9" y1="3" x2="9" y2="21"/><line x1="15" y1="3" x2="15" y2="21"/></svg>
                  <svg width="10" height="10" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 10l5 5 5-5z"/></svg>
                </button>
                <button type="button" class="pe-rte-btn" data-rte-cmd="insertHorizontalRule" title="Horizontal Divider" aria-label="Horizontal Divider">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><line x1="4" y1="12" x2="20" y2="12"/></svg>
                </button>
                <button type="button" class="pe-rte-btn" data-rte-action="break" title="Insert Section Break" aria-label="Insert Section Break">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><line x1="20" y1="4" x2="8.12" y2="15.88"/><line x1="14.47" y1="14.48" x2="20" y2="20"/><line x1="8.12" y1="8.12" x2="12" y2="12"/></svg>
                </button>
                <div style="flex:1;"></div>
                <button type="button" class="pe-rte-btn" data-rte-action="find" title="Find &amp; Replace" aria-label="Find and Replace">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
                </button>
                <button type="button" class="pe-rte-btn ${sourceMode ? 'active' : ''}" data-rte-action="source" title="Toggle HTML Source" aria-label="Toggle HTML Source">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="4" width="20" height="16" rx="2.5"/><polyline points="9 9 6 12 9 15"/><polyline points="15 9 18 12 15 15"/><line x1="13" y1="8" x2="11" y2="16"/></svg>
                </button>
                <button type="button" class="pe-rte-btn" data-rte-action="expand" title="Expand Fullscreen" aria-label="Toggle Fullscreen">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><polyline points="21 15 21 21 15 21"/><polyline points="3 9 3 3 9 3"/></svg>
                </button>
              </div>
              <div class="pe-rte-findbar" data-rte-findbar hidden>
                <input type="text" data-rte-find-q placeholder="Find text...">
                <input type="text" data-rte-rep-q placeholder="Replace with...">
                <button type="button" class="btn btn-outline btn-xs" data-rte-rep-all>Replace All</button>
                <button type="button" class="btn btn-outline btn-xs" data-rte-find-close>&times;</button>
              </div>
            </div>
            <div class="pe-rte-canvas" data-rte-canvas contenteditable="true" ${sourceMode ? 'hidden' : ''}>${visualHtml}</div>
            <textarea class="pe-rte-raw" data-rte-raw ${sourceMode ? '' : 'hidden'}>${esc(raw)}</textarea>
          </div>
        `;
      }

      function wireRichTextEditor(scopeEl, key, cfg) {
        const wrap = scopeEl.querySelector(`[data-rte-wrap="${key}"]`);
        if (!wrap) return;
        const canvas = wrap.querySelector('[data-rte-canvas]');
        const rawArea = wrap.querySelector('[data-rte-raw]');
        const findBar = wrap.querySelector('[data-rte-findbar]');
        const sync = (val) => {
          cfg.setValue(val);
          if (cfg.onChange) cfg.onChange(val);
        };
        const isSource = () => Boolean(cfg.getSourceMode && cfg.getSourceMode());

        canvas.addEventListener('input', () => {
          rawArea.value = canvas.innerHTML;
          sync(canvas.innerHTML);
        });
        rawArea.addEventListener('input', () => {
          canvas.innerHTML = rawArea.value;
          sync(rawArea.value);
        });

        const insertHtml = (snippet) => {
          if (isSource()) {
            const next = String(cfg.getValue() || '') + snippet;
            rawArea.value = next;
            canvas.innerHTML = next;
            sync(next);
          } else {
            canvas.focus();
            document.execCommand('insertHTML', false, snippet);
            rawArea.value = canvas.innerHTML;
            sync(canvas.innerHTML);
          }
        };

        wrap.querySelectorAll('[data-rte-cmd]').forEach((btn) => {
          btn.addEventListener('click', () => {
            if (isSource()) return;
            canvas.focus();
            document.execCommand(btn.dataset.rteCmd, false, null);
            rawArea.value = canvas.innerHTML;
            sync(canvas.innerHTML);
          });
        });
        wrap.querySelectorAll('[data-rte-block]').forEach((btn) => {
          btn.addEventListener('click', () => {
            if (isSource()) return;
            canvas.focus();
            document.execCommand('formatBlock', false, btn.dataset.rteBlock);
            rawArea.value = canvas.innerHTML;
            sync(canvas.innerHTML);
          });
        });
        wrap.querySelector('[data-rte-block-sel]').addEventListener('change', (e) => {
          if (isSource()) return;
          canvas.focus();
          document.execCommand('formatBlock', false, e.target.value);
          rawArea.value = canvas.innerHTML;
          sync(canvas.innerHTML);
        });
        wrap.querySelector('[data-rte-fore]').addEventListener('input', (e) => {
          if (isSource()) return;
          canvas.focus();
          document.execCommand('foreColor', false, e.target.value);
          rawArea.value = canvas.innerHTML;
          sync(canvas.innerHTML);
        });
        wrap.querySelector('[data-rte-bg]').addEventListener('input', (e) => {
          if (isSource()) return;
          canvas.focus();
          document.execCommand('hiliteColor', false, e.target.value);
          rawArea.value = canvas.innerHTML;
          sync(canvas.innerHTML);
        });

        wrap.querySelector('[data-rte-action="callout"]').addEventListener('click', () => {
          insertHtml('<blockquote><p><strong>Note:</strong> Add a trail tip or highlight here.</p></blockquote><p></p>');
        });
        wrap.querySelector('[data-rte-action="link"]').addEventListener('click', () => {
          if (isSource()) return;
          const url = prompt('Enter link URL (e.g. https://... or /trek/...):');
          if (!url) return;
          canvas.focus();
          document.execCommand('createLink', false, url.trim());
          rawArea.value = canvas.innerHTML;
          sync(canvas.innerHTML);
        });
        wrap.querySelector('[data-rte-action="image"]').addEventListener('click', () => {
          if (!window.NutSectionEditor || !window.NutSectionEditor.openMediaPicker) return;
          window.NutSectionEditor.openMediaPicker({
            api,
            toast,
            esc,
            onSelect: (picked) => {
              const src = resolveUrl(picked);
              insertHtml(`<p><img src="${src}" alt="${draft.title || 'Nepal Trek'}" style="max-width:100%;border-radius:10px;"></p>`);
            }
          });
        });
        wrap.querySelector('[data-rte-action="video"]').addEventListener('click', () => {
          const url = prompt('Enter YouTube or video URL:');
          if (!url || !url.trim()) return;
          const clean = url.trim();
          const ytMatch = clean.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([A-Za-z0-9_-]{6,})/);
          if (ytMatch) {
            insertHtml(`<p><iframe src="https://www.youtube.com/embed/${ytMatch[1]}" title="Trip video" style="width:100%;aspect-ratio:16/9;border:0;border-radius:10px;" allowfullscreen></iframe></p>`);
          } else {
            insertHtml(`<p><video controls style="max-width:100%;border-radius:10px;" src="${esc(clean)}"></video></p>`);
          }
        });
        wrap.querySelector('[data-rte-action="embed"]').addEventListener('click', () => {
          const snippet = prompt('Paste custom HTML or embed code:');
          if (!snippet || !snippet.trim()) return;
          insertHtml(snippet.trim());
        });
        wrap.querySelector('[data-rte-action="table"]').addEventListener('click', () => {
          const dims = prompt('Table size (rows x cols, e.g. 3x3):', '3x3');
          if (!dims) return;
          const m = dims.match(/(\d+)\s*[xX,]\s*(\d+)/);
          const rows = Math.min(12, Math.max(1, m ? parseInt(m[1], 10) : 3));
          const cols = Math.min(8, Math.max(1, m ? parseInt(m[2], 10) : 3));
          let html = '<table style="width:100%;border-collapse:collapse;margin:12px 0;"><thead><tr>';
          for (let c = 1; c <= cols; c++) html += `<th style="border:1px solid #d7deda;padding:8px;background:#f3f8f5;text-align:left;">Header ${c}</th>`;
          html += '</tr></thead><tbody>';
          for (let r = 1; r < rows; r++) {
            html += '<tr>';
            for (let c = 1; c <= cols; c++) html += '<td style="border:1px solid #d7deda;padding:8px;">Cell</td>';
            html += '</tr>';
          }
          html += '</tbody></table><p></p>';
          insertHtml(html);
        });
        wrap.querySelector('[data-rte-action="break"]').addEventListener('click', () => {
          insertHtml('<hr class="section-break"><p></p>');
        });
        wrap.querySelector('[data-rte-action="find"]').addEventListener('click', () => {
          findBar.hidden = !findBar.hidden;
          if (!findBar.hidden) wrap.querySelector('[data-rte-find-q]').focus();
        });
        wrap.querySelector('[data-rte-find-close]').addEventListener('click', () => {
          findBar.hidden = true;
        });
        wrap.querySelector('[data-rte-rep-all]').addEventListener('click', () => {
          const q = wrap.querySelector('[data-rte-find-q]').value;
          const rep = wrap.querySelector('[data-rte-rep-q]').value;
          if (!q) return;
          const next = String(cfg.getValue() || '').split(q).join(rep);
          canvas.innerHTML = next;
          rawArea.value = next;
          sync(next);
          toast('Replaced matching text.');
        });
        wrap.querySelector('[data-rte-action="source"]').addEventListener('click', () => {
          if (cfg.onToggleSource) cfg.onToggleSource();
        });
        wrap.querySelector('[data-rte-action="expand"]').addEventListener('click', () => {
          wrap.classList.toggle('is-expanded');
        });
      }

      function renderShell() {
        const heroFilled = draft.heroTiles.filter((t) => Boolean(String(t.imageUrl || '').trim())).length;
        const incCount = draft.inclusionsJson.length;
        const excCount = draft.exclusionsJson.length;
        const faqCount = (draft.tagsJson.faqGroups && draft.tagsJson.faqGroups.length > 0)
          ? draft.tagsJson.faqGroups.reduce((sum, g) => sum + ((g.items && g.items.length) || 0), 0)
          : draft.faqs.length;
        const revCount = (draft.tagsJson.pageReviews && draft.tagsJson.pageReviews.length) || 0;
        const tabs = [
          { key: 'basic', group: 'setup', num: '★', label: 'Basic & Sticky Card', desc: 'Package identity, route URL, pricing & right-hand sticky booking sidebar card', count: null },
          { key: 'hero', group: 'sections', num: '01', label: 'Hero & Gallery', desc: 'Top H1 heading, intro summary, Learn More text & 5-tile bento gallery with captions', count: `${heroFilled}/5` },
          { key: 'facts', group: 'sections', num: '02', label: 'Overview & Why Book', desc: 'Tour/Trek overview narrative, key highlights showcase & Why Book cards', count: `${draft.highlightsJson.length}/${draft.tagsJson.whyBookCards.length}` },
          { key: 'itinerary', group: 'sections', num: '03', label: 'Day-by-Day Itinerary', desc: 'Collapsible daily itinerary cards with elevation, meals, duration & accommodation', count: String(draft.itineraryDays.length) },
          { key: 'incexc', group: 'sections', num: '04', label: 'Includes & Excludes', desc: 'Two-column included/excluded lists & financial protection guarantee banner', count: `${incCount}/${excCount}` },
          { key: 'pricing', group: 'sections', num: '05', label: 'Dates & Packing', desc: 'Scheduled departure dates table, comprehensive packing checklist & pricing overrides', count: String(draft.departureDatesJson.length) },
          { key: 'altweather', group: 'sections', num: '06', label: 'Read Before You Book', desc: 'Essential pre-booking guidance topics plus optional altitude & weather details', count: String(draft.readBeforeBookJson.items.length) },
          { key: 'reviewsmap', group: 'sections', num: '07', label: 'Map, Booking & Reviews', desc: 'Route map preview, mid-page booking banner & verified customer review stories', count: String(revCount) },
          { key: 'faqs', group: 'sections', num: '08', label: 'FAQs, SEO & Related', desc: '6-category FAQ tabs, Google SERP meta preview & You Might Also Like cards', count: String(faqCount) }
        ];

        const activeIdx = Math.max(0, tabs.findIndex((t) => t.key === activeTab));
        const activeMeta = tabs[activeIdx] || tabs[0];
        const liveUrl = `/${getFolder()}/${draft.slug || 'package-slug'}/`;
        const setupTabs = tabs.filter((t) => t.group === 'setup');
        const sectionTabs = tabs.filter((t) => t.group === 'sections');

        const renderRailItem = (t) => `
          <button type="button" class="pe-outline-item ${activeTab === t.key ? 'active' : ''}" data-pe-tab="${t.key}" role="tab" aria-selected="${activeTab === t.key ? 'true' : 'false'}">
            <span class="pe-outline-num">${esc(t.num)}</span>
            <span class="pe-outline-label">${esc(t.label)}</span>
            ${t.count !== null ? `<span class="pe-outline-count">${esc(t.count)}</span>` : ''}
          </button>
        `;

        root.innerHTML = `
          <div class="pe-workspace">
            <aside class="pe-outline-rail" aria-label="Frontend Page Sections">
              <div class="pe-outline-head">
                <span class="pe-outline-kicker">FRONTEND PAGE STRUCTURE</span>
                ${!draft.isNew
                  ? `<a href="${esc(liveUrl)}" target="_blank" rel="noopener noreferrer" class="pe-outline-url" title="Open live page">${esc(liveUrl)} &nearr;</a>`
                  : `<span class="pe-outline-url">${esc(liveUrl)}</span>`}
              </div>
              <div class="pe-outline-nav" role="tablist" aria-orientation="vertical">
                <div class="pe-outline-group">Package &amp; Sidebar</div>
                ${setupTabs.map(renderRailItem).join('')}
                <div class="pe-outline-group">Page Sections (Top &rarr; Bottom)</div>
                ${sectionTabs.map(renderRailItem).join('')}
              </div>
            </aside>

            <div class="pe-workspace-main">
              <div class="pe-section-banner">
                <div class="pe-section-banner-copy">
                  <div class="pe-section-step-tag">${activeMeta.group === 'setup' ? 'PACKAGE SETUP &bull; STICKY SIDEBAR' : `FRONTEND SECTION ${esc(activeMeta.num)}`}</div>
                  <h4 class="pe-section-banner-title">${esc(activeMeta.label)}</h4>
                  <p class="pe-section-banner-desc">${esc(activeMeta.desc)}</p>
                </div>
                <div class="pe-section-banner-nav">
                  <button type="button" id="pe-prev-sec" class="btn btn-outline btn-xs" ${activeIdx <= 0 ? 'disabled' : ''}>&larr; Prev</button>
                  <button type="button" id="pe-next-sec" class="btn btn-outline btn-xs" ${activeIdx >= tabs.length - 1 ? 'disabled' : ''}>Next &rarr;</button>
                </div>
              </div>
              <div id="pe-body" class="pe-scroll-body"></div>
            </div>
          </div>

          <div class="pe-footer">
            <div class="actions-row">
              ${!draft.isNew ? '<button type="button" id="pe-delete-btn" class="btn btn-danger-outline">Delete Package</button>' : ''}
              <span class="pe-footer-step">Step ${activeIdx + 1} of ${tabs.length} &bull; ${esc(activeMeta.label)}</span>
            </div>
            <div class="actions-row">
              ${!draft.isNew && draft.slug ? `<a href="/${draft.type === 'TOUR' ? 'tour' : 'trek'}/${esc(draft.slug)}/" target="_blank" rel="noopener" class="btn btn-outline btn-sm">View Live Page &#8599;</a>` : ''}
              <button type="button" id="pe-cancel-btn" class="btn btn-outline">Cancel</button>
              <button type="button" id="pe-save-btn" class="btn btn-teal">${draft.isNew ? 'Create &amp; Sync Package' : 'Save &amp; Sync Package'}</button>
            </div>
          </div>
        `;

        root.querySelectorAll('[data-pe-tab]').forEach((btn) => {
          btn.addEventListener('click', () => {
            activeTab = btn.dataset.peTab;
            renderShell();
          });
        });

        const prevBtn = root.querySelector('#pe-prev-sec');
        if (prevBtn) {
          prevBtn.addEventListener('click', () => {
            if (activeIdx > 0) {
              activeTab = tabs[activeIdx - 1].key;
              renderShell();
            }
          });
        }
        const nextBtn = root.querySelector('#pe-next-sec');
        if (nextBtn) {
          nextBtn.addEventListener('click', () => {
            if (activeIdx < tabs.length - 1) {
              activeTab = tabs[activeIdx + 1].key;
              renderShell();
            }
          });
        }

        root.querySelector('#pe-cancel-btn').addEventListener('click', () => closeModal());
        const delBtn = root.querySelector('#pe-delete-btn');
        if (delBtn) delBtn.addEventListener('click', handleDelete);
        root.querySelector('#pe-save-btn').addEventListener('click', handleSave);

        const body = root.querySelector('#pe-body');
        if (activeTab === 'basic') renderTabBasic(body);
        else if (activeTab === 'hero') renderTabHero(body);
        else if (activeTab === 'facts') renderTabFacts(body);
        else if (activeTab === 'itinerary') renderTabItinerary(body);
        else if (activeTab === 'incexc') renderTabIncExc(body);
        else if (activeTab === 'pricing') renderTabPricing(body);
        else if (activeTab === 'altweather') renderTabAltWeather(body);
        else if (activeTab === 'reviewsmap') renderTabReviewsMap(body);
        else if (activeTab === 'faqs') renderTabFaqsSeo(body);
      }

      // -----------------------------------------------------------------------
      // TAB 1: Basic & Sidebar + Live Sticky Booking Card Preview
      // -----------------------------------------------------------------------
      function buildSidebarPreviewHtml() {
        const badgeText = draft.tagsJson.sidebarBadge || 'BEST SELLER';
        const ribbonBg = '#087F52';
        const headerLbl = draft.priceOnRequest ? 'CUSTOM QUOTE' : 'FROM';
        const priceDisplay = draft.priceOnRequest
          ? 'Price on Request'
          : `$${Number(draft.startingPriceUsd || 0).toLocaleString()}`;
        const gDiscLabel = draft.tagsJson.groupDiscountLabel || 'WE OFFER GROUP DISCOUNT';
        const tiers = draft.groupPricingJson.sidebarTiers.length
          ? draft.groupPricingJson.sidebarTiers
          : buildStandardTiers(draft.startingPriceUsd);
        const bullets = draft.groupPricingJson.sidebarBullets.length
          ? draft.groupPricingJson.sidebarBullets
          : buildStandardBullets();

        return `
          <div class="pe-prev-head">
            <span class="pe-live-pill"><span class="pe-live-dot"></span> LIVE FRONTEND PREVIEW</span>
            <span class="cell-sub">Sticky Booking Card &bull; #087F52 Emerald</span>
          </div>
          <div class="pe-booking-card">
            <div class="pe-booking-ribbon" style="background:${ribbonBg};">${esc(badgeText)}</div>
            <div class="pe-booking-from">${esc(headerLbl)}</div>
            <div class="pe-booking-price-row">
              <strong style="${draft.priceOnRequest ? 'font-size:1.45rem;' : ''}">${esc(priceDisplay)}</strong>
              ${draft.priceOnRequest ? '' : '<span class="pe-per-person">/ person</span>'}
              <span class="pe-days-under">${Number(draft.durationDays || 1)} ${Number(draft.durationDays || 1) === 1 ? 'day' : 'days'} trip</span>
            </div>

            <button type="button" class="pe-gdisc-toggle ${sidebarPreviewTiersOpen ? 'is-open' : ''}" id="pe-prev-gdisc-toggle" aria-expanded="${sidebarPreviewTiersOpen ? 'true' : 'false'}">
              <span>${esc(gDiscLabel)}</span>
              <span class="pe-gdisc-arrow" aria-hidden="true">&#9660;</span>
            </button>
            <div class="pe-tier-drawer" ${sidebarPreviewTiersOpen ? '' : 'hidden'}>
              <div class="pe-tier-box">
                <div class="pe-tier-rows">
                  ${tiers.map((t) => {
                    const isBest = /best/i.test(t.price || '') || /best/i.test(t.label || '');
                    return `
                      <div class="pe-tier-row ${isBest ? 'is-best' : ''}">
                        <span>${esc(t.label || '')}</span>
                        <strong>${esc(t.price || '')}</strong>
                      </div>
                    `;
                  }).join('')}
                </div>
              </div>
            </div>

            <button type="button" class="pe-book-btn">Book Now</button>
            <button type="button" class="pe-enq-btn">Make an Enquiry</button>

            <ul class="pe-trust-list">
              ${bullets.map((b) => `
                <li>
                  <svg class="pe-sparkle-svg" width="15" height="15" viewBox="0 0 24 24" fill="#087F52" aria-hidden="true"><path d="M12 2l2.4 7.2L21.6 12l-7.2 2.4L12 21.6l-2.4-7.2L2.4 12l7.2-2.4z"/></svg>
                  <span>${esc(b)}</span>
                </li>
              `).join('')}
            </ul>

            <div class="pe-instant-help">
              <div>
                <div class="pe-help-eyebrow">INSTANT HELP</div>
                <div class="pe-help-title">Call or WhatsApp</div>
              </div>
              <div class="pe-help-icons">
                <span class="pe-help-circle" aria-label="Call Us">
                  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"></path></svg>
                </span>
                <span class="pe-help-wa" aria-label="WhatsApp Us">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12.04 2c-5.46 0-9.91 4.45-9.91 9.91 0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.816 9.816 0 0 0 12.04 2z"/></svg>
                </span>
              </div>
            </div>
          </div>
        `;
      }

      function renderTabBasic(body) {
        const tiers = draft.groupPricingJson.sidebarTiers;
        const bullets = draft.groupPricingJson.sidebarBullets;

        body.innerHTML = `
          <div class="pe-basic-grid">
            <div class="pe-basic-left">
              <!-- Card 1: Core Identity -->
              <div class="pe-card">
                <div class="pe-card-head">
                  <h4 class="pe-card-title">Core Package Identity &amp; Classification</h4>
                  <div class="pe-path-pill" id="pe-live-path" style="margin-bottom:0;">/${esc(getFolder())}/${esc(draft.slug || 'package-slug')}/</div>
                </div>
                <div class="pe-form-rows">
                  <div class="form-grid-2">
                    <div class="field">
                      <label for="pe-title">Title *</label>
                      <input id="pe-title" type="text" value="${esc(draft.title)}" placeholder="Everest Base Camp Trek">
                    </div>
                    <div class="field">
                      <label for="pe-slug">URL Slug *</label>
                      <input id="pe-slug" type="text" value="${esc(draft.slug)}" placeholder="everest-base-camp-trek">
                    </div>
                  </div>
                  <div class="form-grid-3">
                    <div class="field">
                      <label for="pe-trekkey">Trek Key (DOM/Chart ID) *</label>
                      <input id="pe-trekkey" type="text" value="${esc(draft.trekKey)}" placeholder="everest-base-camp-trek">
                    </div>
                    <div class="field">
                      <label for="pe-type">Type</label>
                      <select id="pe-type">
                        ${['TREK', 'TOUR', 'PEAK_CLIMB'].map((v) => `<option value="${v}" ${draft.type === v ? 'selected' : ''}>${v}</option>`).join('')}
                      </select>
                    </div>
                    <div class="field">
                      <label for="pe-diff">Difficulty</label>
                      <select id="pe-diff">
                        ${['EASY', 'MODERATE', 'CHALLENGING', 'STRENUOUS'].map((v) => `<option value="${v}" ${draft.difficulty === v ? 'selected' : ''}>${v}</option>`).join('')}
                      </select>
                    </div>
                  </div>
                  <div class="form-grid-3">
                    <div class="field">
                      <label for="pe-dest">Destination Region</label>
                      <select id="pe-dest">
                        <option value="">— Select Region —</option>
                        ${(options.destinations || []).map((d) => `<option value="${d.id}" ${String(draft.destinationId) === String(d.id) ? 'selected' : ''}>${esc(d.name)}</option>`).join('')}
                      </select>
                    </div>
                    <div class="field">
                      <label for="pe-cat">Package Category</label>
                      <select id="pe-cat">
                        <option value="">None (Use Type)</option>
                        ${(options.categories || []).map((c) => `<option value="${c.id}" ${String(draft.categoryId) === String(c.id) ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}
                      </select>
                      <div class="pe-cat-hint">Shows on <span id="pe-cat-link" class="pe-sky-text">${esc(getListingPathHint())}</span></div>
                    </div>
                    <div class="field">
                      <label for="pe-status">Status</label>
                      <select id="pe-status">
                        ${['PUBLISHED', 'DRAFT', 'REVIEW', 'ARCHIVED'].map((s) => `<option value="${s}" ${draft.status === s ? 'selected' : ''}>${s}</option>`).join('')}
                      </select>
                    </div>
                  </div>
                  <label class="checkbox-row" style="padding-top:2px;">
                    <input id="pe-featured" type="checkbox" ${draft.isFeatured ? 'checked' : ''}> Feature on Homepage / Highlights
                  </label>
                </div>
              </div>

              <!-- Card 2: Duration / Altitude / Price -->
              <div class="pe-card">
                <div class="form-grid-3">
                  <div class="field">
                    <label for="pe-days">Duration (Days) *</label>
                    <input id="pe-days" type="number" min="1" max="365" value="${esc(draft.durationDays)}">
                  </div>
                  <div class="field">
                    <label for="pe-alt">Max Altitude (m)</label>
                    <input id="pe-alt" type="number" min="0" max="9000" value="${esc(draft.maxAltitudeM)}" placeholder="e.g. 3850">
                  </div>
                  <div class="field">
                    <label for="pe-price">Starting Price (USD) *</label>
                    <input id="pe-price" type="number" min="0" step="1" value="${esc(draft.startingPriceUsd)}">
                  </div>
                </div>
                <label class="checkbox-row" style="margin-top:8px;">
                  <input id="pe-por-basic" type="checkbox" ${draft.priceOnRequest ? 'checked' : ''}> Price on Request (shows &ldquo;CUSTOM QUOTE / Price on Request&rdquo; on sidebar card &amp; dates table)
                </label>
                <div class="pe-info-banner">
                  <span class="pe-info-icon">i</span>
                  <span>Syncs live across the Sticky Sidebar Card, Hero badges, JSON-LD schema, and pre-filled WhatsApp inquiry link.</span>
                </div>
              </div>

              <!-- Card 3: Sidebar Ribbon & Tiered Group Pricing -->
              <div class="pe-card">
                <div class="pe-card-head">
                  <div class="pe-card-title-row">
                    <h4 class="pe-card-title">Sidebar Ribbon &amp; Tiered Group Pricing</h4>
                    <span class="pe-count-badge" id="pe-tiers-badge">${tiers.length} Tiers</span>
                  </div>
                  <div class="actions-row">
                    <button type="button" id="pe-fill-tiers" class="btn btn-outline btn-xs">Fill 4 Standard Tiers</button>
                    <button type="button" id="pe-add-tier" class="btn btn-teal btn-xs">+ Add Rate Row</button>
                  </div>
                </div>
                <div class="form-grid-2">
                  <div class="field">
                    <label for="pe-ribbon-input">Top-Right Corner Ribbon Badge</label>
                    <input id="pe-ribbon-input" type="text" value="${esc(draft.tagsJson.sidebarBadge || '')}" placeholder="BEST SELLER">
                  </div>
                  <div class="field">
                    <label for="pe-gdisc-label">Group Discount Accordion Label</label>
                    <input id="pe-gdisc-label" type="text" value="${esc(draft.tagsJson.groupDiscountLabel || '')}" placeholder="WE OFFER GROUP DISCOUNT">
                  </div>
                </div>
                <div class="pe-preset-row">
                  ${RIBBON_PRESETS.map((preset) => `
                    <button type="button" class="pe-preset-pill ${String(draft.tagsJson.sidebarBadge || '').toUpperCase() === preset ? 'active' : ''}" data-pe-ribbon="${esc(preset)}">${esc(preset)}</button>
                  `).join('')}
                </div>
                <div class="pe-subcaption">COLLAPSIBLE TIERED GROUP PRICING ROWS (include &ldquo;Best Rate&rdquo; to highlight in emerald #066A45)</div>
                ${tiers.length ? `
                  <div class="pe-tier-edit-head" aria-hidden="true">
                    <span>Group Size</span>
                    <span>Per-Person Rate / Note</span>
                    <span style="text-align:right;">Order</span>
                  </div>
                ` : ''}
                <div id="pe-tiers-list" class="pe-repeater-stack">
                  ${tiers.length ? tiers.map((t, idx) => {
                    const isBest = /best/i.test(t.price || '') || /best/i.test(t.label || '');
                    return `
                      <div class="pe-tier-edit-row ${isBest ? 'is-best' : ''}">
                        <input type="text" class="pe-stier-lbl" data-idx="${idx}" value="${esc(t.label || '')}" placeholder="e.g. 2–4 people" aria-label="Group size">
                        <input type="text" class="pe-stier-prc" data-idx="${idx}" value="${esc(t.price || '')}" placeholder="USD 1,150 / person (Best Rate)" aria-label="Per-person rate">
                        <div class="actions-row">
                          <button type="button" class="btn btn-outline btn-xs pe-stier-up" data-idx="${idx}" title="Move up" ${idx === 0 ? 'disabled' : ''}>&uarr;</button>
                          <button type="button" class="btn btn-outline btn-xs pe-stier-down" data-idx="${idx}" title="Move down" ${idx >= tiers.length - 1 ? 'disabled' : ''}>&darr;</button>
                          <button type="button" class="btn btn-danger btn-xs pe-stier-del" data-idx="${idx}" title="Remove tier">&times;</button>
                        </div>
                      </div>
                    `;
                  }).join('') : '<div class="pe-empty-strip">No custom tiers yet — default pricing tiers render automatically unless customized here.</div>'}
                </div>
              </div>

              <!-- Card 4: Sidebar Trust & Feature Bullets -->
              <div class="pe-card">
                <div class="pe-card-head">
                  <div class="pe-card-title-row">
                    <h4 class="pe-card-title">Sidebar Trust &amp; Feature Bullets</h4>
                    <span class="pe-count-badge" id="pe-bullets-badge">${bullets.length} Bullets</span>
                  </div>
                  <div class="actions-row">
                    <button type="button" id="pe-fill-bullets" class="btn btn-outline btn-xs">Fill 5 Standard Bullets</button>
                    <button type="button" id="pe-add-bullet" class="btn btn-teal btn-xs">+ Add Bullet</button>
                  </div>
                </div>
                <div id="pe-bullets-list" class="pe-repeater-stack">
                  ${bullets.length ? bullets.map((b, idx) => `
                    <div class="pe-bullet-edit-row">
                      <svg class="pe-sparkle-svg" width="14" height="14" viewBox="0 0 24 24" fill="#087F52" aria-hidden="true"><path d="M12 2l2.4 7.2L21.6 12l-7.2 2.4L12 21.6l-2.4-7.2L2.4 12l7.2-2.4z"/></svg>
                      <input type="text" class="pe-sbullet-inp" data-idx="${idx}" value="${esc(b)}" placeholder="e.g. 100% Customers Satisfaction" aria-label="Trust highlight">
                      <div class="actions-row">
                        <button type="button" class="btn btn-outline btn-xs pe-sbullet-up" data-idx="${idx}" title="Move up" ${idx === 0 ? 'disabled' : ''}>&uarr;</button>
                        <button type="button" class="btn btn-outline btn-xs pe-sbullet-down" data-idx="${idx}" title="Move down" ${idx >= bullets.length - 1 ? 'disabled' : ''}>&darr;</button>
                        <button type="button" class="btn btn-danger btn-xs pe-sbullet-del" data-idx="${idx}" title="Remove bullet">&times;</button>
                      </div>
                    </div>
                  `).join('') : '<div class="pe-empty-strip">No custom bullets added — standard trust highlights display by default.</div>'}
                </div>
              </div>
            </div>

            <!-- Right Sticky Preview Column -->
            <div class="pe-basic-right" id="pe-sidebar-preview-host">
              ${buildSidebarPreviewHtml()}
            </div>
          </div>
        `;

        const bindPreviewInteractive = () => {
          const gToggle = body.querySelector('#pe-prev-gdisc-toggle');
          if (gToggle) {
            gToggle.addEventListener('click', () => {
              sidebarPreviewTiersOpen = !sidebarPreviewTiersOpen;
              refreshPreview();
            });
          }
        };

        const refreshPreview = () => {
          const host = body.querySelector('#pe-sidebar-preview-host');
          if (host) {
            host.innerHTML = buildSidebarPreviewHtml();
            bindPreviewInteractive();
          }
          const lp = body.querySelector('#pe-live-path');
          if (lp) lp.textContent = `/${getFolder()}/${draft.slug || 'package-slug'}/`;
          const cl = body.querySelector('#pe-cat-link');
          if (cl) cl.textContent = getListingPathHint();
        };
        bindPreviewInteractive();

        body.querySelector('#pe-title').addEventListener('input', (e) => {
          draft.title = e.target.value;
          if (!draft.slugDirty) {
            draft.slug = slugify(draft.title);
            body.querySelector('#pe-slug').value = draft.slug;
          }
          if (!draft.trekKeyDirty) {
            draft.trekKey = trekKeyify(draft.title);
            body.querySelector('#pe-trekkey').value = draft.trekKey;
          }
          refreshPreview();
        });
        body.querySelector('#pe-slug').addEventListener('input', (e) => {
          draft.slug = e.target.value.trim().toLowerCase();
          draft.slugDirty = true;
          refreshPreview();
        });
        body.querySelector('#pe-trekkey').addEventListener('input', (e) => {
          draft.trekKey = e.target.value.trim().toLowerCase();
          draft.trekKeyDirty = true;
        });
        body.querySelector('#pe-type').addEventListener('change', (e) => { draft.type = e.target.value; refreshPreview(); });
        body.querySelector('#pe-diff').addEventListener('change', (e) => { draft.difficulty = e.target.value; });
        body.querySelector('#pe-dest').addEventListener('change', (e) => { draft.destinationId = e.target.value; });
        body.querySelector('#pe-cat').addEventListener('change', (e) => { draft.categoryId = e.target.value; refreshPreview(); });
        body.querySelector('#pe-status').addEventListener('change', (e) => { draft.status = e.target.value; });
        body.querySelector('#pe-featured').addEventListener('change', (e) => { draft.isFeatured = e.target.checked; });
        body.querySelector('#pe-days').addEventListener('input', (e) => {
          draft.durationDays = parseInt(e.target.value, 10) || 1;
          refreshPreview();
        });
        body.querySelector('#pe-alt').addEventListener('input', (e) => {
          draft.maxAltitudeM = e.target.value.trim() ? parseInt(e.target.value, 10) : '';
        });
        body.querySelector('#pe-price').addEventListener('input', (e) => {
          draft.startingPriceUsd = e.target.value === '' ? 0 : parseFloat(e.target.value);
          refreshPreview();
        });
        body.querySelector('#pe-por-basic').addEventListener('change', (e) => {
          draft.priceOnRequest = e.target.checked;
          refreshPreview();
        });

        body.querySelector('#pe-ribbon-input').addEventListener('input', (e) => {
          draft.tagsJson.sidebarBadge = e.target.value;
          body.querySelectorAll('.pe-preset-pill').forEach((p) => {
            p.classList.toggle('active', p.dataset.peRibbon === e.target.value.toUpperCase());
          });
          refreshPreview();
        });
        body.querySelector('#pe-gdisc-label').addEventListener('input', (e) => {
          draft.tagsJson.groupDiscountLabel = e.target.value;
          refreshPreview();
        });
        body.querySelectorAll('[data-pe-ribbon]').forEach((btn) => {
          btn.addEventListener('click', () => {
            draft.tagsJson.sidebarBadge = btn.dataset.peRibbon;
            body.querySelector('#pe-ribbon-input').value = draft.tagsJson.sidebarBadge;
            body.querySelectorAll('.pe-preset-pill').forEach((p) => {
              p.classList.toggle('active', p.dataset.peRibbon === draft.tagsJson.sidebarBadge);
            });
            refreshPreview();
          });
        });

        body.querySelector('#pe-fill-tiers').addEventListener('click', () => {
          draft.groupPricingJson.sidebarTiers = buildStandardTiers(draft.startingPriceUsd);
          renderTabBasic(body);
        });
        body.querySelector('#pe-add-tier').addEventListener('click', () => {
          draft.groupPricingJson.sidebarTiers.push({ label: 'New Group Size', price: `USD ${Number(draft.startingPriceUsd || 0).toLocaleString()} / person` });
          renderTabBasic(body);
        });
        body.querySelectorAll('.pe-stier-lbl').forEach((inp) => {
          inp.addEventListener('input', (e) => {
            draft.groupPricingJson.sidebarTiers[Number(e.target.dataset.idx)].label = e.target.value;
            refreshPreview();
          });
        });
        body.querySelectorAll('.pe-stier-prc').forEach((inp) => {
          inp.addEventListener('input', (e) => {
            draft.groupPricingJson.sidebarTiers[Number(e.target.dataset.idx)].price = e.target.value;
            refreshPreview();
          });
        });
        body.querySelectorAll('.pe-stier-up').forEach((btn) => {
          btn.addEventListener('click', () => {
            const i = Number(btn.dataset.idx);
            if (i <= 0) return;
            const list = draft.groupPricingJson.sidebarTiers;
            [list[i - 1], list[i]] = [list[i], list[i - 1]];
            renderTabBasic(body);
          });
        });
        body.querySelectorAll('.pe-stier-down').forEach((btn) => {
          btn.addEventListener('click', () => {
            const i = Number(btn.dataset.idx);
            const list = draft.groupPricingJson.sidebarTiers;
            if (i >= list.length - 1) return;
            [list[i + 1], list[i]] = [list[i], list[i + 1]];
            renderTabBasic(body);
          });
        });
        body.querySelectorAll('.pe-stier-del').forEach((btn) => {
          btn.addEventListener('click', () => {
            draft.groupPricingJson.sidebarTiers.splice(Number(btn.dataset.idx), 1);
            renderTabBasic(body);
          });
        });

        body.querySelector('#pe-fill-bullets').addEventListener('click', () => {
          draft.groupPricingJson.sidebarBullets = buildStandardBullets();
          renderTabBasic(body);
        });
        body.querySelector('#pe-add-bullet').addEventListener('click', () => {
          draft.groupPricingJson.sidebarBullets.push('');
          renderTabBasic(body);
        });
        body.querySelectorAll('.pe-sbullet-inp').forEach((inp) => {
          inp.addEventListener('input', (e) => {
            draft.groupPricingJson.sidebarBullets[Number(e.target.dataset.idx)] = e.target.value;
            refreshPreview();
          });
        });
        body.querySelectorAll('.pe-sbullet-up').forEach((btn) => {
          btn.addEventListener('click', () => {
            const i = Number(btn.dataset.idx);
            if (i <= 0) return;
            const list = draft.groupPricingJson.sidebarBullets;
            [list[i - 1], list[i]] = [list[i], list[i - 1]];
            renderTabBasic(body);
          });
        });
        body.querySelectorAll('.pe-sbullet-down').forEach((btn) => {
          btn.addEventListener('click', () => {
            const i = Number(btn.dataset.idx);
            const list = draft.groupPricingJson.sidebarBullets;
            if (i >= list.length - 1) return;
            [list[i + 1], list[i]] = [list[i], list[i + 1]];
            renderTabBasic(body);
          });
        });
        body.querySelectorAll('.pe-sbullet-del').forEach((btn) => {
          btn.addEventListener('click', () => {
            draft.groupPricingJson.sidebarBullets.splice(Number(btn.dataset.idx), 1);
            renderTabBasic(body);
          });
        });
      }

      // -----------------------------------------------------------------------
      // TAB 2: Hero Header, 5-Tile Bento Gallery Studio & Tile Inspector
      // -----------------------------------------------------------------------
      function renderTabHero(body) {
        const heroFilled = draft.heroTiles.filter((t) => Boolean(String(t.imageUrl || '').trim())).length;
        const stats = countWordsChars(draft.heroSummary);
        const wcTone = stats.words >= 40 && stats.words <= 90 ? 'is-ideal' : (stats.words > 0 ? 'is-warn' : '');
        const dayCount = Number(draft.durationDays || 1);
        const heroH1 = draft.title || 'Package Title';
        const regionLabel = `${getRegionName()} • ${String(draft.difficulty || 'MODERATE').replace(/_/g, ' ')}`;

        if (activeHeroTileIdx < 0 || activeHeroTileIdx > 4) activeHeroTileIdx = 0;
        const selIdx = activeHeroTileIdx;
        const selMeta = HERO_SLOT_META[selIdx];
        const selTile = draft.heroTiles[selIdx] || { imageUrl: '', altText: '' };
        const selCap = (draft.tagsJson.heroTileCaptions && draft.tagsJson.heroTileCaptions[selIdx]) || { title: '', sub: '' };
        const selImg = resolveUrl(selTile.imageUrl);

        const renderBentoTile = (idx, extraClass = '') => {
          const meta = HERO_SLOT_META[idx];
          const tile = draft.heroTiles[idx] || {};
          const cap = (draft.tagsJson.heroTileCaptions && draft.tagsJson.heroTileCaptions[idx]) || { title: '', sub: '' };
          const imgSrc = resolveUrl(tile.imageUrl);
          const isSelected = idx === selIdx;
          return `
            <div class="pe-bento-slot ${extraClass} ${isSelected ? 'is-selected' : ''} ${imgSrc ? 'has-image' : ''}" data-select-tile="${idx}" role="button" tabindex="0" aria-label="Select ${esc(meta.shortLabel)}">
              ${imgSrc ? `<img src="${esc(imgSrc)}" alt="${esc(tile.altText || meta.shortLabel)}" loading="lazy">` : `
                <div class="pe-bento-empty">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
                  <span>${esc(meta.title.split('(')[0].trim())}</span>
                </div>
              `}
              <span class="pe-bento-badge ${idx === 0 ? 'is-main' : ''}">${esc(meta.shortLabel)}</span>
              <button type="button" class="pe-bento-choose pe-choose-hero-tile" data-idx="${idx}">Replace</button>
              <div class="pe-bento-caption ${idx === 2 ? 'has-see-all' : ''}" data-bento-cap-box="${idx}" ${(cap.title || cap.sub) ? '' : 'hidden'}>
                <div class="pe-bento-caption-t" data-bento-cap-t="${idx}">${esc(cap.title || '')}</div>
                <div class="pe-bento-caption-s" data-bento-cap-s="${idx}">${esc(cap.sub || '')}</div>
              </div>
              ${idx === 2 ? `<span class="pe-see-all-pill">See all photos</span>` : ''}
            </div>
          `;
        };

        body.innerHTML = `
          <!-- Card 1: Hero Header & Editorial Intro -->
          <div class="pe-card">
            <div class="pe-card-head">
              <div class="pe-card-title-row">
                <h4 class="pe-card-title">Hero Header &amp; Introduction</h4>
                <span class="pe-count-pill ${wcTone}" id="pe-hero-wc">${stats.words} words &bull; ${stats.chars} chars</span>
              </div>
              <span class="pe-sky-pill">Renders at top of page above gallery</span>
            </div>

            <div class="pe-hero-stage">
              <div class="pe-hero-badges-row">
                <span class="pe-peach-pill">${esc(regionLabel)}</span>
                <span class="pe-hero-live-tag">Live H1 Preview</span>
              </div>
              <h2 class="pe-hero-h1">${esc(heroH1)}</h2>
            </div>

            <div class="pe-form-rows">
              <div class="field">
                <div class="pe-hero-sum-head">
                  <label for="pe-hero-summary">Hero Summary Paragraph <span class="cell-sub">(ideal 50–80 words, shown directly under H1)</span></label>
                </div>
                <textarea id="pe-hero-summary" rows="3" placeholder="Introductory paragraph shown right below the hero heading (ideal 50–80 words)...">${esc(draft.heroSummary)}</textarea>
              </div>
              <div class="field">
                <label for="pe-hero-more">Expandable &ldquo;Learn more &rarr;&rdquo; Text <span class="cell-sub">(optional second paragraph revealed on click)</span></label>
                <textarea id="pe-hero-more" rows="2" placeholder="Additional detail shown when 'Learn more →' is clicked...">${esc(draft.tagsJson.heroMoreText || '')}</textarea>
              </div>
            </div>
          </div>

          <!-- Card 2: Interactive 5-Tile Bento Gallery Studio -->
          <div class="pe-card">
            <div class="pe-card-head">
              <div class="pe-card-title-row">
                <h4 class="pe-card-title">5-Tile Bento Gallery Studio</h4>
                <span class="pe-count-badge">${heroFilled}/5 Filled</span>
              </div>
              <div class="actions-row">
                <span class="pe-sky-pill">Tile 1 sets og:image &amp; social card</span>
                <button type="button" id="pe-hero-fill-defaults" class="btn btn-outline btn-sm">Fill Default Photos</button>
                <button type="button" id="pe-hero-add-multi" class="btn btn-teal btn-sm">+ Add Multiple Photos</button>
              </div>
            </div>

            <p class="cell-sub" style="margin-bottom:10px;">Click any tile in the preview grid below to edit its image, alt text, and on-photo caption overlay.</p>

            <div class="pe-bento-grid">
              ${renderBentoTile(0, 'pe-bento-main')}
              <div class="pe-bento-right">
                ${renderBentoTile(1)}
                ${renderBentoTile(2)}
                ${renderBentoTile(3)}
                ${renderBentoTile(4)}
              </div>
            </div>

            <!-- Tile Switcher Pills + Single Focused Tile Inspector -->
            <div class="pe-tile-switcher" role="tablist" aria-label="Select Bento Tile">
              ${HERO_SLOT_META.map((m, idx) => {
                const filled = Boolean(String((draft.heroTiles[idx] && draft.heroTiles[idx].imageUrl) || '').trim());
                return `
                  <button type="button" class="pe-tile-switch-btn ${idx === selIdx ? 'active' : ''}" data-select-tile="${idx}" role="tab" aria-selected="${idx === selIdx ? 'true' : 'false'}">
                    <span class="pe-tile-dot ${filled ? 'is-filled' : ''}"></span>
                    <span>${esc(m.shortLabel)}</span>
                  </button>
                `;
              }).join('')}
            </div>

            <div class="pe-tile-inspector">
              <div class="pe-tile-insp-thumb">
                ${selImg ? `<img src="${esc(selImg)}" alt="${esc(selTile.altText || selMeta.shortLabel)}" id="pe-insp-img">` : `
                  <div class="pe-bento-empty">
                    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
                    <span>No Image Selected</span>
                  </div>
                `}
                <div class="pe-bento-caption" id="pe-insp-cap-box" ${(selCap.title || selCap.sub) ? '' : 'hidden'}>
                  <div class="pe-bento-caption-t" id="pe-insp-cap-t">${esc(selCap.title || '')}</div>
                  <div class="pe-bento-caption-s" id="pe-insp-cap-s">${esc(selCap.sub || '')}</div>
                </div>
              </div>

              <div class="pe-tile-insp-fields">
                <div class="pe-tile-editor-head">
                  <div>
                    <div class="pe-tile-editor-title">${esc(selMeta.title)}</div>
                    <div class="cell-sub">${esc(selMeta.sub)}</div>
                  </div>
                  <div class="actions-row">
                    ${selIdx !== 0 ? `<button type="button" class="btn btn-outline btn-xs pe-make-main-tile" data-idx="${selIdx}">Set as Main</button>` : ''}
                    <button type="button" class="btn btn-teal btn-xs pe-choose-hero-tile" data-idx="${selIdx}">Choose Media</button>
                    <button type="button" class="btn btn-danger btn-xs pe-clear-hero-tile" data-idx="${selIdx}" title="Clear tile image">Clear</button>
                  </div>
                </div>

                <div class="pe-form-rows">
                  <div class="form-grid-2">
                    <div class="field">
                      <label>IMAGE URL / PATH</label>
                      <input type="text" class="pe-hero-url-inp" data-idx="${selIdx}" value="${esc(selTile.imageUrl || '')}" placeholder="images/gallery/...">
                    </div>
                    <div class="field">
                      <label>ALT TEXT / SEO ATTRIBUTE</label>
                      <input type="text" class="pe-hero-alt-inp" data-idx="${selIdx}" value="${esc(selTile.altText || '')}" placeholder="Descriptive alt text">
                    </div>
                  </div>
                  <div class="form-grid-2">
                    <div class="field">
                      <label>OVERLAY CAPTION TITLE</label>
                      <input type="text" class="pe-hero-cap-title" data-idx="${selIdx}" value="${esc(selCap.title || '')}" placeholder="e.g. Safari Holiday Panorama">
                    </div>
                    <div class="field">
                      <label>OVERLAY SUB-CAPTION</label>
                      <input type="text" class="pe-hero-cap-sub" data-idx="${selIdx}" value="${esc(selCap.sub || '')}" placeholder="e.g. Chitwan National Park • 150m">
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- Card 3: Optional Additional Lightbox Gallery -->
          <details class="pe-optional-details" ${draft.extraGallery.length ? 'open' : ''}>
            <summary>Optional Additional Lightbox Gallery (&ldquo;See all photos&rdquo;) &mdash; ${draft.extraGallery.length} Photos</summary>
            <div class="pe-card" style="margin-top:10px;">
              <div class="pe-card-head">
                <div class="pe-card-title-row">
                  <h4 class="pe-card-title">Additional Gallery Photos &amp; Videos (&ldquo;See all photos&rdquo; Lightbox)</h4>
                  <span class="pe-count-badge">${draft.extraGallery.length} Photos</span>
                </div>
                <div class="actions-row">
                  <button type="button" id="pe-extra-add-multi" class="btn btn-outline btn-xs">+ Add Multiple Photos / Videos</button>
                  <button type="button" id="pe-extra-clear" class="btn btn-outline btn-xs">Clear Extra</button>
                </div>
              </div>
              <p class="cell-sub" style="margin-bottom:10px;">Extra expedition images &amp; videos stored on this package beyond the 5 Hero Bento tiles. When adding multiple files from the top button, empty Hero tiles fill first and additional items append here.</p>
              <div id="pe-extra-gal-grid" class="pe-extra-grid">
                ${draft.extraGallery.length ? draft.extraGallery.map((g, idx) => `
                  <div class="pe-extra-item">
                    <img src="${esc(resolveUrl(g.imageUrl))}" alt="${esc(g.altText || '')}" loading="lazy">
                    <div class="pe-extra-item-fields">
                      <input type="text" class="pe-extra-url" data-idx="${idx}" value="${esc(g.imageUrl)}" placeholder="images/...">
                      <input type="text" class="pe-extra-alt" data-idx="${idx}" value="${esc(g.altText || '')}" placeholder="Caption / Alt text">
                    </div>
                    <button type="button" class="btn btn-danger btn-xs pe-extra-del" data-idx="${idx}">&times;</button>
                  </div>
                `).join('') : '<div class="pe-empty-strip">No additional gallery items yet. Click "+ Add Multiple Photos / Videos" above.</div>'}
              </div>
            </div>
          </details>
        `;

        // Summary live counter + Learn More text
        body.querySelector('#pe-hero-summary').addEventListener('input', (e) => {
          draft.heroSummary = e.target.value;
          const st = countWordsChars(draft.heroSummary);
          const el = body.querySelector('#pe-hero-wc');
          if (el) {
            el.textContent = `${st.words} words • ${st.chars} chars`;
            el.classList.toggle('is-ideal', st.words >= 40 && st.words <= 90);
            el.classList.toggle('is-warn', st.words > 0 && (st.words < 40 || st.words > 90));
          }
        });
        body.querySelector('#pe-hero-more').addEventListener('input', (e) => {
          draft.tagsJson.heroMoreText = e.target.value;
        });

        // Click / keyboard selection on Bento tiles & tile switcher pills
        body.querySelectorAll('[data-select-tile]').forEach((el) => {
          const selectTile = (ev) => {
            if (ev.target && ev.target.closest('.pe-choose-hero-tile')) return;
            const idx = Number(el.dataset.selectTile);
            if (idx === activeHeroTileIdx) return;
            activeHeroTileIdx = idx;
            renderTabHero(body);
          };
          el.addEventListener('click', selectTile);
          if (el.getAttribute('role') === 'button') {
            el.addEventListener('keydown', (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                selectTile(e);
              }
            });
          }
        });

        // Multi-add helper
        const openMultiAdd = (target) => {
          if (!window.NutSectionEditor || !window.NutSectionEditor.openMediaPicker) return;
          window.NutSectionEditor.openMediaPicker({
            api,
            toast,
            esc,
            multiple: true,
            onSelect: (items) => {
              (items || []).forEach((it) => {
                if (target === 'hero') {
                  const emptySlot = draft.heroTiles.find((t) => !String(t.imageUrl || '').trim());
                  if (emptySlot) {
                    emptySlot.imageUrl = it.path;
                    if (!emptySlot.altText && it.alt) emptySlot.altText = it.alt;
                    return;
                  }
                }
                draft.extraGallery.push({ imageUrl: it.path, altText: it.alt || '' });
              });
              renderShell();
            }
          });
        };

        body.querySelector('#pe-hero-fill-defaults').addEventListener('click', () => {
          const fallbackPaths = [
            'images/hero-himalayas.jpg',
            'images/gallery-peak.jpg',
            'images/gallery-pass.jpg',
            'images/gallery-lake.jpg',
            'images/gallery-teahouse.jpg'
          ];
          const pkgTitle = String(draft.title || 'Himalayan Trek').trim();
          const regionName = getRegionName();
          const defaultTitles = [
            `${pkgTitle} Panorama`,
            'Scenic Trail & Valley Approach',
            'Mountain Lodges & Hospitality',
            'Alpenglow & Himalayan Horizons',
            'Alpine Passes & Ridges'
          ];
          if (!Array.isArray(draft.tagsJson.heroTileCaptions)) draft.tagsJson.heroTileCaptions = [];
          fallbackPaths.forEach((p, idx) => {
            if (!draft.heroTiles[idx]) draft.heroTiles[idx] = { imageUrl: '', altText: '' };
            if (!String(draft.heroTiles[idx].imageUrl || '').trim()) {
              draft.heroTiles[idx].imageUrl = p;
            }
            if (!String(draft.heroTiles[idx].altText || '').trim()) {
              draft.heroTiles[idx].altText = `${pkgTitle} — ${defaultTitles[idx]}`;
            }
            const curCap = draft.tagsJson.heroTileCaptions[idx] || {};
            if (!String(curCap.title || '').trim()) {
              draft.tagsJson.heroTileCaptions[idx] = { title: defaultTitles[idx], sub: curCap.sub || regionName };
            }
          });
          renderShell();
        });
        body.querySelector('#pe-hero-add-multi').addEventListener('click', () => openMultiAdd('hero'));
        body.querySelector('#pe-extra-add-multi').addEventListener('click', () => openMultiAdd('extra'));
        body.querySelector('#pe-extra-clear').addEventListener('click', () => {
          draft.extraGallery = [];
          renderShell();
        });

        // Single hero tile pick / clear / make main / inputs
        body.querySelectorAll('.pe-choose-hero-tile').forEach((btn) => {
          btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const idx = Number(btn.dataset.idx);
            activeHeroTileIdx = idx;
            window.NutSectionEditor.openMediaPicker({
              api,
              toast,
              esc,
              onSelect: (picked) => {
                draft.heroTiles[idx].imageUrl = picked;
                renderShell();
              }
            });
          });
        });
        body.querySelectorAll('.pe-clear-hero-tile').forEach((btn) => {
          btn.addEventListener('click', () => {
            const idx = Number(btn.dataset.idx);
            draft.heroTiles[idx].imageUrl = '';
            draft.heroTiles[idx].altText = '';
            renderShell();
          });
        });
        body.querySelectorAll('.pe-make-main-tile').forEach((btn) => {
          btn.addEventListener('click', () => {
            const idx = Number(btn.dataset.idx);
            const main = draft.heroTiles[0];
            const sub = draft.heroTiles[idx];
            const tmpUrl = main.imageUrl;
            const tmpAlt = main.altText;
            main.imageUrl = sub.imageUrl;
            main.altText = sub.altText;
            sub.imageUrl = tmpUrl;
            sub.altText = tmpAlt;
            if (Array.isArray(draft.tagsJson.heroTileCaptions) && draft.tagsJson.heroTileCaptions.length >= 5) {
              const tmpCap = draft.tagsJson.heroTileCaptions[0];
              draft.tagsJson.heroTileCaptions[0] = draft.tagsJson.heroTileCaptions[idx];
              draft.tagsJson.heroTileCaptions[idx] = tmpCap;
            }
            activeHeroTileIdx = 0;
            renderShell();
          });
        });

        const syncLiveCaptionPreview = (idx) => {
          const cap = (draft.tagsJson.heroTileCaptions && draft.tagsJson.heroTileCaptions[idx]) || { title: '', sub: '' };
          const hasCap = Boolean(String(cap.title || '').trim() || String(cap.sub || '').trim());
          const bentoBox = body.querySelector(`[data-bento-cap-box="${idx}"]`);
          const bentoT = body.querySelector(`[data-bento-cap-t="${idx}"]`);
          const bentoS = body.querySelector(`[data-bento-cap-s="${idx}"]`);
          if (bentoBox) bentoBox.hidden = !hasCap;
          if (bentoT) bentoT.textContent = cap.title || '';
          if (bentoS) bentoS.textContent = cap.sub || '';
          const inspBox = body.querySelector('#pe-insp-cap-box');
          const inspT = body.querySelector('#pe-insp-cap-t');
          const inspS = body.querySelector('#pe-insp-cap-s');
          if (inspBox) inspBox.hidden = !hasCap;
          if (inspT) inspT.textContent = cap.title || '';
          if (inspS) inspS.textContent = cap.sub || '';
        };

        body.querySelectorAll('.pe-hero-url-inp').forEach((inp) => {
          inp.addEventListener('input', (e) => {
            draft.heroTiles[Number(e.target.dataset.idx)].imageUrl = e.target.value;
          });
        });
        body.querySelectorAll('.pe-hero-alt-inp').forEach((inp) => {
          inp.addEventListener('input', (e) => {
            draft.heroTiles[Number(e.target.dataset.idx)].altText = e.target.value;
          });
        });
        body.querySelectorAll('.pe-hero-cap-title').forEach((inp) => {
          inp.addEventListener('input', (e) => {
            const idx = Number(e.target.dataset.idx);
            if (!Array.isArray(draft.tagsJson.heroTileCaptions)) draft.tagsJson.heroTileCaptions = [{}, {}, {}, {}, {}];
            if (!draft.tagsJson.heroTileCaptions[idx]) draft.tagsJson.heroTileCaptions[idx] = { title: '', sub: '' };
            draft.tagsJson.heroTileCaptions[idx].title = e.target.value;
            syncLiveCaptionPreview(idx);
          });
        });
        body.querySelectorAll('.pe-hero-cap-sub').forEach((inp) => {
          inp.addEventListener('input', (e) => {
            const idx = Number(e.target.dataset.idx);
            if (!Array.isArray(draft.tagsJson.heroTileCaptions)) draft.tagsJson.heroTileCaptions = [{}, {}, {}, {}, {}];
            if (!draft.tagsJson.heroTileCaptions[idx]) draft.tagsJson.heroTileCaptions[idx] = { title: '', sub: '' };
            draft.tagsJson.heroTileCaptions[idx].sub = e.target.value;
            syncLiveCaptionPreview(idx);
          });
        });

        // Extra gallery edits
        body.querySelectorAll('.pe-extra-url').forEach((inp) => {
          inp.addEventListener('input', (e) => {
            draft.extraGallery[Number(e.target.dataset.idx)].imageUrl = e.target.value;
          });
        });
        body.querySelectorAll('.pe-extra-alt').forEach((inp) => {
          inp.addEventListener('input', (e) => {
            draft.extraGallery[Number(e.target.dataset.idx)].altText = e.target.value;
          });
        });
        body.querySelectorAll('.pe-extra-del').forEach((btn) => {
          btn.addEventListener('click', () => {
            draft.extraGallery.splice(Number(btn.dataset.idx), 1);
            renderShell();
          });
        });
      }

      // -----------------------------------------------------------------------
      // TAB 3: Overview Narrative, Key Highlights Showcase, Why Book & Trip Facts
      // -----------------------------------------------------------------------
      function renderTabFacts(body) {
        const facts = draft.tripFactsJson;
        const highs = draft.highlightsJson;
        const whyCards = draft.tagsJson.whyBookCards || [];
        const plainOverview = String(draft.overviewHtml || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
        const ovStats = countWordsChars(plainOverview);

        body.innerHTML = `
          <!-- Card 1: Overview Narrative WYSIWYG -->
          <div class="pe-card">
            <div class="pe-card-head">
              <div class="pe-card-title-row">
                <h4 class="pe-card-title">${esc(draft.title || 'Package')} Overview Narrative</h4>
                <span class="pe-count-pill ${ovStats.words >= 80 ? 'is-ideal' : ''}" id="pe-ov-wc">${ovStats.words} words</span>
              </div>
              <span class="pe-sky-pill">Rich text editorial section</span>
            </div>
            <div class="pe-subhead-strip">
              <div class="field">
                <label for="pe-sec-overview-t">Overview Section Heading (&lt;h2&gt; on page)</label>
                <input id="pe-sec-overview-t" type="text" value="${esc(draft.tagsJson.sectionHeadings.overviewTitle || '')}" placeholder="e.g. Tour Overview or ${esc(draft.title || 'Package')} Overview">
              </div>
            </div>
            <div class="pe-subcaption" style="margin-top:0;">FULL EDITORIAL OVERVIEW</div>
            <div class="pe-rte-wrap" id="pe-rte-wrap">
              <div class="pe-rte-toolbar">
                <div class="pe-rte-row">
                  <button type="button" class="pe-rte-btn" data-cmd="undo" title="Undo" aria-label="Undo">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 14L4 9l5-5"/><path d="M20 20v-7a4 4 0 0 0-4-4H4"/></svg>
                  </button>
                  <button type="button" class="pe-rte-btn" data-cmd="redo" title="Redo" aria-label="Redo">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 14l5-5-5-5"/><path d="M4 20v-7a4 4 0 0 1 4-4h12"/></svg>
                  </button>
                  <span class="pe-rte-sep"></span>
                  <select id="pe-rte-block" class="pe-rte-select" title="Block Format" aria-label="Text Format">
                    <option value="P">Paragraph</option>
                    <option value="H2">Heading 2</option>
                    <option value="H3">Heading 3</option>
                    <option value="H4">Heading 4</option>
                  </select>
                  <span class="pe-rte-sep"></span>
                  <button type="button" class="pe-rte-btn pe-rte-txt" data-cmd="bold" title="Bold" aria-label="Bold"><strong>B</strong></button>
                  <button type="button" class="pe-rte-btn pe-rte-txt" data-cmd="italic" title="Italic" aria-label="Italic"><em>I</em></button>
                  <button type="button" class="pe-rte-btn pe-rte-txt" data-cmd="underline" title="Underline" aria-label="Underline"><u>U</u></button>
                  <button type="button" class="pe-rte-btn pe-rte-txt" data-cmd="strikeThrough" title="Strikethrough" aria-label="Strikethrough"><s>S</s></button>
                  <button type="button" class="pe-rte-btn" data-cmd="removeFormat" title="Clear Formatting" aria-label="Clear Formatting">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7V4h16v3"/><path d="M9 20h6"/><path d="M12 4v16"/><path d="M15 15l5 5"/><path d="M20 15l-5 5"/></svg>
                  </button>
                  <span class="pe-rte-sep"></span>
                  <label class="pe-rte-color-btn" title="Text Color" aria-label="Text Color">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="13.5" cy="6.5" r="1" fill="currentColor"/><circle cx="17.5" cy="10.5" r="1" fill="currentColor"/><circle cx="8.5" cy="7.5" r="1" fill="currentColor"/><circle cx="6.5" cy="12.5" r="1" fill="currentColor"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z"/></svg>
                    <input type="color" id="pe-rte-fore" value="#10271F">
                  </label>
                  <label class="pe-rte-color-btn" title="Highlight Color" aria-label="Highlight Color">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 11l-8-8-8.6 8.6a2 2 0 0 0 0 2.8l5.2 5.2c.8.8 2 .8 2.8 0L19 11z"/><path d="M5 2l5 5"/><path d="M2 13h15"/><path d="M22 20a2 2 0 1 1-4 0c0-1.6 1.7-2.4 2-4 .3 1.6 2 2.4 2 4z"/></svg>
                    <input type="color" id="pe-rte-bg" value="#FEF08A">
                  </label>
                  <span class="pe-rte-sep"></span>
                  <button type="button" class="pe-rte-btn" data-cmd="justifyLeft" title="Align Left" aria-label="Align Left">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="15" y2="12"/><line x1="3" y1="18" x2="18" y2="18"/></svg>
                  </button>
                  <button type="button" class="pe-rte-btn" data-cmd="justifyCenter" title="Align Center" aria-label="Align Center">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><line x1="3" y1="6" x2="21" y2="6"/><line x1="6" y1="12" x2="18" y2="12"/><line x1="4" y1="18" x2="20" y2="18"/></svg>
                  </button>
                  <button type="button" class="pe-rte-btn" data-cmd="justifyRight" title="Align Right" aria-label="Align Right">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><line x1="3" y1="6" x2="21" y2="6"/><line x1="9" y1="12" x2="21" y2="12"/><line x1="6" y1="18" x2="21" y2="18"/></svg>
                  </button>
                  <button type="button" class="pe-rte-btn" data-cmd="justifyFull" title="Justify" aria-label="Justify">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>
                  </button>
                  <span class="pe-rte-sep"></span>
                  <button type="button" class="pe-rte-btn" data-cmd="insertUnorderedList" title="Bullet List" aria-label="Bullet List">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><line x1="9" y1="6" x2="20" y2="6"/><line x1="9" y1="12" x2="20" y2="12"/><line x1="9" y1="18" x2="20" y2="18"/><circle cx="4.5" cy="6" r="1.2" fill="currentColor" stroke="none"/><circle cx="4.5" cy="12" r="1.2" fill="currentColor" stroke="none"/><circle cx="4.5" cy="18" r="1.2" fill="currentColor" stroke="none"/></svg>
                  </button>
                  <button type="button" class="pe-rte-btn" data-cmd="insertOrderedList" title="Numbered List" aria-label="Numbered List">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="10" y1="6" x2="21" y2="6"/><line x1="10" y1="12" x2="21" y2="12"/><line x1="10" y1="18" x2="21" y2="18"/><path d="M4 6h1v4"/><path d="M4 10h2"/><path d="M6 18H4c0-1 2-2 2-3s-1-1.5-2-1"/></svg>
                  </button>
                </div>
                <div class="pe-rte-row">
                  <button type="button" class="pe-rte-btn" data-block="BLOCKQUOTE" title="Blockquote" aria-label="Blockquote">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 21c3 0 7-1 7-8V5c0-1.25-.756-2.017-2-2H4c-1.25 0-2 .75-2 1.972V11c0 1.25.75 2 2 2 1 0 1 0 1 1v1c0 1-1 2-2 2s-1 .008-1 1.031V21z"/><path d="M15 21c3 0 7-1 7-8V5c0-1.25-.757-2.017-2-2h-4c-1.25 0-2 .75-2 1.972V11c0 1.25.75 2 2 2h.75c0 2.25.25 4-2.75 4v3z"/></svg>
                  </button>
                  <button type="button" class="pe-rte-btn" id="pe-rte-callout" title="Insert Note Box" aria-label="Insert Note Box">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>
                  </button>
                  <span class="pe-rte-sep"></span>
                  <button type="button" class="pe-rte-btn" id="pe-rte-link" title="Insert Link" aria-label="Insert Link">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>
                  </button>
                  <button type="button" class="pe-rte-btn" id="pe-rte-img" title="Insert Image from Media Library" aria-label="Insert Image">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
                  </button>
                  <button type="button" class="pe-rte-btn" id="pe-rte-video" title="Insert Video URL" aria-label="Insert Video">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="4" width="20" height="16" rx="2.5"/><polygon points="10 9 15 12 10 15 10 9" fill="currentColor" stroke="none"/></svg>
                  </button>
                  <button type="button" class="pe-rte-btn" id="pe-rte-embed" title="Insert Embed Snippet" aria-label="Insert Embed">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg>
                  </button>
                  <button type="button" class="pe-rte-btn pe-rte-btn-caret" id="pe-rte-table" title="Insert Table" aria-label="Insert Table">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="3" y1="15" x2="21" y2="15"/><line x1="9" y1="3" x2="9" y2="21"/><line x1="15" y1="3" x2="15" y2="21"/></svg>
                    <svg width="10" height="10" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 10l5 5 5-5z"/></svg>
                  </button>
                  <button type="button" class="pe-rte-btn" data-cmd="insertHorizontalRule" title="Horizontal Divider" aria-label="Horizontal Divider">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><line x1="4" y1="12" x2="20" y2="12"/></svg>
                  </button>
                  <button type="button" class="pe-rte-btn" id="pe-rte-break" title="Insert Section Break" aria-label="Insert Section Break">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><line x1="20" y1="4" x2="8.12" y2="15.88"/><line x1="14.47" y1="14.48" x2="20" y2="20"/><line x1="8.12" y1="8.12" x2="12" y2="12"/></svg>
                  </button>
                  <div style="flex:1;"></div>
                  <button type="button" class="pe-rte-btn" id="pe-rte-find" title="Find &amp; Replace" aria-label="Find and Replace">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
                  </button>
                  <button type="button" class="pe-rte-btn ${rteSourceMode ? 'active' : ''}" id="pe-rte-source" title="Toggle HTML Source" aria-label="Toggle HTML Source">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="4" width="20" height="16" rx="2.5"/><polyline points="9 9 6 12 9 15"/><polyline points="15 9 18 12 15 15"/><line x1="13" y1="8" x2="11" y2="16"/></svg>
                  </button>
                  <button type="button" class="pe-rte-btn" id="pe-rte-expand" title="Expand Fullscreen" aria-label="Toggle Fullscreen">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><polyline points="21 15 21 21 15 21"/><polyline points="3 9 3 3 9 3"/></svg>
                  </button>
                </div>
                <div class="pe-rte-findbar" id="pe-rte-findbar" hidden>
                  <input type="text" id="pe-rte-find-q" placeholder="Find text...">
                  <input type="text" id="pe-rte-rep-q" placeholder="Replace with...">
                  <button type="button" class="btn btn-outline btn-xs" id="pe-rte-rep-all">Replace All</button>
                  <button type="button" class="btn btn-outline btn-xs" id="pe-rte-find-close">&times;</button>
                </div>
              </div>
              <div id="pe-rte-canvas" class="pe-rte-canvas" contenteditable="true" ${rteSourceMode ? 'hidden' : ''}>${draft.overviewHtml || '<p></p>'}</div>
              <textarea id="pe-rte-raw" class="pe-rte-raw" ${rteSourceMode ? '' : 'hidden'}>${esc(draft.overviewHtml || '')}</textarea>
            </div>
          </div>

          <!-- Card 2: Key Highlights Showcase Cards (2-Col Grid matching frontend) -->
          <div class="pe-card">
            <div class="pe-card-head">
              <div class="pe-card-title-row">
                <h4 class="pe-card-title">Key Highlights Showcase</h4>
                <span class="pe-count-badge">${highs.length} Highlights</span>
              </div>
              <button type="button" id="pe-add-high" class="btn btn-teal btn-xs">+ Add Highlight</button>
            </div>
            <div class="pe-subhead-strip">
              <div class="form-grid-2">
                <div class="field">
                  <label for="pe-hi-title">Highlights Section Heading</label>
                  <input id="pe-hi-title" type="text" value="${esc(draft.tagsJson.highlightsTitle || '')}" placeholder="Key Highlights of ${esc(draft.title || 'This Package')}">
                </div>
                <div class="field">
                  <label for="pe-hi-sub">Highlights Subtitle</label>
                  <input id="pe-hi-sub" type="text" value="${esc(draft.tagsJson.highlightsSubtitle || '')}" placeholder="Experience curated highlights across Nepal...">
                </div>
              </div>
            </div>
            <div class="pe-showcase-grid">
              ${highs.length ? highs.map((h, idx) => `
                <div class="pe-showcase-card pe-highlight-card">
                  <div class="pe-showcase-head">
                    <div class="pe-showcase-badge-row">
                      <span class="pe-showcase-num">${String(idx + 1).padStart(2, '0')}</span>
                      <span class="pe-showcase-tag">Highlight</span>
                    </div>
                    <div class="actions-row">
                      <button type="button" class="btn btn-outline btn-xs pe-high-up" data-idx="${idx}" ${idx === 0 ? 'disabled' : ''} title="Move up">&uarr;</button>
                      <button type="button" class="btn btn-outline btn-xs pe-high-down" data-idx="${idx}" ${idx === highs.length - 1 ? 'disabled' : ''} title="Move down">&darr;</button>
                      <button type="button" class="btn btn-danger btn-xs pe-high-del" data-idx="${idx}" title="Remove highlight">&times;</button>
                    </div>
                  </div>
                  <div class="pe-form-rows" style="gap:8px;">
                    <div class="field">
                      <label>Card Heading</label>
                      <input type="text" class="pe-high-t" data-idx="${idx}" value="${esc(h.title || '')}" placeholder="Highlight title...">
                    </div>
                    <div class="field">
                      <label>Card Description</label>
                      <textarea rows="2" class="pe-high-p" data-idx="${idx}" placeholder="Short summary shown under the highlight heading...">${esc(h.text || '')}</textarea>
                    </div>
                  </div>
                </div>
              `).join('') : '<div class="pe-empty-strip" style="grid-column:1 / -1;">No highlight cards added yet. Click "+ Add Highlight" above.</div>'}
            </div>
          </div>

          <!-- Card 3: Why Book With Nepal Unique Treks (2-Col Grid matching frontend) -->
          <div class="pe-card">
            <div class="pe-card-head">
              <div class="pe-card-title-row">
                <h4 class="pe-card-title">Why Book With Nepal Unique Treks</h4>
                <span class="pe-count-badge">${whyCards.length} Reason Cards</span>
              </div>
              <button type="button" id="pe-add-why" class="btn btn-teal btn-xs">+ Add Reason Card</button>
            </div>
            <div class="pe-subhead-strip">
              <div class="form-grid-2">
                <div class="field">
                  <label for="pe-why-title">Why Book Section Heading</label>
                  <input id="pe-why-title" type="text" value="${esc(draft.tagsJson.whyBookTitle || '')}" placeholder="Why Book ${esc(draft.title || '')} with Nepal Unique Treks?">
                </div>
                <div class="field">
                  <label for="pe-why-intro">Why Book Intro Paragraph</label>
                  <textarea id="pe-why-intro" rows="2" placeholder="Short value proposition shown above the reason cards...">${esc(draft.tagsJson.whyBookIntro || '')}</textarea>
                </div>
              </div>
            </div>
            <div class="pe-showcase-grid">
              ${whyCards.length ? whyCards.map((c, idx) => `
                <div class="pe-showcase-card pe-why-card">
                  <div class="pe-showcase-head">
                    <div class="pe-showcase-badge-row">
                      <span class="pe-showcase-num pe-num-gold">${String(idx + 1).padStart(2, '0')}</span>
                      <span class="pe-showcase-tag">Why Book</span>
                    </div>
                    <div class="actions-row">
                      <button type="button" class="btn btn-outline btn-xs pe-why-up" data-idx="${idx}" ${idx === 0 ? 'disabled' : ''} title="Move up">&uarr;</button>
                      <button type="button" class="btn btn-outline btn-xs pe-why-down" data-idx="${idx}" ${idx === whyCards.length - 1 ? 'disabled' : ''} title="Move down">&darr;</button>
                      <button type="button" class="btn btn-danger btn-xs pe-why-del" data-idx="${idx}" title="Remove card">&times;</button>
                    </div>
                  </div>
                  <div class="pe-form-rows" style="gap:8px;">
                    <div class="field">
                      <label>Reason Title</label>
                      <input type="text" class="pe-why-t" data-idx="${idx}" value="${esc(c.title || '')}" placeholder="e.g. Licensed Local Guides">
                    </div>
                    <div class="field">
                      <label>Reason Description</label>
                      <textarea rows="2" class="pe-why-d" data-idx="${idx}" placeholder="Brief explanation of this benefit...">${esc(c.desc || '')}</textarea>
                    </div>
                  </div>
                </div>
              `).join('') : '<div class="pe-empty-strip" style="grid-column:1 / -1;">No Why Book cards configured yet. Click "+ Add Reason Card" above.</div>'}
            </div>
          </div>

          <!-- Card 4: Optional Key Trip Facts (Treks) -->
          <details class="pe-optional-details" ${facts.length ? 'open' : ''}>
            <summary>Optional Key Trip Facts (Trek Grid Pages) &mdash; ${facts.length} Facts</summary>
            <div class="pe-card" style="margin-top:10px;">
              <div class="pe-card-head">
                <div class="pe-card-title-row">
                  <h4 class="pe-card-title">Key Trip Facts (Grid Pages)</h4>
                  <span class="pe-count-badge">${facts.length} Facts</span>
                </div>
                <div class="actions-row">
                  <button type="button" id="pe-fill-facts" class="btn btn-outline btn-xs">Fill 16 Standard Facts</button>
                  <button type="button" id="pe-add-fact" class="btn btn-teal btn-xs">+ Add Fact</button>
                </div>
              </div>
              ${facts.length ? `
                <div class="pe-fact-cols-head">
                  <span>Category</span><span>Primary Value</span><span>Subtitle</span><span></span>
                </div>
              ` : ''}
              <div class="pe-repeater-stack">
                ${facts.length ? facts.map((f, idx) => `
                  <div class="pe-fact-row">
                    <input type="text" class="pe-fact-cat" data-idx="${idx}" value="${esc(f.category || '')}" placeholder="CATEGORY">
                    <input type="text" class="pe-fact-val" data-idx="${idx}" value="${esc(f.value || '')}" placeholder="Primary value">
                    <input type="text" class="pe-fact-sub" data-idx="${idx}" value="${esc(f.subtitle || '')}" placeholder="Subtitle">
                    <button type="button" class="btn btn-danger btn-xs pe-fact-del" data-idx="${idx}">&times;</button>
                  </div>
                `).join('') : '<div class="pe-empty-strip">No key trip facts grid on this template (used primarily on trekking detail pages).</div>'}
              </div>
            </div>
          </details>
        `;

        // Overview section heading
        body.querySelector('#pe-sec-overview-t').addEventListener('input', (e) => {
          draft.tagsJson.sectionHeadings.overviewTitle = e.target.value;
        });

        // Facts handlers
        body.querySelector('#pe-fill-facts').addEventListener('click', () => {
          draft.tripFactsJson = buildStandardFacts(draft, options);
          renderShell();
        });
        body.querySelector('#pe-add-fact').addEventListener('click', () => {
          draft.tripFactsJson.push({ category: 'CUSTOM FACT', value: '', subtitle: '' });
          renderShell();
        });
        body.querySelectorAll('.pe-fact-cat').forEach((inp) => {
          inp.addEventListener('input', (e) => { draft.tripFactsJson[Number(e.target.dataset.idx)].category = e.target.value; });
        });
        body.querySelectorAll('.pe-fact-val').forEach((inp) => {
          inp.addEventListener('input', (e) => { draft.tripFactsJson[Number(e.target.dataset.idx)].value = e.target.value; });
        });
        body.querySelectorAll('.pe-fact-sub').forEach((inp) => {
          inp.addEventListener('input', (e) => { draft.tripFactsJson[Number(e.target.dataset.idx)].subtitle = e.target.value; });
        });
        body.querySelectorAll('.pe-fact-del').forEach((btn) => {
          btn.addEventListener('click', () => {
            draft.tripFactsJson.splice(Number(btn.dataset.idx), 1);
            renderShell();
          });
        });

        // WYSIWYG handlers
        const canvas = body.querySelector('#pe-rte-canvas');
        const rawArea = body.querySelector('#pe-rte-raw');
        const rteWrap = body.querySelector('#pe-rte-wrap');

        const updateOverviewWc = () => {
          const txt = String(draft.overviewHtml || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
          const st = countWordsChars(txt);
          const el = body.querySelector('#pe-ov-wc');
          if (el) {
            el.textContent = `${st.words} words`;
            el.classList.toggle('is-ideal', st.words >= 80);
          }
        };

        canvas.addEventListener('input', () => {
          draft.overviewHtml = canvas.innerHTML;
          rawArea.value = draft.overviewHtml;
          updateOverviewWc();
        });
        rawArea.addEventListener('input', () => {
          draft.overviewHtml = rawArea.value;
          canvas.innerHTML = draft.overviewHtml;
          updateOverviewWc();
        });

        body.querySelectorAll('.pe-rte-btn[data-cmd]').forEach((btn) => {
          btn.addEventListener('click', () => {
            if (rteSourceMode) return;
            canvas.focus();
            document.execCommand(btn.dataset.cmd, false, null);
            draft.overviewHtml = canvas.innerHTML;
            rawArea.value = draft.overviewHtml;
          });
        });
        body.querySelectorAll('.pe-rte-btn[data-block]').forEach((btn) => {
          btn.addEventListener('click', () => {
            if (rteSourceMode) return;
            canvas.focus();
            document.execCommand('formatBlock', false, btn.dataset.block);
            draft.overviewHtml = canvas.innerHTML;
            rawArea.value = draft.overviewHtml;
          });
        });
        body.querySelector('#pe-rte-block').addEventListener('change', (e) => {
          if (rteSourceMode) return;
          canvas.focus();
          document.execCommand('formatBlock', false, e.target.value);
          draft.overviewHtml = canvas.innerHTML;
          rawArea.value = draft.overviewHtml;
        });
        body.querySelector('#pe-rte-fore').addEventListener('input', (e) => {
          if (rteSourceMode) return;
          canvas.focus();
          document.execCommand('foreColor', false, e.target.value);
          draft.overviewHtml = canvas.innerHTML;
          rawArea.value = draft.overviewHtml;
        });
        body.querySelector('#pe-rte-bg').addEventListener('input', (e) => {
          if (rteSourceMode) return;
          canvas.focus();
          document.execCommand('hiliteColor', false, e.target.value);
          draft.overviewHtml = canvas.innerHTML;
          rawArea.value = draft.overviewHtml;
        });
        body.querySelector('#pe-rte-link').addEventListener('click', () => {
          if (rteSourceMode) return;
          const url = prompt('Enter link URL (e.g. https://... or /trek/...):');
          if (!url) return;
          canvas.focus();
          document.execCommand('createLink', false, url.trim());
          draft.overviewHtml = canvas.innerHTML;
          rawArea.value = draft.overviewHtml;
        });
        body.querySelector('#pe-rte-img').addEventListener('click', () => {
          if (!window.NutSectionEditor || !window.NutSectionEditor.openMediaPicker) return;
          window.NutSectionEditor.openMediaPicker({
            api,
            toast,
            esc,
            onSelect: (picked) => {
              const src = resolveUrl(picked);
              const imgHtml = `<p><img src="${src}" alt="${draft.title || 'Nepal Trek'}" style="max-width:100%;border-radius:10px;"></p>`;
              if (rteSourceMode) {
                draft.overviewHtml += imgHtml;
                rawArea.value = draft.overviewHtml;
              } else {
                canvas.focus();
                document.execCommand('insertHTML', false, imgHtml);
                draft.overviewHtml = canvas.innerHTML;
                rawArea.value = draft.overviewHtml;
              }
            }
          });
        });
        const insertRteHtml = (snippet) => {
          if (rteSourceMode) {
            draft.overviewHtml += snippet;
            rawArea.value = draft.overviewHtml;
          } else {
            canvas.focus();
            document.execCommand('insertHTML', false, snippet);
            draft.overviewHtml = canvas.innerHTML;
            rawArea.value = draft.overviewHtml;
          }
          updateOverviewWc();
        };

        body.querySelector('#pe-rte-callout').addEventListener('click', () => {
          insertRteHtml('<blockquote><p><strong>Travel Note:</strong> Write an important highlight or tip here.</p></blockquote><p></p>');
        });
        body.querySelector('#pe-rte-video').addEventListener('click', () => {
          const url = prompt('Enter YouTube or video URL:');
          if (!url || !url.trim()) return;
          const clean = url.trim();
          const ytMatch = clean.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([A-Za-z0-9_-]{6,})/);
          if (ytMatch) {
            insertRteHtml(`<p><iframe src="https://www.youtube.com/embed/${ytMatch[1]}" title="Trip video" style="width:100%;aspect-ratio:16/9;border:0;border-radius:10px;" allowfullscreen></iframe></p>`);
          } else {
            insertRteHtml(`<p><video controls style="max-width:100%;border-radius:10px;" src="${esc(clean)}"></video></p>`);
          }
        });
        body.querySelector('#pe-rte-embed').addEventListener('click', () => {
          const snippet = prompt('Paste custom HTML or embed code:');
          if (!snippet || !snippet.trim()) return;
          insertRteHtml(snippet.trim());
        });
        body.querySelector('#pe-rte-table').addEventListener('click', () => {
          const dims = prompt('Table size (rows x cols, e.g. 3x3):', '3x3');
          if (!dims) return;
          const m = dims.match(/(\d+)\s*[xX,]\s*(\d+)/);
          const rows = Math.min(12, Math.max(1, m ? parseInt(m[1], 10) : 3));
          const cols = Math.min(8, Math.max(1, m ? parseInt(m[2], 10) : 3));
          let html = '<table style="width:100%;border-collapse:collapse;margin:12px 0;"><thead><tr>';
          for (let c = 1; c <= cols; c++) html += `<th style="border:1px solid #d7deda;padding:8px;background:#f3f8f5;text-align:left;">Header ${c}</th>`;
          html += '</tr></thead><tbody>';
          for (let r = 1; r < rows; r++) {
            html += '<tr>';
            for (let c = 1; c <= cols; c++) html += '<td style="border:1px solid #d7deda;padding:8px;">Cell</td>';
            html += '</tr>';
          }
          html += '</tbody></table><p></p>';
          insertRteHtml(html);
        });
        body.querySelector('#pe-rte-break').addEventListener('click', () => {
          insertRteHtml('<hr class="section-break"><p></p>');
        });

        const findBar = body.querySelector('#pe-rte-findbar');
        body.querySelector('#pe-rte-find').addEventListener('click', () => {
          findBar.hidden = !findBar.hidden;
          if (!findBar.hidden) body.querySelector('#pe-rte-find-q').focus();
        });
        body.querySelector('#pe-rte-find-close').addEventListener('click', () => {
          findBar.hidden = true;
        });
        body.querySelector('#pe-rte-rep-all').addEventListener('click', () => {
          const q = body.querySelector('#pe-rte-find-q').value;
          const rep = body.querySelector('#pe-rte-rep-q').value;
          if (!q) return;
          const nextHtml = String(draft.overviewHtml || '').split(q).join(rep);
          draft.overviewHtml = nextHtml;
          canvas.innerHTML = nextHtml;
          rawArea.value = nextHtml;
          updateOverviewWc();
          toast('Replaced matching text in overview.');
        });

        body.querySelector('#pe-rte-source').addEventListener('click', () => {
          rteSourceMode = !rteSourceMode;
          renderTabFacts(body);
        });
        body.querySelector('#pe-rte-expand').addEventListener('click', () => {
          rteWrap.classList.toggle('is-expanded');
        });

        // Highlights & Why Book
        body.querySelector('#pe-hi-title').addEventListener('input', (e) => { draft.tagsJson.highlightsTitle = e.target.value; });
        body.querySelector('#pe-hi-sub').addEventListener('input', (e) => { draft.tagsJson.highlightsSubtitle = e.target.value; });
        body.querySelector('#pe-add-high').addEventListener('click', () => {
          draft.highlightsJson.push({ title: '', text: '' });
          renderShell();
        });
        body.querySelectorAll('.pe-high-t').forEach((inp) => {
          inp.addEventListener('input', (e) => { draft.highlightsJson[Number(e.target.dataset.idx)].title = e.target.value; });
        });
        body.querySelectorAll('.pe-high-p').forEach((inp) => {
          inp.addEventListener('input', (e) => { draft.highlightsJson[Number(e.target.dataset.idx)].text = e.target.value; });
        });
        body.querySelectorAll('.pe-high-up').forEach((btn) => {
          btn.addEventListener('click', () => {
            const i = Number(btn.dataset.idx);
            if (i <= 0) return;
            const tmp = draft.highlightsJson[i - 1];
            draft.highlightsJson[i - 1] = draft.highlightsJson[i];
            draft.highlightsJson[i] = tmp;
            renderTabFacts(body);
          });
        });
        body.querySelectorAll('.pe-high-down').forEach((btn) => {
          btn.addEventListener('click', () => {
            const i = Number(btn.dataset.idx);
            if (i >= draft.highlightsJson.length - 1) return;
            const tmp = draft.highlightsJson[i + 1];
            draft.highlightsJson[i + 1] = draft.highlightsJson[i];
            draft.highlightsJson[i] = tmp;
            renderTabFacts(body);
          });
        });
        body.querySelectorAll('.pe-high-del').forEach((btn) => {
          btn.addEventListener('click', () => {
            draft.highlightsJson.splice(Number(btn.dataset.idx), 1);
            renderShell();
          });
        });

        body.querySelector('#pe-why-title').addEventListener('input', (e) => { draft.tagsJson.whyBookTitle = e.target.value; });
        body.querySelector('#pe-why-intro').addEventListener('input', (e) => { draft.tagsJson.whyBookIntro = e.target.value; });
        body.querySelector('#pe-add-why').addEventListener('click', () => {
          draft.tagsJson.whyBookCards.push({ title: '', desc: '' });
          renderShell();
        });
        body.querySelectorAll('.pe-why-t').forEach((inp) => {
          inp.addEventListener('input', (e) => { draft.tagsJson.whyBookCards[Number(e.target.dataset.idx)].title = e.target.value; });
        });
        body.querySelectorAll('.pe-why-d').forEach((inp) => {
          inp.addEventListener('input', (e) => { draft.tagsJson.whyBookCards[Number(e.target.dataset.idx)].desc = e.target.value; });
        });
        body.querySelectorAll('.pe-why-up').forEach((btn) => {
          btn.addEventListener('click', () => {
            const i = Number(btn.dataset.idx);
            if (i <= 0) return;
            const tmp = draft.tagsJson.whyBookCards[i - 1];
            draft.tagsJson.whyBookCards[i - 1] = draft.tagsJson.whyBookCards[i];
            draft.tagsJson.whyBookCards[i] = tmp;
            renderTabFacts(body);
          });
        });
        body.querySelectorAll('.pe-why-down').forEach((btn) => {
          btn.addEventListener('click', () => {
            const i = Number(btn.dataset.idx);
            if (i >= draft.tagsJson.whyBookCards.length - 1) return;
            const tmp = draft.tagsJson.whyBookCards[i + 1];
            draft.tagsJson.whyBookCards[i + 1] = draft.tagsJson.whyBookCards[i];
            draft.tagsJson.whyBookCards[i] = tmp;
            renderTabFacts(body);
          });
        });
        body.querySelectorAll('.pe-why-del').forEach((btn) => {
          btn.addEventListener('click', () => {
            draft.tagsJson.whyBookCards.splice(Number(btn.dataset.idx), 1);
            renderShell();
          });
        });
      }

      // -----------------------------------------------------------------------
      // TAB 4: Day-by-Day Itinerary Timeline Builder
      // -----------------------------------------------------------------------
      function renderTabItinerary(body) {
        const days = draft.itineraryDays;
        const allExpanded = days.length > 0 && days.every((_d, i) => expandedItineraryDays.has(i));

        const buildDayMetaChips = (d) => {
          const chips = [];
          if (d.altitudeM !== '' && d.altitudeM !== null && d.altitudeM !== undefined) {
            chips.push(`<span class="pe-day-chip pe-day-chip-alt">${esc(Number(d.altitudeM).toLocaleString())} m</span>`);
          } else if (d.subtitle) {
            chips.push(`<span class="pe-day-chip pe-day-chip-alt">${esc(d.subtitle)}</span>`);
          }
          if (d.durationHours) chips.push(`<span class="pe-day-chip">${esc(d.durationHours)}</span>`);
          if (d.meals) chips.push(`<span class="pe-day-chip pe-day-chip-green">${esc(d.meals)}</span>`);
          if (d.accommodation) chips.push(`<span class="pe-day-chip pe-day-chip-gold">${esc(d.accommodation)}</span>`);
          return chips.join('');
        };

        body.innerHTML = `
          <div class="pe-card">
            <div class="pe-card-head">
              <div class="pe-card-title-row">
                <h4 class="pe-card-title">Day-by-Day Itinerary Timeline</h4>
                <span class="pe-count-badge">${days.length} ${days.length === 1 ? 'Day' : 'Days'}</span>
              </div>
              <div class="actions-row">
                ${days.length ? `<button type="button" id="pe-itin-toggle-all" class="btn btn-outline btn-xs">${allExpanded ? 'Collapse All' : 'Expand All'}</button>` : ''}
                <button type="button" id="pe-gen-days" class="btn btn-outline btn-xs">Auto-Generate ${Number(draft.durationDays || 7)} Days</button>
                <button type="button" id="pe-add-day" class="btn btn-teal btn-xs">+ Add Day</button>
              </div>
            </div>

            <div class="pe-subhead-strip">
              <div class="form-grid-2">
                <div class="field">
                  <label for="pe-sec-itin-t">Itinerary Section Heading (&lt;h2&gt; on page)</label>
                  <input id="pe-sec-itin-t" type="text" value="${esc(draft.tagsJson.sectionHeadings.itineraryTitle || '')}" placeholder="e.g. Safari Holiday Itinerary: Day by Day">
                </div>
                <div class="field">
                  <label for="pe-itin-intro">Itinerary Section Intro</label>
                  <textarea id="pe-itin-intro" rows="2" placeholder="07 Days program overview shown above Day 1...">${esc(draft.tagsJson.itineraryIntro || '')}</textarea>
                </div>
              </div>
            </div>

            ${days.length > 1 ? `
              <div class="pe-day-jump-bar" aria-label="Jump to Day">
                ${days.map((d, idx) => `
                  <button type="button" class="pe-day-jump-pill ${expandedItineraryDays.has(idx) ? 'is-open' : ''}" data-jump-day="${idx}">
                    Day ${String(d.dayNumber || idx + 1).padStart(2, '0')}
                  </button>
                `).join('')}
              </div>
            ` : ''}

            <div class="pe-itin-timeline">
              ${days.length ? days.map((d, idx) => {
                const isOpen = expandedItineraryDays.has(idx);
                const dayNumStr = String(d.dayNumber || idx + 1).padStart(2, '0');
                return `
                  <div class="pe-day-card ${isOpen ? 'is-open' : ''}" id="pe-day-card-${idx}">
                    <div class="pe-day-head" data-toggle-day="${idx}" role="button" tabindex="0" aria-expanded="${isOpen ? 'true' : 'false'}">
                      <div class="pe-day-head-left">
                        <span class="pe-day-badge" data-day-badge="${idx}">DAY ${esc(dayNumStr)}</span>
                        <div class="pe-day-head-info">
                          <div class="pe-day-title-txt" data-day-title-txt="${idx}">${esc(d.title || 'Untitled Stage')}</div>
                          <div class="pe-day-chips" data-day-chips="${idx}">${buildDayMetaChips(d)}</div>
                        </div>
                      </div>
                      <div class="pe-day-head-actions">
                        <button type="button" class="btn btn-outline btn-xs pe-day-up" data-idx="${idx}" ${idx === 0 ? 'disabled' : ''} title="Move day up">&uarr;</button>
                        <button type="button" class="btn btn-outline btn-xs pe-day-down" data-idx="${idx}" ${idx === days.length - 1 ? 'disabled' : ''} title="Move day down">&darr;</button>
                        <button type="button" class="btn btn-danger btn-xs pe-day-del" data-idx="${idx}" title="Remove day">&times;</button>
                        <span class="pe-day-chevron" aria-hidden="true">&#9662;</span>
                      </div>
                    </div>

                    <div class="pe-day-body" ${isOpen ? '' : 'hidden'}>
                      <div class="pe-form-rows">
                        <div class="pe-day-row-top">
                          <div class="field"><label>Day #</label><input type="number" min="1" class="pe-d-num" data-idx="${idx}" value="${d.dayNumber || idx + 1}"></div>
                          <div class="field"><label>Stage Title</label><input type="text" class="pe-d-title" data-idx="${idx}" value="${esc(d.title || '')}" placeholder="e.g. Arrival & Safari Briefing"></div>
                          <div class="field"><label>Altitude / Stage Subtitle</label><input type="text" class="pe-d-sub" data-idx="${idx}" value="${esc(d.subtitle || '')}" placeholder="e.g. Max Altitude: 150m"></div>
                          <div class="field"><label>Max Alt (m)</label><input type="number" min="0" max="9000" class="pe-d-alt" data-idx="${idx}" value="${esc(d.altitudeM)}"></div>
                        </div>
                        <div class="pe-day-meta-strip">
                          <div class="form-grid-4">
                            <div class="field"><label>Duration / Hours</label><input type="text" class="pe-d-dur" data-idx="${idx}" value="${esc(d.durationHours || '')}" placeholder="5–6 hrs"></div>
                            <div class="field"><label>Distance</label><input type="text" class="pe-d-dist" data-idx="${idx}" value="${esc(d.distanceKm || '')}" placeholder="11 km"></div>
                            <div class="field"><label>Meals</label><input type="text" class="pe-d-meals" data-idx="${idx}" value="${esc(d.meals || '')}" placeholder="Breakfast, Lunch, Dinner"></div>
                            <div class="field"><label>Accommodation</label><input type="text" class="pe-d-acc" data-idx="${idx}" value="${esc(d.accommodation || '')}" placeholder="Safari Resort / Lodge"></div>
                          </div>
                        </div>
                        <div class="field">
                          <label>Day Description</label>
                          ${buildRichTextEditorHtml(`day-${idx}`, d.descriptionHtml || '', dayRteSourceModes.has(idx), 'pe-rte-compact')}
                        </div>
                      </div>
                    </div>
                  </div>
                `;
              }).join('') : '<div class="pe-empty-strip">No itinerary days yet. Click "Auto-Generate Days" or "+ Add Day".</div>'}
            </div>
          </div>
        `;

        body.querySelector('#pe-sec-itin-t').addEventListener('input', (e) => {
          draft.tagsJson.sectionHeadings.itineraryTitle = e.target.value;
        });
        body.querySelector('#pe-itin-intro').addEventListener('input', (e) => {
          draft.tagsJson.itineraryIntro = e.target.value;
        });

        const toggleAllBtn = body.querySelector('#pe-itin-toggle-all');
        if (toggleAllBtn) {
          toggleAllBtn.addEventListener('click', () => {
            if (allExpanded) {
              expandedItineraryDays = new Set();
            } else {
              expandedItineraryDays = new Set(days.map((_d, i) => i));
            }
            renderTabItinerary(body);
          });
        }

        body.querySelectorAll('[data-jump-day]').forEach((pill) => {
          pill.addEventListener('click', () => {
            const idx = Number(pill.dataset.jumpDay);
            expandedItineraryDays.add(idx);
            renderTabItinerary(body);
            const targetCard = body.querySelector(`#pe-day-card-${idx}`);
            if (targetCard && targetCard.scrollIntoView) {
              targetCard.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
            }
          });
        });

        body.querySelectorAll('[data-toggle-day]').forEach((head) => {
          const toggle = (ev) => {
            if (ev.target && ev.target.closest('button')) return;
            const idx = Number(head.dataset.toggleDay);
            if (expandedItineraryDays.has(idx)) expandedItineraryDays.delete(idx);
            else expandedItineraryDays.add(idx);
            renderTabItinerary(body);
          };
          head.addEventListener('click', toggle);
          head.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              toggle(e);
            }
          });
        });

        body.querySelector('#pe-gen-days').addEventListener('click', () => {
          const target = Math.max(1, Number(draft.durationDays || 7));
          for (let i = draft.itineraryDays.length + 1; i <= target; i++) {
            draft.itineraryDays.push({
              dayNumber: i,
              title: i === 1 ? 'Arrival in Kathmandu' : (i === target ? 'Final Departure from Kathmandu' : `Trekking Day ${i}`),
              altitudeM: 1400,
              durationHours: '5 hrs',
              distanceKm: '',
              meals: i === 1 ? 'Breakfast' : 'Breakfast, Lunch, Dinner',
              accommodation: i === 1 ? '3-Star Hotel' : 'Teahouse Lodge',
              locationName: '',
              descriptionHtml: ''
            });
          }
          expandedItineraryDays.add(0);
          renderShell();
        });
        body.querySelector('#pe-add-day').addEventListener('click', () => {
          const nextNum = draft.itineraryDays.reduce((m, d) => Math.max(m, Number(d.dayNumber || 0)), 0) + 1;
          draft.itineraryDays.push({
            dayNumber: nextNum,
            title: `Day ${nextNum} Stage`,
            altitudeM: '',
            durationHours: '',
            distanceKm: '',
            meals: 'Breakfast, Lunch, Dinner',
            accommodation: 'Teahouse Lodge',
            locationName: '',
            descriptionHtml: ''
          });
          expandedItineraryDays.add(draft.itineraryDays.length - 1);
          renderShell();
        });

        const renumber = () => {
          draft.itineraryDays.forEach((d, i) => { d.dayNumber = i + 1; });
        };

        const syncDayHeader = (idx) => {
          const d = draft.itineraryDays[idx];
          if (!d) return;
          const badge = body.querySelector(`[data-day-badge="${idx}"]`);
          const ttl = body.querySelector(`[data-day-title-txt="${idx}"]`);
          const chips = body.querySelector(`[data-day-chips="${idx}"]`);
          if (badge) badge.textContent = `DAY ${String(d.dayNumber || idx + 1).padStart(2, '0')}`;
          if (ttl) ttl.textContent = d.title || 'Untitled Stage';
          if (chips) chips.innerHTML = buildDayMetaChips(d);
        };

        body.querySelectorAll('.pe-day-up').forEach((btn) => {
          btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const i = Number(btn.dataset.idx);
            if (i <= 0) return;
            const tmp = draft.itineraryDays[i - 1];
            draft.itineraryDays[i - 1] = draft.itineraryDays[i];
            draft.itineraryDays[i] = tmp;
            renumber();
            expandedItineraryDays = new Set([i - 1]);
            renderShell();
          });
        });
        body.querySelectorAll('.pe-day-down').forEach((btn) => {
          btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const i = Number(btn.dataset.idx);
            if (i >= draft.itineraryDays.length - 1) return;
            const tmp = draft.itineraryDays[i + 1];
            draft.itineraryDays[i + 1] = draft.itineraryDays[i];
            draft.itineraryDays[i] = tmp;
            renumber();
            expandedItineraryDays = new Set([i + 1]);
            renderShell();
          });
        });
        body.querySelectorAll('.pe-day-del').forEach((btn) => {
          btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const idx = Number(btn.dataset.idx);
            draft.itineraryDays.splice(idx, 1);
            renumber();
            expandedItineraryDays.delete(idx);
            renderShell();
          });
        });
        body.querySelectorAll('.pe-d-num').forEach((inp) => inp.addEventListener('input', (e) => { const idx = Number(e.target.dataset.idx); draft.itineraryDays[idx].dayNumber = parseInt(e.target.value, 10) || 1; syncDayHeader(idx); }));
        body.querySelectorAll('.pe-d-title').forEach((inp) => inp.addEventListener('input', (e) => { const idx = Number(e.target.dataset.idx); draft.itineraryDays[idx].title = e.target.value; syncDayHeader(idx); }));
        body.querySelectorAll('.pe-d-sub').forEach((inp) => inp.addEventListener('input', (e) => { const idx = Number(e.target.dataset.idx); draft.itineraryDays[idx].subtitle = e.target.value; syncDayHeader(idx); }));
        body.querySelectorAll('.pe-d-alt').forEach((inp) => inp.addEventListener('input', (e) => { const idx = Number(e.target.dataset.idx); draft.itineraryDays[idx].altitudeM = e.target.value.trim() ? parseInt(e.target.value, 10) : ''; syncDayHeader(idx); }));
        body.querySelectorAll('.pe-d-dur').forEach((inp) => inp.addEventListener('input', (e) => { const idx = Number(e.target.dataset.idx); draft.itineraryDays[idx].durationHours = e.target.value; syncDayHeader(idx); }));
        body.querySelectorAll('.pe-d-dist').forEach((inp) => inp.addEventListener('input', (e) => { draft.itineraryDays[Number(e.target.dataset.idx)].distanceKm = e.target.value; }));
        body.querySelectorAll('.pe-d-meals').forEach((inp) => inp.addEventListener('input', (e) => { const idx = Number(e.target.dataset.idx); draft.itineraryDays[idx].meals = e.target.value; syncDayHeader(idx); }));
        body.querySelectorAll('.pe-d-acc').forEach((inp) => inp.addEventListener('input', (e) => { const idx = Number(e.target.dataset.idx); draft.itineraryDays[idx].accommodation = e.target.value; syncDayHeader(idx); }));
        days.forEach((_d, idx) => {
          wireRichTextEditor(body, `day-${idx}`, {
            getValue: () => draft.itineraryDays[idx].descriptionHtml || '',
            setValue: (val) => { draft.itineraryDays[idx].descriptionHtml = val; },
            getSourceMode: () => dayRteSourceModes.has(idx),
            onToggleSource: () => {
              if (dayRteSourceModes.has(idx)) dayRteSourceModes.delete(idx);
              else dayRteSourceModes.add(idx);
              renderTabItinerary(body);
            }
          });
        });
      }

      // -----------------------------------------------------------------------
      // TAB 5: Includes & Excludes
      // -----------------------------------------------------------------------
      function renderTabIncExc(body) {
        const incs = draft.inclusionsJson;
        const excs = draft.exclusionsJson;

        body.innerHTML = `
          <div class="pe-card">
            <div class="pe-card-head">
              <div class="pe-card-title-row">
                <h4 class="pe-card-title">Includes &amp; Excludes Section Header</h4>
                <span class="pe-count-badge">${incs.length} Included &bull; ${excs.length} Excluded</span>
              </div>
            </div>
            <div class="pe-subhead-strip" style="margin-bottom:0;">
              <div class="form-grid-2">
                <div class="field">
                  <label for="pe-sec-inc-t">Section Heading (&lt;h2&gt; on page)</label>
                  <input id="pe-sec-inc-t" type="text" value="${esc(draft.tagsJson.sectionHeadings.includesTitle || '')}" placeholder="e.g. What Is Included & Excluded">
                </div>
                <div class="field">
                  <label for="pe-inc-intro">Section Intro Paragraph</label>
                  <textarea id="pe-inc-intro" rows="2" placeholder="Transparent breakdown of services covered in your package...">${esc(draft.tagsJson.includesIntro || '')}</textarea>
                </div>
              </div>
            </div>
          </div>

          <div class="pe-2col-cards">
            <!-- Included Panel -->
            <div class="pe-card pe-inc-panel">
              <div class="pe-card-head">
                <div class="pe-card-title-row">
                  <span class="pe-ie-head-icon pe-ie-head-inc" aria-hidden="true">&#10003;</span>
                  <h4 class="pe-card-title" style="border-left:none;padding-left:0;color:var(--primary-hover);">What is Included</h4>
                  <span class="pe-count-badge">${incs.length}</span>
                </div>
                <div class="actions-row">
                  <button type="button" id="pe-fill-inc" class="btn btn-outline btn-xs">Fill Standard</button>
                  <button type="button" id="pe-add-inc" class="btn btn-teal btn-xs">+ Add</button>
                </div>
              </div>
              <div class="field" style="margin-bottom:12px;">
                <label for="pe-inc-sub">Included Panel Subtitle</label>
                <input id="pe-inc-sub" type="text" value="${esc(draft.tagsJson.includesSub || '')}" placeholder="Hotels, private transfers, guided sightseeing...">
              </div>
              <div class="pe-repeater-stack">
                ${incs.length ? incs.map((it, idx) => `
                  <div class="pe-ie-item pe-ie-inc">
                    <div class="pe-ie-item-head">
                      <div class="pe-ie-item-id">
                        <span class="pe-ie-bullet pe-ie-bullet-inc" aria-hidden="true">&#10003;</span>
                        <span class="pe-ie-idx">${String(idx + 1).padStart(2, '0')}</span>
                      </div>
                      <div class="actions-row">
                        <button type="button" class="btn btn-outline btn-xs pe-inc-up" data-idx="${idx}" ${idx === 0 ? 'disabled' : ''} title="Move up">&uarr;</button>
                        <button type="button" class="btn btn-outline btn-xs pe-inc-down" data-idx="${idx}" ${idx === incs.length - 1 ? 'disabled' : ''} title="Move down">&darr;</button>
                        <button type="button" class="btn btn-danger btn-xs pe-inc-del" data-idx="${idx}" title="Remove">&times;</button>
                      </div>
                    </div>
                    <div class="pe-form-rows" style="gap:7px;">
                      <div class="field">
                        <input type="text" class="pe-inc-t pe-ie-title-inp" data-idx="${idx}" value="${esc(it.title)}" placeholder="Included service title...">
                      </div>
                      <div class="field">
                        <textarea rows="2" class="pe-inc-d" data-idx="${idx}" placeholder="Short explanation or specifics...">${esc(it.text)}</textarea>
                      </div>
                    </div>
                  </div>
                `).join('') : '<div class="pe-empty-strip">No included items yet. Click "+ Add" or "Fill Standard".</div>'}
              </div>
            </div>

            <!-- Excluded Panel -->
            <div class="pe-card pe-exc-panel">
              <div class="pe-card-head">
                <div class="pe-card-title-row">
                  <span class="pe-ie-head-icon pe-ie-head-exc" aria-hidden="true">&times;</span>
                  <h4 class="pe-card-title" style="border-left:none;padding-left:0;color:#b91c1c;">What is Excluded</h4>
                  <span class="pe-count-badge pe-count-badge-red">${excs.length}</span>
                </div>
                <div class="actions-row">
                  <button type="button" id="pe-fill-exc" class="btn btn-outline btn-xs">Fill Standard</button>
                  <button type="button" id="pe-add-exc" class="btn btn-teal btn-xs">+ Add</button>
                </div>
              </div>
              <div class="field" style="margin-bottom:12px;">
                <label for="pe-exc-sub">Excluded Panel Subtitle</label>
                <input id="pe-exc-sub" type="text" value="${esc(draft.tagsJson.excludesSub || '')}" placeholder="International travel, personal expenses...">
              </div>
              <div class="pe-repeater-stack">
                ${excs.length ? excs.map((it, idx) => `
                  <div class="pe-ie-item pe-ie-exc">
                    <div class="pe-ie-item-head">
                      <div class="pe-ie-item-id">
                        <span class="pe-ie-bullet pe-ie-bullet-exc" aria-hidden="true">&times;</span>
                        <span class="pe-ie-idx">${String(idx + 1).padStart(2, '0')}</span>
                      </div>
                      <div class="actions-row">
                        <button type="button" class="btn btn-outline btn-xs pe-exc-up" data-idx="${idx}" ${idx === 0 ? 'disabled' : ''} title="Move up">&uarr;</button>
                        <button type="button" class="btn btn-outline btn-xs pe-exc-down" data-idx="${idx}" ${idx === excs.length - 1 ? 'disabled' : ''} title="Move down">&darr;</button>
                        <button type="button" class="btn btn-danger btn-xs pe-exc-del" data-idx="${idx}" title="Remove">&times;</button>
                      </div>
                    </div>
                    <div class="pe-form-rows" style="gap:7px;">
                      <div class="field">
                        <input type="text" class="pe-exc-t pe-ie-title-inp" data-idx="${idx}" value="${esc(it.title)}" placeholder="Excluded item title...">
                      </div>
                      <div class="field">
                        <textarea rows="2" class="pe-exc-d" data-idx="${idx}" placeholder="Short note or cost guidance...">${esc(it.text)}</textarea>
                      </div>
                    </div>
                  </div>
                `).join('') : '<div class="pe-empty-strip">No excluded items yet. Click "+ Add" or "Fill Standard".</div>'}
              </div>
            </div>
          </div>

          <!-- Financial Protection Banner -->
          <div class="pe-protection-card">
            <div class="pe-protection-shield" aria-hidden="true">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><polyline points="9 12 11 14 15 10"/></svg>
            </div>
            <div class="pe-protection-fields">
              <div class="pe-protection-kicker">FINANCIAL PROTECTION &amp; FLEXIBLE BOOKING BANNER</div>
              <div class="pe-form-rows" style="gap:10px;">
                <div class="field">
                  <label for="pe-prot-title">Banner Heading</label>
                  <input id="pe-prot-title" type="text" value="${esc(draft.tagsJson.protectionTitle || '')}" placeholder="100% Financial Protection & Flexible Booking">
                </div>
                <div class="field">
                  <label for="pe-prot-body">Banner Body</label>
                  <textarea id="pe-prot-body" rows="2" placeholder="Describe deposit protection, free date changes, and transparent pricing guarantee...">${esc(draft.tagsJson.protectionBody || '')}</textarea>
                </div>
              </div>
            </div>
          </div>
        `;

        body.querySelector('#pe-sec-inc-t').addEventListener('input', (e) => { draft.tagsJson.sectionHeadings.includesTitle = e.target.value; });
        body.querySelector('#pe-inc-intro').addEventListener('input', (e) => { draft.tagsJson.includesIntro = e.target.value; });
        body.querySelector('#pe-inc-sub').addEventListener('input', (e) => { draft.tagsJson.includesSub = e.target.value; });
        body.querySelector('#pe-exc-sub').addEventListener('input', (e) => { draft.tagsJson.excludesSub = e.target.value; });
        body.querySelector('#pe-prot-title').addEventListener('input', (e) => { draft.tagsJson.protectionTitle = e.target.value; });
        body.querySelector('#pe-prot-body').addEventListener('input', (e) => { draft.tagsJson.protectionBody = e.target.value; });

        body.querySelector('#pe-fill-inc').addEventListener('click', () => { draft.inclusionsJson = buildStandardIncludes(); renderShell(); });
        body.querySelector('#pe-add-inc').addEventListener('click', () => { draft.inclusionsJson.push({ title: '', text: '' }); renderShell(); });
        body.querySelectorAll('.pe-inc-t').forEach((inp) => inp.addEventListener('input', (e) => { draft.inclusionsJson[Number(e.target.dataset.idx)].title = e.target.value; }));
        body.querySelectorAll('.pe-inc-d').forEach((inp) => inp.addEventListener('input', (e) => { draft.inclusionsJson[Number(e.target.dataset.idx)].text = e.target.value; }));
        body.querySelectorAll('.pe-inc-up').forEach((btn) => btn.addEventListener('click', () => {
          const i = Number(btn.dataset.idx);
          if (i <= 0) return;
          const tmp = draft.inclusionsJson[i - 1];
          draft.inclusionsJson[i - 1] = draft.inclusionsJson[i];
          draft.inclusionsJson[i] = tmp;
          renderTabIncExc(body);
        }));
        body.querySelectorAll('.pe-inc-down').forEach((btn) => btn.addEventListener('click', () => {
          const i = Number(btn.dataset.idx);
          if (i >= draft.inclusionsJson.length - 1) return;
          const tmp = draft.inclusionsJson[i + 1];
          draft.inclusionsJson[i + 1] = draft.inclusionsJson[i];
          draft.inclusionsJson[i] = tmp;
          renderTabIncExc(body);
        }));
        body.querySelectorAll('.pe-inc-del').forEach((btn) => btn.addEventListener('click', () => { draft.inclusionsJson.splice(Number(btn.dataset.idx), 1); renderShell(); }));

        body.querySelector('#pe-fill-exc').addEventListener('click', () => { draft.exclusionsJson = buildStandardExcludes(); renderShell(); });
        body.querySelector('#pe-add-exc').addEventListener('click', () => { draft.exclusionsJson.push({ title: '', text: '' }); renderShell(); });
        body.querySelectorAll('.pe-exc-t').forEach((inp) => inp.addEventListener('input', (e) => { draft.exclusionsJson[Number(e.target.dataset.idx)].title = e.target.value; }));
        body.querySelectorAll('.pe-exc-d').forEach((inp) => inp.addEventListener('input', (e) => { draft.exclusionsJson[Number(e.target.dataset.idx)].text = e.target.value; }));
        body.querySelectorAll('.pe-exc-up').forEach((btn) => btn.addEventListener('click', () => {
          const i = Number(btn.dataset.idx);
          if (i <= 0) return;
          const tmp = draft.exclusionsJson[i - 1];
          draft.exclusionsJson[i - 1] = draft.exclusionsJson[i];
          draft.exclusionsJson[i] = tmp;
          renderTabIncExc(body);
        }));
        body.querySelectorAll('.pe-exc-down').forEach((btn) => btn.addEventListener('click', () => {
          const i = Number(btn.dataset.idx);
          if (i >= draft.exclusionsJson.length - 1) return;
          const tmp = draft.exclusionsJson[i + 1];
          draft.exclusionsJson[i + 1] = draft.exclusionsJson[i];
          draft.exclusionsJson[i] = tmp;
          renderTabIncExc(body);
        }));
        body.querySelectorAll('.pe-exc-del').forEach((btn) => btn.addEventListener('click', () => { draft.exclusionsJson.splice(Number(btn.dataset.idx), 1); renderShell(); }));
      }

      // -----------------------------------------------------------------------
      // TAB 6: Dates, Packing & Optional Discounts
      // -----------------------------------------------------------------------
      function renderTabPricing(body) {
        const deps = draft.departureDatesJson;
        const cats = draft.packingListJson.categories;
        const hasOptionalPricing = Boolean(
          draft.discountPriceUsd || draft.luxuryPriceUsd || draft.priceOnRequest
        );
        const hasPackingExtras = Boolean(
          draft.packingListJson.bannerTitle || draft.packingListJson.bannerDesc || draft.packingListJson.concludingNote
        );

        const getDepStatusTone = (st) => {
          const u = String(st || 'Available').toUpperCase();
          if (u.includes('GUARANTEED')) return 'guaranteed';
          if (u.includes('LIMITED')) return 'limited';
          if (u.includes('SOLD')) return 'soldout';
          return 'available';
        };

        const MONTH_ORDER = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
        const FULL_MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

        const normDepMonth = (m) => String(m || '').trim().slice(0, 3).toUpperCase();
        const depMonthsOrdered = [];
        const depMonthCounts = {};
        deps.forEach((d) => {
          const m = normDepMonth(d.month) || 'TBD';
          if (!depMonthCounts[m]) {
            depMonthsOrdered.push(m);
            depMonthCounts[m] = 0;
          }
          depMonthCounts[m] += 1;
        });
        if (activeDepMonth !== 'ALL' && !depMonthCounts[activeDepMonth]) {
          activeDepMonth = 'ALL';
        }

        const deriveYearBadge = () => {
          const years = new Set();
          deps.forEach((d) => {
            const matches = String(d.title || '').match(/\b(20\d{2})\b/g);
            if (matches) matches.forEach((y) => years.add(Number(y)));
          });
          if (!years.size) return `${new Date().getFullYear()}–${new Date().getFullYear() + 1}`;
          const sorted = [...years].sort((a, b) => a - b);
          return sorted.length === 1 ? String(sorted[0]) : `${sorted[0]}–${sorted[sorted.length - 1]}`;
        };

        const yearBadgeLabel = deriveYearBadge();
        const visibleDeps = deps
          .map((d, idx) => ({ d, idx }))
          .filter(({ d }) => activeDepMonth === 'ALL' || (normDepMonth(d.month) || 'TBD') === activeDepMonth);

        const defaultPriceLabel = draft.priceOnRequest
          ? 'Price on Request'
          : `$${Number(draft.startingPriceUsd || 995).toLocaleString()} pp`;
        const defaultDurLabel = `${String(draft.durationDays || 10).padStart(2, '0')} Days`;

        const buildDepStatusOptions = (cur) => {
          const norm = String(cur || 'AVAILABLE').toUpperCase();
          const opts = [
            { value: 'AVAILABLE', label: 'AVAILABLE' },
            { value: 'GUARANTEED', label: 'GUARANTEED' },
            { value: 'LIMITED', label: 'LIMITED SPOTS' },
            { value: 'SOLD_OUT', label: 'SOLD OUT' }
          ];
          const matchedVal = norm.includes('GUARANTEED') ? 'GUARANTEED'
            : norm.includes('LIMITED') ? 'LIMITED'
            : norm.includes('SOLD') ? 'SOLD_OUT'
            : 'AVAILABLE';
          return opts.map((o) => `<option value="${o.value}" ${matchedVal === o.value ? 'selected' : ''}>${o.label}</option>`).join('');
        };

        const depCounts = deps.reduce((acc, d) => {
          const tone = getDepStatusTone(d.status);
          acc[tone] = (acc[tone] || 0) + 1;
          return acc;
        }, { guaranteed: 0, available: 0, limited: 0, soldout: 0 });

        const totalPackingItems = cats.reduce((sum, c) => sum + ((c.items && c.items.length) || 0), 0);
        const allCatsExpanded = cats.length > 0 && cats.every((_c, i) => expandedPackingCats.has(i));

        const buildCatPreview = (cat) => {
          const labels = (cat.items || []).map((it) => String(it.label || '').trim()).filter(Boolean);
          if (!labels.length) return 'No gear items added yet';
          const shown = labels.slice(0, 3).join(' · ');
          return labels.length > 3 ? `${shown} +${labels.length - 3} more` : shown;
        };

        body.innerHTML = `
          <!-- Tab Summary Strip -->
          <div class="pe-dp-summary">
            <div class="pe-dp-stat">
              <span class="pe-dp-stat-kicker">Scheduled Departures</span>
              <div class="pe-dp-stat-val-row">
                <span class="pe-dp-stat-val">${deps.length} ${deps.length === 1 ? 'Date' : 'Dates'}</span>
                <div class="pe-dp-stat-pills" data-dp-dep-pills>
                  ${depCounts.guaranteed ? `<span class="pe-dp-mini-pill is-green">${depCounts.guaranteed} Guaranteed</span>` : ''}
                  ${depCounts.available ? `<span class="pe-dp-mini-pill is-blue">${depCounts.available} Available</span>` : ''}
                  ${depCounts.limited ? `<span class="pe-dp-mini-pill is-gold">${depCounts.limited} Limited</span>` : ''}
                  ${!deps.length ? '<span class="pe-dp-mini-pill">Default seasonal</span>' : ''}
                </div>
              </div>
            </div>
            <div class="pe-dp-stat">
              <span class="pe-dp-stat-kicker">Packing Checklist</span>
              <div class="pe-dp-stat-val-row">
                <span class="pe-dp-stat-val">${cats.length} ${cats.length === 1 ? 'Category' : 'Categories'}</span>
                <div class="pe-dp-stat-pills">
                  <span class="pe-dp-mini-pill is-green">${totalPackingItems} Gear ${totalPackingItems === 1 ? 'Item' : 'Items'}</span>
                </div>
              </div>
            </div>
            <div class="pe-dp-stat">
              <span class="pe-dp-stat-kicker">Pricing Overrides</span>
              <div class="pe-dp-stat-val-row">
                <span class="pe-dp-stat-val">${draft.priceOnRequest ? 'On Request' : `$${Number(draft.startingPriceUsd || 0).toLocaleString()}`}</span>
                <div class="pe-dp-stat-pills">
                  ${draft.priceOnRequest ? '<span class="pe-dp-mini-pill is-gold">Custom Quote</span>' : ''}
                  ${draft.discountPriceUsd ? `<span class="pe-dp-mini-pill is-green">Disc $${Number(draft.discountPriceUsd).toLocaleString()}</span>` : ''}
                  ${draft.luxuryPriceUsd ? `<span class="pe-dp-mini-pill is-blue">Lux $${Number(draft.luxuryPriceUsd).toLocaleString()}</span>` : ''}
                  ${!draft.priceOnRequest && !draft.discountPriceUsd && !draft.luxuryPriceUsd ? '<span class="pe-dp-mini-pill">Standard rate</span>' : ''}
                </div>
              </div>
            </div>
          </div>

          <!-- Departures — Mirrored from /trek/everest-base-camp-trek/ Booking Dates & Availability -->
          <div class="pe-card pe-dates-shell">
            <div class="pe-dates-section-header">
              <div class="pe-card-title-row">
                <h4 class="pe-card-title pe-dates-heading-preview" data-dates-heading-preview>${esc(draft.tagsJson.sectionHeadings.datesTitle || 'Booking Dates & Availability')}</h4>
                <span class="pe-count-badge">${deps.length} ${deps.length === 1 ? 'Departure' : 'Departures'}</span>
              </div>
              <div class="pe-dates-mode-toggle" role="tablist" aria-label="Booking dates mode">
                <button type="button" class="pe-dates-mode-btn ${activeDepMode === 'group' ? 'active' : ''}" data-dep-mode="group" role="tab" aria-selected="${activeDepMode === 'group' ? 'true' : 'false'}">Group Joining</button>
                <button type="button" class="pe-dates-mode-btn ${activeDepMode === 'private' ? 'active' : ''}" data-dep-mode="private" role="tab" aria-selected="${activeDepMode === 'private' ? 'true' : 'false'}">Private Date</button>
              </div>
            </div>

            <div class="pe-dp-meta-box pe-dates-meta-strip">
              <div class="field">
                <label for="pe-sec-dates-t">Section Heading (&lt;h2&gt; on page)</label>
                <input id="pe-sec-dates-t" type="text" value="${esc(draft.tagsJson.sectionHeadings.datesTitle || '')}" placeholder="Booking Dates & Availability">
              </div>
            </div>

            ${activeDepMode === 'group' ? `
              <div class="pe-dates-card-container">
                <div class="pe-dates-group-topbar">
                  <div class="pe-dates-topbar-left">
                    <span class="pe-dates-year-badge" data-dates-year-badge>${esc(yearBadgeLabel)}</span>
                    <div class="pe-dates-month-tabs" role="tablist" aria-label="Filter departures by month">
                      <button type="button" class="pe-dates-month-tab ${activeDepMonth === 'ALL' ? 'active' : ''}" data-dep-month="ALL">
                        ALL <span class="pe-dates-month-cnt">${deps.length}</span>
                      </button>
                      ${depMonthsOrdered.map((m) => `
                        <button type="button" class="pe-dates-month-tab ${activeDepMonth === m ? 'active' : ''}" data-dep-month="${esc(m)}">
                          ${esc(m)} <span class="pe-dates-month-cnt">${depMonthCounts[m]}</span>
                        </button>
                      `).join('')}
                    </div>
                  </div>
                  <div class="pe-dates-topbar-actions">
                    ${deps.length > 1 ? '<button type="button" id="pe-sort-deps" class="btn btn-outline btn-xs" title="Sort departures chronologically">Sort Dates</button>' : ''}
                    ${deps.length ? '<button type="button" id="pe-sync-dep-prices" class="btn btn-outline btn-xs" title="Apply base package price to all departures">Sync Prices</button>' : ''}
                    <button type="button" id="pe-fill-deps" class="btn btn-outline btn-xs">Fill 12 Standard</button>
                    <button type="button" id="pe-add-dep" class="btn btn-teal btn-xs">+ Add${activeDepMonth !== 'ALL' ? ` ${esc(activeDepMonth)}` : ' Departure'}</button>
                  </div>
                </div>

                ${visibleDeps.length ? `
                  <div class="pe-dates-departure-list">
                    ${visibleDeps.map(({ d, idx }) => {
                      const tone = getDepStatusTone(d.status);
                      const monthPreview = normDepMonth(d.month) || 'MON';
                      const dayPreview = String(d.day || '01').trim().slice(0, 2).padStart(2, '0');
                      return `
                        <div class="pe-dep-card-row" data-dep-row="${idx}">
                          <div class="pe-dep-badge-col">
                            <div class="pe-dep-date-badge is-${tone}" data-dep-cal="${idx}">
                              <div class="pe-dep-day-num" data-dep-cal-d="${idx}">${esc(dayPreview)}</div>
                              <div class="pe-dep-month-txt" data-dep-cal-m="${idx}">${esc(monthPreview)}</div>
                            </div>
                            <div class="pe-dep-mini-date-inputs">
                              <input type="text" class="pe-dep-d" data-idx="${idx}" value="${esc(d.day || '')}" placeholder="DD" maxlength="2" title="Day number" aria-label="Departure day">
                              <input type="text" class="pe-dep-m" data-idx="${idx}" value="${esc(d.month || '')}" placeholder="MON" maxlength="3" title="3-letter month (e.g. NOV)" aria-label="Departure month">
                              <label class="pe-dep-picker-btn" title="Pick date from calendar (auto-fills day, month &amp; title)">
                                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
                                <input type="date" class="pe-dep-datepicker" data-idx="${idx}" aria-label="Pick departure start date">
                              </label>
                            </div>
                          </div>

                          <div class="pe-dep-info-col">
                            <input type="text" class="pe-dep-t pe-dep-title-input" data-idx="${idx}" value="${esc(d.title || '')}" placeholder="29 November 2026 • ${esc(defaultDurLabel)}" aria-label="Departure date label">
                            <div class="pe-dep-sub-row">
                              <select class="pe-dep-s pe-dep-status-pill is-${tone}" data-idx="${idx}" aria-label="Departure status">
                                ${buildDepStatusOptions(d.status)}
                              </select>
                              <input type="text" class="pe-dep-dur pe-dep-dur-input" data-idx="${idx}" value="${esc(d.duration || '')}" placeholder="${esc(defaultDurLabel)}" title="Duration (used for table layouts)" aria-label="Departure duration">
                            </div>
                          </div>

                          <div class="pe-dep-action-col">
                            <div class="pe-dep-price-wrap">
                              <input type="text" class="pe-dep-p pe-dep-price-input" data-idx="${idx}" value="${esc(d.price || '')}" placeholder="${esc(defaultPriceLabel)}" aria-label="Departure price">
                            </div>
                            <div class="pe-dep-row-actions">
                              <button type="button" class="btn btn-outline btn-xs pe-dep-dup" data-idx="${idx}" title="Duplicate departure">&#10697;</button>
                              <button type="button" class="btn btn-outline btn-xs pe-dep-up" data-idx="${idx}" ${idx === 0 ? 'disabled' : ''} title="Move up">&uarr;</button>
                              <button type="button" class="btn btn-outline btn-xs pe-dep-down" data-idx="${idx}" ${idx === deps.length - 1 ? 'disabled' : ''} title="Move down">&darr;</button>
                              <button type="button" class="btn btn-danger btn-xs pe-dep-del" data-idx="${idx}" title="Remove departure">&times;</button>
                            </div>
                          </div>
                        </div>
                      `;
                    }).join('')}
                  </div>
                ` : `
                  <div class="pe-empty-strip">
                    ${deps.length
                      ? `No departures in <strong>${esc(activeDepMonth)}</strong>. Switch to ALL or click &ldquo;+ Add ${esc(activeDepMonth)}&rdquo;.`
                      : 'No scheduled group departures yet — default seasonal dates will render on publish. Click &ldquo;Fill 12 Standard&rdquo; or &ldquo;+ Add Departure&rdquo;.'}
                  </div>
                `}
              </div>
            ` : `
              <div class="pe-dates-card-container pe-private-preview-card">
                <div class="pe-private-preview-head">
                  <div>
                    <h3 class="pe-private-preview-title">Choose Your Private Departure</h3>
                    <p class="pe-private-preview-desc">
                      Select your preferred start date for this <strong>${esc(defaultDurLabel)} ${esc(draft.title || 'Trek Package')}</strong> itinerary.
                    </p>
                  </div>
                  <span class="pe-dp-mini-pill is-green">Auto-Synced Dual Calendar</span>
                </div>
                <div class="pe-private-meta-grid">
                  <div class="pe-private-meta-item">
                    <span class="pe-private-meta-k">Calendar Duration</span>
                    <strong class="pe-private-meta-v">${esc(defaultDurLabel)}</strong>
                    <span class="pe-private-meta-s">Highlights ${Number(draft.durationDays || 10)}-day range on date click</span>
                  </div>
                  <div class="pe-private-meta-item">
                    <span class="pe-private-meta-k">Base Rate Displayed</span>
                    <strong class="pe-private-meta-v">${esc(defaultPriceLabel)}</strong>
                    <span class="pe-private-meta-s">Synced from Basic tab pricing</span>
                  </div>
                  <div class="pe-private-meta-item">
                    <span class="pe-private-meta-k">Inquiry Prefill Title</span>
                    <strong class="pe-private-meta-v">${esc(draft.title || 'Package')} Private</strong>
                    <span class="pe-private-meta-s">Opens booking modal with selected dates</span>
                  </div>
                </div>
                <div class="pe-private-preview-foot">
                  <span class="pe-private-foot-note">The Private Date dual-month calendar is rendered automatically on the live page using the package duration &amp; title.</span>
                  <button type="button" id="pe-jump-basic-dur" class="btn btn-outline btn-xs">Edit Duration / Price in Basic &rarr;</button>
                </div>
              </div>
            `}
          </div>

          <!-- Packing List -->
          <div class="pe-card">
            <div class="pe-card-head">
              <div class="pe-card-title-row">
                <h4 class="pe-card-title">Comprehensive Packing List Categories</h4>
                <span class="pe-count-badge">${cats.length} Categories &middot; ${totalPackingItems} Items</span>
              </div>
              <div class="actions-row">
                ${cats.length ? `<button type="button" id="pe-pack-toggle-all" class="btn btn-outline btn-xs">${allCatsExpanded ? 'Collapse All' : 'Expand All'}</button>` : ''}
                <button type="button" id="pe-fill-pack" class="btn btn-outline btn-xs">Fill 6 Standard Categories</button>
                <button type="button" id="pe-add-packcat" class="btn btn-teal btn-xs">+ Add Category</button>
              </div>
            </div>

            <div class="pe-dp-meta-box">
              <div class="pe-form-rows" style="gap:10px;">
                <div class="field">
                  <label for="pe-sec-pack-t">Packing List Section Heading (&lt;h2&gt; on page)</label>
                  <input id="pe-sec-pack-t" type="text" value="${esc(draft.tagsJson.sectionHeadings.packingTitle || '')}" placeholder="e.g. Comprehensive Packing List">
                </div>
                <div class="field">
                  <label for="pe-pack-intro">Packing Section Intro</label>
                  <textarea id="pe-pack-intro" rows="2" placeholder="Brief gear guidance shown above the packing checklist...">${esc(draft.packingListJson.intro || '')}</textarea>
                </div>
              </div>
            </div>

            ${cats.length ? `
              <div class="pe-pack-jump-bar" aria-label="Jump to packing category">
                ${cats.map((cat, cIdx) => `
                  <button type="button" class="pe-pack-jump-pill ${expandedPackingCats.has(cIdx) ? 'is-open' : ''}" data-jump-pack="${cIdx}">
                    <span data-pack-pill-lbl="${cIdx}">${esc(cat.title || `Category ${cIdx + 1}`)}</span>
                    <span class="pe-pack-jump-cnt">${(cat.items || []).length}</span>
                  </button>
                `).join('')}
              </div>
              <div class="pe-pack-list">
                ${cats.map((cat, cIdx) => {
                  const isOpen = expandedPackingCats.has(cIdx);
                  const items = cat.items || [];
                  return `
                    <div class="pe-pack-card ${isOpen ? 'is-open' : ''}" id="pe-pack-card-${cIdx}">
                      <div class="pe-pack-head" data-toggle-pack="${cIdx}" role="button" tabindex="0" aria-expanded="${isOpen ? 'true' : 'false'}">
                        <div class="pe-pack-head-left">
                          <span class="pe-pack-num">${String(cIdx + 1).padStart(2, '0')}</span>
                          <div class="pe-pack-head-info">
                            <div class="pe-pack-title-row">
                              <span class="pe-pack-title-txt" data-pack-title-txt="${cIdx}">${esc(cat.title || `Category ${cIdx + 1}`)}</span>
                              <span class="pe-dp-mini-pill ${items.length ? 'is-green' : ''}">${items.length} ${items.length === 1 ? 'item' : 'items'}</span>
                            </div>
                            <div class="pe-pack-preview-txt" data-pack-preview-txt="${cIdx}">${esc(buildCatPreview(cat))}</div>
                          </div>
                        </div>
                        <div class="pe-pack-head-actions">
                          <button type="button" class="btn btn-outline btn-xs pe-pk-up" data-cidx="${cIdx}" ${cIdx === 0 ? 'disabled' : ''} title="Move category up">&uarr;</button>
                          <button type="button" class="btn btn-outline btn-xs pe-pk-down" data-cidx="${cIdx}" ${cIdx === cats.length - 1 ? 'disabled' : ''} title="Move category down">&darr;</button>
                          <button type="button" class="btn btn-danger btn-xs pe-pk-delcat" data-cidx="${cIdx}" title="Remove category">&times;</button>
                          <span class="pe-pack-chevron" aria-hidden="true">&#9662;</span>
                        </div>
                      </div>

                      <div class="pe-pack-body" ${isOpen ? '' : 'hidden'}>
                        <div class="pe-pack-cat-bar">
                          <div class="field">
                            <label>Category Title</label>
                            <input type="text" class="pe-pk-ctitle" data-cidx="${cIdx}" value="${esc(cat.title || '')}" placeholder="Category Title (e.g. Hiking Gear)">
                          </div>
                          <button type="button" class="btn btn-outline btn-xs pe-pk-additem" data-cidx="${cIdx}">+ Add Gear Item</button>
                        </div>

                        ${items.length ? `
                          <div>
                            <div class="pe-pack-items-head" aria-hidden="true">
                              <span>#</span>
                              <span>Gear Item</span>
                              <span>Quantity</span>
                              <span>Notes / Specification</span>
                              <span></span>
                            </div>
                            <div class="pe-pack-items-stack">
                              ${items.map((it, iIdx) => `
                                <div class="pe-pack-item-row">
                                  <span class="pe-pack-item-idx">${iIdx + 1}</span>
                                  <input type="text" class="pe-pk-ilbl" data-cidx="${cIdx}" data-iidx="${iIdx}" value="${esc(it.label || '')}" placeholder="e.g. Waterproof trekking boots" aria-label="Gear item name">
                                  <input type="text" class="pe-pk-iqty" data-cidx="${cIdx}" data-iidx="${iIdx}" value="${esc(it.qty || '')}" placeholder="e.g. 1 pair" aria-label="Quantity">
                                  <input type="text" class="pe-pk-idesc" data-cidx="${cIdx}" data-iidx="${iIdx}" value="${esc(it.desc || '')}" placeholder="Broken-in with ankle support" aria-label="Notes">
                                  <button type="button" class="btn btn-danger btn-xs pe-pk-delitem" data-cidx="${cIdx}" data-iidx="${iIdx}" title="Remove gear item">&times;</button>
                                </div>
                              `).join('')}
                            </div>
                          </div>
                        ` : '<div class="pe-empty-strip">No gear items in this category yet. Click "+ Add Gear Item" above.</div>'}
                      </div>
                    </div>
                  `;
                }).join('')}
              </div>
            ` : '<div class="pe-empty-strip">No custom packing list saved — default checklist renders automatically. Click "Fill 6 Standard Categories" or "+ Add Category".</div>'}

            <details class="pe-optional-details pe-pack-extra-details" ${hasPackingExtras ? 'open' : ''}>
              <summary>Optional Packing Callout Banner &amp; Concluding Note</summary>
              <div class="pe-form-rows" style="margin-top:12px; gap:10px;">
                <div class="form-grid-2">
                  <div class="field">
                    <label for="pe-pack-btitle">Callout Banner Title</label>
                    <input id="pe-pack-btitle" type="text" value="${esc(draft.packingListJson.bannerTitle || '')}" placeholder="e.g. Complimentary Gear Provided by Us">
                  </div>
                  <div class="field">
                    <label for="pe-pack-bdesc">Callout Banner Description</label>
                    <input id="pe-pack-bdesc" type="text" value="${esc(draft.packingListJson.bannerDesc || '')}" placeholder="e.g. Down jacket, sleeping bag & 80L duffel bag available on loan.">
                  </div>
                </div>
                <div class="field">
                  <label for="pe-pack-cnote">Concluding Note</label>
                  <textarea id="pe-pack-cnote" rows="2" placeholder="Optional closing tip about Kathmandu gear rentals or porter weight limits...">${esc(draft.packingListJson.concludingNote || '')}</textarea>
                </div>
              </div>
            </details>
          </div>

          <!-- Optional Pricing & Custom Quote Overrides -->
          <details class="pe-optional-details pe-pricing-details" ${hasOptionalPricing ? 'open' : ''}>
            <summary>
              <div class="pe-pricing-summary-inner">
                <span class="pe-pricing-summary-title">Optional Discounts &amp; Custom Quote Overrides</span>
                <div class="pe-dp-stat-pills">
                  ${draft.discountPriceUsd ? `<span class="pe-dp-mini-pill is-green">Discount $${Number(draft.discountPriceUsd).toLocaleString()}</span>` : ''}
                  ${draft.luxuryPriceUsd ? `<span class="pe-dp-mini-pill is-blue">Luxury $${Number(draft.luxuryPriceUsd).toLocaleString()}</span>` : ''}
                  ${draft.priceOnRequest ? '<span class="pe-dp-mini-pill is-gold">Price on Request</span>' : ''}
                  ${!draft.discountPriceUsd && !draft.luxuryPriceUsd && !draft.priceOnRequest ? '<span class="pe-dp-mini-pill">Standard rate</span>' : ''}
                </div>
              </div>
            </summary>
            <div class="pe-pricing-body">
              <div class="pe-dp-meta-box" style="margin-bottom:0;">
                <div class="form-grid-3">
                  <div class="field">
                    <label for="pe-disc-price">Discount Price (USD)</label>
                    <input id="pe-disc-price" type="number" min="0" value="${esc(draft.discountPriceUsd)}" placeholder="e.g. 1295">
                  </div>
                  <div class="field">
                    <label for="pe-lux-price">Luxury Upgrade Price (USD)</label>
                    <input id="pe-lux-price" type="number" min="0" value="${esc(draft.luxuryPriceUsd)}" placeholder="e.g. 2450">
                  </div>
                  <div class="field">
                    <label>Custom Quote Mode</label>
                    <label class="pe-por-toggle-card ${draft.priceOnRequest ? 'is-active' : ''}" id="pe-por-card">
                      <input id="pe-por" type="checkbox" ${draft.priceOnRequest ? 'checked' : ''}>
                      <span class="pe-por-toggle-copy">
                        <strong>Price on Request</strong>
                        <span>Hide fixed USD rate</span>
                      </span>
                    </label>
                  </div>
                </div>
              </div>
            </div>
          </details>
        `;

        // Section headings & pricing controls
        body.querySelector('#pe-sec-dates-t').addEventListener('input', (e) => {
          draft.tagsJson.sectionHeadings.datesTitle = e.target.value;
          const prev = body.querySelector('[data-dates-heading-preview]');
          if (prev) prev.textContent = e.target.value.trim() || 'Booking Dates & Availability';
        });
        body.querySelector('#pe-sec-pack-t').addEventListener('input', (e) => { draft.tagsJson.sectionHeadings.packingTitle = e.target.value; });
        body.querySelector('#pe-disc-price').addEventListener('input', (e) => { draft.discountPriceUsd = e.target.value.trim() ? parseFloat(e.target.value) : ''; });
        body.querySelector('#pe-lux-price').addEventListener('input', (e) => { draft.luxuryPriceUsd = e.target.value.trim() ? parseFloat(e.target.value) : ''; });
        body.querySelector('#pe-por').addEventListener('change', (e) => {
          draft.priceOnRequest = e.target.checked;
          const porCard = body.querySelector('#pe-por-card');
          if (porCard) porCard.classList.toggle('is-active', e.target.checked);
        });

        // Departures
        const syncDepSummaryPills = () => {
          const wrap = body.querySelector('[data-dp-dep-pills]');
          if (!wrap) return;
          const counts = draft.departureDatesJson.reduce((acc, d) => {
            const t = getDepStatusTone(d.status);
            acc[t] = (acc[t] || 0) + 1;
            return acc;
          }, { guaranteed: 0, available: 0, limited: 0, soldout: 0 });
          const parts = [];
          if (counts.guaranteed) parts.push(`<span class="pe-dp-mini-pill is-green">${counts.guaranteed} Guaranteed</span>`);
          if (counts.available) parts.push(`<span class="pe-dp-mini-pill is-blue">${counts.available} Available</span>`);
          if (counts.limited) parts.push(`<span class="pe-dp-mini-pill is-gold">${counts.limited} Limited</span>`);
          if (!draft.departureDatesJson.length) parts.push('<span class="pe-dp-mini-pill">Default seasonal</span>');
          wrap.innerHTML = parts.join('');
        };

        const syncYearBadge = () => {
          const yb = body.querySelector('[data-dates-year-badge]');
          if (yb) yb.textContent = deriveYearBadge();
        };

        // Group Joining / Private Date mode toggle
        body.querySelectorAll('[data-dep-mode]').forEach((btn) => btn.addEventListener('click', () => {
          activeDepMode = btn.dataset.depMode || 'group';
          renderTabPricing(body);
        }));

        // Month filter tabs
        body.querySelectorAll('[data-dep-month]').forEach((tab) => tab.addEventListener('click', () => {
          activeDepMonth = tab.dataset.depMonth || 'ALL';
          renderTabPricing(body);
        }));

        const jumpBasicBtn = body.querySelector('#pe-jump-basic-dur');
        if (jumpBasicBtn) {
          jumpBasicBtn.addEventListener('click', () => {
            activeTab = 'basic';
            renderShell();
          });
        }

        const sortDepsBtn = body.querySelector('#pe-sort-deps');
        if (sortDepsBtn) {
          sortDepsBtn.addEventListener('click', () => {
            draft.departureDatesJson.sort((a, b) => {
              const yrA = Number((String(a.title || '').match(/\b(20\d{2})\b/) || [])[1] || 2026);
              const yrB = Number((String(b.title || '').match(/\b(20\d{2})\b/) || [])[1] || 2026);
              if (yrA !== yrB) return yrA - yrB;
              const mA = MONTH_ORDER.indexOf(normDepMonth(a.month));
              const mB = MONTH_ORDER.indexOf(normDepMonth(b.month));
              if (mA !== mB) return (mA === -1 ? 99 : mA) - (mB === -1 ? 99 : mB);
              return Number(a.day || 0) - Number(b.day || 0);
            });
            renderTabPricing(body);
            toast('Departures sorted chronologically.');
          });
        }

        const syncPricesBtn = body.querySelector('#pe-sync-dep-prices');
        if (syncPricesBtn) {
          syncPricesBtn.addEventListener('click', () => {
            draft.departureDatesJson.forEach((d) => { d.price = defaultPriceLabel; });
            renderTabPricing(body);
            toast(`Updated all ${draft.departureDatesJson.length} departure prices to ${defaultPriceLabel}.`);
          });
        }

        const fillDepsBtn = body.querySelector('#pe-fill-deps');
        if (fillDepsBtn) {
          fillDepsBtn.addEventListener('click', () => {
            draft.departureDatesJson = buildStandardDepartures(draft.startingPriceUsd, draft.durationDays);
            activeDepMonth = 'ALL';
            renderShell();
          });
        }

        const addDepBtn = body.querySelector('#pe-add-dep');
        if (addDepBtn) {
          addDepBtn.addEventListener('click', () => {
            const targetM = (activeDepMonth !== 'ALL' && MONTH_ORDER.includes(activeDepMonth)) ? activeDepMonth : 'OCT';
            const mIdx = Math.max(0, MONTH_ORDER.indexOf(targetM));
            const fullM = FULL_MONTHS[mIdx] || 'October';
            const yr = new Date().getFullYear();
            draft.departureDatesJson.push({
              month: targetM,
              day: '10',
              title: `10 ${fullM} ${yr} • ${defaultDurLabel}`,
              duration: defaultDurLabel,
              price: defaultPriceLabel,
              status: 'AVAILABLE'
            });
            renderShell();
          });
        }

        body.querySelectorAll('.pe-dep-datepicker').forEach((picker) => picker.addEventListener('change', (e) => {
          const idx = Number(e.target.dataset.idx);
          const val = e.target.value;
          if (!val) return;
          const [yStr, mStr, dStr] = val.split('-');
          const mNum = Math.max(0, Math.min(11, Number(mStr) - 1));
          const shortM = MONTH_ORDER[mNum] || 'OCT';
          const fullM = FULL_MONTHS[mNum] || 'October';
          const padD = String(Number(dStr) || 1).padStart(2, '0');
          const durTxt = (draft.departureDatesJson[idx].duration || defaultDurLabel).trim();
          draft.departureDatesJson[idx].month = shortM;
          draft.departureDatesJson[idx].day = padD;
          draft.departureDatesJson[idx].title = `${padD} ${fullM} ${yStr} • ${durTxt}`;
          if (activeDepMonth !== 'ALL' && activeDepMonth !== shortM) {
            activeDepMonth = shortM;
          }
          renderTabPricing(body);
        }));

        body.querySelectorAll('.pe-dep-m').forEach((inp) => inp.addEventListener('input', (e) => {
          const idx = Number(e.target.dataset.idx);
          const cleanM = String(e.target.value || '').toUpperCase().slice(0, 3);
          draft.departureDatesJson[idx].month = cleanM;
          const mEl = body.querySelector(`[data-dep-cal-m="${idx}"]`);
          if (mEl) mEl.textContent = cleanM || 'MON';
        }));
        body.querySelectorAll('.pe-dep-m').forEach((inp) => inp.addEventListener('blur', () => {
          renderTabPricing(body);
        }));
        body.querySelectorAll('.pe-dep-d').forEach((inp) => inp.addEventListener('input', (e) => {
          const idx = Number(e.target.dataset.idx);
          draft.departureDatesJson[idx].day = e.target.value;
          const dEl = body.querySelector(`[data-dep-cal-d="${idx}"]`);
          if (dEl) dEl.textContent = String(e.target.value || '01').trim().slice(0, 2).padStart(2, '0');
        }));
        body.querySelectorAll('.pe-dep-t').forEach((inp) => inp.addEventListener('input', (e) => {
          draft.departureDatesJson[Number(e.target.dataset.idx)].title = e.target.value;
          syncYearBadge();
        }));
        body.querySelectorAll('.pe-dep-dur').forEach((inp) => inp.addEventListener('input', (e) => { draft.departureDatesJson[Number(e.target.dataset.idx)].duration = e.target.value; }));
        body.querySelectorAll('.pe-dep-p').forEach((inp) => inp.addEventListener('input', (e) => { draft.departureDatesJson[Number(e.target.dataset.idx)].price = e.target.value; }));
        body.querySelectorAll('.pe-dep-s').forEach((sel) => sel.addEventListener('change', (e) => {
          const idx = Number(e.target.dataset.idx);
          draft.departureDatesJson[idx].status = e.target.value;
          const tone = getDepStatusTone(e.target.value);
          sel.className = `pe-dep-s pe-dep-status-pill is-${tone}`;
          const cal = body.querySelector(`[data-dep-cal="${idx}"]`);
          if (cal) cal.className = `pe-dep-date-badge is-${tone}`;
          syncDepSummaryPills();
        }));
        body.querySelectorAll('.pe-dep-dup').forEach((btn) => btn.addEventListener('click', () => {
          const i = Number(btn.dataset.idx);
          const clone = JSON.parse(JSON.stringify(draft.departureDatesJson[i]));
          draft.departureDatesJson.splice(i + 1, 0, clone);
          renderShell();
        }));
        body.querySelectorAll('.pe-dep-up').forEach((btn) => btn.addEventListener('click', () => {
          const i = Number(btn.dataset.idx);
          if (i <= 0) return;
          const tmp = draft.departureDatesJson[i - 1];
          draft.departureDatesJson[i - 1] = draft.departureDatesJson[i];
          draft.departureDatesJson[i] = tmp;
          renderTabPricing(body);
        }));
        body.querySelectorAll('.pe-dep-down').forEach((btn) => btn.addEventListener('click', () => {
          const i = Number(btn.dataset.idx);
          if (i >= draft.departureDatesJson.length - 1) return;
          const tmp = draft.departureDatesJson[i + 1];
          draft.departureDatesJson[i + 1] = draft.departureDatesJson[i];
          draft.departureDatesJson[i] = tmp;
          renderTabPricing(body);
        }));
        body.querySelectorAll('.pe-dep-del').forEach((btn) => btn.addEventListener('click', () => { draft.departureDatesJson.splice(Number(btn.dataset.idx), 1); renderShell(); }));

        // Packing list
        body.querySelector('#pe-pack-intro').addEventListener('input', (e) => { draft.packingListJson.intro = e.target.value; });
        body.querySelector('#pe-pack-btitle').addEventListener('input', (e) => { draft.packingListJson.bannerTitle = e.target.value; });
        body.querySelector('#pe-pack-bdesc').addEventListener('input', (e) => { draft.packingListJson.bannerDesc = e.target.value; });
        body.querySelector('#pe-pack-cnote').addEventListener('input', (e) => { draft.packingListJson.concludingNote = e.target.value; });

        const toggleAllPackBtn = body.querySelector('#pe-pack-toggle-all');
        if (toggleAllPackBtn) {
          toggleAllPackBtn.addEventListener('click', () => {
            if (allCatsExpanded) expandedPackingCats = new Set();
            else expandedPackingCats = new Set(cats.map((_c, i) => i));
            renderTabPricing(body);
          });
        }

        body.querySelectorAll('[data-jump-pack]').forEach((pill) => {
          pill.addEventListener('click', () => {
            const cIdx = Number(pill.dataset.jumpPack);
            expandedPackingCats.add(cIdx);
            renderTabPricing(body);
            const targetCard = body.querySelector(`#pe-pack-card-${cIdx}`);
            if (targetCard && targetCard.scrollIntoView) {
              targetCard.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
            }
          });
        });

        body.querySelectorAll('[data-toggle-pack]').forEach((head) => {
          const toggle = (ev) => {
            if (ev.target && ev.target.closest('button')) return;
            const cIdx = Number(head.dataset.togglePack);
            if (expandedPackingCats.has(cIdx)) expandedPackingCats.delete(cIdx);
            else expandedPackingCats.add(cIdx);
            renderTabPricing(body);
          };
          head.addEventListener('click', toggle);
          head.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              toggle(e);
            }
          });
        });

        body.querySelector('#pe-fill-pack').addEventListener('click', () => {
          draft.packingListJson.categories = buildStandardPackingCategories();
          expandedPackingCats = new Set([0]);
          renderTabPricing(body);
        });
        body.querySelector('#pe-add-packcat').addEventListener('click', () => {
          draft.packingListJson.categories.push({ title: 'New Category', items: [] });
          expandedPackingCats.add(draft.packingListJson.categories.length - 1);
          renderTabPricing(body);
        });
        body.querySelectorAll('.pe-pk-ctitle').forEach((inp) => inp.addEventListener('input', (e) => {
          const cIdx = Number(e.target.dataset.cidx);
          draft.packingListJson.categories[cIdx].title = e.target.value;
          const displayTitle = e.target.value || `Category ${cIdx + 1}`;
          const ttlEl = body.querySelector(`[data-pack-title-txt="${cIdx}"]`);
          const pillEl = body.querySelector(`[data-pack-pill-lbl="${cIdx}"]`);
          if (ttlEl) ttlEl.textContent = displayTitle;
          if (pillEl) pillEl.textContent = displayTitle;
        }));
        body.querySelectorAll('.pe-pk-up').forEach((btn) => btn.addEventListener('click', (e) => {
          e.stopPropagation();
          const i = Number(btn.dataset.cidx);
          if (i <= 0) return;
          const tmp = draft.packingListJson.categories[i - 1];
          draft.packingListJson.categories[i - 1] = draft.packingListJson.categories[i];
          draft.packingListJson.categories[i] = tmp;
          expandedPackingCats = new Set([i - 1]);
          renderTabPricing(body);
        }));
        body.querySelectorAll('.pe-pk-down').forEach((btn) => btn.addEventListener('click', (e) => {
          e.stopPropagation();
          const i = Number(btn.dataset.cidx);
          if (i >= draft.packingListJson.categories.length - 1) return;
          const tmp = draft.packingListJson.categories[i + 1];
          draft.packingListJson.categories[i + 1] = draft.packingListJson.categories[i];
          draft.packingListJson.categories[i] = tmp;
          expandedPackingCats = new Set([i + 1]);
          renderTabPricing(body);
        }));
        body.querySelectorAll('.pe-pk-delcat').forEach((btn) => btn.addEventListener('click', (e) => {
          e.stopPropagation();
          const cIdx = Number(btn.dataset.cidx);
          draft.packingListJson.categories.splice(cIdx, 1);
          expandedPackingCats.delete(cIdx);
          renderTabPricing(body);
        }));
        body.querySelectorAll('.pe-pk-additem').forEach((btn) => btn.addEventListener('click', () => {
          const cIdx = Number(btn.dataset.cidx);
          draft.packingListJson.categories[cIdx].items.push({ label: '', qty: '', desc: '' });
          expandedPackingCats.add(cIdx);
          renderTabPricing(body);
        }));
        body.querySelectorAll('.pe-pk-delitem').forEach((btn) => btn.addEventListener('click', () => {
          draft.packingListJson.categories[Number(btn.dataset.cidx)].items.splice(Number(btn.dataset.iidx), 1);
          renderTabPricing(body);
        }));
        body.querySelectorAll('.pe-pk-ilbl').forEach((inp) => inp.addEventListener('input', (e) => {
          const cIdx = Number(e.target.dataset.cidx);
          const iIdx = Number(e.target.dataset.iidx);
          draft.packingListJson.categories[cIdx].items[iIdx].label = e.target.value;
          const prevEl = body.querySelector(`[data-pack-preview-txt="${cIdx}"]`);
          if (prevEl) prevEl.textContent = buildCatPreview(draft.packingListJson.categories[cIdx]);
        }));
        body.querySelectorAll('.pe-pk-iqty').forEach((inp) => inp.addEventListener('input', (e) => { draft.packingListJson.categories[Number(e.target.dataset.cidx)].items[Number(e.target.dataset.iidx)].qty = e.target.value; }));
        body.querySelectorAll('.pe-pk-idesc').forEach((inp) => inp.addEventListener('input', (e) => { draft.packingListJson.categories[Number(e.target.dataset.cidx)].items[Number(e.target.dataset.iidx)].desc = e.target.value; }));
      }

      // -----------------------------------------------------------------------
      // TAB 7: Read Before You Book, Altitude Profile & Weather
      // -----------------------------------------------------------------------
      function renderTabAltWeather(body) {
        const topics = draft.readBeforeBookJson.items;
        const stops = draft.altitudeProfileJson.overnightTable;
        const wp = draft.weatherProfileJson;
        if (!Array.isArray(wp.baseDailyData)) wp.baseDailyData = [];
        if (!Array.isArray(wp.monthData)) wp.monthData = [];

        const DEFAULT_WEATHER_MONTHS = [
          { name: 'January', min: -15, max: 9 },
          { name: 'February', min: -20, max: 11 },
          { name: 'March', min: -2, max: 15 },
          { name: 'April', min: 1, max: 18 },
          { name: 'May', min: 4, max: 19 },
          { name: 'June', min: 9, max: 20 },
          { name: 'July', min: 10, max: 19 },
          { name: 'August', min: 10, max: 19 },
          { name: 'September', min: 9, max: 18 },
          { name: 'October', min: 2, max: 16 },
          { name: 'November', min: -5, max: 12 },
          { name: 'December', min: -10, max: 10 }
        ];
        const WEATHER_MONTH_OFFSETS = {
          January: 0, February: 2, March: 7, April: 10, May: 12, June: 15,
          July: 16, August: 16, September: 14, October: 9, November: 4, December: 1
        };
        const toF = (c) => Math.floor((Number(c || 0) * 9) / 5 + 32);
        const computeAutoDailyWeather = () => {
          const srcDays = (draft.itineraryDays || []).length
            ? draft.itineraryDays.map((d, idx) => ({
                dayNumber: d.dayNumber || idx + 1,
                altitudeM: Number(d.altitudeM || 0) || 1400
              }))
            : Array.from({ length: Math.min(Number(draft.durationDays || 7), 15) }, (_, idx) => ({
                dayNumber: idx + 1,
                altitudeM: 1400
              }));
          return srcDays.map((d) => {
            const alt = d.altitudeM || 1400;
            const cooling = Math.round(Math.max(0, alt - 1400) / 1000 * 6);
            const min = Math.max(-24, 5 - cooling);
            const max = Math.max(-6, 19 - cooling);
            return {
              label: `Day ${d.dayNumber} (${alt} m)`,
              min,
              max
            };
          });
        };
        const weatherDailyRows = wp.baseDailyData;
        const hasCustomMonths = wp.monthData.length === 12;
        const activeMonths = hasCustomMonths ? wp.monthData : DEFAULT_WEATHER_MONTHS;
        const isWeatherDaily = weatherPreviewTab === 'daily';
        const weatherHeadingPreview = wp.sectionTitle || `Weather on ${draft.title || 'This Trek'}`;
        const weatherTitlePreview = wp.weatherTitle || `${draft.title || 'This Trek'} Seasonal Averages`;

        const stripHtml = (html) => String(html || '')
          .replace(/<[^>]+>/g, ' ')
          .replace(/&nbsp;/gi, ' ')
          .replace(/\s+/g, ' ')
          .trim();

        const getTopicIconSvg = (topic) => {
          const hay = `${topic.id || ''} ${topic.title || ''}`.toLowerCase();
          if (/altitud|acclimat|mountain|elevation|peak|pass/.test(hay)) {
            return '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 3l4 8 5-5 5 15H2L8 3z"/></svg>';
          }
          if (/hotel|lodge|teahouse|accomm|stay|room/.test(hay)) {
            return '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 7v11"/><path d="M21 18v-5a3 3 0 0 0-3-3H3"/><path d="M3 14h18"/><circle cx="7.5" cy="10.5" r="1.5"/></svg>';
          }
          if (/meal|food|water|diet|drink/.test(hay)) {
            return '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"/><path d="M7 2v20"/><path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3zm0 0v7"/></svg>';
          }
          if (/guide|porter|crew|luggage|staff|team/.test(hay)) {
            return '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>';
          }
          if (/permit|doc|visa|passport|tims/.test(hay)) {
            return '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>';
          }
          if (/insur|evac|heli|safety|medical|health/.test(hay)) {
            return '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><polyline points="9 12 11 14 15 10"/></svg>';
          }
          if (/book|amend|cancel|deposit|payment|price|flex/.test(hay)) {
            return '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>';
          }
          if (/difficul|fit|train|grade|walk|pace/.test(hay)) {
            return '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>';
          }
          return '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>';
        };

        const readyCount = topics.filter((it) => stripHtml(it.contentHtml).length > 0).length;
        const allExpanded = topics.length > 0 && topics.every((_t, i) => expandedRbbTopics.has(i));
        const maxAltLabel = draft.maxAltitudeM ? `${Number(draft.maxAltitudeM).toLocaleString()} m peak` : 'Auto from itinerary';
        const seasonsLabel = draft.bestSeasonsJson.length ? draft.bestSeasonsJson.join(', ') : 'Not selected yet';

        body.innerHTML = `
          <!-- Top Summary Strip -->
          <div class="pe-rbb-summary">
            <div class="pe-rbb-stat">
              <div class="pe-rbb-stat-icon" aria-hidden="true">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>
              </div>
              <div class="pe-rbb-stat-body">
                <div class="pe-rbb-stat-label">Planning Topics</div>
                <div class="pe-rbb-stat-val" id="pe-rbb-stat-topics">${topics.length ? `${topics.length} ${topics.length === 1 ? 'Topic' : 'Topics'}` : '8 Auto-Defaults'}</div>
                <div class="pe-rbb-stat-sub" id="pe-rbb-stat-ready">${topics.length ? `${readyCount}/${topics.length} with details ready` : 'Customize or load standard set'}</div>
              </div>
            </div>
            <div class="pe-rbb-stat">
              <div class="pe-rbb-stat-icon is-blue" aria-hidden="true">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 3l4 8 5-5 5 15H2L8 3z"/></svg>
              </div>
              <div class="pe-rbb-stat-body">
                <div class="pe-rbb-stat-label">Altitude Profile</div>
                <div class="pe-rbb-stat-val">${stops.length ? `${stops.length} Custom Stops` : `${(draft.itineraryDays || []).length} Auto Stops`}</div>
                <div class="pe-rbb-stat-sub">${esc(maxAltLabel)}</div>
              </div>
            </div>
            <div class="pe-rbb-stat">
              <div class="pe-rbb-stat-icon is-gold" aria-hidden="true">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>
              </div>
              <div class="pe-rbb-stat-body">
                <div class="pe-rbb-stat-label">Best Seasons</div>
                <div class="pe-rbb-stat-val">${draft.bestSeasonsJson.length} Selected</div>
                <div class="pe-rbb-stat-sub" title="${esc(seasonsLabel)}">${esc(seasonsLabel)}</div>
              </div>
            </div>
          </div>

          <!-- Read Before You Book -->
          <div class="pe-card pe-rbb-panel">
            <div class="pe-card-head">
              <div class="pe-card-title-row">
                <span class="pe-rbb-head-icon" aria-hidden="true">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>
                </span>
                <h4 class="pe-card-title">Read Before You Book Topics</h4>
                <span class="pe-count-badge">${topics.length} ${topics.length === 1 ? 'Topic' : 'Topics'}</span>
              </div>
              <div class="actions-row">
                ${topics.length ? `<button type="button" id="pe-rbb-toggle-all" class="btn btn-outline btn-xs">${allExpanded ? 'Collapse All' : 'Expand All'}</button>` : ''}
                <button type="button" id="pe-fill-rbb" class="btn btn-outline btn-xs">Fill 8 Standard Topics</button>
                <button type="button" id="pe-add-rbb" class="btn btn-teal btn-xs">+ Add Topic</button>
              </div>
            </div>

            <div class="pe-subhead-strip">
              <div class="pe-form-rows" style="gap:10px;">
                <div class="form-grid-2">
                  <div class="field">
                    <label for="pe-rbb-title">Section Heading (&lt;h2&gt; on page)</label>
                    <input id="pe-rbb-title" type="text" value="${esc(draft.readBeforeBookJson.title || '')}" placeholder="Read Before You Book">
                  </div>
                  <div class="field">
                    <label for="pe-rbb-sub">Primary Section Subtitle</label>
                    <input id="pe-rbb-sub" type="text" value="${esc(draft.readBeforeBookJson.subtitle || '')}" placeholder="Helpful planning guidance before confirming your trip...">
                  </div>
                </div>
                <div class="field">
                  <label for="pe-rbb-sub2">Secondary Note / Intro Line (optional)</label>
                  <input id="pe-rbb-sub2" type="text" value="${esc(draft.readBeforeBookJson.secondarySubtitle || '')}" placeholder="Optional second intro sentence shown beneath the subtitle...">
                </div>
              </div>
            </div>

            ${topics.length > 1 ? `
              <div class="pe-rbb-jump-bar" aria-label="Jump to Planning Topic">
                ${topics.map((it, idx) => {
                  const hasCopy = stripHtml(it.contentHtml).length > 0;
                  const shortLbl = (it.title || `Topic ${idx + 1}`).trim();
                  return `
                    <button type="button" class="pe-rbb-jump-pill ${expandedRbbTopics.has(idx) ? 'is-open' : ''}" data-jump-rbb="${idx}" title="${esc(shortLbl)}">
                      <span class="pe-rbb-jump-dot ${hasCopy ? '' : 'is-empty'}" data-rbb-dot="${idx}"></span>
                      <span>${String(idx + 1).padStart(2, '0')} &middot; ${esc(shortLbl)}</span>
                    </button>
                  `;
                }).join('')}
              </div>
            ` : ''}

            <div class="pe-rbb-list">
              ${topics.length ? topics.map((it, idx) => {
                const isOpen = expandedRbbTopics.has(idx);
                const plain = stripHtml(it.contentHtml);
                const hasCopy = plain.length > 0;
                const numStr = String(idx + 1).padStart(2, '0');
                return `
                  <div class="pe-rbb-card ${isOpen ? 'is-open' : ''}" id="pe-rbb-card-${idx}">
                    <div class="pe-rbb-head" data-toggle-rbb="${idx}" role="button" tabindex="0" aria-expanded="${isOpen ? 'true' : 'false'}">
                      <div class="pe-rbb-head-left">
                        <span class="pe-rbb-num">${numStr}</span>
                        <span class="pe-rbb-topic-ico">${getTopicIconSvg(it)}</span>
                        <div class="pe-rbb-head-info">
                          <div class="pe-rbb-title-line">
                            <span class="pe-rbb-title-txt" data-rbb-title-txt="${idx}">${esc(it.title || 'Untitled Planning Topic')}</span>
                            <span class="pe-rbb-status-pill ${hasCopy ? '' : 'is-empty'}" data-rbb-status="${idx}">${hasCopy ? 'Ready' : 'Needs copy'}</span>
                          </div>
                          <div class="pe-rbb-excerpt" data-rbb-excerpt="${idx}">${esc(plain || 'Click to expand and write pre-booking guidance for travelers...')}</div>
                        </div>
                      </div>
                      <div class="pe-rbb-head-actions">
                        <button type="button" class="btn btn-outline btn-xs pe-rbb-up" data-idx="${idx}" ${idx === 0 ? 'disabled' : ''} title="Move topic up">&uarr;</button>
                        <button type="button" class="btn btn-outline btn-xs pe-rbb-down" data-idx="${idx}" ${idx === topics.length - 1 ? 'disabled' : ''} title="Move topic down">&darr;</button>
                        <button type="button" class="btn btn-outline btn-xs pe-rbb-dup" data-idx="${idx}" title="Duplicate topic">Copy</button>
                        <button type="button" class="btn btn-danger btn-xs pe-rbb-del" data-idx="${idx}" title="Remove topic">&times;</button>
                        <span class="pe-rbb-chevron" aria-hidden="true">&#9662;</span>
                      </div>
                    </div>

                    <div class="pe-rbb-body" ${isOpen ? '' : 'hidden'}>
                      <div class="pe-form-rows">
                        <div class="pe-rbb-meta-row">
                          <div class="field">
                            <label>Topic Title</label>
                            <input type="text" class="pe-rbb-t" data-idx="${idx}" value="${esc(it.title || '')}" placeholder="e.g. Trip Difficulty & Physical Fitness">
                          </div>
                          <div class="field">
                            <label>Anchor / Topic ID</label>
                            <input type="text" class="pe-rbb-id pe-rbb-id-inp" data-idx="${idx}" value="${esc(it.id || '')}" placeholder="e.g. difficulty">
                          </div>
                        </div>
                        <div class="field">
                          <label>Topic Details (Rich Text / HTML)</label>
                          ${buildRichTextEditorHtml(`rbb-${idx}`, it.contentHtml || '', rbbRteSourceModes.has(idx), 'pe-rte-compact')}
                        </div>
                      </div>
                    </div>
                  </div>
                `;
              }).join('') : `
                <div class="pe-rbb-empty">
                  <div class="pe-rbb-empty-title">No custom Read Before You Book topics saved yet</div>
                  <div class="pe-rbb-empty-desc">8 default planning topics (fitness, altitude, lodges, meals, crew, permits, insurance, and flexible booking) render automatically unless you customize them here.</div>
                  <div class="actions-row">
                    <button type="button" id="pe-empty-fill-rbb" class="btn btn-teal btn-xs">Load 8 Standard Topics</button>
                    <button type="button" id="pe-empty-add-rbb" class="btn btn-outline btn-xs">+ Create Custom Topic</button>
                  </div>
                </div>
              `}
            </div>
          </div>

          <!-- Optional Altitude & Weather Details (Treks) -->
          <details class="pe-optional-details" ${(stops.length || wp.sectionTitle || wp.weatherTitle || weatherDailyRows.length || hasCustomMonths || draft.bestSeasonsJson.length) ? 'open' : ''}>
            <summary>
              <span class="pe-opt-summary-inner">
                <span>Optional Altitude Profile &amp; Weather Charts (Trek Pages)</span>
                <span class="pe-opt-pills">
                  <span class="pe-opt-pill">${stops.length} Stops</span>
                  <span class="pe-opt-pill">${weatherDailyRows.length || (draft.itineraryDays || []).length} Weather Days</span>
                  <span class="pe-opt-pill">${draft.bestSeasonsJson.length} Seasons</span>
                </span>
              </span>
            </summary>

            <!-- Altitude Profile — Mirrored from /trek/everest-base-camp-trek/ -->
            <div class="pe-card pe-alt-studio" style="margin-top:12px;">
              <div class="pe-alt-section-head">
                <div>
                  <h4 class="pe-alt-main-title" data-alt-heading-preview>${esc(draft.altitudeProfileJson.sectionTitle || `Altitude Profile of ${draft.title || 'This Trek'}`)}</h4>
                  <div class="pe-alt-title-accent" aria-hidden="true"></div>
                </div>
                <div class="actions-row">
                  <button type="button" id="pe-sync-alt" class="btn btn-outline btn-xs" title="Import all days and altitudes from the Itinerary tab">Sync From Itinerary</button>
                  <button type="button" id="pe-add-stop" class="btn btn-teal btn-xs">+ Add Elevation Stop</button>
                </div>
              </div>

              <div class="pe-dp-meta-box" style="margin-bottom:14px;">
                <div class="field">
                  <label for="pe-alt-sec-title">Section Heading (&lt;h2&gt; on page)</label>
                  <input id="pe-alt-sec-title" type="text" value="${esc(draft.altitudeProfileJson.sectionTitle || '')}" placeholder="Altitude Profile of ${esc(draft.title || 'Everest Base Camp Trek')}">
                </div>
              </div>

              <!-- Live Interactive SVG Chart Card (Mirrors #altitude-chart-wrapper) -->
              <div class="pe-alt-chart-card">
                <div class="pe-alt-toolbar">
                  <div class="pe-alt-toolbar-left">
                    <div class="pe-alt-stats-row" data-alt-stats-row></div>
                    <div class="pe-alt-unit-wrap">
                      <span class="pe-alt-unit-label">Altitude in:</span>
                      <div class="pe-alt-unit-pill" role="tablist" aria-label="Altitude unit">
                        <button type="button" class="pe-alt-unit-btn ${altPreviewUnit === 'm' ? 'active' : ''}" data-alt-unit="m">METER</button>
                        <button type="button" class="pe-alt-unit-btn ${altPreviewUnit === 'ft' ? 'active' : ''}" data-alt-unit="ft">FEET</button>
                      </div>
                    </div>
                  </div>
                  <button type="button" id="pe-alt-download-svg" class="pe-alt-download-btn" title="Export live altitude profile chart as SVG">
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                      <polyline points="7 10 12 15 17 10"></polyline>
                      <line x1="12" y1="15" x2="12" y2="3"></line>
                    </svg>
                    DOWNLOAD SVG
                  </button>
                </div>
                <div class="pe-alt-svg-wrap" data-alt-svg-wrap></div>
              </div>

              <!-- Stop Editor List -->
              <div class="pe-alt-stops-section">
                <div class="pe-alt-stops-bar">
                  <span class="pe-alt-stops-kicker">
                    ${stops.length
                      ? `Custom Chart Points (${stops.length} ${stops.length === 1 ? 'Stop' : 'Stops'})`
                      : `Auto-Derived Preview (${(draft.itineraryDays || []).length} Itinerary Days — click &ldquo;Sync From Itinerary&rdquo; to customize)`}
                  </span>
                </div>
                <div class="pe-repeater-stack" style="margin-bottom:16px;">
                  ${stops.length ? `
                    <div class="pe-alt-head-row" aria-hidden="true">
                      <span>Day</span>
                      <span>Overnight Stop / Location</span>
                      <span>Elevation (m)</span>
                      <span style="text-align:right;">Actions</span>
                    </div>
                    ${(() => {
                      const parsedVals = stops.map((item) => {
                        const m = String(item.altitude || '').replace(/,/g, '').match(/\d+/);
                        return m ? Number(m[0]) : 0;
                      });
                      const maxVal = Math.max(1, ...parsedVals);
                      return stops.map((s, idx) => {
                        const mVal = parsedVals[idx];
                        const ftVal = mVal ? Math.round(mVal * 3.28084) : 0;
                        const pct = mVal ? Math.max(8, Math.round((mVal / maxVal) * 100)) : 0;
                        const isPeak = mVal > 0 && mVal === maxVal;
                        return `
                          <div class="pe-alt-stop-row ${isPeak ? 'is-peak' : ''}" data-alt-row="${idx}">
                            <input type="text" class="pe-alt-day" data-idx="${idx}" value="${esc(s.day || '')}" placeholder="Day ${idx + 1}" aria-label="Stop day">
                            <div class="pe-alt-stop-cell">
                              <input type="text" class="pe-alt-stop" data-idx="${idx}" value="${esc(s.stop || '')}" placeholder="Namche Bazaar" aria-label="Stop location">
                              <div class="pe-alt-bar-track" aria-hidden="true">
                                <span class="pe-alt-bar-fill ${isPeak ? 'is-peak' : ''}" data-alt-bar="${idx}" style="width:${pct}%;"></span>
                              </div>
                            </div>
                            <div class="pe-alt-val-cell">
                              <input type="text" class="pe-alt-val" data-idx="${idx}" value="${esc(s.altitude || '')}" placeholder="3,440 m" aria-label="Elevation in meters">
                              <span class="pe-alt-ft-hint" data-alt-ft="${idx}">${ftVal ? `${ftVal.toLocaleString()} ft` : '—'}</span>
                            </div>
                            <div class="actions-row">
                              <button type="button" class="btn btn-outline btn-xs pe-alt-up" data-idx="${idx}" ${idx === 0 ? 'disabled' : ''} title="Move up">&uarr;</button>
                              <button type="button" class="btn btn-outline btn-xs pe-alt-down" data-idx="${idx}" ${idx === stops.length - 1 ? 'disabled' : ''} title="Move down">&darr;</button>
                              <button type="button" class="btn btn-danger btn-xs pe-alt-del" data-idx="${idx}" title="Remove">&times;</button>
                            </div>
                          </div>
                        `;
                      }).join('');
                    })()}
                  ` : '<div class="pe-empty-strip">The chart above previews your Itinerary altitudes automatically. Click &ldquo;Sync From Itinerary&rdquo; or &ldquo;+ Add Elevation Stop&rdquo; to customize individual chart labels &amp; elevations.</div>'}
                </div>
              </div>
            </div>

            <!-- Weather Studio — Mirrored from /trek/everest-base-camp-trek/ #section-weather -->
            <div class="pe-card pe-weather-studio" style="margin-top:12px;">
              <div class="pe-alt-section-head">
                <div>
                  <h4 class="pe-alt-main-title" data-weather-heading-preview>${esc(weatherHeadingPreview)}</h4>
                  <div class="pe-alt-title-accent" aria-hidden="true"></div>
                </div>
                <div class="actions-row">
                  <button type="button" id="pe-weather-sync-daily" class="btn btn-outline btn-xs" title="Generate daily min/max temperatures from Itinerary altitudes">Sync Daily From Itinerary</button>
                  <button type="button" id="pe-weather-add-day" class="btn btn-teal btn-xs">+ Add Weather Day</button>
                </div>
              </div>

              <div class="pe-dp-meta-box" style="margin-bottom:14px;">
                <div class="form-grid-2">
                  <div class="field">
                    <label for="pe-weather-sec-title">Section Heading (&lt;h2&gt; on page)</label>
                    <input id="pe-weather-sec-title" type="text" value="${esc(wp.sectionTitle || '')}" placeholder="Weather on ${esc(draft.title || 'Everest Base Camp Trek')}">
                  </div>
                  <div class="field">
                    <label for="pe-weather-chart-title">Monthly Chart Title (Month-to-Month tab)</label>
                    <input id="pe-weather-chart-title" type="text" value="${esc(wp.weatherTitle || '')}" placeholder="${esc(draft.title || 'Everest Base Camp Trek')} Seasonal Averages">
                  </div>
                </div>
              </div>

              <!-- Live Interactive Weather Visualizer Card (Mirrors #weather-chart-wrapper) -->
              <div class="pe-weather-chart-card">
                <!-- Segmented Pill Tab Group Switcher -->
                <div class="pe-weather-tab-group" role="tablist" aria-label="Weather chart view">
                  <button type="button" class="pe-weather-tab-btn ${isWeatherDaily ? 'active' : ''}" data-weather-tab="daily" role="tab" aria-selected="${isWeatherDaily ? 'true' : 'false'}">Daily Temperature Variation</button>
                  <button type="button" class="pe-weather-tab-btn ${!isWeatherDaily ? 'active' : ''}" data-weather-tab="monthly" role="tab" aria-selected="${!isWeatherDaily ? 'true' : 'false'}">Average Temperature (Month to Month)</button>
                </div>

                <!-- Interactive Sub-control Row -->
                <div class="pe-weather-subbar">
                  <div class="pe-weather-subbar-left">
                    ${isWeatherDaily ? `
                      <select id="pe-weather-month-sel" class="pe-weather-month-select" aria-label="Preview month">
                        ${DEFAULT_WEATHER_MONTHS.map((m) => `<option value="${esc(m.name)}" ${weatherPreviewMonth === m.name ? 'selected' : ''}>${esc(m.name)}</option>`).join('')}
                      </select>
                      <span class="pe-dp-mini-pill is-blue" data-weather-offset-pill>${WEATHER_MONTH_OFFSETS[weatherPreviewMonth] ? `+${WEATHER_MONTH_OFFSETS[weatherPreviewMonth]}°C seasonal offset` : 'January base profile'}</span>
                    ` : `
                      <span class="pe-weather-monthly-heading" data-weather-title-preview>${esc(weatherTitlePreview)}</span>
                    `}
                  </div>
                  <div class="pe-weather-subbar-right">
                    <div class="pe-alt-stats-row" data-weather-stats-row></div>
                    <div class="pe-alt-unit-wrap">
                      <span class="pe-alt-unit-label">Temperature in:</span>
                      <div class="pe-weather-unit-pill" role="tablist" aria-label="Temperature unit">
                        <button type="button" class="pe-weather-unit-btn ${weatherPreviewUnit === 'c' ? 'active' : ''}" data-weather-unit="c">CELSIUS</button>
                        <button type="button" class="pe-weather-unit-btn ${weatherPreviewUnit === 'f' ? 'active' : ''}" data-weather-unit="f">FAHRENHEIT</button>
                      </div>
                    </div>
                  </div>
                </div>

                <!-- Scrollable Chart Container -->
                <div class="pe-weather-scroll-wrap" data-weather-svg-wrap></div>

                <!-- Custom Navigation Scrollbar Bar -->
                <div class="pe-weather-scroll-controls" data-weather-scroll-controls>
                  <button type="button" class="pe-weather-scroll-btn" data-weather-scroll="prev" aria-label="Scroll chart left">&#9664;</button>
                  <div class="pe-weather-scrollbar-track">
                    <div class="pe-weather-scrollbar-thumb" data-weather-scroll-thumb></div>
                  </div>
                  <button type="button" class="pe-weather-scroll-btn" data-weather-scroll="next" aria-label="Scroll chart right">&#9654;</button>
                </div>
              </div>

              <!-- Contextual Data Editor (Matches Active Chart Tab) -->
              ${isWeatherDaily ? `
                <div class="pe-alt-stops-section">
                  <div class="pe-alt-stops-bar">
                    <span class="pe-alt-stops-kicker">
                      ${weatherDailyRows.length
                        ? `Custom Daily Temperature Points (${weatherDailyRows.length} ${weatherDailyRows.length === 1 ? 'Day' : 'Days'} · January Base °C)`
                        : `Auto-Derived Daily Preview (${(draft.itineraryDays || []).length || Math.min(Number(draft.durationDays || 7), 15)} Days — click &ldquo;Sync Daily From Itinerary&rdquo; to customize)`}
                    </span>
                    ${weatherDailyRows.length ? '<button type="button" id="pe-weather-clear-daily" class="btn btn-outline btn-xs">Reset to Auto</button>' : ''}
                  </div>
                  <div class="pe-repeater-stack" style="margin-bottom:16px;">
                    ${weatherDailyRows.length ? `
                      <div class="pe-weather-daily-head" aria-hidden="true">
                        <span>Day &amp; Elevation Label</span>
                        <span>Min (°C)</span>
                        <span>Max (°C)</span>
                        <span>Range</span>
                        <span style="text-align:right;">Actions</span>
                      </div>
                      ${weatherDailyRows.map((row, idx) => {
                        const minC = Number.isFinite(Number(row.min)) ? Number(row.min) : 0;
                        const maxC = Number.isFinite(Number(row.max)) ? Number(row.max) : 15;
                        const leftPct = Math.max(0, Math.min(100, Math.round(((minC + 30) / 60) * 100)));
                        const widthPct = Math.max(6, Math.min(100 - leftPct, Math.round(((maxC - minC) / 60) * 100)));
                        return `
                          <div class="pe-weather-daily-row" data-weather-daily-row="${idx}">
                            <input type="text" class="pe-wd-label" data-idx="${idx}" value="${esc(row.label || '')}" placeholder="Day ${idx + 1} (1400 m)" aria-label="Day label">
                            <div class="pe-weather-temp-cell">
                              <input type="number" step="1" class="pe-wd-min" data-idx="${idx}" value="${minC}" aria-label="Min temperature in Celsius">
                              <span class="pe-alt-ft-hint" data-wd-min-f="${idx}">${toF(minC)}°F</span>
                            </div>
                            <div class="pe-weather-temp-cell">
                              <input type="number" step="1" class="pe-wd-max" data-idx="${idx}" value="${maxC}" aria-label="Max temperature in Celsius">
                              <span class="pe-alt-ft-hint" data-wd-max-f="${idx}">${toF(maxC)}°F</span>
                            </div>
                            <div class="pe-weather-range-track" aria-hidden="true" title="${minC}°C to ${maxC}°C">
                              <span class="pe-weather-range-fill" data-wd-bar="${idx}" style="left:${leftPct}%;width:${widthPct}%;"></span>
                            </div>
                            <div class="actions-row">
                              <button type="button" class="btn btn-outline btn-xs pe-wd-up" data-idx="${idx}" ${idx === 0 ? 'disabled' : ''} title="Move up">&uarr;</button>
                              <button type="button" class="btn btn-outline btn-xs pe-wd-down" data-idx="${idx}" ${idx === weatherDailyRows.length - 1 ? 'disabled' : ''} title="Move down">&darr;</button>
                              <button type="button" class="btn btn-danger btn-xs pe-wd-del" data-idx="${idx}" title="Remove">&times;</button>
                            </div>
                          </div>
                        `;
                      }).join('')}
                    ` : '<div class="pe-empty-strip">The Daily Temperature chart above auto-calculates temperatures from your Itinerary elevations. Click &ldquo;Sync Daily From Itinerary&rdquo; or &ldquo;+ Add Weather Day&rdquo; to edit individual days.</div>'}
                  </div>
                </div>
              ` : `
                <div class="pe-alt-stops-section" style="margin-bottom:16px;">
                  <div class="pe-alt-stops-bar">
                    <span class="pe-alt-stops-kicker">
                      ${hasCustomMonths
                        ? 'Custom 12-Month Regional Averages (°C)'
                        : 'Default 12-Month Regional Averages (°C — edit any month to customize)'}
                    </span>
                    <div class="actions-row">
                      ${hasCustomMonths
                        ? '<button type="button" id="pe-weather-reset-months" class="btn btn-outline btn-xs">Reset to Defaults</button>'
                        : '<button type="button" id="pe-weather-init-months" class="btn btn-outline btn-xs">Load Defaults for Editing</button>'}
                    </div>
                  </div>
                  <div class="pe-weather-month-grid">
                    ${activeMonths.map((m, idx) => {
                      const minC = Number.isFinite(Number(m.min)) ? Number(m.min) : 0;
                      const maxC = Number.isFinite(Number(m.max)) ? Number(m.max) : 15;
                      const leftPct = Math.max(0, Math.min(100, Math.round(((minC + 30) / 60) * 100)));
                      const widthPct = Math.max(6, Math.min(100 - leftPct, Math.round(((maxC - minC) / 60) * 100)));
                      return `
                        <div class="pe-weather-month-card">
                          <div class="pe-weather-month-head">
                            <span class="pe-weather-month-name">${esc(m.name)}</span>
                            <span class="pe-alt-ft-hint" data-wm-f="${idx}">${toF(minC)}°F – ${toF(maxC)}°F</span>
                          </div>
                          <div class="pe-weather-month-inputs">
                            <label class="pe-weather-mini-field">
                              <span>Min °C</span>
                              <input type="number" step="1" class="pe-wm-min" data-idx="${idx}" value="${minC}">
                            </label>
                            <label class="pe-weather-mini-field">
                              <span>Max °C</span>
                              <input type="number" step="1" class="pe-wm-max" data-idx="${idx}" value="${maxC}">
                            </label>
                          </div>
                          <div class="pe-weather-range-track is-monthly" aria-hidden="true">
                            <span class="pe-weather-range-fill is-monthly" data-wm-bar="${idx}" style="left:${leftPct}%;width:${widthPct}%;"></span>
                          </div>
                        </div>
                      `;
                    }).join('')}
                  </div>
                </div>
              `}

              <!-- Best Seasons Metadata Chips -->
              <div class="pe-weather-seasons-footer">
                <div class="pe-card-head" style="margin-bottom:10px;">
                  <div class="pe-card-title-row">
                    <h4 class="pe-card-title" style="font-size:0.92rem;">Best Seasons (Trip Metadata)</h4>
                    <span class="pe-count-badge">${draft.bestSeasonsJson.length} Selected</span>
                  </div>
                </div>
                <div class="pe-preset-row">
                  ${SEASON_CHIPS.map((s) => `
                    <button type="button" class="pe-preset-pill ${draft.bestSeasonsJson.includes(s) ? 'active' : ''}" data-pe-season="${esc(s)}">${esc(s)}</button>
                  `).join('')}
                </div>
              </div>
            </div>
          </details>
        `;

        const syncTopicHeader = (idx) => {
          const t = topics[idx];
          if (!t) return;
          const plain = stripHtml(t.contentHtml);
          const hasCopy = plain.length > 0;
          const titleEl = body.querySelector(`[data-rbb-title-txt="${idx}"]`);
          const excerptEl = body.querySelector(`[data-rbb-excerpt="${idx}"]`);
          const statusEl = body.querySelector(`[data-rbb-status="${idx}"]`);
          const dotEl = body.querySelector(`[data-rbb-dot="${idx}"]`);
          const jumpEl = body.querySelector(`[data-jump-rbb="${idx}"] span:last-child`);
          if (titleEl) titleEl.textContent = t.title || 'Untitled Planning Topic';
          if (excerptEl) excerptEl.textContent = plain || 'Click to expand and write pre-booking guidance for travelers...';
          if (statusEl) {
            statusEl.textContent = hasCopy ? 'Ready' : 'Needs copy';
            statusEl.classList.toggle('is-empty', !hasCopy);
          }
          if (dotEl) dotEl.classList.toggle('is-empty', !hasCopy);
          if (jumpEl) jumpEl.textContent = `${String(idx + 1).padStart(2, '0')} · ${(t.title || `Topic ${idx + 1}`).trim()}`;
          const readyEl = body.querySelector('#pe-rbb-stat-ready');
          if (readyEl) {
            const count = topics.filter((item) => stripHtml(item.contentHtml).length > 0).length;
            readyEl.textContent = `${count}/${topics.length} with details ready`;
          }
        };

        const fillStandardTopics = () => {
          draft.readBeforeBookJson.items = buildStandardReadBeforeTopics(draft);
          expandedRbbTopics = new Set([0]);
          rbbRteSourceModes = new Set();
          renderShell();
        };

        const addNewTopic = () => {
          const nextIdx = draft.readBeforeBookJson.items.length;
          draft.readBeforeBookJson.items.push({ id: `topic-${Date.now()}`, title: 'New Planning Topic', contentHtml: '' });
          expandedRbbTopics = new Set([nextIdx]);
          renderShell();
        };

        body.querySelector('#pe-rbb-title').addEventListener('input', (e) => { draft.readBeforeBookJson.title = e.target.value; });
        body.querySelector('#pe-rbb-sub').addEventListener('input', (e) => { draft.readBeforeBookJson.subtitle = e.target.value; });
        body.querySelector('#pe-rbb-sub2').addEventListener('input', (e) => { draft.readBeforeBookJson.secondarySubtitle = e.target.value; });
        body.querySelector('#pe-fill-rbb').addEventListener('click', fillStandardTopics);
        body.querySelector('#pe-add-rbb').addEventListener('click', addNewTopic);

        const emptyFillBtn = body.querySelector('#pe-empty-fill-rbb');
        if (emptyFillBtn) emptyFillBtn.addEventListener('click', fillStandardTopics);
        const emptyAddBtn = body.querySelector('#pe-empty-add-rbb');
        if (emptyAddBtn) emptyAddBtn.addEventListener('click', addNewTopic);

        const toggleAllBtn = body.querySelector('#pe-rbb-toggle-all');
        if (toggleAllBtn) {
          toggleAllBtn.addEventListener('click', () => {
            if (allExpanded) expandedRbbTopics = new Set();
            else expandedRbbTopics = new Set(topics.map((_t, i) => i));
            renderTabAltWeather(body);
          });
        }

        body.querySelectorAll('[data-jump-rbb]').forEach((pill) => {
          pill.addEventListener('click', () => {
            const idx = Number(pill.dataset.jumpRbb);
            expandedRbbTopics.add(idx);
            renderTabAltWeather(body);
            const targetCard = body.querySelector(`#pe-rbb-card-${idx}`);
            if (targetCard && targetCard.scrollIntoView) {
              targetCard.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
            }
          });
        });

        body.querySelectorAll('[data-toggle-rbb]').forEach((head) => {
          const toggle = (ev) => {
            if (ev.target && ev.target.closest('button')) return;
            const idx = Number(head.dataset.toggleRbb);
            if (expandedRbbTopics.has(idx)) expandedRbbTopics.delete(idx);
            else expandedRbbTopics.add(idx);
            renderTabAltWeather(body);
          };
          head.addEventListener('click', toggle);
          head.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              toggle(e);
            }
          });
        });

        body.querySelectorAll('.pe-rbb-up').forEach((btn) => {
          btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const i = Number(btn.dataset.idx);
            if (i <= 0) return;
            const tmp = topics[i - 1];
            topics[i - 1] = topics[i];
            topics[i] = tmp;
            expandedRbbTopics = new Set([i - 1]);
            renderTabAltWeather(body);
          });
        });

        body.querySelectorAll('.pe-rbb-down').forEach((btn) => {
          btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const i = Number(btn.dataset.idx);
            if (i >= topics.length - 1) return;
            const tmp = topics[i + 1];
            topics[i + 1] = topics[i];
            topics[i] = tmp;
            expandedRbbTopics = new Set([i + 1]);
            renderTabAltWeather(body);
          });
        });

        body.querySelectorAll('.pe-rbb-dup').forEach((btn) => {
          btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const i = Number(btn.dataset.idx);
            const src = topics[i];
            if (!src) return;
            topics.splice(i + 1, 0, {
              id: `${src.id || 'topic'}-copy-${Date.now().toString().slice(-4)}`,
              title: `${src.title || 'Topic'} (Copy)`,
              contentHtml: src.contentHtml || ''
            });
            expandedRbbTopics = new Set([i + 1]);
            renderShell();
          });
        });

        body.querySelectorAll('.pe-rbb-del').forEach((btn) => {
          btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const idx = Number(btn.dataset.idx);
            topics.splice(idx, 1);
            expandedRbbTopics = new Set([...expandedRbbTopics].filter((i) => i !== idx).map((i) => (i > idx ? i - 1 : i)));
            rbbRteSourceModes = new Set([...rbbRteSourceModes].filter((i) => i !== idx).map((i) => (i > idx ? i - 1 : i)));
            renderShell();
          });
        });

        body.querySelectorAll('.pe-rbb-t').forEach((inp) => inp.addEventListener('input', (e) => {
          const idx = Number(e.target.dataset.idx);
          topics[idx].title = e.target.value;
          syncTopicHeader(idx);
        }));

        body.querySelectorAll('.pe-rbb-id').forEach((inp) => inp.addEventListener('input', (e) => {
          topics[Number(e.target.dataset.idx)].id = e.target.value;
        }));

        topics.forEach((_t, idx) => {
          wireRichTextEditor(body, `rbb-${idx}`, {
            getValue: () => draft.readBeforeBookJson.items[idx].contentHtml || '',
            setValue: (val) => {
              draft.readBeforeBookJson.items[idx].contentHtml = val;
              syncTopicHeader(idx);
            },
            getSourceMode: () => rbbRteSourceModes.has(idx),
            onToggleSource: () => {
              if (rbbRteSourceModes.has(idx)) rbbRteSourceModes.delete(idx);
              else rbbRteSourceModes.add(idx);
              renderTabAltWeather(body);
            }
          });
        });

        // Altitude Profile Live SVG Visualizer (Mirrors js/altitude-visualizer.js)
        const parseAltMeters = (val) => {
          const m = String(val || '').replace(/,/g, '').match(/\d+/);
          return m ? Number(m[0]) : 0;
        };

        const getAltSplinePath = (pts) => {
          if (!pts.length) return '';
          let d = `M ${pts[0].x},${pts[0].y}`;
          if (pts.length === 1) return d;
          const tension = 0.15;
          for (let i = 0; i < pts.length - 1; i++) {
            const p0 = pts[i - 1] || pts[i];
            const p1 = pts[i];
            const p2 = pts[i + 1];
            const p3 = pts[i + 2] || p2;
            const cpX1 = p1.x + (p2.x - p0.x) * tension;
            const cpY1 = p1.y + (p2.y - p0.y) * tension;
            const cpX2 = p2.x - (p3.x - p1.x) * tension;
            const cpY2 = p2.y - (p3.y - p1.y) * tension;
            d += ` C ${cpX1},${cpY1} ${cpX2},${cpY2} ${p2.x},${p2.y}`;
          }
          return d;
        };

        const getActiveChartPoints = () => {
          if (stops.length) {
            return stops.map((s, idx) => {
              const altM = parseAltMeters(s.altitude) || 1400;
              return {
                day: String(s.day || `Day ${idx + 1}`).trim(),
                spot: String(s.stop || `Stop ${idx + 1}`).trim(),
                altitudeM: altM,
                altitudeFt: Math.round(altM * 3.28084)
              };
            });
          }
          return (draft.itineraryDays || []).map((d, idx) => {
            const altM = Number(d.altitudeM || 0) || 1400;
            return {
              day: `Day ${d.dayNumber || idx + 1}`,
              spot: String(d.title || `Day ${idx + 1}`).trim(),
              altitudeM: altM,
              altitudeFt: Math.round(altM * 3.28084)
            };
          });
        };

        const renderLiveAltitudeChart = () => {
          const svgWrap = body.querySelector('[data-alt-svg-wrap]');
          const statsWrap = body.querySelector('[data-alt-stats-row]');
          if (!svgWrap) return;

          const pts = getActiveChartPoints();
          const isFeet = altPreviewUnit === 'ft';
          const unitLabel = isFeet ? 'ft' : 'm';

          if (!pts.length) {
            if (statsWrap) statsWrap.innerHTML = '<span class="pe-dp-mini-pill">No elevation data yet</span>';
            svgWrap.innerHTML = '<div class="pe-empty-strip" style="margin:0;">Add itinerary days or elevation stops to preview the live altitude profile curve.</div>';
            return;
          }

          const converted = pts.map((p) => ({
            ...p,
            displayAlt: isFeet ? p.altitudeFt : p.altitudeM
          }));
          const maxPoint = Math.max(...converted.map((p) => p.displayAlt));
          const minPoint = Math.min(...converted.map((p) => p.displayAlt));
          const startPoint = converted[0].displayAlt;
          const maxGain = Math.max(0, maxPoint - startPoint);

          if (statsWrap) {
            statsWrap.innerHTML = `
              <span class="pe-dp-mini-pill is-green">Peak: ${maxPoint.toLocaleString()} ${unitLabel}</span>
              <span class="pe-dp-mini-pill is-blue">Start: ${startPoint.toLocaleString()} ${unitLabel}</span>
              <span class="pe-dp-mini-pill is-gold">Gain: +${maxGain.toLocaleString()} ${unitLabel}</span>
              <span class="pe-dp-mini-pill">${pts.length} ${pts.length === 1 ? 'Point' : 'Points'}</span>
            `;
          }

          const width = 840;
          const height = 290;
          const paddingLeft = 86;
          const paddingRight = 48;
          const paddingTop = 38;
          const paddingBottom = 78;

          const maxAlt = maxPoint + (isFeet ? 1500 : 500);
          const minAlt = Math.max(0, minPoint - (isFeet ? 1500 : 500));
          const getX = (index) => paddingLeft + (converted.length > 1 ? (index / (converted.length - 1)) : 0.5) * (width - paddingLeft - paddingRight);
          const getY = (alt) => {
            const span = maxAlt - minAlt;
            return height - paddingBottom - ((alt - minAlt) / (span > 0 ? span : 1)) * (height - paddingTop - paddingBottom);
          };

          const coords = converted.map((p, i) => ({ x: getX(i), y: getY(p.displayAlt) }));
          const pathCoords = getAltSplinePath(coords);
          const areaCoords = `${pathCoords} L ${getX(converted.length - 1)},${height - paddingBottom} L ${getX(0)},${height - paddingBottom} Z`;

          const gridRound = isFeet ? 1000 : 500;
          const gridLine1Val = Math.max(minAlt, Math.round((minAlt + (maxAlt - minAlt) * 0.34) / gridRound) * gridRound);
          let gridLine2Val = Math.min(maxAlt, Math.round((minAlt + (maxAlt - minAlt) * 0.72) / gridRound) * gridRound);
          if (gridLine2Val <= gridLine1Val) gridLine2Val = gridLine1Val + gridRound;

          svgWrap.innerHTML = `
            <svg viewBox="0 0 ${width} ${height}" class="pe-alt-chart-svg" role="img" aria-label="Live altitude profile preview">
              <defs>
                <linearGradient id="peAltGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stop-color="#087F52" stop-opacity="0.45"/>
                  <stop offset="100%" stop-color="#087F52" stop-opacity="0.01"/>
                </linearGradient>
              </defs>
              <line x1="${paddingLeft}" y1="${getY(gridLine1Val)}" x2="${width - paddingRight}" y2="${getY(gridLine1Val)}" stroke="#DDE6DF" stroke-dasharray="4" stroke-width="1"/>
              <line x1="${paddingLeft}" y1="${getY(gridLine2Val)}" x2="${width - paddingRight}" y2="${getY(gridLine2Val)}" stroke="#DDE6DF" stroke-dasharray="4" stroke-width="1"/>
              <text x="${paddingLeft - 8}" y="${getY(gridLine1Val) + 4}" font-size="10.5" font-weight="600" text-anchor="end" fill="#8B9B91">${gridLine1Val.toLocaleString()} ${unitLabel}</text>
              <text x="${paddingLeft - 8}" y="${getY(gridLine2Val) + 4}" font-size="10.5" font-weight="600" text-anchor="end" fill="#8B9B91">${gridLine2Val.toLocaleString()} ${unitLabel}</text>
              <path d="${areaCoords}" fill="url(#peAltGradient)" />
              <path d="${pathCoords}" fill="none" stroke="#087F52" stroke-width="3" stroke-linecap="round"/>
              <line x1="${paddingLeft}" y1="${height - paddingBottom}" x2="${width - paddingRight}" y2="${height - paddingBottom}" stroke="#C7D3CB" stroke-width="1.5"/>
              ${converted.map((p, i) => {
                const isPeak = p.displayAlt === maxPoint;
                const spotLabel = p.spot.length > 16 ? `${p.spot.slice(0, 14)}..` : p.spot;
                return `
                  <line x1="${getX(i)}" y1="${getY(p.displayAlt)}" x2="${getX(i)}" y2="${height - paddingBottom}" stroke="#EFF3EF" stroke-dasharray="2" stroke-width="1"/>
                  <circle cx="${getX(i)}" cy="${getY(p.displayAlt)}" r="${isPeak ? '6.5' : '5.5'}" fill="#FFFFFF" stroke="${isPeak ? '#D97706' : '#087F52'}" stroke-width="2.5"/>
                  <text x="${getX(i)}" y="${getY(p.displayAlt) - 12}" font-size="10.5" font-weight="700" text-anchor="middle" fill="${isPeak ? '#B45309' : '#34463C'}">${p.displayAlt.toLocaleString()}${unitLabel}</text>
                  <g transform="translate(${getX(i)}, ${height - paddingBottom + 18})">
                    <text transform="rotate(-22)" font-size="9.5" font-weight="600" text-anchor="end" fill="#65736B">${esc(spotLabel)}</text>
                  </g>
                `;
              }).join('')}
            </svg>
          `;
        };

        renderLiveAltitudeChart();

        const altTitleInp = body.querySelector('#pe-alt-sec-title');
        if (altTitleInp) {
          altTitleInp.addEventListener('input', (e) => {
            draft.altitudeProfileJson.sectionTitle = e.target.value;
            const prev = body.querySelector('[data-alt-heading-preview]');
            if (prev) prev.textContent = e.target.value.trim() || `Altitude Profile of ${draft.title || 'This Trek'}`;
          });
        }

        body.querySelectorAll('[data-alt-unit]').forEach((btn) => btn.addEventListener('click', () => {
          altPreviewUnit = btn.dataset.altUnit === 'ft' ? 'ft' : 'm';
          body.querySelectorAll('[data-alt-unit]').forEach((b) => b.classList.toggle('active', b.dataset.altUnit === altPreviewUnit));
          renderLiveAltitudeChart();
        }));

        const dlAltBtn = body.querySelector('#pe-alt-download-svg');
        if (dlAltBtn) {
          dlAltBtn.addEventListener('click', () => {
            const svg = body.querySelector('.pe-alt-chart-svg');
            if (!svg) return;
            const svgClone = svg.cloneNode(true);
            svgClone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
            svgClone.style.background = '#FFFFFF';
            svgClone.style.padding = '20px 10px 10px 10px';
            svgClone.style.borderRadius = '12px';
            const styleTag = document.createElementNS('http://www.w3.org/2000/svg', 'style');
            styleTag.textContent = 'text { font-family: system-ui, -apple-system, sans-serif; }';
            svgClone.insertBefore(styleTag, svgClone.firstChild);
            const svgData = new XMLSerializer().serializeToString(svgClone);
            const blob = new Blob([svgData], { type: 'image/svg+xml;charset=utf-8' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `${draft.slug || 'trek'}-altitude-profile.svg`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
          });
        }

        const syncStopBarsAndFt = () => {
          const vals = stops.map((item) => parseAltMeters(item.altitude));
          const maxVal = Math.max(1, ...vals);
          stops.forEach((_s, i) => {
            const mVal = vals[i];
            const ftVal = mVal ? Math.round(mVal * 3.28084) : 0;
            const pct = mVal ? Math.max(8, Math.round((mVal / maxVal) * 100)) : 0;
            const isPeak = mVal > 0 && mVal === maxVal;
            const barEl = body.querySelector(`[data-alt-bar="${i}"]`);
            if (barEl) {
              barEl.style.width = `${pct}%`;
              barEl.classList.toggle('is-peak', isPeak);
            }
            const ftEl = body.querySelector(`[data-alt-ft="${i}"]`);
            if (ftEl) ftEl.textContent = ftVal ? `${ftVal.toLocaleString()} ft` : '—';
            const rowEl = body.querySelector(`[data-alt-row="${i}"]`);
            if (rowEl) rowEl.classList.toggle('is-peak', isPeak);
          });
        };

        body.querySelector('#pe-sync-alt').addEventListener('click', () => {
          draft.altitudeProfileJson.overnightTable = (draft.itineraryDays || []).map((d) => ({
            day: `Day ${d.dayNumber}`,
            stop: d.title || '',
            altitude: d.altitudeM ? `${Number(d.altitudeM).toLocaleString()} m` : '1,400 m'
          }));
          renderTabAltWeather(body);
          toast(`Synced ${draft.altitudeProfileJson.overnightTable.length} stops from Itinerary.`);
        });
        body.querySelector('#pe-add-stop').addEventListener('click', () => {
          stops.push({ day: `Day ${stops.length + 1}`, stop: '', altitude: '1,400 m' });
          renderTabAltWeather(body);
        });
        body.querySelectorAll('.pe-alt-day').forEach((inp) => inp.addEventListener('input', (e) => {
          stops[Number(e.target.dataset.idx)].day = e.target.value;
          renderLiveAltitudeChart();
        }));
        body.querySelectorAll('.pe-alt-stop').forEach((inp) => inp.addEventListener('input', (e) => {
          stops[Number(e.target.dataset.idx)].stop = e.target.value;
          renderLiveAltitudeChart();
        }));
        body.querySelectorAll('.pe-alt-val').forEach((inp) => inp.addEventListener('input', (e) => {
          stops[Number(e.target.dataset.idx)].altitude = e.target.value;
          syncStopBarsAndFt();
          renderLiveAltitudeChart();
        }));
        body.querySelectorAll('.pe-alt-up').forEach((btn) => btn.addEventListener('click', () => {
          const i = Number(btn.dataset.idx);
          if (i <= 0) return;
          const tmp = stops[i - 1];
          stops[i - 1] = stops[i];
          stops[i] = tmp;
          renderTabAltWeather(body);
        }));
        body.querySelectorAll('.pe-alt-down').forEach((btn) => btn.addEventListener('click', () => {
          const i = Number(btn.dataset.idx);
          if (i >= stops.length - 1) return;
          const tmp = stops[i + 1];
          stops[i + 1] = stops[i];
          stops[i] = tmp;
          renderTabAltWeather(body);
        }));
        body.querySelectorAll('.pe-alt-del').forEach((btn) => btn.addEventListener('click', () => { stops.splice(Number(btn.dataset.idx), 1); renderTabAltWeather(body); }));

        // Weather Studio Live SVG Visualizer (Mirrors js/weather-visualizer.js)
        const getWeatherSplinePath = (pts, includeM = true) => {
          if (!pts.length) return '';
          let d = includeM ? `M ${pts[0].x},${pts[0].y}` : `L ${pts[0].x},${pts[0].y}`;
          if (pts.length === 1) return d;
          const tension = 0.15;
          for (let i = 0; i < pts.length - 1; i++) {
            const p0 = pts[i - 1] || pts[i];
            const p1 = pts[i];
            const p2 = pts[i + 1];
            const p3 = pts[i + 2] || p2;
            const cpX1 = p1.x + (p2.x - p0.x) * tension;
            const cpY1 = p1.y + (p2.y - p0.y) * tension;
            const cpX2 = p2.x - (p3.x - p1.x) * tension;
            const cpY2 = p2.y - (p3.y - p1.y) * tension;
            d += ` C ${cpX1},${cpY1} ${cpX2},${cpY2} ${p2.x},${p2.y}`;
          }
          return d;
        };

        const formatWeatherTemp = (c) => (weatherPreviewUnit === 'f' ? `${toF(c)}°F` : `${Math.round(Number(c || 0))}°C`);

        const syncWeatherScrollThumb = () => {
          const scrollWrap = body.querySelector('[data-weather-svg-wrap]');
          const thumb = body.querySelector('[data-weather-scroll-thumb]');
          const controls = body.querySelector('[data-weather-scroll-controls]');
          if (!scrollWrap || !thumb) return;
          const maxScroll = scrollWrap.scrollWidth - scrollWrap.clientWidth;
          if (maxScroll <= 2) {
            thumb.style.width = '100%';
            thumb.style.left = '0%';
            if (controls) controls.style.display = 'none';
            return;
          }
          if (controls) controls.style.display = 'flex';
          const scrollRatio = scrollWrap.scrollLeft / maxScroll;
          const visibleRatio = scrollWrap.clientWidth / scrollWrap.scrollWidth;
          const thumbWidth = Math.max(20, visibleRatio * 100);
          thumb.style.width = `${thumbWidth}%`;
          thumb.style.left = `${scrollRatio * (100 - thumbWidth)}%`;
        };

        const renderLiveWeatherChart = () => {
          const svgWrap = body.querySelector('[data-weather-svg-wrap]');
          const statsWrap = body.querySelector('[data-weather-stats-row]');
          if (!svgWrap) return;

          const isDaily = weatherPreviewTab === 'daily';
          const isF = weatherPreviewUnit === 'f';
          let pts = [];

          if (isDaily) {
            const offset = WEATHER_MONTH_OFFSETS[weatherPreviewMonth] || 0;
            const src = wp.baseDailyData.length ? wp.baseDailyData : computeAutoDailyWeather();
            pts = src.map((d, idx) => ({
              label: String(d.label || `Day ${idx + 1}`).trim(),
              min: (Number.isFinite(Number(d.min)) ? Number(d.min) : 0) + offset,
              max: (Number.isFinite(Number(d.max)) ? Number(d.max) : 15) + offset
            }));
          } else {
            const srcMonths = wp.monthData.length === 12 ? wp.monthData : DEFAULT_WEATHER_MONTHS;
            pts = srcMonths.map((m) => ({
              label: m.name || 'Month',
              min: Number.isFinite(Number(m.min)) ? Number(m.min) : 0,
              max: Number.isFinite(Number(m.max)) ? Number(m.max) : 15
            }));
          }

          if (!pts.length) {
            if (statsWrap) statsWrap.innerHTML = '<span class="pe-dp-mini-pill">No weather points</span>';
            svgWrap.innerHTML = '<div class="pe-empty-strip" style="margin:0;">Add weather days or sync from itinerary to preview the temperature chart.</div>';
            syncWeatherScrollThumb();
            return;
          }

          const allVals = pts.flatMap((p) => [p.min, p.max]);
          const coldest = Math.min(...allVals);
          const warmest = Math.max(...allVals);
          if (statsWrap) {
            statsWrap.innerHTML = `
              <span class="pe-dp-mini-pill is-blue">Low: ${formatWeatherTemp(coldest)}</span>
              <span class="pe-dp-mini-pill is-gold">High: ${formatWeatherTemp(warmest)}</span>
              <span class="pe-dp-mini-pill">${pts.length} ${isDaily ? (pts.length === 1 ? 'Day' : 'Days') : 'Months'}</span>
            `;
          }

          const paddingLeft = isDaily ? 110 : 58;
          const paddingRight = 64;
          const paddingTop = 52;
          const paddingBottom = 76;
          const width = isDaily
            ? Math.max(820, paddingLeft + paddingRight + Math.max(1, pts.length - 1) * 74)
            : 820;
          const height = 310;

          const maxVal = warmest + 5;
          const minVal = coldest - 5;
          const getX = (index) => paddingLeft + (pts.length > 1 ? (index / (pts.length - 1)) : 0.5) * (width - paddingLeft - paddingRight);
          const getY = (val) => {
            const span = maxVal - minVal;
            return height - paddingBottom - ((val - minVal) / (span > 0 ? span : 1)) * (height - paddingTop - paddingBottom);
          };

          const colorTheme = isDaily ? '#00a8ff' : '#F2A623';
          const fillOpacity = isDaily ? '0.15' : '0.14';
          let pathHTML = '';

          if (isDaily) {
            const maxCoords = pts.map((p, i) => ({ x: getX(i), y: getY(p.max) }));
            const minCoords = pts.map((p, i) => ({ x: getX(i), y: getY(p.min) }));
            const maxSpline = getWeatherSplinePath(maxCoords, true);
            const minSplineRev = getWeatherSplinePath([...minCoords].reverse(), false);
            const areaCoords = `${maxSpline} ${minSplineRev} Z`;
            pathHTML = `
              <path d="${areaCoords}" fill="url(#peWeatherGradient)" />
              <path d="${maxSpline}" fill="none" stroke="${colorTheme}" stroke-width="2.5" stroke-linecap="round"/>
              <path d="${getWeatherSplinePath(minCoords, true)}" fill="none" stroke="${colorTheme}" stroke-width="2.5" stroke-linecap="round"/>
            `;
          } else {
            const maxCoords = pts.map((p, i) => ({ x: getX(i), y: getY(p.max) }));
            const maxSpline = getWeatherSplinePath(maxCoords, true);
            const areaCoords = `${maxSpline} L ${getX(pts.length - 1)},${height - paddingBottom} L ${getX(0)},${height - paddingBottom} Z`;
            pathHTML = `
              <path d="${areaCoords}" fill="url(#peWeatherGradient)" />
              <path d="${maxSpline}" fill="none" stroke="${colorTheme}" stroke-width="2.5" stroke-linecap="round"/>
            `;
          }

          const gridLines = [];
          const step = isF ? 20 : 10;
          const startGrid = Math.ceil(minVal / step) * step;
          const endGrid = Math.floor(maxVal / step) * step;
          for (let v = startGrid; v <= endGrid; v += step) gridLines.push(v);

          svgWrap.innerHTML = `
            <svg viewBox="0 0 ${width} ${height}" class="pe-weather-chart-svg" style="min-width:${isDaily ? `${width}px` : '660px'};" role="img" aria-label="Live weather temperature chart preview">
              <defs>
                <linearGradient id="peWeatherGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stop-color="${colorTheme}" stop-opacity="${fillOpacity}"/>
                  <stop offset="100%" stop-color="${colorTheme}" stop-opacity="0.0"/>
                </linearGradient>
              </defs>
              ${gridLines.map((val) => `
                <line x1="${paddingLeft}" y1="${getY(val)}" x2="${width - paddingRight}" y2="${getY(val)}" stroke="#DDE6DF" stroke-dasharray="4"/>
                <text x="${paddingLeft - 8}" y="${getY(val) + 4}" font-size="10.5" font-weight="600" text-anchor="end" fill="#8B9B91">${isF ? Math.round((val * 9) / 5 + 32) : val}°</text>
              `).join('')}
              ${pathHTML}
              <line x1="${paddingLeft}" y1="${height - paddingBottom}" x2="${width - paddingRight}" y2="${height - paddingBottom}" stroke="#C7D3CB" stroke-width="1.5"/>
              ${pts.map((p, i) => {
                const x = getX(i);
                const yMin = getY(p.min);
                const yMax = getY(p.max);
                return `
                  <line x1="${x}" y1="${yMax}" x2="${x}" y2="${isDaily ? yMin : height - paddingBottom}" stroke="${colorTheme}" stroke-dasharray="2" stroke-width="1.5" opacity="0.6"/>
                  <circle cx="${x}" cy="${yMax}" r="4.5" fill="#FFFFFF" stroke="${colorTheme}" stroke-width="2"/>
                  ${isDaily ? `<circle cx="${x}" cy="${yMin}" r="4.5" fill="#FFFFFF" stroke="${colorTheme}" stroke-width="2"/>` : ''}
                  <g transform="translate(${x}, ${yMax - 22})">
                    <rect x="-38" y="-12" width="76" height="24" rx="4" fill="${colorTheme}"/>
                    <text x="0" y="-1" font-size="8.5" font-weight="700" text-anchor="middle" fill="#FFFFFF">Min: ${formatWeatherTemp(p.min)}</text>
                    <text x="0" y="8" font-size="8.5" font-weight="700" text-anchor="middle" fill="#FFFFFF">Max: ${formatWeatherTemp(p.max)}</text>
                  </g>
                  <g transform="translate(${x}, ${height - paddingBottom + 20})">
                    <text transform="rotate(-15)" font-size="9" font-weight="600" text-anchor="end" fill="#65736B">${esc(p.label)}</text>
                  </g>
                `;
              }).join('')}
            </svg>
          `;

          setTimeout(syncWeatherScrollThumb, 20);
        };

        renderLiveWeatherChart();

        const weatherScrollWrap = body.querySelector('[data-weather-svg-wrap]');
        if (weatherScrollWrap) {
          weatherScrollWrap.addEventListener('scroll', syncWeatherScrollThumb);
        }
        const weatherPrevBtn = body.querySelector('[data-weather-scroll="prev"]');
        if (weatherPrevBtn && weatherScrollWrap) {
          weatherPrevBtn.addEventListener('click', () => weatherScrollWrap.scrollBy({ left: -220, behavior: 'smooth' }));
        }
        const weatherNextBtn = body.querySelector('[data-weather-scroll="next"]');
        if (weatherNextBtn && weatherScrollWrap) {
          weatherNextBtn.addEventListener('click', () => weatherScrollWrap.scrollBy({ left: 220, behavior: 'smooth' }));
        }

        const weatherSecTitleInp = body.querySelector('#pe-weather-sec-title');
        if (weatherSecTitleInp) {
          weatherSecTitleInp.addEventListener('input', (e) => {
            wp.sectionTitle = e.target.value;
            const prev = body.querySelector('[data-weather-heading-preview]');
            if (prev) prev.textContent = e.target.value.trim() || `Weather on ${draft.title || 'This Trek'}`;
          });
        }
        const weatherChartTitleInp = body.querySelector('#pe-weather-chart-title');
        if (weatherChartTitleInp) {
          weatherChartTitleInp.addEventListener('input', (e) => {
            wp.weatherTitle = e.target.value;
            const prev = body.querySelector('[data-weather-title-preview]');
            if (prev) prev.textContent = e.target.value.trim() || `${draft.title || 'This Trek'} Seasonal Averages`;
          });
        }

        body.querySelectorAll('[data-weather-tab]').forEach((btn) => {
          btn.addEventListener('click', () => {
            weatherPreviewTab = btn.dataset.weatherTab === 'monthly' ? 'monthly' : 'daily';
            renderTabAltWeather(body);
          });
        });

        const weatherMonthSel = body.querySelector('#pe-weather-month-sel');
        if (weatherMonthSel) {
          weatherMonthSel.addEventListener('change', (e) => {
            weatherPreviewMonth = e.target.value;
            const pill = body.querySelector('[data-weather-offset-pill]');
            const off = WEATHER_MONTH_OFFSETS[weatherPreviewMonth] || 0;
            if (pill) pill.textContent = off ? `+${off}°C seasonal offset` : 'January base profile';
            renderLiveWeatherChart();
          });
        }

        body.querySelectorAll('[data-weather-unit]').forEach((btn) => {
          btn.addEventListener('click', () => {
            weatherPreviewUnit = btn.dataset.weatherUnit === 'f' ? 'f' : 'c';
            body.querySelectorAll('[data-weather-unit]').forEach((b) => b.classList.toggle('active', b.dataset.weatherUnit === weatherPreviewUnit));
            renderLiveWeatherChart();
          });
        });

        const syncDailyWeatherBtn = body.querySelector('#pe-weather-sync-daily');
        if (syncDailyWeatherBtn) {
          syncDailyWeatherBtn.addEventListener('click', () => {
            wp.baseDailyData = computeAutoDailyWeather();
            weatherPreviewTab = 'daily';
            renderTabAltWeather(body);
            toast(`Synced ${wp.baseDailyData.length} daily weather points from Itinerary.`);
          });
        }

        const addWeatherDayBtn = body.querySelector('#pe-weather-add-day');
        if (addWeatherDayBtn) {
          addWeatherDayBtn.addEventListener('click', () => {
            if (!wp.baseDailyData.length) {
              wp.baseDailyData = computeAutoDailyWeather();
            }
            const nextNum = wp.baseDailyData.length + 1;
            wp.baseDailyData.push({ label: `Day ${nextNum} (1400 m)`, min: 5, max: 19 });
            weatherPreviewTab = 'daily';
            renderTabAltWeather(body);
          });
        }

        const clearDailyWeatherBtn = body.querySelector('#pe-weather-clear-daily');
        if (clearDailyWeatherBtn) {
          clearDailyWeatherBtn.addEventListener('click', () => {
            wp.baseDailyData = [];
            renderTabAltWeather(body);
            toast('Daily weather reset to auto-derived from Itinerary.');
          });
        }

        const updateDailyRowVisuals = (idx) => {
          const row = wp.baseDailyData[idx];
          if (!row) return;
          const minC = Number.isFinite(Number(row.min)) ? Number(row.min) : 0;
          const maxC = Number.isFinite(Number(row.max)) ? Number(row.max) : 15;
          const minFEl = body.querySelector(`[data-wd-min-f="${idx}"]`);
          const maxFEl = body.querySelector(`[data-wd-max-f="${idx}"]`);
          const barEl = body.querySelector(`[data-wd-bar="${idx}"]`);
          if (minFEl) minFEl.textContent = `${toF(minC)}°F`;
          if (maxFEl) maxFEl.textContent = `${toF(maxC)}°F`;
          if (barEl) {
            const leftPct = Math.max(0, Math.min(100, Math.round(((minC + 30) / 60) * 100)));
            const widthPct = Math.max(6, Math.min(100 - leftPct, Math.round(((maxC - minC) / 60) * 100)));
            barEl.style.left = `${leftPct}%`;
            barEl.style.width = `${widthPct}%`;
          }
        };

        body.querySelectorAll('.pe-wd-label').forEach((inp) => inp.addEventListener('input', (e) => {
          wp.baseDailyData[Number(e.target.dataset.idx)].label = e.target.value;
          renderLiveWeatherChart();
        }));
        body.querySelectorAll('.pe-wd-min').forEach((inp) => inp.addEventListener('input', (e) => {
          const idx = Number(e.target.dataset.idx);
          const v = Number(e.target.value);
          wp.baseDailyData[idx].min = Number.isFinite(v) ? v : 0;
          updateDailyRowVisuals(idx);
          renderLiveWeatherChart();
        }));
        body.querySelectorAll('.pe-wd-max').forEach((inp) => inp.addEventListener('input', (e) => {
          const idx = Number(e.target.dataset.idx);
          const v = Number(e.target.value);
          wp.baseDailyData[idx].max = Number.isFinite(v) ? v : 0;
          updateDailyRowVisuals(idx);
          renderLiveWeatherChart();
        }));
        body.querySelectorAll('.pe-wd-up').forEach((btn) => btn.addEventListener('click', () => {
          const i = Number(btn.dataset.idx);
          if (i <= 0) return;
          const tmp = wp.baseDailyData[i - 1];
          wp.baseDailyData[i - 1] = wp.baseDailyData[i];
          wp.baseDailyData[i] = tmp;
          renderTabAltWeather(body);
        }));
        body.querySelectorAll('.pe-wd-down').forEach((btn) => btn.addEventListener('click', () => {
          const i = Number(btn.dataset.idx);
          if (i >= wp.baseDailyData.length - 1) return;
          const tmp = wp.baseDailyData[i + 1];
          wp.baseDailyData[i + 1] = wp.baseDailyData[i];
          wp.baseDailyData[i] = tmp;
          renderTabAltWeather(body);
        }));
        body.querySelectorAll('.pe-wd-del').forEach((btn) => btn.addEventListener('click', () => {
          wp.baseDailyData.splice(Number(btn.dataset.idx), 1);
          renderTabAltWeather(body);
        }));

        const ensureCustomMonths = () => {
          if (wp.monthData.length !== 12) {
            wp.monthData = DEFAULT_WEATHER_MONTHS.map((m) => ({ ...m }));
          }
        };
        const initMonthsBtn = body.querySelector('#pe-weather-init-months');
        if (initMonthsBtn) {
          initMonthsBtn.addEventListener('click', () => {
            ensureCustomMonths();
            renderTabAltWeather(body);
            toast('Loaded 12-month default averages for editing.');
          });
        }
        const resetMonthsBtn = body.querySelector('#pe-weather-reset-months');
        if (resetMonthsBtn) {
          resetMonthsBtn.addEventListener('click', () => {
            wp.monthData = [];
            renderTabAltWeather(body);
            toast('Monthly averages reset to defaults.');
          });
        }
        const updateMonthCardVisuals = (idx) => {
          const m = wp.monthData[idx];
          if (!m) return;
          const minC = Number.isFinite(Number(m.min)) ? Number(m.min) : 0;
          const maxC = Number.isFinite(Number(m.max)) ? Number(m.max) : 15;
          const fEl = body.querySelector(`[data-wm-f="${idx}"]`);
          const barEl = body.querySelector(`[data-wm-bar="${idx}"]`);
          if (fEl) fEl.textContent = `${toF(minC)}°F – ${toF(maxC)}°F`;
          if (barEl) {
            const leftPct = Math.max(0, Math.min(100, Math.round(((minC + 30) / 60) * 100)));
            const widthPct = Math.max(6, Math.min(100 - leftPct, Math.round(((maxC - minC) / 60) * 100)));
            barEl.style.left = `${leftPct}%`;
            barEl.style.width = `${widthPct}%`;
          }
        };
        body.querySelectorAll('.pe-wm-min').forEach((inp) => inp.addEventListener('input', (e) => {
          ensureCustomMonths();
          const idx = Number(e.target.dataset.idx);
          const v = Number(e.target.value);
          wp.monthData[idx].min = Number.isFinite(v) ? v : 0;
          updateMonthCardVisuals(idx);
          renderLiveWeatherChart();
        }));
        body.querySelectorAll('.pe-wm-max').forEach((inp) => inp.addEventListener('input', (e) => {
          ensureCustomMonths();
          const idx = Number(e.target.dataset.idx);
          const v = Number(e.target.value);
          wp.monthData[idx].max = Number.isFinite(v) ? v : 0;
          updateMonthCardVisuals(idx);
          renderLiveWeatherChart();
        }));

        body.querySelectorAll('[data-pe-season]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const val = btn.dataset.peSeason;
            const i = draft.bestSeasonsJson.indexOf(val);
            if (i >= 0) draft.bestSeasonsJson.splice(i, 1);
            else draft.bestSeasonsJson.push(val);
            renderTabAltWeather(body);
          });
        });
      }

      // -----------------------------------------------------------------------
      // TAB 8: Route Map, Booking CTA & Customer Reviews
      // -----------------------------------------------------------------------
      function renderTabReviewsMap(body) {
        const DEFAULT_TRUST_ITEMS = [
          '100% Guaranteed Departures',
          '2–4 Hr Response Time',
          'Licensed Local Nepal Guides'
        ];
        const REVIEW_BADGE_PRESETS = [
          'Verified Traveler',
          'Verified Trekker',
          'TripAdvisor',
          'Google Review'
        ];

        const mapResolved = resolveUrl(draft.routeMapUrl);
        const mapTitlePh = `${draft.title || 'Package'} Route Map`;
        const mapIntroPh = 'Topographic route overview, key trail stops, and elevation checkpoints.';
        const bookingTitlePh = `Book ${draft.title || 'This Package'}`;
        const bookingBodyPh = 'Share your preferred travel dates, number of travellers, and any questions to confirm availability with our Kathmandu specialists.';
        const ctaBadgePh = 'PLAN YOUR HIMALAYAN EXPEDITION';
        const ctaHeadingPh = `Book ${draft.title || 'This Package'}`;
        const ctaBodyPh = 'Send your preferred dates, group size, and questions to confirm availability and custom itinerary options.';
        const reviews = Array.isArray(draft.tagsJson.pageReviews) ? draft.tagsJson.pageReviews : [];
        const trustItems = [0, 1, 2].map((i) =>
          (Array.isArray(draft.tagsJson.bookingTrustItems) && draft.tagsJson.bookingTrustItems[i] !== undefined)
            ? draft.tagsJson.bookingTrustItems[i]
            : ''
        );
        const activeTrustCount = trustItems.filter((t) => String(t || '').trim()).length;
        const hasBottomCta = Boolean(
          draft.tagsJson.bottomCta && (
            String(draft.tagsJson.bottomCta.title || '').trim() ||
            String(draft.tagsJson.bottomCta.body || '').trim()
          )
        );
        const totalVotes = reviews.reduce((sum, r) => sum + (Number(r.votes) || 0), 0);
        const allReviewsExpanded = reviews.length > 0 && reviews.every((_r, i) => expandedReviews.has(i));

        const getInitials = (name) => {
          const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
          if (!parts.length) return 'TR';
          if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
          return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
        };

        const buildReviewMetaChips = (rev) => {
          const chips = [];
          if (rev.country) chips.push(`<span class="pe-rev-chip">${esc(rev.country)}</span>`);
          if (rev.date) chips.push(`<span class="pe-rev-chip">${esc(rev.date)}</span>`);
          if (rev.guideName) chips.push(`<span class="pe-rev-chip pe-rev-chip-blue">Guide: ${esc(rev.guideName)}</span>`);
          const v = Number(rev.votes || 0);
          if (v > 0) chips.push(`<span class="pe-rev-chip pe-rev-chip-gold">${v} helpful</span>`);
          return chips.join('');
        };

        const renderTrustPreviewHtml = () => {
          const visible = trustItems.map((t, idx) => String(t || '').trim() || DEFAULT_TRUST_ITEMS[idx]);
          return visible.map((t) => `
            <span class="pe-rm-live-trust-item">
              <span class="pe-rm-check-dot" aria-hidden="true">&#10003;</span>
              <span>${esc(t)}</span>
            </span>
          `).join('');
        };

        const renderDarkTrustHtml = () => {
          const visible = trustItems.map((t, idx) => String(t || '').trim() || DEFAULT_TRUST_ITEMS[idx]);
          return visible.map((t) => `<span>&#10003; ${esc(t)}</span>`).join('');
        };

        body.innerHTML = `
          <!-- Top Status Summary Strip -->
          <div class="pe-dp-summary pe-rm-summary">
            <div class="pe-dp-stat">
              <span class="pe-dp-stat-kicker">Route Map</span>
              <div class="pe-dp-stat-val-row">
                <span class="pe-dp-stat-val" id="pe-rm-stat-map">${mapResolved ? 'Map Attached' : 'Not Set'}</span>
                <span class="pe-dp-mini-pill ${mapResolved ? 'is-green' : 'is-gold'}" id="pe-rm-stat-map-pill">${mapResolved ? 'Ready' : 'Optional'}</span>
              </div>
              <div class="pe-dp-stat-pills">
                <span class="pe-dp-mini-pill is-blue">#section-map</span>
              </div>
            </div>

            <div class="pe-dp-stat">
              <span class="pe-dp-stat-kicker">Booking CTAs</span>
              <div class="pe-dp-stat-val-row">
                <span class="pe-dp-stat-val">${activeTrustCount}/3 Trust Items</span>
                <span class="pe-dp-mini-pill ${hasBottomCta ? 'is-green' : ''}">${hasBottomCta ? '+ Bottom Dark CTA' : 'Mid-Page Banner'}</span>
              </div>
              <div class="pe-dp-stat-pills">
                <span class="pe-dp-mini-pill is-green">Enquire + WhatsApp</span>
              </div>
            </div>

            <div class="pe-dp-stat">
              <span class="pe-dp-stat-kicker">Customer Reviews</span>
              <div class="pe-dp-stat-val-row">
                <span class="pe-dp-stat-val">${reviews.length} ${reviews.length === 1 ? 'Review' : 'Reviews'}</span>
                <span class="pe-dp-mini-pill is-gold">&#9733; 5.0 Showcase</span>
              </div>
              <div class="pe-dp-stat-pills">
                <span class="pe-dp-mini-pill">${totalVotes} helpful votes</span>
              </div>
            </div>
          </div>

          <!-- Card 1: Route Map & Topographic Studio -->
          <div class="pe-card">
            <div class="pe-card-head">
              <div class="pe-card-title-row">
                <span class="pe-rm-head-icon pe-rm-icon-blue" aria-hidden="true">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="1 6 1 22 8 18 16 22 23 18 23 2 16 6 8 2 1 6"/><line x1="8" y1="2" x2="8" y2="18"/><line x1="16" y1="6" x2="16" y2="22"/></svg>
                </span>
                <h4 class="pe-card-title" style="border-left:none;padding-left:0;">Route Map &amp; Topographic Overview</h4>
                <span class="pe-count-badge ${mapResolved ? '' : 'pe-count-badge-amber'}" id="pe-rm-map-badge">${mapResolved ? 'Image Linked' : 'No Map'}</span>
              </div>
              <div class="actions-row">
                ${mapResolved ? '<button type="button" id="pe-clear-map" class="btn btn-outline btn-xs">Clear</button>' : ''}
                <button type="button" id="pe-pick-map" class="btn btn-teal btn-xs">Choose Map Media</button>
              </div>
            </div>

            <div class="pe-rm-map-grid">
              <div class="pe-rm-map-stage">
                <div class="pe-rm-map-canvas ${mapResolved ? 'has-map' : ''}" id="pe-rm-map-canvas">
                  ${mapResolved ? `
                    <img id="pe-rm-map-img" src="${esc(mapResolved)}" alt="Route map preview">
                    <div class="pe-rm-map-overlay-actions">
                      <button type="button" id="pe-rm-enlarge-btn" class="pe-rm-map-pill-btn">
                        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/></svg>
                        Inspect Fullscreen
                      </button>
                    </div>
                  ` : `
                    <button type="button" id="pe-rm-empty-pick" class="pe-rm-map-empty">
                      <span class="pe-rm-map-empty-icon" aria-hidden="true">
                        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polygon points="1 6 1 22 8 18 16 22 23 18 23 2 16 6 8 2 1 6"/><line x1="8" y1="2" x2="8" y2="18"/><line x1="16" y1="6" x2="16" y2="22"/></svg>
                      </span>
                      <strong>No Route Map Selected</strong>
                      <span>Click to pick a high-resolution topographic map from Media Library</span>
                    </button>
                  `}
                </div>
                <div class="pe-rm-map-caption">
                  <div class="pe-rm-map-caption-title" id="pe-rm-map-cap-title">${esc(draft.tagsJson.routeMap.title || mapTitlePh)}</div>
                  <div class="pe-rm-map-caption-sub" id="pe-rm-map-cap-sub">${esc(draft.tagsJson.routeMap.subtitle || mapIntroPh)}</div>
                </div>
              </div>

              <div class="pe-rm-map-fields">
                <div class="field">
                  <label for="pe-map-url">Route Map Image URL / Path</label>
                  <div class="pe-rm-input-group">
                    <input id="pe-map-url" type="text" value="${esc(draft.routeMapUrl)}" placeholder="images/maps/everest-route-map.webp">
                    <button type="button" id="pe-pick-map-inline" class="btn btn-outline btn-xs">Browse</button>
                  </div>
                </div>
                <div class="field">
                  <label for="pe-map-title">Map Section Title</label>
                  <input id="pe-map-title" type="text" value="${esc(draft.tagsJson.routeMap.title || '')}" placeholder="${esc(mapTitlePh)}">
                </div>
                <div class="field">
                  <label for="pe-map-intro">Map Section Intro</label>
                  <textarea id="pe-map-intro" rows="3" placeholder="${esc(mapIntroPh)}">${esc(draft.tagsJson.routeMap.subtitle || '')}</textarea>
                </div>
                <div class="pe-rm-map-hint">
                  <strong>Tip:</strong> Landscape topographic maps (16:10 or 16:9, &ge;1400px wide) render sharpest inside the public full-screen map lightbox.
                </div>
              </div>
            </div>
          </div>

          <!-- Card 2: Mid-Page Booking CTA & Optional Bottom Dark CTA -->
          <div class="pe-card">
            <div class="pe-card-head">
              <div class="pe-card-title-row">
                <span class="pe-rm-head-icon pe-rm-icon-green" aria-hidden="true">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/><path d="M9 16l2 2 4-4"/></svg>
                </span>
                <h4 class="pe-card-title" style="border-left:none;padding-left:0;">Mid-Page Booking Call-to-Action</h4>
                <span class="pe-count-badge">#section-booking</span>
              </div>
              <button type="button" id="pe-reset-trust" class="btn btn-outline btn-xs">Reset Default Trust Items</button>
            </div>

            <div class="pe-rm-booking-grid">
              <!-- Left: Editor Controls -->
              <div class="pe-rm-booking-editor">
                <div class="pe-sec-label-blue">BOOKING BANNER COPY</div>
                <div class="field">
                  <label for="pe-book-title">Booking Section Title</label>
                  <input id="pe-book-title" type="text" value="${esc(draft.tagsJson.bookingBanner.title || '')}" placeholder="${esc(bookingTitlePh)}">
                </div>
                <div class="field">
                  <label for="pe-book-body">Booking Section Paragraph</label>
                  <textarea id="pe-book-body" rows="3" placeholder="${esc(bookingBodyPh)}">${esc(draft.tagsJson.bookingBanner.body || '')}</textarea>
                </div>
                <div class="field">
                  <label>Trust Checkmarks (3 Highlights shown below CTA buttons)</label>
                  <div class="pe-rm-trust-stack">
                    ${[0, 1, 2].map((i) => `
                      <div class="pe-rm-trust-row">
                        <span class="pe-rm-trust-check" aria-hidden="true">&#10003;</span>
                        <input type="text" class="pe-btrust-inp" data-idx="${i}" value="${esc(trustItems[i])}" placeholder="${esc(DEFAULT_TRUST_ITEMS[i])}">
                      </div>
                    `).join('')}
                  </div>
                </div>
              </div>

              <!-- Right: Live Conversion Banner Preview -->
              <div class="pe-rm-live-cta-wrap">
                <div class="pe-rm-live-kicker">
                  <span class="pe-rm-live-dot" aria-hidden="true"></span>
                  LIVE WEBSITE PREVIEW
                </div>
                <div class="pe-rm-live-cta">
                  <div class="pe-rm-live-badge">EBC GOLD-STANDARD BOOKING CTA</div>
                  <h5 class="pe-rm-live-title" id="pe-rm-live-title">${esc(draft.tagsJson.bookingBanner.title || bookingTitlePh)}</h5>
                  <p class="pe-rm-live-body" id="pe-rm-live-body">${esc(draft.tagsJson.bookingBanner.body || bookingBodyPh)}</p>
                  <div class="pe-rm-live-btns">
                    <span class="pe-pill-emerald">Enquire Now</span>
                    <span class="pe-pill-wa">Chat on WhatsApp</span>
                  </div>
                  <div class="pe-rm-live-trust" id="pe-rm-live-trust">
                    ${renderTrustPreviewHtml()}
                  </div>
                </div>
              </div>
            </div>

            <details class="pe-optional-details pe-rm-dark-details" ${hasBottomCta ? 'open' : ''}>
              <summary>
                <span>Optional Bottom Dark Gradient CTA (Trek Pages &bull; #section-faqs Bottom)</span>
                <span class="pe-dp-mini-pill ${hasBottomCta ? 'is-green' : ''}">${hasBottomCta ? 'Configured' : 'Optional'}</span>
              </summary>
              <div class="pe-cta-dark-card">
                <div class="pe-rm-dark-grid">
                  <div class="field">
                    <div class="pe-sec-label-dark">BOTTOM CTA KICKER PILL</div>
                    <input id="pe-bcta-badge" type="text" class="pe-dark-input" value="${esc(draft.tagsJson.bottomCta.badge || '')}" placeholder="${esc(ctaBadgePh)}">
                  </div>
                  <div class="field">
                    <div class="pe-sec-label-dark">BOTTOM CTA HEADING</div>
                    <input id="pe-bcta-title" type="text" class="pe-dark-input" value="${esc(draft.tagsJson.bottomCta.title || '')}" placeholder="${esc(ctaHeadingPh)}">
                  </div>
                </div>
                <div class="field" style="margin-top:10px;">
                  <div class="pe-sec-label-dark">BOTTOM CTA BODY COPY</div>
                  <textarea id="pe-bcta-body" rows="2" class="pe-dark-input" placeholder="${esc(ctaBodyPh)}">${esc(draft.tagsJson.bottomCta.body || '')}</textarea>
                </div>
                <div class="pe-dark-checks" id="pe-rm-dark-checks">
                  ${renderDarkTrustHtml()}
                </div>
              </div>
            </details>
          </div>

          <!-- Card 3: Customer Reviews & Stories (#section-reviews) -->
          <div class="pe-card">
            <div class="pe-card-head">
              <div class="pe-card-title-row">
                <span class="pe-rm-head-icon pe-rm-icon-gold" aria-hidden="true">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>
                </span>
                <h4 class="pe-card-title" style="border-left:none;padding-left:0;">Customer Reviews &amp; Stories</h4>
                <span class="pe-count-badge">${reviews.length} ${reviews.length === 1 ? 'Review' : 'Reviews'}</span>
              </div>
              <div class="actions-row">
                ${reviews.length > 1 ? `<button type="button" id="pe-rev-toggle-all" class="btn btn-outline btn-xs">${allReviewsExpanded ? 'Collapse All' : 'Expand All'}</button>` : ''}
                <button type="button" id="pe-add-review" class="btn btn-teal btn-xs">+ Add Review</button>
              </div>
            </div>

            <div class="pe-subhead-strip">
              <div class="field">
                <label for="pe-sec-rev-t">Reviews Section Heading (&lt;h2&gt; on page)</label>
                <input id="pe-sec-rev-t" type="text" value="${esc(draft.tagsJson.sectionHeadings.reviewsTitle || '')}" placeholder="e.g. Customer Reviews & Verified Stories">
              </div>
            </div>

            ${reviews.length > 1 ? `
              <div class="pe-day-jump-bar" aria-label="Jump to Review">
                ${reviews.map((rev, idx) => `
                  <button type="button" class="pe-day-jump-pill ${expandedReviews.has(idx) ? 'is-open' : ''}" data-jump-rev="${idx}">
                    #${idx + 1} ${esc((rev.name || 'Traveler').split(/\s+/)[0])}
                  </button>
                `).join('')}
              </div>
            ` : ''}

            <div class="pe-rev-list">
              ${reviews.length ? reviews.map((rev, idx) => {
                const isOpen = expandedReviews.has(idx);
                return `
                  <div class="pe-rev-card ${isOpen ? 'is-open' : ''}" id="pe-rev-card-${idx}">
                    <div class="pe-rev-head" data-toggle-rev="${idx}" role="button" tabindex="0" aria-expanded="${isOpen ? 'true' : 'false'}">
                      <div class="pe-rev-head-left">
                        <span class="pe-review-avatar" data-rev-avatar="${idx}">${esc(getInitials(rev.name))}</span>
                        <div class="pe-rev-head-info">
                          <div class="pe-rev-head-top">
                            <strong class="pe-rev-name-txt" data-rev-name-txt="${idx}">${esc(rev.name || `Review #${idx + 1}`)}</strong>
                            <span class="pe-rev-stars" aria-label="5 out of 5 stars">&#9733;&#9733;&#9733;&#9733;&#9733;</span>
                            <span class="pe-review-badge" data-rev-badge-txt="${idx}">${esc(rev.badge || 'Verified Traveler')}</span>
                          </div>
                          <div class="pe-rev-headline-preview" data-rev-headline-txt="${idx}">${esc(rev.title || (rev.body ? rev.body.slice(0, 90) : 'Click to edit traveler story...'))}</div>
                          <div class="pe-rev-chips" data-rev-chips="${idx}">${buildReviewMetaChips(rev)}</div>
                        </div>
                      </div>
                      <div class="pe-rev-head-actions">
                        <button type="button" class="btn btn-outline btn-xs pe-rev-up" data-idx="${idx}" ${idx === 0 ? 'disabled' : ''} title="Move review up">&uarr;</button>
                        <button type="button" class="btn btn-outline btn-xs pe-rev-down" data-idx="${idx}" ${idx === reviews.length - 1 ? 'disabled' : ''} title="Move review down">&darr;</button>
                        <button type="button" class="btn btn-outline btn-xs pe-rev-dup" data-idx="${idx}" title="Duplicate review">Copy</button>
                        <button type="button" class="btn btn-danger btn-xs pe-rev-del" data-idx="${idx}" title="Remove review">&times;</button>
                        <span class="pe-day-chevron" aria-hidden="true">&#9662;</span>
                      </div>
                    </div>

                    <div class="pe-rev-body-panel" ${isOpen ? '' : 'hidden'}>
                      <div class="pe-rev-group">
                        <div class="form-grid-4">
                          <div class="field"><label>Reviewer Name</label><input type="text" class="pe-rev-name" data-idx="${idx}" value="${esc(rev.name || '')}" placeholder="Amelia K."></div>
                          <div class="field"><label>Country / Location</label><input type="text" class="pe-rev-country" data-idx="${idx}" value="${esc(rev.country || '')}" placeholder="United Kingdom"></div>
                          <div class="field"><label>Review Date</label><input type="text" class="pe-rev-date" data-idx="${idx}" value="${esc(rev.date || '')}" placeholder="October 2025"></div>
                          <div class="field">
                            <label>Verification Badge</label>
                            <input type="text" class="pe-rev-badge" data-idx="${idx}" value="${esc(rev.badge || '')}" placeholder="Verified Traveler" list="pe-rev-badge-list">
                          </div>
                        </div>
                        <div class="pe-rev-badge-presets">
                          <span class="pe-rev-preset-label">Quick badge:</span>
                          ${REVIEW_BADGE_PRESETS.map((b) => `
                            <button type="button" class="pe-rev-preset-btn ${(rev.badge || 'Verified Traveler') === b ? 'is-active' : ''}" data-rev-preset-idx="${idx}" data-rev-preset-val="${esc(b)}">${esc(b)}</button>
                          `).join('')}
                        </div>
                      </div>

                      <div class="pe-rev-group-row">
                        <div class="field" style="grid-column:span 2;"><label>Review Headline</label><input type="text" class="pe-rev-title" data-idx="${idx}" value="${esc(rev.title || '')}" placeholder="Unforgettable Himalayan sunrise & attentive guide..."></div>
                        <div class="field"><label>Trip Taken</label><input type="text" class="pe-rev-trip" data-idx="${idx}" value="${esc(rev.tripTitle || '')}" placeholder="${esc(draft.title || '')}"></div>
                        <div class="field"><label>Guide Name</label><input type="text" class="pe-rev-guide" data-idx="${idx}" value="${esc(rev.guideName || '')}" placeholder="Bikram Tharu"></div>
                      </div>

                      <div class="pe-rev-quote-row">
                        <div class="field">
                          <label>Traveler Review Body</label>
                          <textarea rows="3" class="pe-rev-body" data-idx="${idx}" placeholder="Share the traveler's detailed story, guide feedback, and highlight moments...">${esc(rev.body || '')}</textarea>
                        </div>
                        <div class="field pe-rev-votes-box">
                          <label>Helpful Votes</label>
                          <input type="number" min="0" class="pe-rev-votes" data-idx="${idx}" value="${Number(rev.votes || 0)}">
                          <span class="pe-rev-votes-hint">Shown as "Helpful (N)" on package page</span>
                        </div>
                      </div>
                    </div>
                  </div>
                `;
              }).join('') : `
                <div class="pe-empty-strip pe-rm-empty-reviews">
                  <div>
                    <strong>No customer reviews added yet</strong>
                    <p>Add verified traveler stories to build trust on this package page.</p>
                  </div>
                  <button type="button" id="pe-add-review-empty" class="btn btn-teal btn-xs">+ Add First Review</button>
                </div>
              `}
            </div>

            <datalist id="pe-rev-badge-list">
              ${REVIEW_BADGE_PRESETS.map((b) => `<option value="${esc(b)}"></option>`).join('')}
            </datalist>
          </div>
        `;

        // Helper: Open Fullscreen Map Lightbox
        const openMapLightbox = (src, title) => {
          if (!src) return;
          const existing = document.getElementById('pe-map-lightbox');
          if (existing) existing.remove();
          const lb = document.createElement('div');
          lb.id = 'pe-map-lightbox';
          lb.className = 'pe-map-lightbox';
          lb.setAttribute('role', 'dialog');
          lb.setAttribute('aria-modal', 'true');
          lb.innerHTML = `
            <div class="pe-map-lightbox-card">
              <div class="pe-map-lightbox-head">
                <strong>${esc(title || mapTitlePh)}</strong>
                <button type="button" class="icon-btn" id="pe-lb-close" aria-label="Close map preview">&times;</button>
              </div>
              <div class="pe-map-lightbox-body">
                <img src="${esc(src)}" alt="${esc(title || 'Route map full preview')}">
              </div>
            </div>
          `;
          document.body.appendChild(lb);
          const closeLb = () => lb.remove();
          lb.querySelector('#pe-lb-close').addEventListener('click', closeLb);
          lb.addEventListener('click', (ev) => { if (ev.target === lb) closeLb(); });
        };

        // Route Map Picker helper
        const triggerMapPicker = () => {
          window.NutSectionEditor.openMediaPicker({
            api,
            toast,
            esc,
            onSelect: (picked) => {
              draft.routeMapUrl = picked;
              draft.tagsJson.routeMap.imageUrl = picked;
              renderTabReviewsMap(body);
            }
          });
        };

        body.querySelector('#pe-pick-map').addEventListener('click', triggerMapPicker);
        const inlinePickBtn = body.querySelector('#pe-pick-map-inline');
        if (inlinePickBtn) inlinePickBtn.addEventListener('click', triggerMapPicker);
        const emptyPickBtn = body.querySelector('#pe-rm-empty-pick');
        if (emptyPickBtn) emptyPickBtn.addEventListener('click', triggerMapPicker);

        const clearMapBtn = body.querySelector('#pe-clear-map');
        if (clearMapBtn) {
          clearMapBtn.addEventListener('click', () => {
            draft.routeMapUrl = '';
            draft.tagsJson.routeMap.imageUrl = '';
            renderTabReviewsMap(body);
          });
        }

        const enlargeBtn = body.querySelector('#pe-rm-enlarge-btn');
        if (enlargeBtn) {
          enlargeBtn.addEventListener('click', () => {
            openMapLightbox(resolveUrl(draft.routeMapUrl), draft.tagsJson.routeMap.title || mapTitlePh);
          });
        }

        body.querySelector('#pe-map-url').addEventListener('input', (e) => {
          draft.routeMapUrl = e.target.value;
          draft.tagsJson.routeMap.imageUrl = e.target.value;
        });
        body.querySelector('#pe-map-url').addEventListener('change', () => {
          renderTabReviewsMap(body);
        });
        body.querySelector('#pe-map-title').addEventListener('input', (e) => {
          draft.tagsJson.routeMap.title = e.target.value;
          const cap = body.querySelector('#pe-rm-map-cap-title');
          if (cap) cap.textContent = e.target.value.trim() || mapTitlePh;
        });
        body.querySelector('#pe-map-intro').addEventListener('input', (e) => {
          draft.tagsJson.routeMap.subtitle = e.target.value;
          const cap = body.querySelector('#pe-rm-map-cap-sub');
          if (cap) cap.textContent = e.target.value.trim() || mapIntroPh;
        });

        // Booking Banner & Optional Bottom CTA listeners (with live preview sync)
        const syncLiveTrust = () => {
          const liveTrust = body.querySelector('#pe-rm-live-trust');
          const darkChecks = body.querySelector('#pe-rm-dark-checks');
          const vals = [0, 1, 2].map((i) =>
            String((draft.tagsJson.bookingTrustItems && draft.tagsJson.bookingTrustItems[i]) || '').trim() || DEFAULT_TRUST_ITEMS[i]
          );
          if (liveTrust) {
            liveTrust.innerHTML = vals.map((t) => `
              <span class="pe-rm-live-trust-item">
                <span class="pe-rm-check-dot" aria-hidden="true">&#10003;</span>
                <span>${esc(t)}</span>
              </span>
            `).join('');
          }
          if (darkChecks) {
            darkChecks.innerHTML = vals.map((t) => `<span>&#10003; ${esc(t)}</span>`).join('');
          }
        };

        body.querySelector('#pe-book-title').addEventListener('input', (e) => {
          draft.tagsJson.bookingBanner.title = e.target.value;
          const el = body.querySelector('#pe-rm-live-title');
          if (el) el.textContent = e.target.value.trim() || bookingTitlePh;
        });
        body.querySelector('#pe-book-body').addEventListener('input', (e) => {
          draft.tagsJson.bookingBanner.body = e.target.value;
          const el = body.querySelector('#pe-rm-live-body');
          if (el) el.textContent = e.target.value.trim() || bookingBodyPh;
        });
        body.querySelectorAll('.pe-btrust-inp').forEach((inp) => {
          inp.addEventListener('input', (e) => {
            if (!Array.isArray(draft.tagsJson.bookingTrustItems)) draft.tagsJson.bookingTrustItems = ['', '', ''];
            draft.tagsJson.bookingTrustItems[Number(e.target.dataset.idx)] = e.target.value;
            syncLiveTrust();
          });
        });
        body.querySelector('#pe-reset-trust').addEventListener('click', () => {
          draft.tagsJson.bookingTrustItems = [...DEFAULT_TRUST_ITEMS];
          renderTabReviewsMap(body);
        });
        body.querySelector('#pe-bcta-badge').addEventListener('input', (e) => {
          draft.tagsJson.bottomCta.badge = e.target.value;
        });
        body.querySelector('#pe-bcta-title').addEventListener('input', (e) => {
          draft.tagsJson.bottomCta.title = e.target.value;
        });
        body.querySelector('#pe-bcta-body').addEventListener('input', (e) => {
          draft.tagsJson.bottomCta.body = e.target.value;
        });

        // Customer Reviews listeners
        body.querySelector('#pe-sec-rev-t').addEventListener('input', (e) => {
          draft.tagsJson.sectionHeadings.reviewsTitle = e.target.value;
        });

        const addNewReview = () => {
          if (!Array.isArray(draft.tagsJson.pageReviews)) draft.tagsJson.pageReviews = [];
          const newIdx = draft.tagsJson.pageReviews.length;
          draft.tagsJson.pageReviews.push({
            name: '',
            country: '',
            date: '',
            badge: 'Verified Traveler',
            title: '',
            tripTitle: draft.title || '',
            body: '',
            guideName: '',
            votes: 0
          });
          expandedReviews.add(newIdx);
          renderShell();
          const newCard = document.getElementById(`pe-rev-card-${newIdx}`);
          if (newCard) newCard.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        };

        body.querySelector('#pe-add-review').addEventListener('click', addNewReview);
        const addEmptyBtn = body.querySelector('#pe-add-review-empty');
        if (addEmptyBtn) addEmptyBtn.addEventListener('click', addNewReview);

        const toggleAllBtn = body.querySelector('#pe-rev-toggle-all');
        if (toggleAllBtn) {
          toggleAllBtn.addEventListener('click', () => {
            if (allReviewsExpanded) expandedReviews.clear();
            else reviews.forEach((_r, i) => expandedReviews.add(i));
            renderTabReviewsMap(body);
          });
        }

        // Jump pills
        body.querySelectorAll('[data-jump-rev]').forEach((pill) => {
          pill.addEventListener('click', () => {
            const idx = Number(pill.dataset.jumpRev);
            expandedReviews.add(idx);
            renderTabReviewsMap(body);
            const card = document.getElementById(`pe-rev-card-${idx}`);
            if (card) card.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
          });
        });

        // Accordion toggle on header click
        body.querySelectorAll('[data-toggle-rev]').forEach((head) => {
          const toggle = () => {
            const idx = Number(head.dataset.toggleRev);
            if (expandedReviews.has(idx)) expandedReviews.delete(idx);
            else expandedReviews.add(idx);
            renderTabReviewsMap(body);
          };
          head.addEventListener('click', (ev) => {
            if (ev.target.closest('button')) return;
            toggle();
          });
          head.addEventListener('keydown', (ev) => {
            if (ev.key === 'Enter' || ev.key === ' ') {
              ev.preventDefault();
              toggle();
            }
          });
        });

        // Live header sync helper for a review card
        const syncReviewHeader = (idx) => {
          const rev = draft.tagsJson.pageReviews[idx];
          if (!rev) return;
          const av = body.querySelector(`[data-rev-avatar="${idx}"]`);
          const nm = body.querySelector(`[data-rev-name-txt="${idx}"]`);
          const bd = body.querySelector(`[data-rev-badge-txt="${idx}"]`);
          const hl = body.querySelector(`[data-rev-headline-txt="${idx}"]`);
          const ch = body.querySelector(`[data-rev-chips="${idx}"]`);
          if (av) av.textContent = getInitials(rev.name);
          if (nm) nm.textContent = rev.name || `Review #${idx + 1}`;
          if (bd) bd.textContent = rev.badge || 'Verified Traveler';
          if (hl) hl.textContent = rev.title || (rev.body ? rev.body.slice(0, 90) : 'Click to edit traveler story...');
          if (ch) ch.innerHTML = buildReviewMetaChips(rev);
        };

        body.querySelectorAll('.pe-rev-name').forEach((inp) => inp.addEventListener('input', (e) => {
          const idx = Number(e.target.dataset.idx);
          draft.tagsJson.pageReviews[idx].name = e.target.value;
          syncReviewHeader(idx);
        }));
        body.querySelectorAll('.pe-rev-country').forEach((inp) => inp.addEventListener('input', (e) => {
          const idx = Number(e.target.dataset.idx);
          draft.tagsJson.pageReviews[idx].country = e.target.value;
          syncReviewHeader(idx);
        }));
        body.querySelectorAll('.pe-rev-date').forEach((inp) => inp.addEventListener('input', (e) => {
          const idx = Number(e.target.dataset.idx);
          draft.tagsJson.pageReviews[idx].date = e.target.value;
          syncReviewHeader(idx);
        }));
        body.querySelectorAll('.pe-rev-badge').forEach((inp) => inp.addEventListener('input', (e) => {
          const idx = Number(e.target.dataset.idx);
          draft.tagsJson.pageReviews[idx].badge = e.target.value;
          syncReviewHeader(idx);
        }));
        body.querySelectorAll('[data-rev-preset-idx]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const idx = Number(btn.dataset.revPresetIdx);
            const val = btn.dataset.revPresetVal;
            draft.tagsJson.pageReviews[idx].badge = val;
            const inp = body.querySelector(`.pe-rev-badge[data-idx="${idx}"]`);
            if (inp) inp.value = val;
            body.querySelectorAll(`[data-rev-preset-idx="${idx}"]`).forEach((b) => {
              b.classList.toggle('is-active', b.dataset.revPresetVal === val);
            });
            syncReviewHeader(idx);
          });
        });
        body.querySelectorAll('.pe-rev-title').forEach((inp) => inp.addEventListener('input', (e) => {
          const idx = Number(e.target.dataset.idx);
          draft.tagsJson.pageReviews[idx].title = e.target.value;
          syncReviewHeader(idx);
        }));
        body.querySelectorAll('.pe-rev-trip').forEach((inp) => inp.addEventListener('input', (e) => {
          draft.tagsJson.pageReviews[Number(e.target.dataset.idx)].tripTitle = e.target.value;
        }));
        body.querySelectorAll('.pe-rev-guide').forEach((inp) => inp.addEventListener('input', (e) => {
          const idx = Number(e.target.dataset.idx);
          draft.tagsJson.pageReviews[idx].guideName = e.target.value;
          syncReviewHeader(idx);
        }));
        body.querySelectorAll('.pe-rev-body').forEach((inp) => inp.addEventListener('input', (e) => {
          const idx = Number(e.target.dataset.idx);
          draft.tagsJson.pageReviews[idx].body = e.target.value;
          syncReviewHeader(idx);
        }));
        body.querySelectorAll('.pe-rev-votes').forEach((inp) => inp.addEventListener('input', (e) => {
          const idx = Number(e.target.dataset.idx);
          draft.tagsJson.pageReviews[idx].votes = parseInt(e.target.value, 10) || 0;
          syncReviewHeader(idx);
        }));

        // Reorder, duplicate, delete review
        const swapReviews = (a, b) => {
          const arr = draft.tagsJson.pageReviews;
          if (a < 0 || b < 0 || a >= arr.length || b >= arr.length) return;
          const tmp = arr[a];
          arr[a] = arr[b];
          arr[b] = tmp;
          const aOpen = expandedReviews.has(a);
          const bOpen = expandedReviews.has(b);
          expandedReviews.delete(a);
          expandedReviews.delete(b);
          if (aOpen) expandedReviews.add(b);
          if (bOpen) expandedReviews.add(a);
          renderTabReviewsMap(body);
        };

        body.querySelectorAll('.pe-rev-up').forEach((btn) => {
          btn.addEventListener('click', () => {
            const idx = Number(btn.dataset.idx);
            swapReviews(idx, idx - 1);
          });
        });
        body.querySelectorAll('.pe-rev-down').forEach((btn) => {
          btn.addEventListener('click', () => {
            const idx = Number(btn.dataset.idx);
            swapReviews(idx, idx + 1);
          });
        });
        body.querySelectorAll('.pe-rev-dup').forEach((btn) => {
          btn.addEventListener('click', () => {
            const idx = Number(btn.dataset.idx);
            const copy = { ...draft.tagsJson.pageReviews[idx] };
            draft.tagsJson.pageReviews.splice(idx + 1, 0, copy);
            expandedReviews.add(idx + 1);
            renderShell();
          });
        });
        body.querySelectorAll('.pe-rev-del').forEach((btn) => {
          btn.addEventListener('click', () => {
            const idx = Number(btn.dataset.idx);
            draft.tagsJson.pageReviews.splice(idx, 1);
            const nextExpanded = new Set();
            expandedReviews.forEach((i) => {
              if (i < idx) nextExpanded.add(i);
              else if (i > idx) nextExpanded.add(i - 1);
            });
            expandedReviews = nextExpanded;
            renderShell();
          });
        });
      }

      // -----------------------------------------------------------------------
      // TAB 9: FAQs (Category Tabs), SEO & You Might Also Like
      // -----------------------------------------------------------------------
      function renderTabFaqsSeo(body) {
        if (!Array.isArray(draft.tagsJson.faqGroups)) draft.tagsJson.faqGroups = [];
        const groups = draft.tagsJson.faqGroups;
        if (activeFaqCatIdx >= groups.length) activeFaqCatIdx = Math.max(0, groups.length - 1);
        const currentGroup = groups[activeFaqCatIdx] || null;
        const currentItems = (currentGroup && Array.isArray(currentGroup.items)) ? currentGroup.items : [];
        const totalFaqs = groups.reduce((s, g) => s + ((g.items && g.items.length) || 0), 0);

        const seo = draft.seo;
        const defaultSerpTitle = `${draft.title || 'Package Title'} — Nepal Unique Treks`;
        const defaultSerpUrl = `https://www.nepaluniquetreks.com/${getFolder()}/${draft.slug || 'package'}/`;
        const defaultSerpDesc = draft.heroSummary || 'Tailor-made Himalayan treks and tours with Nepal Unique Treks.';
        const serpTitle = seo.metaTitle || defaultSerpTitle;
        const serpUrl = seo.canonicalUrl || defaultSerpUrl;
        const serpDesc = seo.metaDescription || defaultSerpDesc;

        const otherPackages = (options.packages || []).filter((op) => op.id !== draft.id);
        const pkgMap = new Map(otherPackages.map((op) => [op.id, op]));

        const getPkgThumb = (op) => {
          const g0 = op && Array.isArray(op.galleries) && op.galleries[0];
          const raw = g0 && g0.media ? (g0.media.legacyLocalPath || g0.media.secureUrl || '') : '';
          return resolveUrl(raw);
        };

        const formatSerpBreadcrumb = (urlStr) => {
          try {
            const u = new URL(urlStr);
            const segs = u.pathname.split('/').filter(Boolean);
            return segs.length ? `${u.hostname.replace(/^www\./, '')} › ${segs.join(' › ')}` : u.hostname.replace(/^www\./, '');
          } catch (_e) {
            return String(urlStr || '').replace(/^https?:\/\//i, '').replace(/\/+$/, '');
          }
        };

        const computeSeoMetrics = () => {
          const mt = String(seo.metaTitle || '').trim();
          const md = String(seo.metaDescription || '').trim();
          const cu = String(seo.canonicalUrl || '').trim();
          const kw = String(seo.keywords || '').split(',').map((s) => s.trim()).filter(Boolean);

          const mtState = !mt ? 'empty' : (mt.length < 30 ? 'short' : (mt.length <= 70 ? 'ideal' : 'long'));
          const mdState = !md ? 'empty' : (md.length < 70 ? 'short' : (md.length <= 160 ? 'ideal' : 'long'));

          const checks = [
            { ok: mt.length >= 30 && mt.length <= 70, label: 'Meta title (30–70 chars)' },
            { ok: md.length >= 70 && md.length <= 160, label: 'Meta description (70–160 chars)' },
            { ok: !cu || /^https?:\/\/.+/i.test(cu), label: cu ? 'Custom canonical URL valid' : 'Auto canonical URL active' },
            { ok: kw.length >= 2, label: kw.length ? `${kw.length} focus keyword${kw.length === 1 ? '' : 's'} set` : 'Add 2+ focus keywords' },
            { ok: totalFaqs >= 3, label: totalFaqs >= 3 ? `FAQPage schema ready (${totalFaqs} Qs)` : 'Add 3+ FAQs for rich results' }
          ];
          const score = checks.filter((c) => c.ok).length;
          return { mt, md, cu, kw, mtState, mdState, checks, score };
        };

        const meterMeta = (len, max, state) => {
          const pct = Math.min(100, Math.round((len / max) * 100));
          const map = {
            empty: { cls: '', text: 'Using fallback' },
            short: { cls: 'is-warn', text: 'Too short' },
            ideal: { cls: 'is-ideal', text: 'Optimal' },
            long: { cls: 'is-bad', text: 'Too long' }
          };
          const m = map[state] || map.empty;
          return { pct, cls: m.cls, text: m.text };
        };

        const sm = computeSeoMetrics();
        const mtM = meterMeta(sm.mt.length, 70, sm.mtState);
        const mdM = meterMeta(sm.md.length, 160, sm.mdState);
        const allFaqsExpanded = currentItems.length > 0 && currentItems.every((_f, i) => expandedFaqIndices.has(i));

        const buildSelectedTrayHtml = () => {
          const selIds = draft.recommendedPackageIds.slice(0, 4);
          return [0, 1, 2, 3].map((slotIdx) => {
            const pid = selIds[slotIdx];
            const op = pid ? pkgMap.get(pid) : null;
            if (!op) {
              return `
                <div class="pe-rec-slot is-empty">
                  <span class="pe-rec-slot-num">#${slotIdx + 1}</span>
                  <span class="pe-rec-slot-empty-txt">Open Slot &mdash; pick below</span>
                </div>
              `;
            }
            const thumb = getPkgThumb(op);
            const priceTxt = op.startingPriceUsd ? `$${Number(op.startingPriceUsd).toLocaleString()}` : 'Custom';
            return `
              <div class="pe-rec-slot is-filled">
                <div class="pe-rec-slot-thumb">
                  ${thumb ? `<img src="${esc(thumb)}" alt="${esc(op.title)}" loading="lazy">` : '<div class="pe-rec-thumb-ph">&#9968;</div>'}
                  <span class="pe-rec-slot-num">#${slotIdx + 1}</span>
                </div>
                <div class="pe-rec-slot-info">
                  <div class="pe-rec-slot-title" title="${esc(op.title)}">${esc(op.title)}</div>
                  <div class="pe-rec-slot-meta">${Number(op.durationDays || 1)}d &bull; ${esc(priceTxt)}</div>
                </div>
                <div class="pe-rec-slot-actions">
                  <button type="button" class="btn btn-outline btn-xs pe-rec-move" data-slot="${slotIdx}" data-dir="-1" title="Move left" ${slotIdx === 0 ? 'disabled' : ''}>&larr;</button>
                  <button type="button" class="btn btn-outline btn-xs pe-rec-move" data-slot="${slotIdx}" data-dir="1" title="Move right" ${slotIdx >= selIds.length - 1 ? 'disabled' : ''}>&rarr;</button>
                  <button type="button" class="btn btn-danger btn-xs pe-rec-rm" data-id="${op.id}" title="Remove">&times;</button>
                </div>
              </div>
            `;
          }).join('');
        };

        const buildPickerCardsHtml = () => {
          const q = recSearchQuery.trim().toLowerCase();
          const filtered = otherPackages.filter((op) => {
            if (recTypeFilter === 'SELECTED' && !draft.recommendedPackageIds.includes(op.id)) return false;
            if (recTypeFilter !== 'ALL' && recTypeFilter !== 'SELECTED' && op.type !== recTypeFilter) return false;
            if (q) {
              const hay = `${op.title || ''} ${op.slug || ''} ${(op.destination && op.destination.name) || ''}`.toLowerCase();
              if (!hay.includes(q)) return false;
            }
            return true;
          });
          if (!filtered.length) {
            return '<div class="pe-empty-strip" style="grid-column:1/-1;">No matching packages found. Try clearing the search or filter.</div>';
          }
          return filtered.slice(0, 80).map((op) => {
            const checked = draft.recommendedPackageIds.includes(op.id);
            const orderIdx = checked ? draft.recommendedPackageIds.indexOf(op.id) + 1 : 0;
            const thumb = getPkgThumb(op);
            const destName = (op.destination && op.destination.name) || 'Nepal';
            const typeLbl = op.type === 'PEAK_CLIMB' ? 'PEAK' : (op.type || 'TREK');
            const priceTxt = op.startingPriceUsd ? `$${Number(op.startingPriceUsd).toLocaleString()}` : 'Quote';
            return `
              <button type="button" class="pe-rec-card ${checked ? 'is-checked' : ''}" data-rec-toggle="${op.id}" aria-pressed="${checked ? 'true' : 'false'}">
                <div class="pe-rec-card-thumb">
                  ${thumb ? `<img src="${esc(thumb)}" alt="${esc(op.title)}" loading="lazy">` : '<div class="pe-rec-thumb-ph">&#9968;</div>'}
                </div>
                <div class="pe-rec-card-body">
                  <div class="pe-rec-card-title">${esc(op.title)}</div>
                  <div class="pe-rec-card-meta">
                    <span class="pe-rec-type-tag">${esc(typeLbl)}</span>
                    <span>${esc(destName)}</span>
                    <span>&bull; ${Number(op.durationDays || 1)}d</span>
                    <span>&bull; ${esc(priceTxt)}</span>
                  </div>
                </div>
                <span class="pe-rec-check-circle" aria-hidden="true">${checked ? `#${orderIdx}` : '+'}</span>
              </button>
            `;
          }).join('');
        };

        const countFilteredPackages = () => {
          const q = recSearchQuery.trim().toLowerCase();
          return otherPackages.filter((op) => {
            if (recTypeFilter === 'SELECTED' && !draft.recommendedPackageIds.includes(op.id)) return false;
            if (recTypeFilter !== 'ALL' && recTypeFilter !== 'SELECTED' && op.type !== recTypeFilter) return false;
            if (q) {
              const hay = `${op.title || ''} ${op.slug || ''} ${(op.destination && op.destination.name) || ''}`.toLowerCase();
              if (!hay.includes(q)) return false;
            }
            return true;
          }).length;
        };

        body.innerHTML = `
          <!-- Top At-a-Glance Summary Strip -->
          <div class="pe-dp-summary">
            <div class="pe-dp-stat">
              <span class="pe-dp-stat-kicker">FAQ Knowledge Base</span>
              <div class="pe-dp-stat-val-row">
                <span class="pe-dp-stat-val">${totalFaqs} ${totalFaqs === 1 ? 'Question' : 'Questions'}</span>
                <div class="pe-dp-stat-pills">
                  <span class="pe-dp-mini-pill is-blue">${groups.length} ${groups.length === 1 ? 'Tab' : 'Tabs'}</span>
                  <span class="pe-dp-mini-pill ${totalFaqs >= 3 ? 'is-green' : 'is-gold'}">${totalFaqs >= 3 ? 'Schema Ready' : 'Add 3+ Qs'}</span>
                </div>
              </div>
            </div>
            <div class="pe-dp-stat">
              <span class="pe-dp-stat-kicker">SEO &amp; SERP Readiness</span>
              <div class="pe-dp-stat-val-row">
                <span class="pe-dp-stat-val" id="pe-fsr-seo-score">${sm.score}/5 Checks</span>
                <div class="pe-dp-stat-pills">
                  <span class="pe-dp-mini-pill ${sm.score >= 4 ? 'is-green' : 'is-gold'}" id="pe-fsr-seo-pill">${sm.score >= 4 ? 'Search Ready' : 'Needs Polish'}</span>
                </div>
              </div>
            </div>
            <div class="pe-dp-stat">
              <span class="pe-dp-stat-kicker">Related Packages Grid</span>
              <div class="pe-dp-stat-val-row">
                <span class="pe-dp-stat-val" id="pe-fsr-rec-val">${draft.recommendedPackageIds.length}/4 Picked</span>
                <div class="pe-dp-stat-pills">
                  <span class="pe-dp-mini-pill ${draft.recommendedPackageIds.length === 4 ? 'is-green' : 'is-blue'}" id="pe-fsr-rec-pill">${draft.recommendedPackageIds.length === 4 ? 'Full 4-Card Row' : `${4 - draft.recommendedPackageIds.length} Slots Open`}</span>
                </div>
              </div>
            </div>
          </div>

          <!-- Card 1: FAQs Studio (Mirrors Live EBC 2-Column Sidebar + Main Panel Layout) -->
          <div class="pe-card pe-faq-studio-card">
            <div class="pe-card-head">
              <div class="pe-card-title-row">
                <h4 class="pe-card-title">Frequently Asked Questions</h4>
                <span class="pe-count-badge">${groups.length} ${groups.length === 1 ? 'Category' : 'Categories'} &bull; ${totalFaqs} FAQs</span>
              </div>
              <div class="actions-row">
                <button type="button" id="pe-fill-faq-cats" class="btn btn-outline btn-xs">Load 6 EBC Categories</button>
                <button type="button" id="pe-add-faq-cat" class="btn btn-outline btn-xs">+ Add Category</button>
                <button type="button" id="pe-add-cat-faq" class="btn btn-teal btn-xs">+ Add Question</button>
              </div>
            </div>

            <!-- Live-Style Accent Heading Row -->
            <div class="pe-faq-heading-strip">
              <span class="pe-faq-accent-bar" aria-hidden="true"></span>
              <div class="field pe-faq-heading-field">
                <label for="pe-sec-faqs-t">Section Heading (&lt;h2&gt; on page)</label>
                <input id="pe-sec-faqs-t" type="text" value="${esc(draft.tagsJson.sectionHeadings.faqsTitle || '')}" placeholder="Frequently Asked Questions for ${esc(draft.title || 'Everest Base Camp Trek')}">
              </div>
            </div>

            ${groups.length ? `
              <!-- 2-Column Split Layout Mirroring /trek/everest-base-camp-trek/#section-faqs -->
              <div class="pe-faq-layout">
                <!-- Left Column: Vertical Category Navigation Sidebar Card -->
                <aside class="pe-faq-sidebar-card" aria-label="FAQ Categories">
                  <div class="pe-faq-sidebar-kicker">CATEGORIES (${groups.length})</div>
                  <div class="pe-faq-category-nav" role="tablist" aria-orientation="vertical">
                    ${groups.map((g, gi) => {
                      const isActive = gi === activeFaqCatIdx;
                      const cnt = (g.items && g.items.length) || 0;
                      return `
                        <div class="pe-faq-cat-row ${isActive ? 'active' : ''}">
                          <button type="button" class="pe-faq-category-btn ${isActive ? 'active' : ''}" data-gidx="${gi}" role="tab" aria-selected="${isActive ? 'true' : 'false'}">
                            <span class="pe-faq-cat-icon" data-gicon="${gi}">${getFaqCategoryIconSvg(g.key, g.label)}</span>
                            <span class="pe-faq-cat-lbl" data-glabel="${gi}">${esc(g.label || g.key || `Category ${gi + 1}`)}</span>
                            <span class="pe-faq-cat-cnt ${cnt === 0 ? 'is-empty' : ''}">${cnt}</span>
                          </button>
                          ${isActive && groups.length > 1 ? `
                            <div class="pe-faq-cat-reorder" aria-label="Reorder category">
                              <button type="button" id="pe-move-cat-up" class="pe-faq-mini-btn" title="Move category up" ${gi === 0 ? 'disabled' : ''}>&uarr;</button>
                              <button type="button" id="pe-move-cat-down" class="pe-faq-mini-btn" title="Move category down" ${gi >= groups.length - 1 ? 'disabled' : ''}>&darr;</button>
                            </div>
                          ` : ''}
                        </div>
                      `;
                    }).join('')}
                  </div>
                  <button type="button" id="pe-add-faq-cat-sidebar" class="pe-faq-sidebar-add">+ Add Category</button>
                </aside>

                <!-- Right Column: Main FAQ Panel -->
                <div class="pe-faq-main-panel">
                  ${currentGroup ? `
                    <div class="pe-faq-panel-header">
                      <div class="pe-faq-panel-header-left">
                        <span class="pe-faq-panel-icon" id="pe-fcat-header-icon">${getFaqCategoryIconSvg(currentGroup.key, currentGroup.label)}</span>
                        <div class="pe-faq-panel-title-wrap">
                          <h5 class="pe-faq-active-title" id="pe-fcat-caption-name">${esc(currentGroup.label || currentGroup.key || 'Active Category')}</h5>
                          <span class="pe-faq-panel-meta">${currentItems.length} ${currentItems.length === 1 ? 'question' : 'questions'} &bull; <code>${esc(currentGroup.key || 'general')}</code></span>
                        </div>
                      </div>
                      <div class="pe-faq-panel-actions">
                        ${currentItems.length > 1 ? `<button type="button" id="pe-faq-toggle-all" class="pe-faq-expand-btn">${allFaqsExpanded ? 'Collapse All' : 'Expand All'}</button>` : ''}
                        <button type="button" id="pe-faq-toggle-settings" class="pe-faq-settings-btn ${faqCatSettingsOpen ? 'is-active' : ''}" aria-expanded="${faqCatSettingsOpen ? 'true' : 'false'}" title="Edit category label, key, or delete">
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"></circle><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"></path></svg>
                          Settings
                        </button>
                        <button type="button" id="pe-add-cat-faq-inline" class="btn btn-teal btn-xs">+ Add Question</button>
                      </div>
                    </div>

                    <div class="pe-faq-cat-config" id="pe-faq-cat-config" ${faqCatSettingsOpen ? '' : 'hidden'}>
                      <div class="pe-faq-cat-config-head">
                        <span class="pe-faq-cat-config-kicker">CATEGORY SETTINGS (TAB ${activeFaqCatIdx + 1} OF ${groups.length})</span>
                        <button type="button" id="pe-del-faq-cat" class="btn btn-danger-outline btn-xs">Delete Category</button>
                      </div>
                      <div class="form-grid-3">
                        <div class="field">
                          <label for="pe-fcat-label">Category Display Label</label>
                          <input id="pe-fcat-label" type="text" value="${esc(currentGroup.label || '')}" placeholder="e.g. Payments & Extra Costs">
                        </div>
                        <div class="field">
                          <label for="pe-fcat-key">HTML Data-Key</label>
                          <input id="pe-fcat-key" type="text" value="${esc(currentGroup.key || '')}" placeholder="e.g. payments">
                        </div>
                        <div class="field">
                          <label for="pe-fcat-enum">Schema / DB Category</label>
                          <select id="pe-fcat-enum">
                            ${['GENERAL', 'GEAR', 'HEALTH', 'BOOKING'].map((c) => `<option value="${c}" ${(currentGroup.enumKey || 'GENERAL') === c ? 'selected' : ''}>${c}</option>`).join('')}
                          </select>
                        </div>
                      </div>
                    </div>

                    <div class="pe-faq-accordion-list">
                      ${currentItems.length ? currentItems.map((f, idx) => {
                        const isOpen = expandedFaqIndices.has(idx);
                        const ansStats = countWordsChars(f.answerHtml || '');
                        return `
                          <div class="pe-faq-item-card ${isOpen ? 'is-open' : ''}">
                            <div class="pe-faq-item-head" data-toggle-faq="${idx}" role="button" tabindex="0" aria-expanded="${isOpen ? 'true' : 'false'}">
                              <div class="pe-faq-item-head-left">
                                <span class="pe-faq-q-badge">Q${idx + 1}</span>
                                <div class="pe-faq-item-preview">
                                  <div class="pe-faq-q-txt" data-faq-q-preview="${idx}">${esc(f.question || 'Untitled FAQ question — click to edit')}</div>
                                  <div class="pe-faq-a-meta ${ansStats.words ? '' : 'is-empty'}" data-faq-a-meta="${idx}">${ansStats.words ? `${ansStats.words} words` : 'Answer empty — add response'}</div>
                                </div>
                              </div>
                              <div class="pe-day-head-actions">
                                <button type="button" class="btn btn-outline btn-xs pe-gfaq-up" data-idx="${idx}" title="Move up" ${idx === 0 ? 'disabled' : ''}>&uarr;</button>
                                <button type="button" class="btn btn-outline btn-xs pe-gfaq-down" data-idx="${idx}" title="Move down" ${idx >= currentItems.length - 1 ? 'disabled' : ''}>&darr;</button>
                                <button type="button" class="btn btn-danger btn-xs pe-gfaq-del" data-idx="${idx}" title="Remove FAQ">&times;</button>
                                <span class="pe-faq-toggle-circle" aria-hidden="true">&#8744;</span>
                              </div>
                            </div>
                            <div class="pe-faq-item-body" ${isOpen ? '' : 'hidden'}>
                              <div class="pe-form-rows">
                                <div class="field">
                                  <label>Question</label>
                                  <input type="text" class="pe-gfaq-q" data-idx="${idx}" value="${esc(f.question || '')}" placeholder="e.g. What permits are required for this trek?">
                                </div>
                                <div class="field">
                                  <div class="pe-faq-ans-label-row">
                                    <label>Answer <span class="cell-sub">(supports plain text or HTML like &lt;strong&gt;, &lt;a&gt;, &lt;ul&gt;)</span></label>
                                    ${groups.length > 1 ? `
                                      <label class="pe-faq-move-cat-wrap">
                                        <span>Move to:</span>
                                        <select class="pe-gfaq-move-cat" data-idx="${idx}" aria-label="Move question to another category">
                                          ${groups.map((gOpt, gOptIdx) => `<option value="${gOptIdx}" ${gOptIdx === activeFaqCatIdx ? 'selected' : ''}>${esc(gOpt.label || gOpt.key || `Category ${gOptIdx + 1}`)}</option>`).join('')}
                                        </select>
                                      </label>
                                    ` : ''}
                                  </div>
                                  <textarea rows="3" class="pe-gfaq-a" data-idx="${idx}" placeholder="Write a clear, helpful answer for travelers...">${esc(f.answerHtml || '')}</textarea>
                                </div>
                              </div>
                            </div>
                          </div>
                        `;
                      }).join('') : `
                        <div class="pe-faq-empty-panel">
                          <p>No questions in <strong>${esc(currentGroup.label || 'this category')}</strong> yet.</p>
                          <button type="button" id="pe-add-cat-faq-empty" class="btn btn-teal btn-xs">+ Add First Question</button>
                        </div>
                      `}
                    </div>
                  ` : ''}
                </div>
              </div>
            ` : `
              <div class="pe-empty-strip" style="width:100%;">
                No FAQ categories yet — click <strong>"Load 6 EBC Categories"</strong> or <strong>"+ Add Category"</strong> above to match the live Everest Base Camp FAQ layout.
              </div>
            `}
          </div>

          <!-- Card 2: SEO & Google SERP Studio -->
          <div class="pe-card">
            <div class="pe-card-head">
              <div class="pe-card-title-row">
                <h4 class="pe-card-title">Search Engine Optimization &amp; Google SERP Studio</h4>
                <span class="pe-count-badge" id="pe-seo-head-badge">${sm.score}/5 Ready</span>
              </div>
              <button type="button" id="pe-seo-autofill" class="btn btn-outline btn-xs">Auto-Fill from Package</button>
            </div>

            <div class="pe-seo-studio-grid">
              <!-- Left: Meta Inputs with Live Length Meters -->
              <div class="pe-form-rows">
                <div class="field">
                  <div class="pe-meter-head">
                    <label for="pe-seo-title">Meta Title</label>
                    <span class="pe-count-pill ${mtM.cls}" id="pe-mt-pill"><span id="pe-mt-len">${sm.mt.length}</span>/70 &bull; <span id="pe-mt-state">${mtM.text}</span></span>
                  </div>
                  <input id="pe-seo-title" type="text" value="${esc(seo.metaTitle || '')}" placeholder="${esc(defaultSerpTitle)}">
                  <div class="pe-meter-track"><div class="pe-meter-fill ${mtM.cls}" id="pe-mt-bar" style="width:${mtM.pct}%;"></div></div>
                </div>

                <div class="field">
                  <div class="pe-meter-head">
                    <label for="pe-seo-desc">Meta Description</label>
                    <span class="pe-count-pill ${mdM.cls}" id="pe-md-pill"><span id="pe-md-len">${sm.md.length}</span>/160 &bull; <span id="pe-md-state">${mdM.text}</span></span>
                  </div>
                  <textarea id="pe-seo-desc" rows="3" placeholder="${esc(defaultSerpDesc)}">${esc(seo.metaDescription || '')}</textarea>
                  <div class="pe-meter-track"><div class="pe-meter-fill ${mdM.cls}" id="pe-md-bar" style="width:${mdM.pct}%;"></div></div>
                </div>

                <div class="field">
                  <label for="pe-seo-canon">Canonical URL <span class="cell-sub">(leave blank to use default live URL)</span></label>
                  <input id="pe-seo-canon" type="url" value="${esc(seo.canonicalUrl || '')}" placeholder="${esc(defaultSerpUrl)}">
                </div>

                <div class="field">
                  <label for="pe-seo-kw">Focus Keywords <span class="cell-sub">(comma-separated)</span></label>
                  <input id="pe-seo-kw" type="text" value="${esc(seo.keywords || '')}" placeholder="everest base camp trek, nepal trekking, khumbu">
                  <div class="pe-kw-chips" id="pe-kw-chips">
                    ${sm.kw.length
                      ? sm.kw.map((k) => `<span class="pe-kw-chip">${esc(k)}</span>`).join('')
                      : '<span class="cell-sub">Add 2–6 target search phrases separated by commas.</span>'}
                  </div>
                </div>
              </div>

              <!-- Right: Realistic Google SERP Preview + SEO Readiness Checklist -->
              <div class="pe-seo-preview-col">
                <div class="pe-serp-card ${serpDevice === 'mobile' ? 'is-mobile' : ''}" id="pe-serp-card">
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
                        <div class="pe-serp-breadcrumb" id="pe-serp-url">${esc(formatSerpBreadcrumb(serpUrl))}</div>
                      </div>
                    </div>
                    <div class="pe-serp-title" id="pe-serp-title">${esc(serpTitle)}</div>
                    <div class="pe-serp-desc" id="pe-serp-desc">${esc(serpDesc)}</div>
                  </div>
                </div>

                <div class="pe-seo-checklist-box">
                  <div class="pe-seo-checklist-title">SEO Readiness Checklist</div>
                  <ul class="pe-seo-checklist" id="pe-seo-checklist">
                    ${sm.checks.map((c) => `
                      <li class="${c.ok ? 'is-ok' : 'is-pending'}">
                        <span class="pe-seo-chk-ico">${c.ok ? '&#10003;' : '&bull;'}</span>
                        <span>${esc(c.label)}</span>
                      </li>
                    `).join('')}
                  </ul>
                </div>
              </div>
            </div>
          </div>

          <!-- Card 3: You Might Also Like (Recommended Packages) -->
          <div class="pe-card">
            <div class="pe-card-head">
              <div class="pe-card-title-row">
                <h4 class="pe-card-title">You Might Also Like (Recommended Packages)</h4>
                <span class="pe-count-badge" id="pe-rec-count-badge">${draft.recommendedPackageIds.length}/4 Selected</span>
              </div>
              <div class="actions-row">
                <button type="button" id="pe-rec-clear" class="btn btn-outline btn-xs" ${draft.recommendedPackageIds.length ? '' : 'disabled'}>Clear Selection</button>
              </div>
            </div>

            <div class="pe-subhead-strip">
              <div class="field">
                <label for="pe-sec-yml-t">Section Heading (&lt;h2&gt; on page)</label>
                <input id="pe-sec-yml-t" type="text" value="${esc(draft.tagsJson.sectionHeadings.ymlTitle || '')}" placeholder="e.g. You Might Also Like">
              </div>
            </div>

            <!-- 4-Slot Selected Showcase Tray -->
            <div class="pe-subcaption" style="margin-top:0;">SELECTED CROSS-SELL CARDS (DISPLAY ORDER LEFT &rarr; RIGHT)</div>
            <div class="pe-rec-selected-tray" id="pe-rec-tray">
              ${buildSelectedTrayHtml()}
            </div>

            <!-- Search & Type Filter Toolbar -->
            <div class="pe-rec-toolbar">
              <div class="pe-rec-search-wrap">
                <svg class="pe-rec-search-ico" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
                <input id="pe-rec-search" type="search" value="${esc(recSearchQuery)}" placeholder="Search packages by title, destination, or slug...">
              </div>
              <div class="pe-rec-filter-pills" role="group" aria-label="Filter packages by type">
                ${[
                  { k: 'ALL', l: 'All' },
                  { k: 'TREK', l: 'Treks' },
                  { k: 'TOUR', l: 'Tours' },
                  { k: 'PEAK_CLIMB', l: 'Peaks' },
                  { k: 'SELECTED', l: 'Selected' }
                ].map((f) => `
                  <button type="button" class="pe-rec-filter-btn ${recTypeFilter === f.k ? 'active' : ''}" data-rec-filter="${f.k}">${f.l}</button>
                `).join('')}
              </div>
              <span class="pe-rec-match-count" id="pe-rec-match-count">${countFilteredPackages()} of ${otherPackages.length}</span>
            </div>

            <!-- Visual Package Picker Grid -->
            <div class="pe-rec-picker-grid" id="pe-rec-picker-grid">
              ${buildPickerCardsHtml()}
            </div>
          </div>
        `;

        // --- Section Headings ---
        body.querySelector('#pe-sec-faqs-t').addEventListener('input', (e) => {
          draft.tagsJson.sectionHeadings.faqsTitle = e.target.value;
        });
        body.querySelector('#pe-sec-yml-t').addEventListener('input', (e) => {
          draft.tagsJson.sectionHeadings.ymlTitle = e.target.value;
        });

        // --- FAQ Categories & Items ---
        body.querySelector('#pe-fill-faq-cats').addEventListener('click', () => {
          if (groups.length > 0 && !confirm('Replace existing FAQ categories with the 6 Everest Base Camp standard categories?')) return;
          draft.tagsJson.faqGroups = buildStandardFaqGroups(draft);
          activeFaqCatIdx = 0;
          expandedFaqIndices = new Set([0]);
          faqCatSettingsOpen = false;
          renderShell();
        });

        body.querySelectorAll('.pe-faq-category-btn').forEach((btn) => {
          btn.addEventListener('click', () => {
            activeFaqCatIdx = Number(btn.dataset.gidx);
            expandedFaqIndices = new Set([0]);
            renderTabFaqsSeo(body);
          });
        });

        const addCategoryHandler = () => {
          const n = groups.length + 1;
          groups.push({ key: `category-${n}`, label: `Category ${n}`, enumKey: 'GENERAL', items: [] });
          activeFaqCatIdx = groups.length - 1;
          expandedFaqIndices = new Set([0]);
          faqCatSettingsOpen = true;
          renderShell();
        };
        body.querySelector('#pe-add-faq-cat').addEventListener('click', addCategoryHandler);
        const addCatSidebar = body.querySelector('#pe-add-faq-cat-sidebar');
        if (addCatSidebar) addCatSidebar.addEventListener('click', addCategoryHandler);

        const addFaqHandler = () => {
          if (!groups.length) {
            groups.push({ key: 'general', label: 'General Information', enumKey: 'GENERAL', items: [] });
            activeFaqCatIdx = 0;
          }
          const grp = groups[activeFaqCatIdx];
          if (!Array.isArray(grp.items)) grp.items = [];
          grp.items.push({ question: '', answerHtml: '' });
          expandedFaqIndices.add(grp.items.length - 1);
          renderShell();
        };
        body.querySelector('#pe-add-cat-faq').addEventListener('click', addFaqHandler);
        const addFaqInline = body.querySelector('#pe-add-cat-faq-inline');
        if (addFaqInline) addFaqInline.addEventListener('click', addFaqHandler);
        const addFaqEmpty = body.querySelector('#pe-add-cat-faq-empty');
        if (addFaqEmpty) addFaqEmpty.addEventListener('click', addFaqHandler);

        const moveCatUp = body.querySelector('#pe-move-cat-up');
        if (moveCatUp) {
          moveCatUp.addEventListener('click', (e) => {
            e.stopPropagation();
            if (activeFaqCatIdx <= 0) return;
            const tmp = groups[activeFaqCatIdx - 1];
            groups[activeFaqCatIdx - 1] = groups[activeFaqCatIdx];
            groups[activeFaqCatIdx] = tmp;
            activeFaqCatIdx -= 1;
            renderTabFaqsSeo(body);
          });
        }
        const moveCatDown = body.querySelector('#pe-move-cat-down');
        if (moveCatDown) {
          moveCatDown.addEventListener('click', (e) => {
            e.stopPropagation();
            if (activeFaqCatIdx >= groups.length - 1) return;
            const tmp = groups[activeFaqCatIdx + 1];
            groups[activeFaqCatIdx + 1] = groups[activeFaqCatIdx];
            groups[activeFaqCatIdx] = tmp;
            activeFaqCatIdx += 1;
            renderTabFaqsSeo(body);
          });
        }

        const toggleCatSettingsBtn = body.querySelector('#pe-faq-toggle-settings');
        if (toggleCatSettingsBtn) {
          toggleCatSettingsBtn.addEventListener('click', () => {
            faqCatSettingsOpen = !faqCatSettingsOpen;
            const drawer = body.querySelector('#pe-faq-cat-config');
            if (drawer) drawer.hidden = !faqCatSettingsOpen;
            toggleCatSettingsBtn.classList.toggle('is-active', faqCatSettingsOpen);
            toggleCatSettingsBtn.setAttribute('aria-expanded', faqCatSettingsOpen ? 'true' : 'false');
          });
        }

        const delCatBtn = body.querySelector('#pe-del-faq-cat');
        if (delCatBtn) {
          delCatBtn.addEventListener('click', () => {
            const grpLabel = (currentGroup && (currentGroup.label || currentGroup.key)) || 'this category';
            if (currentItems.length > 0 && !confirm(`Remove "${grpLabel}" and its ${currentItems.length} FAQ item(s)?`)) return;
            groups.splice(activeFaqCatIdx, 1);
            activeFaqCatIdx = Math.max(0, activeFaqCatIdx - 1);
            expandedFaqIndices = new Set([0]);
            faqCatSettingsOpen = false;
            renderShell();
          });
        }

        if (currentGroup) {
          const refreshCategoryIcon = () => {
            const svg = getFaqCategoryIconSvg(currentGroup.key, currentGroup.label);
            const sideIco = body.querySelector(`[data-gicon="${activeFaqCatIdx}"]`);
            if (sideIco) sideIco.innerHTML = svg;
            const hdrIco = body.querySelector('#pe-fcat-header-icon');
            if (hdrIco) hdrIco.innerHTML = svg;
          };

          body.querySelector('#pe-fcat-label').addEventListener('input', (e) => {
            currentGroup.label = e.target.value;
            const pillLbl = body.querySelector(`[data-glabel="${activeFaqCatIdx}"]`);
            if (pillLbl) pillLbl.textContent = currentGroup.label || currentGroup.key || `Category ${activeFaqCatIdx + 1}`;
            const capName = body.querySelector('#pe-fcat-caption-name');
            if (capName) capName.textContent = currentGroup.label || currentGroup.key || 'Active Category';
            refreshCategoryIcon();
          });
          body.querySelector('#pe-fcat-key').addEventListener('input', (e) => {
            currentGroup.key = e.target.value;
            refreshCategoryIcon();
          });
          body.querySelector('#pe-fcat-enum').addEventListener('change', (e) => {
            currentGroup.enumKey = e.target.value;
          });

          const faqToggleAll = body.querySelector('#pe-faq-toggle-all');
          if (faqToggleAll) {
            faqToggleAll.addEventListener('click', () => {
              if (allFaqsExpanded) expandedFaqIndices = new Set();
              else expandedFaqIndices = new Set(currentItems.map((_f, i) => i));
              renderTabFaqsSeo(body);
            });
          }

          body.querySelectorAll('[data-toggle-faq]').forEach((head) => {
            const toggle = (ev) => {
              if (ev.target && ev.target.closest('button')) return;
              const idx = Number(head.dataset.toggleFaq);
              if (expandedFaqIndices.has(idx)) expandedFaqIndices.delete(idx);
              else expandedFaqIndices.add(idx);
              renderTabFaqsSeo(body);
            };
            head.addEventListener('click', toggle);
            head.addEventListener('keydown', (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                toggle(e);
              }
            });
          });

          body.querySelectorAll('.pe-gfaq-q').forEach((inp) => inp.addEventListener('input', (e) => {
            const idx = Number(e.target.dataset.idx);
            currentGroup.items[idx].question = e.target.value;
            const prev = body.querySelector(`[data-faq-q-preview="${idx}"]`);
            if (prev) prev.textContent = e.target.value || 'Untitled FAQ question — click to edit';
          }));
          body.querySelectorAll('.pe-gfaq-a').forEach((inp) => inp.addEventListener('input', (e) => {
            const idx = Number(e.target.dataset.idx);
            currentGroup.items[idx].answerHtml = e.target.value;
            const st = countWordsChars(e.target.value);
            const meta = body.querySelector(`[data-faq-a-meta="${idx}"]`);
            if (meta) {
              meta.textContent = st.words ? `${st.words} words` : 'Answer empty — add response';
              meta.classList.toggle('is-empty', !st.words);
            }
          }));
          body.querySelectorAll('.pe-gfaq-move-cat').forEach((sel) => sel.addEventListener('change', (e) => {
            const idx = Number(e.target.dataset.idx);
            const targetCatIdx = Number(e.target.value);
            if (Number.isNaN(targetCatIdx) || targetCatIdx === activeFaqCatIdx || !groups[targetCatIdx]) return;
            const [movedItem] = currentGroup.items.splice(idx, 1);
            if (!Array.isArray(groups[targetCatIdx].items)) groups[targetCatIdx].items = [];
            groups[targetCatIdx].items.push(movedItem);
            activeFaqCatIdx = targetCatIdx;
            expandedFaqIndices = new Set([groups[targetCatIdx].items.length - 1]);
            renderTabFaqsSeo(body);
          }));
          body.querySelectorAll('.pe-gfaq-up').forEach((btn) => btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const i = Number(btn.dataset.idx);
            if (i <= 0) return;
            const tmp = currentGroup.items[i - 1];
            currentGroup.items[i - 1] = currentGroup.items[i];
            currentGroup.items[i] = tmp;
            expandedFaqIndices = new Set([i - 1]);
            renderTabFaqsSeo(body);
          }));
          body.querySelectorAll('.pe-gfaq-down').forEach((btn) => btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const i = Number(btn.dataset.idx);
            if (i >= currentGroup.items.length - 1) return;
            const tmp = currentGroup.items[i + 1];
            currentGroup.items[i + 1] = currentGroup.items[i];
            currentGroup.items[i] = tmp;
            expandedFaqIndices = new Set([i + 1]);
            renderTabFaqsSeo(body);
          }));
          body.querySelectorAll('.pe-gfaq-del').forEach((btn) => btn.addEventListener('click', (e) => {
            e.stopPropagation();
            currentGroup.items.splice(Number(btn.dataset.idx), 1);
            expandedFaqIndices = new Set([0]);
            renderShell();
          }));
        }

        // --- SEO & SERP Live Sync ---
        const updateSerp = () => {
          const cur = computeSeoMetrics();
          const curMtM = meterMeta(cur.mt.length, 70, cur.mtState);
          const curMdM = meterMeta(cur.md.length, 160, cur.mdState);

          const st = body.querySelector('#pe-serp-title');
          const sd = body.querySelector('#pe-serp-desc');
          const su = body.querySelector('#pe-serp-url');
          if (st) st.textContent = seo.metaTitle || defaultSerpTitle;
          if (sd) sd.textContent = seo.metaDescription || defaultSerpDesc;
          if (su) su.textContent = formatSerpBreadcrumb(seo.canonicalUrl || defaultSerpUrl);

          const mtLen = body.querySelector('#pe-mt-len');
          const mtState = body.querySelector('#pe-mt-state');
          const mtPill = body.querySelector('#pe-mt-pill');
          const mtBar = body.querySelector('#pe-mt-bar');
          if (mtLen) mtLen.textContent = String(cur.mt.length);
          if (mtState) mtState.textContent = curMtM.text;
          if (mtPill) mtPill.className = `pe-count-pill ${curMtM.cls}`;
          if (mtBar) { mtBar.style.width = `${curMtM.pct}%`; mtBar.className = `pe-meter-fill ${curMtM.cls}`; }

          const mdLen = body.querySelector('#pe-md-len');
          const mdState = body.querySelector('#pe-md-state');
          const mdPill = body.querySelector('#pe-md-pill');
          const mdBar = body.querySelector('#pe-md-bar');
          if (mdLen) mdLen.textContent = String(cur.md.length);
          if (mdState) mdState.textContent = curMdM.text;
          if (mdPill) mdPill.className = `pe-count-pill ${curMdM.cls}`;
          if (mdBar) { mdBar.style.width = `${curMdM.pct}%`; mdBar.className = `pe-meter-fill ${curMdM.cls}`; }

          const kwHost = body.querySelector('#pe-kw-chips');
          if (kwHost) {
            kwHost.innerHTML = cur.kw.length
              ? cur.kw.map((k) => `<span class="pe-kw-chip">${esc(k)}</span>`).join('')
              : '<span class="cell-sub">Add 2–6 target search phrases separated by commas.</span>';
          }

          const clHost = body.querySelector('#pe-seo-checklist');
          if (clHost) {
            clHost.innerHTML = cur.checks.map((c) => `
              <li class="${c.ok ? 'is-ok' : 'is-pending'}">
                <span class="pe-seo-chk-ico">${c.ok ? '&#10003;' : '&bull;'}</span>
                <span>${esc(c.label)}</span>
              </li>
            `).join('');
          }

          const scoreTxt = `${cur.score}/5 Checks`;
          const s1 = body.querySelector('#pe-fsr-seo-score');
          const s2 = body.querySelector('#pe-fsr-seo-pill');
          const s3 = body.querySelector('#pe-seo-head-badge');
          if (s1) s1.textContent = scoreTxt;
          if (s2) {
            s2.textContent = cur.score >= 4 ? 'Search Ready' : 'Needs Polish';
            s2.className = `pe-dp-mini-pill ${cur.score >= 4 ? 'is-green' : 'is-gold'}`;
          }
          if (s3) s3.textContent = `${cur.score}/5 Ready`;
        };

        body.querySelector('#pe-seo-title').addEventListener('input', (e) => { seo.metaTitle = e.target.value; updateSerp(); });
        body.querySelector('#pe-seo-desc').addEventListener('input', (e) => { seo.metaDescription = e.target.value; updateSerp(); });
        body.querySelector('#pe-seo-canon').addEventListener('input', (e) => { seo.canonicalUrl = e.target.value; updateSerp(); });
        body.querySelector('#pe-seo-kw').addEventListener('input', (e) => { seo.keywords = e.target.value; updateSerp(); });

        body.querySelectorAll('[data-serp-dev]').forEach((btn) => {
          btn.addEventListener('click', () => {
            serpDevice = btn.dataset.serpDev;
            body.querySelectorAll('[data-serp-dev]').forEach((b) => b.classList.toggle('active', b.dataset.serpDev === serpDevice));
            const card = body.querySelector('#pe-serp-card');
            if (card) card.classList.toggle('is-mobile', serpDevice === 'mobile');
          });
        });

        body.querySelector('#pe-seo-autofill').addEventListener('click', () => {
          const days = Number(draft.durationDays || 1);
          const dayLabel = `${days} ${days === 1 ? 'Day' : 'Days'}`;
          const region = getRegionName();
          const titleClean = String(draft.title || 'Nepal Adventure').trim();
          seo.metaTitle = `${titleClean} (${dayLabel}) | Nepal Unique Treks`.slice(0, 70);
          const baseSummary = String(draft.heroSummary || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
          seo.metaDescription = (baseSummary || `Book ${titleClean} in ${region} with licensed local guides, guaranteed departures, and transparent pricing from Nepal Unique Treks.`).slice(0, 158);
          seo.canonicalUrl = defaultSerpUrl;
          if (!String(seo.keywords || '').trim()) {
            const typeKw = draft.type === 'TOUR' ? 'nepal tour' : 'nepal trekking';
            seo.keywords = `${titleClean.toLowerCase()}, ${region.toLowerCase()}, ${typeKw}`;
          }
          body.querySelector('#pe-seo-title').value = seo.metaTitle;
          body.querySelector('#pe-seo-desc').value = seo.metaDescription;
          body.querySelector('#pe-seo-canon').value = seo.canonicalUrl;
          body.querySelector('#pe-seo-kw').value = seo.keywords;
          updateSerp();
          toast('SEO fields auto-filled from package details.');
        });

        // --- Related Packages Interactive Picker ---
        const refreshRecUi = () => {
          const tray = body.querySelector('#pe-rec-tray');
          const grid = body.querySelector('#pe-rec-picker-grid');
          const badge = body.querySelector('#pe-rec-count-badge');
          const clearBtn = body.querySelector('#pe-rec-clear');
          const matchCnt = body.querySelector('#pe-rec-match-count');
          const kpiVal = body.querySelector('#pe-fsr-rec-val');
          const kpiPill = body.querySelector('#pe-fsr-rec-pill');

          if (tray) tray.innerHTML = buildSelectedTrayHtml();
          if (grid) grid.innerHTML = buildPickerCardsHtml();
          const n = draft.recommendedPackageIds.length;
          if (badge) badge.textContent = `${n}/4 Selected`;
          if (clearBtn) clearBtn.disabled = n === 0;
          if (matchCnt) matchCnt.textContent = `${countFilteredPackages()} of ${otherPackages.length}`;
          if (kpiVal) kpiVal.textContent = `${n}/4 Picked`;
          if (kpiPill) {
            kpiPill.textContent = n === 4 ? 'Full 4-Card Row' : `${4 - n} Slots Open`;
            kpiPill.className = `pe-dp-mini-pill ${n === 4 ? 'is-green' : 'is-blue'}`;
          }
          bindRecDynamicEvents();
        };

        const bindRecDynamicEvents = () => {
          body.querySelectorAll('[data-rec-toggle]').forEach((card) => {
            card.addEventListener('click', () => {
              const rid = Number(card.dataset.recToggle);
              const exists = draft.recommendedPackageIds.includes(rid);
              if (exists) {
                draft.recommendedPackageIds = draft.recommendedPackageIds.filter((x) => x !== rid);
              } else {
                if (draft.recommendedPackageIds.length >= 4) {
                  toast('You can select up to 4 recommended packages.', 'error');
                  return;
                }
                draft.recommendedPackageIds.push(rid);
              }
              refreshRecUi();
            });
          });
          body.querySelectorAll('.pe-rec-rm').forEach((btn) => {
            btn.addEventListener('click', () => {
              const rid = Number(btn.dataset.id);
              draft.recommendedPackageIds = draft.recommendedPackageIds.filter((x) => x !== rid);
              refreshRecUi();
            });
          });
          body.querySelectorAll('.pe-rec-move').forEach((btn) => {
            btn.addEventListener('click', () => {
              const slot = Number(btn.dataset.slot);
              const dir = Number(btn.dataset.dir);
              const next = slot + dir;
              if (next < 0 || next >= draft.recommendedPackageIds.length) return;
              const tmp = draft.recommendedPackageIds[next];
              draft.recommendedPackageIds[next] = draft.recommendedPackageIds[slot];
              draft.recommendedPackageIds[slot] = tmp;
              refreshRecUi();
            });
          });
        };

        bindRecDynamicEvents();

        body.querySelector('#pe-rec-search').addEventListener('input', (e) => {
          recSearchQuery = e.target.value;
          refreshRecUi();
        });
        body.querySelectorAll('[data-rec-filter]').forEach((btn) => {
          btn.addEventListener('click', () => {
            recTypeFilter = btn.dataset.recFilter;
            body.querySelectorAll('[data-rec-filter]').forEach((b) => b.classList.toggle('active', b.dataset.recFilter === recTypeFilter));
            refreshRecUi();
          });
        });
        body.querySelector('#pe-rec-clear').addEventListener('click', () => {
          draft.recommendedPackageIds = [];
          refreshRecUi();
        });
      }

      // -----------------------------------------------------------------------
      // Save & Delete Actions
      // -----------------------------------------------------------------------
      async function handleDelete() {
        if (!draft.id) return;
        if (!confirm(`Delete package "${draft.title}" permanently? This cannot be undone.`)) return;
        try {
          await api(`/packages/${draft.id}`, { method: 'DELETE' });
          toast('Package deleted.');
          closeModal();
          if (onSaved) onSaved();
        } catch (err) {
          toast(err.message, 'error');
        }
      }

      async function handleSave() {
        if (!String(draft.title || '').trim()) { toast('Package Title is required.', 'error'); return; }
        if (!/^[a-z0-9-]+$/.test(String(draft.slug || '').trim())) { toast('URL Slug can only contain lowercase letters, numbers, and hyphens.', 'error'); return; }
        if (!/^[a-z0-9_-]+$/.test(String(draft.trekKey || '').trim())) { toast('Trek Key can only contain lowercase letters, numbers, hyphens, and underscores.', 'error'); return; }
        if (!Number.isFinite(Number(draft.durationDays)) || Number(draft.durationDays) < 1) { toast('Duration must be at least 1 day.', 'error'); return; }

        const saveBtn = root.querySelector('#pe-save-btn');
        saveBtn.disabled = true;
        saveBtn.textContent = 'Saving...';

        try {
          const galleriesPayload = [];
          draft.heroTiles.forEach((t, idx) => {
            const url = String(t.imageUrl || '').trim();
            if (url) {
              galleriesPayload.push({
                slot: HERO_SLOT_META[idx].slot,
                imageUrl: url,
                altText: t.altText || null,
                caption: t.altText || null,
                sortOrder: idx
              });
            }
          });
          draft.extraGallery.forEach((g, idx) => {
            const url = String(g.imageUrl || '').trim();
            if (url) {
              galleriesPayload.push({
                slot: 'GALLERY',
                imageUrl: url,
                altText: g.altText || null,
                caption: g.altText || null,
                sortOrder: 10 + idx
              });
            }
          });

          const seoPayload = {};
          if (String(draft.seo.metaTitle || '').trim()) seoPayload.metaTitle = draft.seo.metaTitle.trim();
          if (String(draft.seo.metaDescription || '').trim()) seoPayload.metaDescription = draft.seo.metaDescription.trim();
          else seoPayload.metaDescription = null;
          if (String(draft.seo.canonicalUrl || '').trim()) seoPayload.canonicalUrl = draft.seo.canonicalUrl.trim();
          else seoPayload.canonicalUrl = null;
          if (String(draft.seo.keywords || '').trim()) seoPayload.keywords = draft.seo.keywords.trim();
          else seoPayload.keywords = null;

          const cleanedFaqGroups = (Array.isArray(draft.tagsJson.faqGroups) ? draft.tagsJson.faqGroups : [])
            .map((g, gi) => ({
              key: String((g && g.key) || `cat-${gi + 1}`).trim() || `cat-${gi + 1}`,
              label: String((g && g.label) || `Category ${gi + 1}`).trim() || `Category ${gi + 1}`,
              enumKey: (g && g.enumKey) || 'GENERAL',
              items: (Array.isArray(g && g.items) ? g.items : [])
                .map((it) => ({
                  question: String((it && it.question) || '').trim(),
                  answerHtml: String((it && it.answerHtml) || '').trim()
                }))
                .filter((it) => it.question && it.answerHtml)
            }));

          const flattenedFaqs = cleanedFaqGroups.length > 0
            ? cleanedFaqGroups.flatMap((g) => g.items.map((it) => ({
                category: g.enumKey || 'GENERAL',
                question: it.question,
                answerHtml: it.answerHtml
              })))
            : draft.faqs
                .filter((f) => String(f.question || '').trim() && String(f.answerHtml || '').trim())
                .map((f) => ({
                  category: f.category || 'GENERAL',
                  question: f.question.trim(),
                  answerHtml: f.answerHtml.trim()
                }));

          const cleanedPageReviews = (Array.isArray(draft.tagsJson.pageReviews) ? draft.tagsJson.pageReviews : [])
            .map((r) => ({
              name: String((r && r.name) || '').trim(),
              country: String((r && r.country) || '').trim(),
              date: String((r && r.date) || '').trim(),
              badge: String((r && r.badge) || 'Verified Traveler').trim() || 'Verified Traveler',
              title: String((r && r.title) || '').trim(),
              tripTitle: String((r && r.tripTitle) || '').trim(),
              body: String((r && r.body) || '').trim(),
              guideName: String((r && r.guideName) || '').trim(),
              votes: Number((r && r.votes) || 0)
            }))
            .filter((r) => r.name || r.body || r.title);

          const payload = {
            title: draft.title.trim(),
            subtitle: draft.subtitle ? draft.subtitle.trim() : null,
            slug: draft.slug.trim(),
            trekKey: draft.trekKey.trim(),
            type: draft.type,
            difficulty: draft.difficulty,
            destinationId: draft.destinationId ? Number(draft.destinationId) : null,
            categoryId: draft.categoryId ? Number(draft.categoryId) : null,
            status: draft.status,
            isFeatured: Boolean(draft.isFeatured),
            durationDays: parseInt(draft.durationDays, 10),
            maxAltitudeM: draft.maxAltitudeM !== '' && draft.maxAltitudeM !== null ? parseInt(draft.maxAltitudeM, 10) : null,
            startingPriceUsd: Number(draft.startingPriceUsd || 0),
            discountPriceUsd: draft.discountPriceUsd !== '' && draft.discountPriceUsd !== null ? Number(draft.discountPriceUsd) : null,
            luxuryPriceUsd: draft.luxuryPriceUsd !== '' && draft.luxuryPriceUsd !== null ? Number(draft.luxuryPriceUsd) : null,
            priceOnRequest: Boolean(draft.priceOnRequest),
            heroSummary: draft.heroSummary ? draft.heroSummary.trim() : null,
            overviewHtml: draft.overviewHtml || null,
            highlightsJson: draft.highlightsJson
              .map((h) => (typeof h === 'string'
                ? { title: h.trim(), text: '' }
                : { title: String((h && h.title) || '').trim(), text: String((h && h.text) || '').trim() }))
              .filter((h) => h.title || h.text),
            tripFactsJson: draft.tripFactsJson.filter((f) => String(f.category || '').trim() || String(f.value || '').trim()),
            inclusionsJson: draft.inclusionsJson.filter((x) => String(x.title || '').trim()),
            exclusionsJson: draft.exclusionsJson.filter((x) => String(x.title || '').trim()),
            groupPricingJson: draft.groupPricingJson,
            departureDatesJson: draft.departureDatesJson.filter((d) => String(d.title || '').trim()),
            packingListJson: draft.packingListJson,
            readBeforeBookJson: draft.readBeforeBookJson,
            altitudeProfileJson: draft.altitudeProfileJson,
            bestSeasonsJson: draft.bestSeasonsJson,
            weatherProfileJson: draft.weatherProfileJson,
            routeMapUrl: String(draft.routeMapUrl || '').trim() || null,
            tagsJson: {
              ...draft.tagsJson,
              faqGroups: cleanedFaqGroups,
              pageReviews: cleanedPageReviews,
              routeMap: {
                ...draft.tagsJson.routeMap,
                imageUrl: String(draft.routeMapUrl || '').trim()
              }
            },
            itineraryDays: draft.itineraryDays.map((d, idx) => ({
              dayNumber: Number(d.dayNumber || idx + 1),
              title: String(d.title || `Day ${idx + 1}`).trim(),
              subtitle: d.subtitle || null,
              altitudeM: d.altitudeM !== '' && d.altitudeM !== null ? parseInt(d.altitudeM, 10) : null,
              durationHours: d.durationHours || null,
              distanceKm: d.distanceKm || null,
              meals: d.meals || null,
              accommodation: d.accommodation || null,
              locationName: d.locationName || null,
              descriptionHtml: d.descriptionHtml || null
            })),
            faqs: flattenedFaqs.map((f, idx) => ({
              category: f.category || 'GENERAL',
              question: f.question,
              answerHtml: f.answerHtml,
              sortOrder: idx
            })),
            galleries: galleriesPayload,
            recommendedPackageIds: draft.recommendedPackageIds.slice(0, 4),
            ...(Object.keys(seoPayload).length > 0 ? { seo: seoPayload } : {})
          };

          const result = draft.isNew
            ? await api('/packages', { method: 'POST', body: JSON.stringify(payload) })
            : await api(`/packages/${draft.id}`, { method: 'PATCH', body: JSON.stringify(payload) });

          const pubRoute = result && result.data && result.data.publishedRoute;
          const warn = result && result.data && result.data.publishWarning;
          toast(
            warn
              ? `Saved (publish warning: ${warn})`
              : (pubRoute ? `Saved & synced to ${pubRoute}` : (draft.isNew ? 'Package created.' : 'Package saved.'))
          );
          closeModal();
          if (onSaved) onSaved();
        } catch (err) {
          toast(err.message, 'error');
          saveBtn.disabled = false;
          saveBtn.textContent = draft.isNew ? 'Create & Sync Package' : 'Save & Sync Package';
        }
      }

      renderShell();
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  window.NutPackageEditor = {
    openPackageEditor
  };
})();
