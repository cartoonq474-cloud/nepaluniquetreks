import { cleanSourceCopy, escapeHtmlAttr, escapeHtmlText } from './trip-utils.mjs';
import { selectGearProfileKey } from './packing-template.mjs';

export const DOC_ICON_SVG = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/></svg>`;
export const CHECK_ICON_SVG = `<svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>`;
export const CHEVRON_ICON_SVG = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>`;
export const BULK_CHEVRON_SVG = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>`;
export const TIP_ICON_SVG = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>`;

export function renderSherpaTipBox(heading, textHtml) {
  return `<div class="sherpa-tip-box">
                      <div class="sherpa-tip-header">
                        ${TIP_ICON_SVG}
                        <span>${escapeHtmlText(heading)}</span>
                      </div>
                      <p>
                        ${textHtml}
                      </p>
                    </div>`;
}

export function renderGuideSectionShell({ sectionTitle, introHtml, guides }) {
  const total = guides.length;
  const cardsHtml = guides.map((g, idx) => {
    const id = escapeHtmlAttr(g.id || `guide-${idx + 1}`);
    const cat = escapeHtmlAttr(g.category || 'logistics');
    const titleHtml = g.titleIsHtml ? g.title : escapeHtmlText(g.title);

    return `              <!-- Guide ${idx + 1} -->
              <div class="detail-accordion-card" data-category="${cat}" data-detail-id="${id}">
                <div class="detail-accordion-header">
                  <div class="detail-accordion-header-left">
                    <div class="detail-icon-container">
                      ${DOC_ICON_SVG}
                      <div class="detail-check-bubble" aria-hidden="true">
                        ${CHECK_ICON_SVG}
                      </div>
                    </div>
                    <h3 class="detail-accordion-title">${titleHtml}</h3>
                  </div>
                  <div class="detail-accordion-chevron" aria-hidden="true">
                    ${CHEVRON_ICON_SVG}
                  </div>
                </div>
                <div class="detail-accordion-content">
                  <div class="detail-accordion-content-inner">
                    ${g.bodyHtml}
                  </div>
                </div>
              </div>`;
  }).join('\n\n');

  return `          <!-- Section : Trip Details -->
          <section id="section-details" class="trek-detail-section">

            <div class="abc-guides-header">
              <h2 class="abc-guides-title">${escapeHtmlText(sectionTitle)}</h2>
              <div class="abc-guides-accent"></div>
            </div>

            <p class="abc-guides-intro">
              ${introHtml}
            </p>

            <!-- Controls Row: Expand All + Floating Pill Progress Tracker -->
            <div class="abc-guides-toolbar">
              <div class="details-bulk-actions">
                <button type="button" id="guidesToggleAllBtn" class="guides-bulk-toggle-btn">
                  ${BULK_CHEVRON_SVG}
                  <span>Expand All</span>
                </button>
              </div>
              <div class="details-progress-badge">
                <div class="details-progress-ring-box">
                  <svg width="44" height="44" aria-hidden="true">
                    <circle class="details-progress-ring-bg" r="18" cx="22" cy="22"></circle>
                    <circle class="details-progress-ring-bar" r="18" cx="22" cy="22"></circle>
                  </svg>
                </div>
                <div class="details-progress-text-box">
                  <span class="details-progress-count">0/${total} read</span>
                  <span class="details-progress-status">Nice start — keep going</span>
                </div>
              </div>
            </div>

            <!-- Accordion List (${total} Comprehensive Guides) -->
            <div class="detail-accordion-list">

${cardsHtml}

            </div>

          </section>`;
}

function classifyTopic(title = '') {
  const t = title.toLowerCase();
  if (/altitude|acclimat|ams|sick|health|oxygen|safety|insurance|evac|rescue/.test(t)) return { topic: 'altitude', category: 'altitude' };
  if (/accommodat|hotel|lodge|teahouse|tea house|camp|stay|sleep|food|meal|dining|diet/.test(t)) return { topic: 'accommodation', category: 'accommodation' };
  if (/train|fitness|difficult|hard|challeng|prepar|physical|suitab|grade|level/.test(t)) return { topic: 'fitness', category: 'fitness' };
  if (/season|weather|month|climate|best time|monsoon|winter|spring|autumn|temperature/.test(t)) return { topic: 'weather', category: 'weather' };
  if (/pack|gear|equip|cloth|layer|luggage|weight|bag/.test(t)) return { topic: 'packing', category: 'logistics' };
  if (/transport|flight|drive|jeep|road|transfer|heli|airport|getting/.test(t)) return { topic: 'transport', category: 'logistics' };
  if (/permit|visa|tims|acap|national park|conserv|fee|checkpoint|restrict/.test(t)) return { topic: 'permits', category: 'logistics' };
  if (/wifi|wi-fi|internet|electric|charg|phone|sim|battery|connect|network|other service/.test(t)) return { topic: 'connectivity', category: 'logistics' };
  if (/water|hydrat|drink/.test(t)) return { topic: 'water', category: 'altitude' };
  if (/cultur|etiquet|custom|villag|monaster|festival|heritage|wildlife|safari|photo/.test(t)) return { topic: 'culture', category: 'culture' };
  if (/book|cost|price|private|custom|solo|group|why choose|expect/.test(t)) return { topic: 'booking', category: 'logistics' };
  return { topic: 'general', category: 'logistics' };
}

