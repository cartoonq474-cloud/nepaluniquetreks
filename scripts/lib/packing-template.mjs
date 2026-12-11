import { escapeHtmlAttr, escapeHtmlText } from './trip-utils.mjs';

const CATEGORY_ICONS = {
  clothing: `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.38 3.46 16 2a4 4 0 0 1-8 0L3.62 3.46a2 2 0 0 0-1.34 2.23l.58 3.47a1 1 0 0 0 .99.84H6v10c0 1.1.9 2 2 2h8a2 2 0 0 0 2-2V10h2.15a1 1 0 0 0 .99-.84l.58-3.47a2 2 0 0 0-1.34-2.23z"/></svg>`,
  footwear: `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 16v-2.38C4 11.5 2.97 10.5 3 8c.03-2.72 1.49-6 4.5-6C9.37 2 10 3.8 10 5.5c0 3.11-2 5.66-2 8.68V16a2 2 0 1 1-4 0Z"/><path d="M20 20v-2.38c0-2.12 1.03-3.12 1-5.62-.03-2.72-1.49-6-4.5-6C14.63 6 14 7.8 14 9.5c0 3.11 2 5.66 2 8.68V20a2 2 0 1 0 4 0Z"/></svg>`,
  packs: `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 10a4 4 0 0 1 4-4h8a4 4 0 0 1 4 4v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2Z"/><path d="M9 6V4a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2"/><path d="M8 12h8"/></svg>`,
  medical: `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><line x1="12" y1="8" x2="12" y2="14"/><line x1="9" y1="11" x2="15" y2="11"/></svg>`
};

const BAGGAGE_ICONS = {
  duffel: `<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 20h12a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2Z"/><path d="M9 6V4a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2"/><line x1="4" y1="12" x2="20" y2="12"/></svg>`,
  daypack: `<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 10a4 4 0 0 1 4-4h8a4 4 0 0 1 4 4v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2Z"/><path d="M9 6V4a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2"/><path d="M8 12h8"/></svg>`
};

const CHECK_ICON = `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>`;

export function selectGearProfileKey(trip) {
  const slug = String(trip.sourceSlug || '').toLowerCase();
  const title = String(trip.title || '').toLowerCase();
  const cat = String(trip.sourceCategory || '').toLowerCase();
  const type = String(trip.facts?.['treks type'] || '').toLowerCase();
  const alt = Number(trip.maxElevationM || 1400);

  if (trip.templateType === 'tour') {
    if (slug.includes('helicopter') || slug.includes('heli-') || title.includes('helicopter')) {
      return 'tour-helicopter';
    }
    if (
      slug === 'chitwan-national-park-safari' ||
      slug === 'bardiya-national-park-tour' ||
      ((title.includes('safari') || title.includes('national park')) && !slug.includes('kathmandu'))
    ) {
      return 'tour-wildlife';
    }
    if (slug.includes('overland-jeep') || slug.includes('upper-mustang') || title.includes('jeep')) {
      return 'tour-overland-jeep';
    }
    return 'tour-cultural';
  }

  if (cat.includes('expedition') || slug.includes('expedition') || alt >= 6800) return 'expedition';
  if (cat.includes('peak') || type.includes('climbing') || slug.includes('peak-climbing') || slug.includes('peak-climb') || alt >= 5800) return 'peak-climbing';
  if (cat.includes('off the beaten') || type.includes('camping')) return 'restricted-camping';
  if (Number(trip.durationDays) <= 2 || slug.includes('hiking') || slug.includes('hike')) return 'day-hike';
  if (alt >= 4000) return 'teahouse-high-pass';
  return 'teahouse-low';
}

