import { cleanSourceCopy, escapeHtmlAttr, escapeHtmlText } from './trip-utils.mjs';

const PANEL_CHECK_ICON = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="16 9 10.5 14.5 8 12"/></svg>`;
const PANEL_CROSS_ICON = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>`;
const ITEM_CHECK_ICON = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>`;
const ITEM_CROSS_ICON = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`;
const SHIELD_ICON = `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><polyline points="9 12 11 14 15 10"/></svg>`;
const ARROW_ICON = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>`;

const INCLUDE_CATEGORY_RULES = [
  { re: /welcome\s*(?:and|&|\/)\s*farewell|farewell\s+dinner|welcome\s+dinner|cultural\s+dinner/i, title: 'Welcome & Farewell Dinners' },
  { re: /airport.*(?:pick|drop|transfer)|(?:pick|drop).*airport|arrival.*departure.*transfer/i, title: 'Airport Transfers' },
  { re: /helicopter|heli\s+(?:flight|charter|return|shuttle)/i, title: 'Helicopter Charter & Flights' },
  { re: /domestic\s+flight|lukla\s+flight|flight.*(?:lukla|pokhara|jomsom|simikot|jhuphal|tumlingtar|bharatpur|nepalgunj)|(?:lukla|pokhara|jomsom).*flight/i, title: 'Domestic Flights' },
  { re: /kathmandu.*pokhara.*hotel|hotel.*kathmandu.*pokhara/i, title: 'City Hotel Stays' },
  { re: /kathmandu.*hotel|hotel.*kathmandu|accommodation.*(?:ktm|kathmandu)|(?:ktm|kathmandu).*accommodation/i, title: 'Kathmandu Hotel Stay' },
  { re: /pokhara.*hotel|hotel.*pokhara|accommodation.*pokhara|pokhara.*accommodation/i, title: 'Pokhara Hotel Stay' },
  { re: /jungle\s+resort|safari\s+lodge|chitwan.*(?:hotel|resort|lodge)|bardiya.*(?:hotel|resort|lodge)/i, title: 'Jungle Resort Accommodation' },
  { re: /tea\s*house|mountain\s+lodge|lodge.*during|tent|camping\s+accommodation|accommodation.*(?:trek|trail|mountain|tour|itinerary)/i, title: 'Mountain Lodge Accommodation' },
  { re: /private\s+(?:4wd|jeep|car|vehicle|van|transport)|ground\s+transfer|surface\s+transfer/i, title: 'Private Ground Transfers' },
  { re: /tourist\s+bus|sharing\s+jeep|local\s+jeep|sharing\s+van|bus\s+ticket|overland|drive.*to/i, title: 'Overland Transportation' },
  { re: /breakfast.*lunch.*dinner|full\s*board|3\s+(?:freshly\s+prepared\s+)?meals|all\s+meals|meals\s+during/i, title: 'Full Board on Trek' },
  { re: /breakfast|lunch|dinner|seasonal\s+fresh\s+fruits|tea\s+or\s+coffee/i, title: 'Meals & Dining' },
  { re: /climbing\s+sherpa|summit\s+guide|expedition\s+leader/i, title: 'Climbing Sherpa & Expedition Crew' },
  { re: /porter|luggage\s+carry|carry.*bag/i, title: 'Dedicated Porter Support' },
  { re: /assistant\s+guide/i, title: 'Assistant Guide Support' },
  { re: /guide.*(?:insurance|salary|food|lodging)|staff.*(?:insurance|salary|food|lodging)|food.*accommodation.*(?:staff|guide|porter)/i, title: 'Crew Wages, Meals & Insurance' },
  { re: /trekking\s+guide|sherpa\s+guide|licensed.*guide|english[-\s]speaking.*guide|cultural.*guide|local\s+guide|safari\s+guide/i, title: 'Licensed Local Guide' },
  { re: /climbing\s+permit|peak\s+permit|royalty|nma\s+permit|expedition\s+permit/i, title: 'Climbing Permits & Royalties' },
  { re: /restricted\s+area|rap\s+permit|special\s+permit/i, title: 'Restricted Area Permits' },
  { re: /tims|acap|mcap|national\s+park|conservation\s+area|permit|paperwork/i, title: 'Permits & Documentation' },
  { re: /sightseeing|monument|entrance\s+fee|heritage|safari\s+activit|canoe|jeep\s+safari|cultural\s+tour/i, title: 'Sightseeing & Entrance Fees' },
  { re: /sleeping\s+bag|down\s+jacket|duffel\s+bag|trekking\s+pole|climbing\s+gear|rope|tents?\s+and\s+kitchen|camping\s+equipment/i, title: 'Complimentary Expedition Gear' },
  { re: /oximeter|oxygen|first[-\s]aid|medical\s+kit|satellite\s+phone|emergency\s+coordination/i, title: 'Safety & Medical Support' },
  { re: /map|t-?shirt|certificate|sun\s+hat|souvenir|gift/i, title: 'Trip Map, T-Shirt & Certificate' },
  { re: /government\s+tax|vat|service\s+charge|official\s+expense/i, title: 'Government Taxes & Service Fees' },
  { re: /water\s+purification|boiled\s+water|drinking\s+water/i, title: 'Safe Drinking Water' },
  { re: /hotel|resort|accommodation|stay|night/i, title: 'Hotel Accommodation' }
];

const EXCLUDE_CATEGORY_RULES = [
  { re: /international\s+(?:airfare|flight|ticket|travel\s+ticket)/i, title: 'International Airfare' },
  { re: /nepal\s+(?:entry\s+)?(?:tourist\s+)?visa|visa\s+fee|entry\s+visa/i, title: 'Nepal Entry Visa' },
  { re: /insurance|evacuation/i, title: 'Travel & Medical Insurance' },
  { re: /lunch(?:es)?\s*(?:and|&)\s*dinner|meals\s+in\s+(?:kathmandu|pokhara|city)|city\s+meals/i, title: 'City Lunches & Dinners' },
  { re: /extra\s+night|additional\s+(?:hotel\s+)?night|early\s+return|late\s+departure/i, title: 'Extra City Hotel Nights' },
  { re: /alcohol|bar\s+bill|soft\s+drink|beverage|mineral\s+water|bottled\s+water|cold\s+and\s+hot\s+drinks|extra\s+drinks|snacks/i, title: 'Beverages, Water & Bar Bills' },
  { re: /hot\s+shower|battery|charging|wi-?fi|internet|telephone|laundry/i, title: 'Personal Lodge Extras' },
  { re: /tip(?:s|ping)?|gratuit/i, title: 'Tips & Gratuities for Crew' },
  { re: /personal\s+(?:trekking\s+|climbing\s+)?(?:gear|equipment|clothing|items)/i, title: 'Personal Trekking Gear' },
  { re: /unforeseen|delay|cancel(?:ed|led)\s+flight|weather\s+disruption|strike|natural\s+disaster|political/i, title: 'Unforeseen Delay Costs' },
  { re: /single\s+(?:room\s+)?supplement/i, title: 'Single Room Supplement' },
  { re: /domestic\s+flight/i, title: 'Optional Domestic Flights' },
  { re: /helicopter|charter/i, title: 'Optional Helicopter Charter' },
  { re: /entrance\s+fee|monument\s+fee|sightseeing/i, title: 'Optional Sightseeing Fees' },
  { re: /personal\s+expense|souvenir|shopping/i, title: 'Personal Expenses' },
  { re: /not\s+mentioned|anything\s+else|other\s+cost|above\s+included/i, title: 'Items Not Listed as Included' }
];

function cleanDisplayText(raw = '') {
  return cleanSourceCopy(String(raw || ''))
    .replace(/\s+/g, ' ')
    .trim();
}

function capitalizeFirst(str = '') {
  if (!str) return '';
  return str.charAt(0).toUpperCase() + str.slice(1);
}

/**
 * Normalize a raw string or { title, desc } object into { title, desc }.
 * Preserves existing title+desc pairs verbatim, splits explicit "Title: Desc" strings,
 * and derives a crisp semantic heading for longer single-string items without ever
 * fabricating facts or repeating duplicate headings in the same panel.
 */
export function normalizeIncExcItem(entry, isInclude, usedTitles = new Set()) {
  if (entry && typeof entry === 'object' && !Array.isArray(entry)) {
    const title = cleanDisplayText(entry.title || '');
    const desc = cleanDisplayText(entry.desc || '');
    if (title) return { title, desc };
    if (desc) return { title: desc, desc: '' };
    return null;
  }

  const text = cleanDisplayText(entry);
  if (!text) return null;

  // 1. Explicit "Title: Description" or "Title — Description" split
  const sepMatch = text.match(/:\s+|\s+[–—]\s+/);
  if (sepMatch && sepMatch.index >= 4 && sepMatch.index <= 58) {
    const prefix = text.slice(0, sepMatch.index).trim();
    const remainder = text.slice(sepMatch.index + sepMatch[0].length).trim();
    const openParens = (prefix.match(/\(/g) || []).length;
    const closeParens = (prefix.match(/\)/g) || []).length;
    if (openParens === closeParens && remainder.length >= 8) {
      return { title: capitalizeFirst(prefix), desc: capitalizeFirst(remainder) };
    }
  }

  // 2. Short phrase -> render cleanly as title-only (no redundant description)
  const wordCount = text.split(/\s+/).length;
  if (text.length <= 36 && wordCount <= 5) {
    return { title: capitalizeFirst(text.replace(/\.$/, '')), desc: '' };
  }

  // 3. Semantic heading derivation for longer descriptive sentences
  const rules = isInclude ? INCLUDE_CATEGORY_RULES : EXCLUDE_CATEGORY_RULES;
  for (const rule of rules) {
    if (rule.re.test(text) && !usedTitles.has(rule.title.toLowerCase())) {
      // Avoid pairing a heading that is essentially identical to the text
      const normTitle = rule.title.toLowerCase().replace(/[^a-z0-9]/g, '');
      const normText = text.toLowerCase().replace(/[^a-z0-9]/g, '');
      if (normTitle === normText) {
        return { title: capitalizeFirst(text.replace(/\.$/, '')), desc: '' };
      }
      usedTitles.add(rule.title.toLowerCase());
      return { title: rule.title, desc: capitalizeFirst(text) };
    }
  }

  // 4. Fallback: render clean full text as title-only card
  return { title: capitalizeFirst(text), desc: '' };
}

function renderItemList(rawItems, isInclude) {
  const usedTitles = new Set();
  const items = (rawItems || [])
    .map(item => normalizeIncExcItem(item, isInclude, usedTitles))
    .filter(Boolean);

  const iconSvg = isInclude ? ITEM_CHECK_ICON : ITEM_CROSS_ICON;
  const shouldSpanLast = items.length > 2 && items.length % 2 === 1;

  return items.map((item, idx) => {
    const classes = ['abc-inc-item'];
    if (!isInclude) classes.push('abc-inc-item--excluded');
    if (shouldSpanLast && idx === items.length - 1) classes.push('abc-inc-item--full');
    if (!item.desc) classes.push('abc-inc-item--compact');

    const descHtml = item.desc
      ? `\n                      <span class="abc-inc-item-desc">${escapeHtmlText(item.desc)}</span>`
      : '';

    return `                  <li class="${classes.join(' ')}">
                    <span class="abc-inc-item-icon" aria-hidden="true">
                      ${iconSvg}
                    </span>
                    <div class="abc-inc-item-body">
                      <span class="abc-inc-item-title">${escapeHtmlText(item.title)}</span>${descHtml}
                    </div>
                  </li>`;
  }).join('\n');
}

function defaultIntroText({ isTour, isLuxury }) {
  if (isLuxury) {
    return isTour
      ? 'Transparency is fundamental to our luxury Nepal tour ethos. We provide complete clarity on all inclusions, hotel standards, private transport, and curated arrangements so you know exactly what is covered before departure.'
      : 'Transparency is fundamental to our luxury trekking ethos. We provide complete clarity on all inclusions, logistics, and lodge standards so you know exactly what is arranged before departure.';
  }
  if (isTour) {
    return 'Transparency is fundamental to our guided Nepal tour ethos. We provide complete clarity on all inclusions, hotel stays, transport, and sightseeing arrangements so you know exactly what is covered before departure.';
  }
  return 'Transparency is fundamental to our Himalayan trekking ethos. We provide complete clarity on all inclusions, logistics, permits, and lodge standards so you know exactly what is arranged before departure.';
}

function defaultPanelSubtitles({ isTour, isHeli }) {
  if (isHeli) {
    return {
      includedSub: 'Charter flights, airport transfers, permits & flight coordination',
      excludedSub: 'International travel, personal expenses & optional extras'
    };
  }
  if (isTour) {
    return {
      includedSub: 'Hotels, private transfers, guided sightseeing, permits & support',
      excludedSub: 'International travel, personal expenses & optional extras'
    };
  }
  return {
    includedSub: 'Stays, transport, trek meals, permits, gear & mountain crew',
    excludedSub: 'Personal travel arrangements and optional trail extras'
  };
}

function renderPanelStack(pkg, { showPkgSuffix, includedSub, excludedSub }) {
  const pkgLabel = cleanDisplayText(pkg.title || '');
  const includeHeading = showPkgSuffix && pkgLabel
    ? `What is Included (${pkgLabel})`
    : 'What is Included';

  const incItemsHtml = renderItemList(pkg.includes, true);
  const excItemsHtml = renderItemList(pkg.excludes, false);

  return `            <div class="abc-inc-stack">

              <!-- What is Included -->
              <div class="abc-inc-panel abc-inc-panel--included">
                <div class="abc-inc-panel-head">
                  <div class="abc-inc-panel-head-left">
                    <div class="abc-inc-panel-icon" aria-hidden="true">
                      ${PANEL_CHECK_ICON}
                    </div>
                    <div>
                      <h3 class="abc-inc-panel-heading">${escapeHtmlText(includeHeading)}</h3>
                      <p class="abc-inc-panel-sub">${escapeHtmlText(includedSub)}</p>
                    </div>
                  </div>
                </div>

                <ul class="abc-inc-grid">