function getTipForTopic(topic, isTour) {
  const tips = {
    altitude: {
      heading: isTour ? 'Elevation & Comfort Tip' : 'Sherpa Altitude Advice',
      text: isTour
        ? 'Drink plenty of water throughout travel days, pace yourself on uphill temple steps or viewpoint walks, and notify your guide immediately if you feel lightheaded at higher stops.'
        : 'Drink 3 to 4 liters of purified water daily, avoid alcohol and sleeping pills above 3,000 m, and maintain a steady, conversational walking pace. The mountains always reward patience.'
    },
    accommodation: {
      heading: isTour ? 'Hospitality & Dining Tip' : 'Lodge & Dining Tip',
      text: isTour
        ? 'Let our Kathmandu team know about dietary preferences, room bedding requests, or special occasions at booking so we can coordinate seamless upgrades with partner hotels.'
        : 'Above lower valley villages, hot freshly cooked vegetarian meals such as Dal Bhat and garlic soup are the safest, most energizing options for mountain recovery.'
    },
    fitness: {
      heading: isTour ? 'Comfort & Pacing Tip' : 'Conditioning & Footwear Tip',
      text: isTour
        ? 'Comfortable broken-in walking shoes with light grip make stone courtyards, forest paths, and scenic sunrise steps far more enjoyable across multi-day itineraries.'
        : 'Break in your trekking boots over several training walks before arriving in Nepal, and practice downhill stepping with trekking poles to protect your knees.'
    },
    weather: {
      heading: 'Seasonal Timing Tip',
      text: 'Early mornings in the Himalayas almost always bring the clearest mountain views before afternoon clouds build. Keep a light windproof jacket accessible in your daypack year-round.'
    },
    packing: {
      heading: 'Smart Packing Tip',
      text: 'Leave extra city clothing or non-essential suitcases in complimentary locked luggage storage at your Kathmandu or Pokhara hotel while traveling lighter on the main route.'
    },
    transport: {
      heading: 'Transfer & Flight Tip',
      text: 'Domestic flights and mountain highways in Nepal can occasionally shift with weather. Keeping one flexible buffer day in Kathmandu before your international return flight removes all stress.'
    },
    permits: {
      heading: 'Documentation Tip',
      text: 'Carry a physical copy of your passport, two passport-sized photos, and your travel insurance policy details. Our Kathmandu operations team handles all permit paperwork prior to departure.'
    },
    connectivity: {
      heading: 'Battery & SIM Tip',
      text: 'Pick up a local Ncell or Nepal Telecom eSIM/SIM card at Kathmandu airport for reliable city and valley data, and carry a 10,000–20,000 mAh power bank kept warm overnight.'
    },
    water: {
      heading: 'Hydration Tip',
      text: 'Carry a reusable 1-liter bottle and purify refill water rather than buying single-use plastic bottles. Adding an electrolyte packet on warm or steep days helps prevent fatigue.'
    },
    culture: {
      heading: 'Local Etiquette Tip',
      text: 'Always ask warmly before taking close-up portraits, walk clockwise around Buddhist stupas and mani walls, and remove shoes before entering monastery halls or family shrines.'
    },
    booking: {
      heading: 'Customization Tip',
      text: 'Every Nepal Unique Treks itinerary can be tailored as a private departure with flexible dates, hotel tier upgrades, or optional scenic extensions—just message our Kathmandu team.'
    }
  };
  return tips[topic] || tips.booking;
}

function cleanUsefulBodyHtml(rawHtml, manifest) {
  let html = String(rawHtml || '').trim();
  const bySlug = new Map((manifest?.packages || []).map(p => [p.sourceSlug, p]));

  // Rewrite internal nepaluniquetreks.com links
  html = html.replace(/https?:\/\/(?:www\.)?nepaluniquetreks\.com\/trip\/([a-z0-9-]+)\/?/gi, (m, slug) => {
    const target = bySlug.get(slug.toLowerCase());
    if (target && !target.deferred) return `../../${target.targetDir}/`;
    return '../../nepal-trekking-packages/';
  });
  html = html.replace(/https?:\/\/(?:www\.)?nepaluniquetreks\.com\/region\/([a-z0-9-]+)\/?/gi, (m, rSlug) => {
    if (rSlug.includes('everest')) return '../../everest-region-treks/';
    if (rSlug.includes('annapurna')) return '../../annapurna-region-treks/';
    if (rSlug.includes('langtang')) return '../../langtang-region-treks/';
    if (rSlug.includes('manaslu')) return '../../manaslu-region-treks/';
    if (rSlug.includes('mustang')) return '../../mustang-region-treks/';
    if (rSlug.includes('dolpo')) return '../../dolpo-region-treks/';
    if (rSlug.includes('kanchenjunga')) return '../../kanchenjunga-region-treks/';
    if (rSlug.includes('peak')) return '../../peak-climbing-nepal/';
    return '../../nepal-trekking-packages/';
  });
  html = html.replace(/https?:\/\/(?:www\.)?nepaluniquetreks\.com\/activity\/([a-z0-9-]+)\/?/gi, '../../nepal-trekking-packages/');
  html = html.replace(/href="https?:\/\/(?:www\.)?nepaluniquetreks\.com\/?"/gi, 'href="../../index.html"');

  // Remove empty tags, stray <i></i>, inline styles, and outer div wrappers
  html = html
    .replace(/<i[^>]*>\s*<\/i>/gi, '')
    .replace(/\sstyle="[^"]*"/gi, '')
    .replace(/<div[^>]*>/gi, '')
    .replace(/<\/div>/gi, '')
    .replace(/<p>\s*(?:&nbsp;|\s)*<\/p>/gi, '')
    .replace(/<h([1-2])\b[^>]*>/gi, '<h3>')
    .replace(/<\/h[1-2]>/gi, '</h3>')
    .replace(/<table\b[^>]*>([\s\S]*?)<\/table>/gi, '<div class="abc-guide-table-wrap"><table class="abc-guide-table">$1</table></div>')
    .trim();

  return cleanSourceCopy(html);
}