function buildPackingIntroHtml(trip, profileKey) {
  const title = escapeHtmlText(trip.title);
  const alt = Number(trip.maxElevationM || 0);
  const altSpan = alt > 0 ? `<span data-altitude-m="${alt}">${alt.toLocaleString()} m</span>` : '';
  const saveNote = 'your progress saves automatically in this browser as you check off each item.';

  if (profileKey === 'tour-helicopter') {
    return `Helicopter sightseeing rapidly ascends from Kathmandu (<span data-altitude-m="1400">1,400 m</span>) to crisp Himalayan viewpoints${alt >= 3000 ? ` around ${altSpan}` : ''}. Packing warm, compact layers while keeping cabin bag weight minimal ensures comfort at altitude—and ${saveNote}`;
  }
  if (profileKey === 'tour-wildlife') {
    return `Jungle safaris in Nepal's subtropical Terai lowlands bring warm afternoons, misty dawn riverbanks, and quiet forest walks. Neutral earth-tone clothing, optics, and insect protection make every game drive effortless—and ${saveNote}`;
  }
  if (profileKey === 'tour-overland-jeep') {
    return `This overland 4WD journey transitions from lush mid-hills to arid trans-Himalayan canyons${alt >= 3000 ? ` reaching ${altSpan}` : ''}. Dust-resistant soft luggage and modular windproof layers keep you comfortable all day—and ${saveNote}`;
  }
  if (profileKey === 'tour-cultural') {
    return `${title} blends historic heritage squares, sacred shrines, and scenic Himalayan viewpoints across comfortable day drives and mild walks. Versatile, modest layers keep every stop effortless—and ${saveNote}`;
  }
  if (profileKey === 'day-hike') {
    return `${title} covers brisk ridge climbs and panoramic valley viewpoints${alt >= 1800 ? ` up to ${altSpan}` : ''} in a light daypack format. Smart breathable layers and hydration keep your hike relaxed—and ${saveNote}`;
  }
  if (profileKey === 'expedition') {
    return `${title} ascends into extreme Himalayan altitudes${alt >= 6000 ? ` up to ${altSpan}` : ''}, demanding certified high-altitude boots, sub-zero down systems, and redundant warmth. Use this interactive kit list to audit your expedition gear—and ${saveNote}`;
  }
  if (profileKey === 'peak-climbing') {
    return `${title} combines a scenic Himalayan approach with technical glacier and summit travel${alt >= 5000 ? ` up to ${altSpan}` : ''}. Pairing disciplined trail layering with fitted climbing hardware prepares you for summit morning—and ${saveNote}`;
  }
  if (profileKey === 'restricted-camping') {
    return `${title} traverses remote wilderness valleys and high mountain passes${alt >= 3500 ? ` reaching ${altSpan}` : ''}. A self-sufficient 4-season layering and camp-comfort system keeps you warm across off-grid stages—and ${saveNote}`;
  }
  if (profileKey === 'teahouse-high-pass') {
    return `${title} spans mild lower valleys to crisp alpine passes and high-altitude teahouses${alt >= 3500 ? ` reaching ${altSpan}` : ''}. A disciplined 4-season layering strategy keeps you warm, dry, and agile at every altitude—and ${saveNote}`;
  }
  return `${title} travels through lush foothill villages, terraced ridges, and cozy mountain lodges${alt >= 2000 ? ` up to ${altSpan}` : ''}. A lightweight, modular layering system keeps you comfortable from sunny trail climbs to cool evenings—and ${saveNote}`;
}