${incItemsHtml}
                </ul>
              </div>

              <!-- What is Excluded -->
              <div class="abc-inc-panel abc-inc-panel--excluded">
                <div class="abc-inc-panel-head">
                  <div class="abc-inc-panel-head-left">
                    <div class="abc-inc-panel-icon" aria-hidden="true">
                      ${PANEL_CROSS_ICON}
                    </div>
                    <div>
                      <h3 class="abc-inc-panel-heading">What is Excluded</h3>
                      <p class="abc-inc-panel-sub">${escapeHtmlText(excludedSub)}</p>
                    </div>
                  </div>
                </div>

                <ul class="abc-inc-grid">
${excItemsHtml}
                </ul>
              </div>

            </div>`;
}

/**
 * Render the unified Includes & Excludes section matching /trek/annapurna-base-camp-luxury-trek/.
 */
export function renderIncludesSection({
  title,
  templateType = 'trek',
  isLuxury = false,
  isHeli = false,
  introText = '',
  packages = [],
  hasBookingSection = true
}) {
  const isTour = templateType === 'tour';
  const cleanTitle = cleanDisplayText(title || (isTour ? 'This Tour' : 'This Trek'));
  const resolvedIntro = cleanDisplayText(introText) || defaultIntroText({ isTour, isLuxury });
  const { includedSub, excludedSub } = defaultPanelSubtitles({ isTour, isHeli });

  const validPkgs = packages.length ? packages : [{ key: 'regular', title: 'Regular Package', includes: [], excludes: [] }];
  const hasMultiplePkgs = validPkgs.length > 1;

  let bodyHtml;
  if (hasMultiplePkgs) {
    const tabBar = `            <div class="pkg-cost-tabs">${validPkgs.map((p, i) => `<button type="button" class="pkg-cost-tab-btn${i === 0 ? ' active' : ''}" data-pkg-tab="${escapeHtmlAttr(p.key)}">${escapeHtmlText(cleanDisplayText(p.title || `Package ${i + 1}`))}</button>`).join('')}</div>`;
    const panelsHtml = validPkgs.map((p, i) => `            <div class="pkg-cost-panel${i === 0 ? ' active' : ''}" data-pkg-panel="${escapeHtmlAttr(p.key)}">