function parseUsefulInfoGuides(trip, manifest) {
  const raw = String(trip.usefulInfoHtml || '').trim();
  if (!raw || raw.length < 30) return [];

  const isTour = trip.templateType === 'tour';
  const parts = raw
    .split(/(?=<div[^>]*>\s*<div[^>]*>\s*<button[^>]*>)/i)
    .filter(p => /<button/i.test(p));

  const guides = [];
  const seenTitles = new Set();

  for (const part of parts) {
    const match = part.match(/<button[^>]*>([\s\S]*?)<\/button>\s*<\/div>\s*<div[^>]*>\s*<div[^>]*>([\s\S]*)/i);
    if (!match) continue;

    const cleanTitle = cleanSourceCopy(
      match[1]
        .replace(/<[^>]+>/g, ' ')
        .replace(/&amp;/g, '&')
        .replace(/&#39;/g, "'")
        .replace(/&quot;/g, '"')
        .replace(/\s+/g, ' ')
        .trim()
    );
    const bodyCore = cleanUsefulBodyHtml(match[2].replace(/(?:\s*<\/div>\s*)+$/i, ''), manifest);
    const plainWordCount = bodyCore.replace(/<[^>]+>/g, ' ').trim().split(/\s+/).filter(Boolean).length;

    if (!cleanTitle || plainWordCount < 15) continue;
    const titleKey = cleanTitle.toLowerCase();
    if (seenTitles.has(titleKey)) continue;
    seenTitles.add(titleKey);

    const { topic, category } = classifyTopic(cleanTitle);
    const tip = getTipForTopic(topic, isTour);
    const bodyHtml = `${bodyCore}\n                    ${renderSherpaTipBox(tip.heading, escapeHtmlText(tip.text))}`;

    guides.push({
      id: `guide-src-${guides.length + 1}`,
      topic,
      category,
      title: cleanTitle,
      bodyHtml
    });
  }

  return guides;
}

function buildTrekCoreGuides(trip, profileKey) {
  const f = trip.facts || {};
  const title = trip.title;
  const titleEsc = escapeHtmlText(title);
  const region = trip.regionLabel || 'Himalayan';
  const regionEsc = escapeHtmlText(region);
  const duration = trip.durationDisplay || `${trip.durationDays || 10} Days`;
  const durationEsc = escapeHtmlText(duration);
  const altNum = Number(trip.maxElevationM || 0);
  const altDisplay = f['max elevation'] || (altNum > 0 ? `${altNum.toLocaleString()} m` : 'High Himalayan Elevation');
  const altSpan = altNum > 0
    ? `<span data-altitude-m="${altNum}">${altNum.toLocaleString()} m / ${Math.round(altNum * 3.28084).toLocaleString()} ft</span>`
    : escapeHtmlText(altDisplay);
  const gradeEsc = escapeHtmlText(f.grade || 'Moderate');
  const accommEsc = escapeHtmlText(f.accommodation || 'Hotel, Lodge & Teahouse');
  const transportEsc = escapeHtmlText(f.transportation || 'Private Tourist Vehicle & Domestic Transfers');
  const seasonEsc = escapeHtmlText(f['best season'] || 'Spring (Mar–May) & Autumn (Sep–Nov)');

  const isCamping = profileKey === 'restricted-camping' || /camping|tented/i.test(f['treks type'] || '');
  const isClimbing = profileKey === 'peak-climbing' || profileKey === 'expedition';
  const isDayHike = profileKey === 'day-hike';
  const isHighAlt = altNum >= 3500;

  const permitsInfo = (() => {
    const hay = `${trip.sourceSlug || ''} ${region} ${title}`.toLowerCase();
    if (hay.includes('annapurna') || hay.includes('mardi') || hay.includes('poon') || hay.includes('ghorepani') || hay.includes('khopra') || hay.includes('tilicho') || hay.includes('nar-phu') || hay.includes('jomsom') || hay.includes('mustang')) {
      return hay.includes('upper-mustang') || hay.includes('nar-phu') || hay.includes('damodar')
        ? 'Special Restricted Area Permit (RAP) issued through a registered Nepali trekking agency, plus the Annapurna Conservation Area Permit (ACAP) and mandatory licensed guide registration.'
        : 'Annapurna Conservation Area Project (ACAP) entry permit and TIMS / local municipality conservation registration checked at trailhead checkpoints.';
    }
    if (hay.includes('everest') || hay.includes('gokyo') || hay.includes('ama-dablam') || hay.includes('island-peak') || hay.includes('lobuche') || hay.includes('mera') || hay.includes('pikey') || hay.includes('cholatse')) {
      return 'Khumbu Pasang Lhamu Rural Municipality entry permit and Sagarmatha National Park (or Makalu Barun National Park for Mera Peak) entry permit, plus NMA climbing permit where summit climbs apply.';
    }
    if (hay.includes('manaslu') || hay.includes('tsum')) {
      return 'Manaslu Restricted Area Permit (MRAP), Manaslu Conservation Area Permit (MCAP), and Annapurna Conservation Area Permit (ACAP)—requiring a minimum of two trekkers with a licensed Nepali guide.';
    }
    if (hay.includes('langtang') || hay.includes('gosaikunda') || hay.includes('helambu') || hay.includes('tamang') || hay.includes('ganesh') || hay.includes('ruby')) {
      return 'Langtang National Park entry permit and TIMS / local conservation area registration arranged by our Kathmandu office before your trailhead departure.';
    }
    if (hay.includes('kanchenjunga') || hay.includes('dolpo') || hay.includes('makalu') || hay.includes('rolwaling') || hay.includes('dhaulagiri') || hay.includes('himlung')) {
      return 'Restricted Area Permit (RAP) and Conservation Area / National Park entry permits issued via our licensed Kathmandu agency, verified at regional police and park checkposts.';
    }
    return 'All required National Park / Conservation Area entry permits and local trail registrations arranged in Kathmandu prior to departure.';
  })();

  const guides = [
    {
      id: 'guide-altitude-safety',
      topic: 'altitude',
      category: 'altitude',
      title: isHighAlt
        ? `Acclimatization & Altitude Safety: Staged Ascent to ${altNum.toLocaleString()}m`
        : `Trail Pacing, Elevation Profile & Safety (${altDisplay})`,
      bodyHtml: isHighAlt
        ? `<p>
                      Reaching the high point of the ${titleEsc} (${altSpan}) involves genuine high-altitude exposure where atmospheric pressure and available oxygen drop significantly compared to sea level. Regardless of age or prior athletic ability, physiological acclimatization requires steady pacing and hydration.
                    </p>
                    <p>
                      Our ${durationEsc} itinerary is structured with sensible daily elevation gains across the ${regionEsc} corridor so your body adapts naturally before reaching the highest camps and passes.
                    </p>
                    <ul>
                      <li><strong>Early Warning Signs:</strong> Mild headache, unusual fatigue, reduced appetite, nausea, or disturbed sleep should always be reported to your guide immediately.</li>
                      <li><strong>Safety Golden Rule:</strong> Never ascend higher with worsening symptoms of Acute Mountain Sickness (AMS). Rest, hydrate, and descend promptly if symptoms persist.</li>
                      <li><strong>Daily Oximeter Checks:</strong> Your licensed Nepal Unique Treks guide carries a fingertip pulse oximeter and comprehensive high-altitude first-aid kit to monitor resting SpO2 and heart rate daily.</li>
                    </ul>
                    ${renderSherpaTipBox('Sherpa Altitude Advice', 'Drink 3 to 4 liters of purified water daily, avoid alcohol and sleeping pills above 3,000 m, and keep a steady conversational &ldquo;bistari&rdquo; (slow) walking rhythm.')}`
        : `<p>
                      The ${titleEsc} reaches a maximum elevation of ${altSpan} and is rated <strong>${gradeEsc}</strong>. While the risk of severe high-altitude sickness is minimal below 3,000 m, mountain trails still feature undulating stone steps, forest climbs, and sustained descents.
                    </p>
                    <ul>
                      <li><strong>Steady Pacing:</strong> Walking at an unhurried conversational rhythm preserves leg strength and makes viewpoints far more enjoyable.</li>
                      <li><strong>Joint Protection:</strong> Telescopic trekking poles dramatically reduce knee strain on prolonged stone-stair descents.</li>
                      <li><strong>Guided Support:</strong> Your licensed local guide carries a full trail first-aid kit and monitors group hydration, weather shifts, and rest stops throughout the ${durationEsc} itinerary.</li>
                    </ul>
                    ${renderSherpaTipBox('Trail Pacing Tip', 'Start each trekking morning hydrated and lightly layered—you will warm up quickly within the first 15 minutes of uphill walking.')}`
    },
    {
      id: 'guide-accommodation',
      topic: 'accommodation',
      category: 'accommodation',
      title: isCamping
        ? `City Hotels & Full-Service Wilderness Camp Standards`
        : `City Hotels & Mountain Lodge / Teahouse Standards (${f.accommodation || 'Hotel & Teahouse'})`,
      bodyHtml: `<p>
                      Knowing what to expect from lodging transitions along the ${titleEsc} helps you settle in comfortably from day one. Accommodation on this package follows <strong>${accommEsc}</strong> across city stays and mountain stops.
                    </p>
                    <ul>
                      <li><strong>Kathmandu / Pokhara City Stays:</strong> Comfortable tourist-standard or upgraded hotels with private en-suite bathrooms, reliable hot showers, Wi-Fi, and luggage storage for extra city bags.</li>
                      <li><strong>${isCamping ? 'Expedition & Wilderness Camps' : 'Mountain Lodges & Teahouses'}:</strong> ${isCamping
                        ? 'Weatherproof 4-season sleeping tents with insulated foam mats, a dedicated dining tent with tables and chairs, a hygienic kitchen tent, and private toilet tents pitched by our camp crew.'
                        : 'Clean, locally run Himalayan lodges along the ' + regionEsc + ' trail offering twin-share private rooms with foam mattresses and blankets, plus a cozy central dining hall heated in the evening.'}</li>
                      <li><strong>Higher Elevations:</strong> At upper alpine stops, rooms are unheated and facilities become simpler due to remoteness and conservation rules—warm sleeping gear makes every night comfortable.</li>
                    </ul>
                    ${renderSherpaTipBox('Lodge Comfort Tip', 'We provide a heavy-duty 4-season sleeping bag on request; slipping a wide-mouth bottle filled with hot water into the foot of your bag before bedtime keeps you cozy all night.')}`
    },
    {
      id: 'guide-training-plan',
      topic: 'fitness',
      category: 'fitness',
      title: isClimbing
        ? `Physical Conditioning & Technical Preparation for ${title}`
        : `4-Week Physical Training Plan for the ${title}`,
      bodyHtml: `<p>
                      Rated <strong>${gradeEsc}</strong> over ${durationEsc}, the ${titleEsc} rewards solid aerobic stamina, steady leg strength, and downhill joint resilience. Building a consistent conditioning routine before arriving in Nepal makes every trail stage smoother.
                    </p>
                    <div class="abc-guide-table-wrap">
                      <table class="abc-guide-table">
                        <thead>
                          <tr>
                            <th>Period</th>
                            <th>Focus</th>
                            <th>Recommended Training Activities</th>
                          </tr>
                        </thead>
                        <tbody>
                          <tr>
                            <td>Week 1</td>
                            <td>Aerobic Base</td>
                            <td>Brisk 45-min walks or light jogs 3x/week; 1 weekend 90-min trail walk on rolling terrain.</td>
                          </tr>
                          <tr>
                            <td>Week 2</td>
                            <td>Stair &amp; Leg Strength</td>
                            <td>Climb 30–50 flights of stairs 2x/week; add bodyweight squats, step-ups, and core stability work.</td>
                          </tr>
                          <tr>
                            <td>Week 3</td>
                            <td>Loaded Pack Hiking</td>
                            <td>Hike 3–5 hours on hilly trails carrying a 5–7 kg daypack; practice rhythmic trekking-pole use.</td>
                          </tr>
                          <tr>
                            <td>Week 4</td>
                            <td>Taper &amp; Mobility</td>
                            <td>Light cardio walks, calf and hip stretching, hydration, and full rest 4 days before departure.</td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                    ${renderSherpaTipBox('Footwear Conditioning Tip', 'Never start a Himalayan trek in brand-new boots. Wear your exact hiking boots and merino socks on all training walks to prevent blisters on the trail.')}`
    },
    {
      id: 'guide-seasons-weather',
      topic: 'weather',
      category: 'weather',
      title: `Best Seasons to Trek: Weather & Visibility (${f['best season'] || 'Spring & Autumn'})`,
      bodyHtml: `<p>
                      The ${regionEsc} region spans shifting elevation bands and microclimates across the year. Recommended operating windows for the ${titleEsc} are <strong>${seasonEsc}</strong>:
                    </p>
                    <ul>
                      <li><strong>Spring (March to May):</strong> Longer daylight hours, warming valley temperatures, and blooming rhododendron forests along lower hillsides. Mornings are typically crisp and clear with dramatic mountain horizons.</li>
                      <li><strong>Autumn (September to November):</strong> Nepal’s premier post-monsoon trekking window featuring razor-sharp air clarity, dry trails, stable daytime weather, and star-filled alpine nights.</li>
                      <li><strong>Winter (December to February):</strong> Peaceful trails and deep blue skies, with colder nights and potential snow accumulation on higher passes requiring sub-zero insulation.</li>
                      <li><strong>Monsoon (June to August):</strong> Lush green valleys and quiet lodges; best reserved for rain-shadow trans-Himalayan corridors while lower trails see afternoon showers and clouds.</li>
                    </ul>
                    ${renderSherpaTipBox('Seasonal Timing Tip', 'October and November deliver the sharpest photographic mountain clarity, while April is unmatched for wild rhododendron blossoms and milder high-camp mornings.')}`
    },
    {
      id: 'guide-packing-layering',
      topic: 'packing',
      category: 'logistics',
      title: isDayHike
        ? `Smart Daypack Layering & Essential Trail Gear`
        : `Complete 4-Season Layering & Luggage Strategy`,
      bodyHtml: `<p>
                      Because Himalayan temperatures shift rapidly between sunlit valley climbs and crisp alpine evenings, an adaptable layering system keeps you comfortable without overloading your pack:
                    </p>
                    <ul>
                      <li><strong>Moisture-Wicking Base Layer:</strong> Merino wool or technical synthetic tops and bottoms—avoid cotton, which traps perspiration and chills rapidly at rest stops.</li>
                      <li><strong>Insulating Mid Layer:</strong> Breathable fleece or lightweight synthetic jacket for cool morning starts and shaded canyon sections.</li>
                      <li><strong>Weatherproof Outer Shell:</strong> Windproof, waterproof breathable jacket and shell trousers to shield against ridge winds and passing mountain showers.</li>
                      <li><strong>Warm Static Insulation:</strong> A packable down jacket for sunset, unheated dining halls, and frosty sunrise viewpoints${isHighAlt ? ' above 3,500 m' : ''}.</li>
                    </ul>
                    ${renderSherpaTipBox('Luggage Division Tip', 'Keep your main porter duffel around 10–12 kg and carry a 5–6 kg daypack with water, rain shell, sun protection, and valuables. Extra city bags stay safely stored at your Kathmandu hotel.')}`
    },
    {
      id: 'guide-food-water',
      topic: 'water',
      category: 'accommodation',
      title: `Mountain Dining, Nutrition & Safe Drinking Water Protocols`,
      bodyHtml: `<p>
                      Nutritious, freshly cooked meals and disciplined hydration are the twin engines of a strong Himalayan trek. Along the ${titleEsc} route, kitchen menus cater smoothly to vegetarian, vegan, and standard diets.
                    </p>
                    <ul>
                      <li><strong>Dal Bhat Power:</strong> Nepal’s classic platter of steamed rice, lentil soup, seasonal vegetable curry, greens, and pickle—freshly cooked, carbohydrate-rich, and served with complimentary refills.</li>
                      <li><strong>Trail Staples &amp; Warm Soups:</strong> Teahouses and camp kitchens also prepare Tibetan bread, porridge, eggs, noodle soups, momo dumplings, fried rice, and warming garlic soup ideal at altitude.</li>
                      <li><strong>Safe Drinking Water:</strong> Avoid untreated tap or stream water and help eliminate single-use plastic bottles. Refill two 1-liter wide-mouth bottles with boiled lodge water or treat filtered water with chlorine dioxide tablets / UV purifiers.</li>
                    </ul>
                    ${renderSherpaTipBox('High-Altitude Diet & Hydration Tip', 'Order fresh garlic soup with dinner on high-altitude evenings and add an electrolyte tablet to one morning bottle to replace minerals lost on steep climbs.')}`
    },
    {
      id: 'guide-transport-permits',
      topic: 'permits',
      category: 'logistics',
      title: `Permits, Conservation Fees & Trailhead Transport Logistics`,
      bodyHtml: `<p>
                      All official trekking registrations and ground/air logistics for the ${titleEsc} are coordinated seamlessly by our Kathmandu operations team before you leave the city.
                    </p>
                    <ul>
                      <li><strong>Required Permits:</strong> ${escapeHtmlText(permitsInfo)}</li>
                      <li><strong>Transportation Plan:</strong> Route transfers operate via <strong>${transportEsc}</strong> with coordinated airport pick-ups and drop-offs as listed in your package inclusions.</li>
                      <li><strong>Checkpoints &amp; Guide Handling:</strong> Your licensed guide carries and logs all permits at official park and police checkpoints throughout the ${durationEsc} journey.</li>
                    </ul>
                    ${renderSherpaTipBox('Documents & Buffer Tip', 'Bring 2–4 passport photos and a printed copy of your passport and insurance certificate. Always allow one spare day in Kathmandu before international departures in case of weather-related schedule shifts.')}`
    },
    {
      id: 'guide-connectivity-power',
      topic: 'connectivity',
      category: 'logistics',
      title: `Electricity, Wi-Fi, Mobile Signal & Device Charging`,
      bodyHtml: `<p>
                      Utilities transition from full city infrastructure in Kathmandu and Pokhara to solar and micro-hydro systems in remote ${regionEsc} mountain villages:
                    </p>
                    <ul>
                      <li><strong>Device Charging:</strong> Lower hotels provide standard in-room sockets (Type C/D/M, 230V). Higher mountain lodges offer dining-hall charging for a modest local fee (typically NPR 200–500 per device or power bank).</li>
                      <li><strong>Mobile Data &amp; SIM Cards:</strong> Nepal Telecom (NTC) generally offers the widest rural mountain coverage, while Ncell works well in cities and lower valleys. Deep river gorges and remote alpine basins have intermittent dead zones.</li>
                      <li><strong>Mountain Wi-Fi:</strong> Many established villages offer paid Wi-Fi cards or lodge Wi-Fi suitable for WhatsApp messaging and trip updates, though heavy video streaming is limited at high elevations.</li>
                    </ul>
                    ${renderSherpaTipBox('Cold-Weather Battery Tip', 'Sub-zero mountain nights drain lithium batteries rapidly. Keep your phone, camera batteries, and power bank inside a wool sock inside your sleeping bag overnight.')}`
    },
    {
      id: 'guide-insurance-customization',
      topic: 'booking',
      category: 'altitude',
      title: `Travel Insurance, Emergency Rescue & Private Departure Options`,
      bodyHtml: `<p>
                      Every trekker on the ${titleEsc} must hold comprehensive travel medical insurance valid for Nepal${altNum > 2500 ? ` covering trekking activities up to at least ${(Math.ceil((altNum + 400) / 500) * 500).toLocaleString()} meters` : ''} including emergency evacuation and hospital treatment.
                    </p>
                    <ul>
                      <li><strong>Emergency Response Protocol:</strong> Your licensed guide stays in direct communication with our 24/7 Kathmandu operations desk to coordinate ground descent or emergency helicopter dispatch (weather permitting under VFR rules) if ever needed.</li>
                      <li><strong>Private vs. Small Group Departures:</strong> Join a scheduled small-group departure or book an exclusive private trek with your own dedicated guide and porter team—ideal for couples, families, photographers, and custom pacing.</li>
                      <li><strong>Seamless Extensions:</strong> Easily add extra recovery nights in Kathmandu or Pokhara, a Chitwan wildlife safari, or scenic sightseeing tours before or after your trek.</li>
                    </ul>
                    ${renderSherpaTipBox('Pre-Trip Verification Tip', 'Email a digital copy of your insurance policy number and 24-hour emergency assistance hotline to our Kathmandu desk before arrival so our team can assist immediately in any emergency.')}`
    }
  ];

  return isDayHike ? guides.filter(g => g.id !== 'guide-connectivity-power') : guides;
}

function buildTourCoreGuides(trip, profileKey) {
  const f = trip.facts || {};
  const title = trip.title;
  const titleEsc = escapeHtmlText(title);
  const regionEsc = escapeHtmlText(trip.regionLabel || 'Nepal');
  const durationEsc = escapeHtmlText(trip.durationDisplay || `${trip.durationDays || 5} Days`);
  const altNum = Number(trip.maxElevationM || 1400);
  const altSpan = `<span data-altitude-m="${altNum}">${altNum.toLocaleString()} m / ${Math.round(altNum * 3.28084).toLocaleString()} ft</span>`;
  const gradeEsc = escapeHtmlText(f.grade || 'Easy & Relaxed');
  const accommEsc = escapeHtmlText(f.accommodation || 'Handpicked Tourist / Boutique Hotels');
  const transportEsc = escapeHtmlText(f.transportation || 'Private Air-Conditioned Tourist Vehicle');
  const seasonEsc = escapeHtmlText(f['best season'] || 'Year-Round (Peak: Sep–May)');

  const isHeli = profileKey === 'tour-helicopter';
  const isWildlife = profileKey === 'tour-wildlife';
  const isOverland = profileKey === 'tour-overland-jeep';

  return [
    {
      id: 'guide-tour-pacing',
      topic: isHeli ? 'altitude' : 'fitness',
      category: isHeli ? 'altitude' : 'fitness',
      title: isHeli
        ? `Flight Briefing, Altitude Safety & High-Elevation Landing Protocol`
        : isWildlife
          ? `Safari Pacing, Jungle Activities & Wildlife Viewing Comfort`
          : isOverland
            ? `Overland 4WD Terrain, Elevation Progression & Daily Comfort`
            : `Tour Pacing, Walking Comfort & Daily Sightseeing Rhythm`,
      bodyHtml: isHeli
        ? `<p>
                      The ${titleEsc} ascends swiftly by modern high-altitude helicopter from Kathmandu (<span data-altitude-m="1400">1,400 m</span>) to dramatic Himalayan vantage points up to ${altSpan}. Because there is no multi-day hiking involved, guests of all ages can experience the high Himalayas effortlessly.
                    </p>
                    <ul>
                      <li><strong>Brief Ground Stops at High Altitude:</strong> To keep everyone safe and comfortable in thin alpine air, high-altitude landings are kept brief (typically 10–15 minutes) before flying to lower viewpoints for unhurried breakfast and photography.</li>
                      <li><strong>Weight Balance & Seating:</strong> Accurate passenger weights are collected prior to departure so pilots balance the cabin safely; above high elevations, shuttle splits ensure optimum helicopter lift performance.</li>
                      <li><strong>Emergency Oxygen Onboard:</strong> Every charter aircraft carries supplemental oxygen cylinders and is piloted by senior Himalayan mountain-flight captains.</li>
                    </ul>
                    ${renderSherpaTipBox('Helicopter Flight Tip', 'Wear your warm down jacket, sunglasses, and closed-toe shoes before boarding—temperatures at high-altitude landing zones can be 15°C to 20°C colder than Kathmandu.')}`
        : isWildlife
          ? `<p>
                      Designed for relaxed nature immersion across ${durationEsc}, the ${titleEsc} balances thrilling early-morning and golden-hour wildlife excursions with restful midday resort downtime. Rated <strong>${gradeEsc}</strong>, it suits families, couples, and wildlife photographers alike.
                    </p>
                    <ul>
                      <li><strong>Dawn &amp; Dusk Game Windows:</strong> One-horned rhinos, deer, gharial crocodiles, birdlife, and elusive Bengal tigers are most active during cool early mornings and late afternoons.</li>
                      <li><strong>Licensed Naturalist Guides:</strong> Every jeep safari, dugout canoe float, and guided jungle walk is led by certified local naturalists trained in wildlife tracking and safety.</li>
                      <li><strong>Neutral Attire &amp; Quiet Observation:</strong> Wearing muted earthy colors (khaki, olive, tan, grey) and keeping voices soft significantly increases close wildlife encounters.</li>
                    </ul>
                    ${renderSherpaTipBox('Safari Viewing Tip', 'Bring 8x42 binoculars and a telephoto zoom lens (200–400 mm), and keep a light fleece handy for breezy open-top jeep drives at sunrise.')}`
          : isOverland
            ? `<p>
                      The ${titleEsc} unlocks trans-Himalayan valleys and ancient mountain kingdoms by private 4WD vehicle, reaching elevations around ${altSpan} over ${durationEsc} without strenuous multi-week backpacking.
                    </p>
                    <ul>
                      <li><strong>Mountain Road Conditions:</strong> Expect a mix of paved highways and rugged gravel canyon tracks; our experienced mountain drivers and well-maintained 4WD Scorpios or Land Cruisers prioritize safety and smooth pacing.</li>
                      <li><strong>Gradual Altitude Adaptation:</strong> Even while traveling overland, ascending above 3,000 m requires steady hydration, unhurried sightseeing walks, and warm windproof layers.</li>
                      <li><strong>Flexible Photo Stops:</strong> Private vehicle charter lets you pause whenever light hits dramatic gorges, suspension bridges, or cliffside monasteries.</li>
                    </ul>
                    ${renderSherpaTipBox('Overland Comfort Tip', 'Pack a soft-sided duffel bag rather than a rigid oversized hard-shell suitcase so luggage loads cleanly inside the 4WD cargo rack and dust covers.')}`
            : `<p>
                      Rated <strong>${gradeEsc}</strong> across ${durationEsc}, the ${titleEsc} is thoughtfully paced to blend UNESCO heritage discovery, authentic local encounters, and scenic Himalayan viewpoints without rushing from stop to stop.
                    </p>
                    <ul>
                      <li><strong>Comfortable Sightseeing Walks:</strong> Daily exploration consists mainly of gentle 1–3 hour guided walks across historic squares, temple courtyards, lakeside promenades, and gentle hilltop overlooks (max elevation ${altSpan}).</li>
                      <li><strong>Expert Cultural Storytelling:</strong> Licensed English-speaking heritage guides bring Nepal’s Hindu and Buddhist art, Newari woodcarving, and living traditions to life at every monument.</li>
                      <li><strong>Flexible Daily Rhythm:</strong> Enjoy unhurried café breaks, local market browsing, and optional evening dining recommendations tailored to your group’s pace.</li>
                    </ul>
                    ${renderSherpaTipBox('Sightseeing Comfort Tip', 'Wear breathable slip-on or easy-lace walking shoes—you will remove footwear briefly before entering sacred inner shrines and monastery prayer halls.')}`
    },
    {
      id: 'guide-tour-accommodation',
      topic: 'accommodation',
      category: 'accommodation',
      title: `Handpicked Hotels, Resorts & Lodge Standards (${f.accommodation || 'Quality Hotels'})`,
      bodyHtml: `<p>
                      Every overnight stay on the ${titleEsc} is selected for location, hospitality, cleanliness, and comfort—following <strong>${accommEsc}</strong> with optional 4-star and 5-star boutique upgrades available on request.
                    </p>
                    <ul>
                      <li><strong>Prime Locations:</strong> City hotels sit close to historic quarters or quiet garden courtyards; lakeside and hilltop resorts are chosen for sunrise mountain vistas and peaceful surroundings.</li>
                      <li><strong>Modern Amenities:</strong> Expect private en-suite bathrooms, reliable hot water, air conditioning or room heating, Wi-Fi, complimentary breakfast, and attentive concierge assistance.</li>
                      <li><strong>Room Configurations:</strong> Standard packages provide twin or double-bed private rooms; single-supplement private rooms and interconnected family suites can be arranged seamlessly.</li>
                    </ul>
                    ${renderSherpaTipBox('Hotel Upgrade Tip', 'Celebrating a honeymoon, anniversary, or family milestone? Ask our coordinators about heritage boutique hotels, Himalayan-view balcony suites, or luxury jungle lodges.')}`
    },
    {
      id: 'guide-tour-seasons',
      topic: 'weather',
      category: 'weather',
      title: `Best Seasons, Weather & Himalayan Visibility (${f['best season'] || 'Year-Round'})`,
      bodyHtml: `<p>
                      Unlike high-altitude mountain passes that close in deep winter snow, the ${titleEsc} operates smoothly across multiple seasons—with recommended periods in <strong>${seasonEsc}</strong>:
                    </p>
                    <ul>
                      <li><strong>Autumn (September to November):</strong> Post-monsoon skies are crystalline, daytime temperatures are pleasantly mild (18°C–25°C in mid-hills), and Nepal’s vibrant Dashain and Tihar festivals light up historic cities.</li>
                      <li><strong>Spring (March to May):</strong> Warm sunshine, lush terraced hills, blooming flowers, and pleasant mornings for sunrise viewpoints and national park safaris.</li>
                      <li><strong>Winter (December to February):</strong> Crisp, sunny blue-sky days with minimal rain and excellent Himalayan visibility—simply pack a warm coat for chilly mornings and evenings.</li>
                      <li><strong>Monsoon (June to August):</strong> Lush green valleys, dramatic cloudscapes, and quieter heritage sites; rain showers mostly fall in late afternoons or overnight.</li>
                    </ul>
                    ${renderSherpaTipBox('Sunrise Visibility Tip', 'Early morning (6:00–8:30 AM) consistently offers the clearest, cloud-free panoramic views of the snow-capped Himalayas across every season.')}`
    },
    {
      id: 'guide-tour-transport',
      topic: 'transport',
      category: 'logistics',
      title: `Private Transportation, Flights & Seamless Airport Transfers`,
      bodyHtml: `<p>
                      All intercity transfers and sightseeing logistics for the ${titleEsc} are pre-arranged via <strong>${transportEsc}</strong> so you can relax and take in Nepal’s landscapes without negotiating local transit.
                    </p>
                    <ul>
                      <li><strong>Dedicated Airport Meet &amp; Greet:</strong> A Nepal Unique Treks representative welcomes you outside Tribhuvan International Airport arrivals with a name placard and escorts you straight to your hotel.</li>
                      <li><strong>Private Touring Vehicles:</strong> Clean, air-conditioned private sedans, SUVs, 4WD jeeps, or HiAce vans scaled to your group size, driven by licensed, experienced highway and hill-road chauffeurs.</li>
                      <li><strong>Optional Domestic Flights:</strong> On multi-city routes (Kathmandu, Pokhara, Chitwan, Lumbini, or mountain hubs), short 25–35 minute domestic flights can replace longer overland drives on request.</li>
                    </ul>
                    ${renderSherpaTipBox('Travel Timing Tip', 'Domestic flights in Nepal have a standard 15–20 kg checked baggage allowance plus 5 kg cabin bag; keep valuables, medications, and cameras in your carry-on daypack.')}`
    },
    {
      id: 'guide-tour-culture-permits',
      topic: 'culture',
      category: 'culture',
      title: isWildlife
        ? `National Park Entry Permits, Conservation Rules & Jungle Etiquette`
        : `Heritage Entry Fees, Permits & Cultural Etiquette in Nepal`,
      bodyHtml: `<p>
                      Nepal’s sacred temples, living royal squares, and protected national parks welcome respectful travelers warmly. A few mindful practices ensure meaningful cultural exchanges throughout your ${titleEsc}:
                    </p>
                    <ul>
                      <li><strong>Entry Tickets &amp; Permits:</strong> ${isWildlife
                        ? 'National Park conservation entry permits, jeep safari passes, and canoeing fees are coordinated in advance by our lodge team.'
                        : 'Monument zone entry fees, conservation permits, or special area registrations are clearly outlined in your Includes & Excludes breakdown and coordinated smoothly by your guide.'}</li>
                      <li><strong>Modest Temple Dress:</strong> When visiting Hindu temples, Buddhist monasteries, or rural villages, keep shoulders and knees covered and walk clockwise around stupas and prayer wheels.</li>
                      <li><strong>Respectful Photography:</strong> Ask with a smile before photographing monks, sadhus, or local elders, and observe no-photography signs inside inner sanctums.</li>
                    </ul>
                    ${renderSherpaTipBox('Local Greeting Tip', 'Pressing your palms together with a warm &ldquo;Namaste&rdquo; is appreciated everywhere in Nepal—from heritage artisans in Bhaktapur to village hosts in the foothills.')}`
    },
    {
      id: 'guide-tour-dining-water',
      topic: 'water',
      category: 'accommodation',
      title: `Nepali Cuisine, Dining Recommendations & Safe Drinking Water`,
      bodyHtml: `<p>
                      From aromatic Newari specialties in Kathmandu Valley to lakeside dining in Pokhara and hearty hospitality in village lodges, food is a highlight of every Nepal tour.
                    </p>
                    <ul>
                      <li><strong>Must-Try Local Dishes:</strong> Sample authentic Nepali Thali (Dal Bhat), steamed or pan-fried Momo dumplings, spiced Newari Bara, Sel Roti, and organic Himalayan masala tea.</li>
                      <li><strong>International &amp; Dietary Options:</strong> Major hubs offer diverse Continental, Indian, Tibetan, Italian, vegetarian, vegan, and gluten-free restaurants—your guide will gladly recommend vetted, hygienic favorites.</li>
                      <li><strong>Safe Drinking Water:</strong> Drink only sealed mineral water, hotel-filtered water, or boiled/purified refills. Avoid raw unpeeled street salads and stick to busy kitchens serving piping-hot dishes.</li>
                    </ul>
                    ${renderSherpaTipBox('Eco-Friendly Hydration Tip', 'Carry a reusable insulated bottle to refill at hotel filtered-water stations—staying chilled in warm valleys while cutting down on single-use plastic waste.')}`
    },
    {
      id: 'guide-tour-connectivity-money',
      topic: 'connectivity',
      category: 'logistics',
      title: `Connectivity, SIM Cards, Power Adapters & Currency in Nepal`,
      bodyHtml: `<p>
                      Staying connected and managing everyday spending on the ${titleEsc} is straightforward with a few quick preparations on arrival in Kathmandu:
                    </p>
                    <ul>
                      <li><strong>SIM Cards &amp; Wi-Fi:</strong> Tourist SIM cards (Ncell or Nepal Telecom) are available right at Kathmandu airport arrivals with passport copy and photo, offering fast 4G coverage across major towns and valleys alongside free hotel Wi-Fi.</li>
                      <li><strong>Electricity &amp; Adapters:</strong> Nepal operates on 230V / 50Hz using Type C, D, and M sockets. A compact universal travel adapter covers phones, laptops, and camera chargers effortlessly.</li>
                      <li><strong>Currency &amp; Payments:</strong> Nepalese Rupees (NPR) are essential for small cafes, handicraft shops, tips, and local markets. ATMs are widely available in Kathmandu and Pokhara, and major hotels accept Visa/Mastercard.</li>
                    </ul>
                    ${renderSherpaTipBox('Arrival Cash Tip', 'Bring crisp, newer-series USD/EUR/GBP bills for easy Nepal Visa on Arrival payment and exchange a modest amount of NPR at the airport or Thamel money changers.')}`
    },
    {
      id: 'guide-tour-insurance-custom',
      topic: 'booking',
      category: 'logistics',
      title: `Travel Insurance, Visa on Arrival & Private Tour Customization`,
      bodyHtml: `<p>
                      Most nationalities receive a hassle-free Nepal Tourist Visa on Arrival at Tribhuvan International Airport (15-day, 30-day, or 90-day multi-entry options), making trip planning quick and flexible.
                    </p>
                    <ul>
                      <li><strong>Recommended Travel Insurance:</strong> Carry standard international travel insurance covering medical expenses, trip interruption, baggage, and${isHeli || altNum >= 3000 ? ' high-altitude emergency evacuation' : ' domestic flight delays'}.</li>
                      <li><strong>100% Private &amp; Customizable:</strong> Every departure of the ${titleEsc} can be customized around your arrival flight, preferred hotel category, extra leisure days, or family-friendly pacing.</li>
                      <li><strong>24/7 Local Kathmandu Support:</strong> From airport touchdown to final farewell dinner, our Kathmandu team monitors your itinerary around the clock via WhatsApp and direct phone support.</li>
                    </ul>
                    ${renderSherpaTipBox('Pre-Arrival Visa Tip', 'Complete Nepal’s free Online Tourist Visa pre-registration form within 15 days of arrival and save the barcode screenshot on your phone to breeze through airport immigration.')}`
    }
  ];
}

export function buildDetailsSectionHtml(trip, manifest = null) {
  const isTour = trip.templateType === 'tour';
  const profileKey = selectGearProfileKey(trip);

  // 1. Parse any real source-authored accordion guides from usefulInfoHtml
  const sourceGuides = parseUsefulInfoGuides(trip, manifest);

  // 2. Build our tailored core guides for this trek or tour
  const coreGuides = isTour
    ? buildTourCoreGuides(trip, profileKey)
    : buildTrekCoreGuides(trip, profileKey);

  // 3. Merge: keep rich source-authored guides first, then append any core topics not already covered
  let finalGuides = [];
  if (sourceGuides.length > 0) {
    const coveredTopics = new Set(sourceGuides.map(g => g.topic));
    finalGuides = [...sourceGuides];
    for (const cg of coreGuides) {
      if (!coveredTopics.has(cg.topic) && finalGuides.length < 12) {
        finalGuides.push(cg);
        coveredTopics.add(cg.topic);
      }
    }
  } else {
    finalGuides = coreGuides;
  }

  // Ensure unique sequential IDs
  finalGuides = finalGuides.map((g, idx) => ({
    ...g,
    id: g.id || `guide-${idx + 1}`
  }));

  const count = finalGuides.length;
  const regionLabel = trip.regionLabel && trip.regionLabel.toLowerCase() !== 'nepal'
    ? trip.regionLabel
    : trip.title;
  const sectionTitle = isTour
    ? `Read Before You Book: ${count} Essential ${trip.title} Guides`
    : `Read Before You Book: ${count} In-Depth ${regionLabel} Guides`;

  const altNum = Number(trip.maxElevationM || 0);
  const altNote = altNum >= 3000
    ? ` reaching <span data-altitude-m="${altNum}">${altNum.toLocaleString()} m</span>`
    : '';
  const introHtml = isTour
    ? `Prepare smoothly for your ${escapeHtmlText(trip.title)}. We have compiled every practical detail—from pacing, hotel standards, and seasonal visibility to private transfers, cultural etiquette, dining, and customization options.`
    : `Prepare thoroughly for your ${escapeHtmlText(trip.title)}${altNote}. We have documented every operational, physiological, and logistical detail—from lodge standards and altitude safety to physical training, permits, connectivity, and emergency rescue protocols.`;

  return renderGuideSectionShell({
    sectionTitle,
    introHtml,
    guides: finalGuides
  });
}