export function buildPackingSectionHtml(trip, gearProfiles) {
  const profileKey = selectGearProfileKey(trip);
  const profile = gearProfiles[profileKey] || gearProfiles['teahouse-low'];
  const categories = profile.categories || [];
  let itemNum = 0;

  const categoriesHtml = categories.map(cat => {
    const catKey = cat.key || 'gear';
    const iconKey = cat.icon || catKey;
    const iconSvg = CATEGORY_ICONS[iconKey] || CATEGORY_ICONS.clothing;
    const count = (cat.items || []).length;

    const itemsHtml = (cat.items || []).map(item => {
      itemNum += 1;
      const inputId = `pack-gear-${itemNum}`;
      const loanAttr = item.loan ? ' data-pack-loan="true"' : '';
      const loanTag = item.loan ? '\n                              <span class="abc-pack-loan-tag">Included Free</span>' : '';
      const qtyHtml = item.qty ? `<span class="abc-pack-qty">${escapeHtmlText(item.qty)}</span>` : '';

      return `                      <label class="abc-pack-item gear-item-row" data-pack-item-cat="${escapeHtmlAttr(catKey)}"${loanAttr}>
                        <input type="checkbox" id="${inputId}" class="gear-item-checkbox abc-pack-native-check">
                        <span class="abc-pack-checkbox-box" aria-hidden="true">${CHECK_ICON}</span>
                        <span class="abc-pack-item-body">
                          <span class="abc-pack-item-top">
                            <span class="abc-pack-item-title gear-item-label">${escapeHtmlText(item.name)}</span>
                            <span class="abc-pack-item-tags">${loanTag}
                              ${qtyHtml}
                            </span>
                          </span>
                          <span class="abc-pack-item-spec">${escapeHtmlText(item.desc)}</span>
                        </span>
                      </label>`;
    }).join('\n\n');

    return `                  <!-- Category: ${escapeHtmlText(cat.title)} -->
                  <div class="abc-pack-cat-card" data-pack-category="${escapeHtmlAttr(catKey)}">
                    <div class="abc-pack-cat-header">
                      <div class="abc-pack-cat-title-wrap">
                        <span class="abc-pack-cat-icon abc-pack-cat-icon--${escapeHtmlAttr(iconKey)}" aria-hidden="true">
                          ${iconSvg}
                        </span>
                        <h3 class="abc-pack-cat-heading">${escapeHtmlText(cat.title)}</h3>
                      </div>
                      <span class="abc-pack-cat-status" data-cat-counter="${escapeHtmlAttr(catKey)}">0 / ${count}</span>
                    </div>

                    <div class="abc-pack-list">
${itemsHtml}
                    </div>
                  </div>`;
  }).join('\n\n');

  const baggageCards = (profile.baggageCards || []).slice(0, 2);
  const baggageHtml = baggageCards.map((card, idx) => {
    const isDaypack = idx === 1 || card.type === 'daypack';
    const iconClass = isDaypack ? 'abc-pack-baggage-icon abc-pack-baggage-icon--daypack' : 'abc-pack-baggage-icon';
    const pillClass = isDaypack ? 'abc-pack-weight-pill abc-pack-weight-pill--blue' : 'abc-pack-weight-pill';
    const iconSvg = isDaypack ? BAGGAGE_ICONS.daypack : BAGGAGE_ICONS.duffel;

    return `                  <div class="abc-pack-baggage-card">
                    <span class="${iconClass}" aria-hidden="true">
                      ${iconSvg}
                    </span>
                    <div class="abc-pack-baggage-copy">
                      <div class="abc-pack-baggage-head">
                        <strong>${escapeHtmlText(card.title)}</strong>
                        <span class="${pillClass}">${escapeHtmlText(card.pill)}</span>
                      </div>
                      <p>${escapeHtmlText(card.desc)}</p>
                    </div>
                  </div>`;
  }).join('\n');

  const introHtml = buildPackingIntroHtml(trip, profileKey);

  return `          <!-- Section : Packing List -->
          <section id="section-packing" class="trek-detail-section">

            <h2 class="trek-section-title">Comprehensive Packing List: ${escapeHtmlText(trip.title)}</h2>

            <p class="abc-pack-intro">
              ${introHtml}
            </p>

            <div class="abc-pack-shell">

              <!-- Interactive Checklist Body -->
              <div class="abc-pack-body">
                <div class="abc-pack-grid" id="abcPackGrid">

${categoriesHtml}

                </div>

                <!-- Baggage Weight Distribution Guide -->
                <div class="abc-pack-baggage-grid" aria-label="Baggage weight distribution guide">
${baggageHtml}
                </div>
              </div>

              <!-- Local Gear Rental & Print Action Footer -->
              <div class="abc-pack-footer">
                <div class="abc-pack-footer-info">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>
                  <p>
                    ${escapeHtmlText(profile.rentalNote)}
                    <a href="../../equipment-checklist.html" class="abc-pack-guide-link">View Full Himalayan Gear Guide &rarr;</a>
                  </p>
                </div>
                <button type="button" id="abcPackPrintBtn" class="abc-pack-print-btn">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg>
                  <span>Print Packing Checklist</span>
                </button>
              </div>

            </div>

          </section>`;
}