${renderPanelStack(p, { showPkgSuffix: true, includedSub, excludedSub })}
            </div>`).join('\n\n');
    bodyHtml = `${tabBar}\n\n${panelsHtml}`;
  } else {
    bodyHtml = renderPanelStack(validPkgs[0], { showPkgSuffix: false, includedSub, excludedSub });
  }

  const ctaAttrs = hasBookingSection
    ? `href="#section-booking" class="abc-inc-protection-cta"`
    : `href="#section-dates" class="abc-inc-protection-cta open-inquiry-btn" data-trek-title="${escapeHtmlAttr(cleanTitle)}"`;

  return `          <!-- Section : Includes & Excludes -->
          <section id="section-includes" class="trek-detail-section">

            <div class="abc-inc-header">
              <div class="abc-inc-header-main">
                <h2 class="abc-inc-title">What is Included &amp; Excluded in ${escapeHtmlText(cleanTitle)}</h2>
                <div class="abc-inc-title-accent"></div>
              </div>
            </div>

            <p class="abc-inc-intro">
              ${escapeHtmlText(resolvedIntro)}
            </p>

${bodyHtml}

            <!-- Booking Protection & Deposit Banner -->
            <div class="abc-inc-protection">
              <div class="abc-inc-protection-main">
                <div class="abc-inc-protection-icon" aria-hidden="true">
                  ${SHIELD_ICON}
                </div>
                <div class="abc-inc-protection-copy">
                  <h4 class="abc-inc-protection-title">100% Financial Protection &amp; Flexible Booking</h4>
                  <p class="abc-inc-protection-text">Secure your preferred dates with a 20% deposit. Enjoy lifetime deposit flexibility and free date transfers up to 30 days before departure.</p>
                  <div class="abc-inc-protection-pills">
                    <span class="abc-inc-protection-pill">20% Deposit</span>
                    <span class="abc-inc-protection-pill">Lifetime Credit</span>
                    <span class="abc-inc-protection-pill">Free Date Transfers</span>
                  </div>
                </div>
              </div>
              <a ${ctaAttrs}>
                Book With Confidence
                ${ARROW_ICON}
              </a>
            </div>

          </section>`;
}
