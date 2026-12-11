import { cleanSourceCopy, escapeHtmlText } from './trip-utils.mjs';

export const HIGHLIGHT_SHOWCASE_STAR_ICON =
  '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>';

export const HIGHLIGHT_ICONS = {
  mountain:
    '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m8 3 4 8 5-5 5 15H2L8 3z"/></svg>',
  village:
    '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>',
  hotel:
    '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18Z"/><path d="M6 12H4a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2"/><path d="M18 9h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-2"/><path d="M10 6h4"/><path d="M10 10h4"/><path d="M10 14h4"/><path d="M10 18h4"/></svg>',
  clock:
    '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>',
  flight:
    '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.8 19.2L16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.3c.4-.2.6-.6.5-1.1z"/></svg>',
  shield:
    '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>',
  sun:
    '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/></svg>',
  compass:
    '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/></svg>',
  waves:
    '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 6c.6.5 1.2 1 2.5 1C7 7 7 5 9.5 5c2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1"/><path d="M2 12c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1"/><path d="M2 18c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1"/></svg>',
  landmark:
    '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="3" y1="22" x2="21" y2="22"/><line x1="6" y1="18" x2="6" y2="11"/><line x1="10" y1="18" x2="10" y2="11"/><line x1="14" y1="18" x2="14" y2="11"/><line x1="18" y1="18" x2="18" y2="11"/><polygon points="12 2 20 7 4 7"/></svg>',
  leaf:
    '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z"/><path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"/></svg>',
  camera:
    '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>'
};

const ICON_FALLBACK_ORDER = ['mountain', 'village', 'hotel', 'clock', 'flight', 'shield', 'sun', 'compass', 'landmark', 'leaf', 'waves', 'camera'];

const ICON_RULES = [
  { key: 'flight', re: /\b(?:flight|fly|helicopter|heli|lukla|jomsom|airstrip|airport|4wd|jeep|overland|vehicle|transfer|transport|aerial|land at)\b/i },
  { key: 'waves', re: /\b(?:lake|lakes|kunda|pokhari|tal|river|phewa|rara|tilicho|gokyo|gosaikunda|hot spring|waterfall|canoe|boating|rafting)\b/i },
  { key: 'landmark', re: /\b(?:temple|monastery|gompa|stupa|unesco|durbar|heritage|lumbini|muktinath|pashupatinath|boudhanath|swayambhu|pagoda|pilgrimage|buddhist|hindu|sacred|shrine|tiji|festival|museum|maya devi)\b/i },
  { key: 'leaf', re: /\b(?:wildlife|safari|jungle|rhino|tiger|elephant|bird|national park|conservation|rhododendron|forest|flora|fauna|eco|nature|botanical|cave|chitwan|bardiya)\b/i },
  { key: 'sun', re: /\b(?:sunrise|sunset|dawn|golden|viewpoint|panorama|panoramic|sarangkot|nagarkot|poon hill|kala patthar|season|weather|visibility)\b/i },
  { key: 'hotel', re: /\b(?:hotel|resort|luxury|5-star|4-star|boutique|spa|lodge|respite|accommodation|comfort|dining|breakfast|champagne)\b/i },
  { key: 'village', re: /\b(?:village|villages|sherpa|gurung|tamang|thakali|manangi|magar|tharu|teahouse|tea house|homestay|community|settlement|ghandruk|namche|marpha|lo manthang|culture|cultural|hospitality)\b/i },
  { key: 'clock', re: /\b(?:acclimatiz|pacing|staged|schedule|itinerary|days?|duration|gradual|rest day|short|buffer|time)\b/i },
  { key: 'shield', re: /\b(?:guide|guides|guidance|crew|porter|safety|licensed|certified|expert|support|permit|permits|oximeter|insurance|private|small group)\b/i },
  { key: 'mountain', re: /\b(?:base camp|summit|peak|pass|glacier|icefall|everest|annapurna|manaslu|dhaulagiri|kanchenjunga|makalu|langtang|ama dablam|mera|island peak|lobuche|cho la|thorong|larke|renjo|himalaya|alpine|ridge|amphitheater|altitude|elevation|climb)\b/i },
  { key: 'camera', re: /\b(?:photo|photography|vista|sights|scenic|views|landscape|highlights)\b/i },
  { key: 'compass', re: /\b(?:circuit|trail|route|off-the-beaten|remote|valley|sanctuary|corridor|expedition|adventure|trek|hike|explore|exploration)\b/i }
];

export function pickHighlightIconKey(title = '', desc = '', usedKeys = new Set()) {
  const hay = `${title} ${desc}`;
  for (const rule of ICON_RULES) {
    if (rule.re.test(hay) && !usedKeys.has(rule.key)) {
      usedKeys.add(rule.key);
      return rule.key;
    }
  }
  for (const k of ICON_FALLBACK_ORDER) {
    if (!usedKeys.has(k)) {
      usedKeys.add(k);
      return k;
    }
  }
  return 'mountain';
}

const SMALL_WORDS = new Set(['a', 'an', 'and', 'as', 'at', 'by', 'for', 'from', 'in', 'into', 'of', 'on', 'or', 'over', 'the', 'through', 'to', 'via', 'with']);
const KEEP_LOWER_UNITS = new Set(['m', 'ft', 'km', 'hrs', 'hr']);
const KEEP_UPPER = new Set(['UNESCO', 'ABC', 'EBC', 'MBC', 'VIP', '4WD', 'ACAP', 'TIMS', 'NTB', 'TAAN', 'B.L.D.', 'KTM', 'NATHM']);

function smartTitleCase(str = '') {
  const words = str.trim().split(/\s+/).filter(Boolean);
  return words.map((w, idx) => {
    const bare = w.replace(/^[^A-Za-z0-9]+|[^A-Za-z0-9]+$/g, '');
    if (!bare) return w;
    if (KEEP_LOWER_UNITS.has(bare.toLowerCase())) {
      return w.replace(bare, bare.toLowerCase());
    }
    if (KEEP_UPPER.has(bare.toUpperCase())) {
      return w.replace(bare, bare.toUpperCase());
    }
    if (/^\d/.test(w) || w === '&' || w === '–' || w === '—') return w;
    if (idx > 0 && idx < words.length - 1 && SMALL_WORDS.has(bare.toLowerCase())) {
      return w.toLowerCase();
    }
    if (/^[A-Z]{2,}$/.test(bare)) return w;
    // Handle leading punctuation like (5,364 or "Everest
    return w.replace(/([A-Za-z])/, ch => ch.toUpperCase());
  }).join(' ');
}

function cleanHighlightRaw(str = '') {
  return cleanSourceCopy(str)
    .replace(/^Is it\s+([A-Z])/i, 'Visit $1')
    .replace(/\bWelcome i\s+Kathmandu\b/gi, 'Welcome in Kathmandu')
    .replace(/\bsnow\s+dessert\b/gi, 'snow desert')
    .replace(/\balpine\s+dessert\b/gi, 'alpine desert')
    .replace(/\bhigh[- ]altitude\s+dessert\b/gi, 'high-altitude desert')
    .replace(/\bdesert\s+landscape/gi, 'desert landscape')
    .replace(/\bAnnapurna Nationalpark\b/gi, 'Annapurna Conservation Area')
    .replace(/\bPrivate\s+car\/\s*tourist\s+a\s+bus\b/gi, 'Private Car & Tourist Bus')
    .replace(/\s*\(\s*(\d[\d,]*)\s*m\s*\)/gi, ' ($1 m)')
    .replace(/(\d[\d,]*)m\b/g, '$1 m')
    .replace(/(\d[\d,]*)\s+M\b/g, '$1 m')
    .replace(/(\d[\d,]*)ft\b/g, '$1 ft')
    .replace(/\s+,/g, ',')
    .replace(/,(?!\d)\s*/g, ', ')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

const DANGLING_END_WORDS_RE = /\s+(?:and|or|but|the|a|an|of|to|for|in|at|on|by|with|from|into|onto|over|under|through|between|across|around|near|via|as|is|are|was|were|be|that|which|who|where|while|like|including|such|also|very|more|most|some|this|these|those|its|their|our|your)$/i;

function trimDesc(str = '', maxLen = 195) {
  let s = cleanHighlightRaw(str).replace(/\s+/g, ' ').trim();
  if (!s) return '';
  if (s.length <= maxLen) {
    return /[.!?]$/.test(s) ? s : `${s}.`;
  }
  const slice = s.slice(0, maxLen + 1);
  const lastPeriod = Math.max(slice.lastIndexOf('. '), slice.lastIndexOf('! '), slice.lastIndexOf('? '));
  if (lastPeriod >= 75) {
    return slice.slice(0, lastPeriod + 1).trim();
  }
  // Try comma boundary if clean
  const lastComma = slice.lastIndexOf(', ');
  let cut;
  if (lastComma >= 110) {
    cut = slice.slice(0, lastComma).trim();
  } else {
    cut = s.slice(0, maxLen).replace(/\s+\S*$/, '').trim();
  }
  let prev;
  do {
    prev = cut;
    cut = cut.replace(/[,;:\-–—(]+$/, '').replace(DANGLING_END_WORDS_RE, '').trim();
  } while (cut !== prev && cut.length > 30);

  return /[.!?]$/.test(cut) ? cut : `${cut}.`;
}

function trimTitle(str = '', maxLen = 42) {
  let s = str
    .replace(/^[\s•\-–—:,;]+|[\s•\-–—:.,;!?]+$/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  if ((s.match(/\(/g) || []).length > (s.match(/\)/g) || []).length) {
    s = s.replace(/\s*\([^)]*$/, '').trim();
  }
  if (s.length > maxLen) {
    const noParen = s.replace(/\s*\([^)]*\)\s*$/, '').trim();
    if (noParen.length >= 10 && noParen.length <= maxLen) {
      s = noParen;
    } else {
      s = s.slice(0, maxLen).replace(/\s+\S*$/, '').trim();
    }
  }
  let prev;
  do {
    prev = s;
    s = s.replace(/[,;:\-–—(]+$/, '').replace(DANGLING_END_WORDS_RE, '').trim();
  } while (s !== prev && s.length > 8);

  return smartTitleCase(s);
}

function extractTitleFromSentence(sentence, trip) {
  const s = cleanHighlightRaw(sentence);
  if (s.length <= 42) {
    return trimTitle(s, 42);
  }

  let stripped = s
    .replace(/^(?:You\s+will\s+|You\s+can\s+|Trekkers?\s+will\s+|Travelers?\s+can\s+|Chances?\s+to\s+|Opportunity\s+to\s+|Opportunities?\s+to\s+|Get\s+a\s+chance\s+to\s+)/i, '')
    .replace(/^(?:The\s+trek\s+to\s+|The\s+trail\s+to\s+|This\s+trekking\s+trail\s+offers\s+|This\s+trek\s+offers\s+|This\s+tour\s+offers\s+|This\s+journey\s+offers\s+|A\s+journey\s+through\s+(?:some\s+)?|A\s+visit\s+to\s+)/i, '')
    .replace(/^(?:Immerse\s+(?:yourself|oneself)\s+in|Experience|Enjoy|Witness|Explore|Discover|Take|Visit|Trek\s+to|Trek\s+through|Trek\s+along|Hike\s+to|Hike\s+through|Walk\s+through|Walk\s+along|Climb\s+to|Climb|Cross|Stand\s+at|Reach|Admire|Fly\s+over|Fly\s+to|Land\s+at|Spend\s+time\s+at|Travel\s+through|Embark\s+on|Pass\s+through|Soak\s+in|Marvel\s+at|Spot|Observe|See|Stay\s+in|Stay\s+at|Follow|Ascend|Descend\s+into)\s+/i, '')
    .replace(/^(?:one\s+of\s+the\s+(?:world's|Nepal's)\s+most\s+(?:famous|iconic|popular|thrilling|scenic|beautiful|spectacular)\s+)/i, '')
    .replace(/^(?:an?\s+|the\s+|some\s+|your\s+|its\s+)/i, '')
    .replace(/^(?:breathtaking|spectacular|stunning|exciting|beautiful|vibrant|legendary|famous|iconic|amazing|incredible|unforgettable|thrilling|outstanding|majestic|peaceful|dramatic|rich|unique|authentic|picturesque|classic|rewarding|wonderful|memorable|fascinating|captivating|extraordinary|magnificent)\s+/i, '')
    .replace(/^(?:and\s+(?:breathtaking|spectacular|stunning|panoramic|scenic|authentic)\s+)/i, '')
    .replace(/^(?:sights\s+of\s+different\s+mountains,\s*like\s+)/i, '');

  // Handle "X is ideal for beginners..." -> "Beginner-Friendly X"
  const idealBeg = stripped.match(/^([^.,;]+?)\s+is\s+(?:ideal|perfect|great|suitable)\s+for\s+beginners/i);
  if (idealBeg) {
    return trimTitle(`Beginner-Friendly ${idealBeg[1]}`, 42);
  }
  const isClause = stripped.match(/^([^.,;]+?)\s+(?:is|are)\s+(?:a|an|the)\s+/i);
  if (isClause && isClause[1].length >= 10) {
    stripped = isClause[1].trim();
  }

  const clauseBreaks = [
    /,\s+(?:the|a|an|one|which|where|with|including|surrounded|featuring|offering|rich|home|famous|known|ideal|perfect|while|making|giving|allowing|subject|like)/i,
    /\s+(?:that|which|where|while|offering|featuring|surrounded|compared\s+to|seeking|attempting|making|giving|allowing|known\s+for|famous\s+for|ideal\s+for|perfect\s+for|rich\s+in|subject\s+to|is\s+ideal|is\s+perfect)\b/i,
    /[.;—–]/
  ];
  for (const re of clauseBreaks) {
    const m = stripped.match(re);
    if (m && m.index >= 10) {
      stripped = stripped.slice(0, m.index).trim();
    }
  }

  stripped = stripped.replace(/\(\s*(\d[\d,]*\s*m)\s*\/\s*[\d,]+\s*ft\s*\)/gi, '($1)');

  const candidate = trimTitle(stripped, 42);
  if (candidate.length >= 10) return candidate;

  return trimTitle(s.split(/[.,;]/)[0], 42) || `${trip.regionLabel || 'Himalayan'} Highlight`;
}

function expandShortHighlightDesc(phrase, trip) {
  const clean = cleanHighlightRaw(phrase).replace(/[.!?]+$/, '');
  const lower = clean.toLowerCase();
  const tripName = trip.title || 'this journey';
  const region = trip.regionLabel && trip.regionLabel !== 'Nepal' ? `${trip.regionLabel} region` : 'Nepal';

  if (/\b(?:pass|peak|summit|base camp|climb|elevation|altitude|glacier)\b/.test(lower)) {
    return `${clean} — a defining high-altitude milestone of the ${tripName}, paced carefully with experienced local guides.`;
  }
  if (/\b(?:village|villages|sherpa|gurung|tamang|thakali|manangi|culture|cultural|tradition|hospitality|homestay|teahouse)\b/.test(lower)) {
    return `${clean}, experiencing warm mountain hospitality and living heritage across the ${region}.`;
  }
  if (/\b(?:temple|monastery|stupa|unesco|heritage|sacred|buddhist|hindu|muktinath|lumbini|durbar)\b/.test(lower)) {
    return `${clean}, discovering centuries-old spiritual landmarks and sacred Himalayan traditions along the route.`;
  }
  if (/\b(?:view|views|panorama|panoramic|sunrise|sunset|scenery|vista)\b/.test(lower)) {
    return `${clean}, capturing clear Himalayan horizons and unforgettable mountain light along the ${tripName}.`;
  }
  if (/\b(?:forest|landscape|national park|conservation|wildlife|safari|lake|river|valley|nature)\b/.test(lower)) {
    return `${clean}, traversing protected Himalayan ecosystems and ever-changing mountain scenery on the ${tripName}.`;
  }
  if (/\b(?:flight|fly|helicopter|drive|jeep|transport)\b/.test(lower)) {
    return `${clean}, arranged seamlessly by our Kathmandu operations team for comfortable, stress-free travel.`;
  }
  return `${clean} as a signature experience of the ${tripName} with Nepal Unique Treks.`;
}

function cleanFactsMap(trip) {
  const f = {};
  for (const [k, v] of Object.entries(trip.facts || {})) {
    let val = cleanSourceCopy(v);
    if (k === 'max elevation' && /^\d[\d,]*$/.test(val)) {
      val = `${Number(val.replace(/,/g, '')).toLocaleString()} m`;
    }
    f[k] = val;
  }
  return f;
}

function scoreItineraryDay(d) {
  const title = cleanHighlightRaw(d.title || '');
  const desc = cleanHighlightRaw(d.description || '');
  if (!title) return -1;
  // Skip generic travel/arrival/departure/prep/return days
  if (/^(?:arrival|arrive|welcome|departure|final departure|depart|international departure|return\s+(?:to|drive|flight)|drive\s+back|fly\s+back|trekking\s+(?:gear\s+)?preparation|trip\s+preparation|preparation\s+day|kathmandu\s+sightseeing\s+day\s+and\s+preparation|leisure\s+day|free\s+day|rest\s+day\s+in\s+kathmandu)/i.test(title)) {
    return -1;
  }
  if (/final\s+departure|airport\s+transfer|welcome\s+dinner|preparation\s+day/i.test(title)) {
    return -1;
  }
  let score = 0;
  if (desc.length >= 70) score += 3;
  else if (desc.length >= 40) score += 1;
  else score -= 3; // Avoid bare stub itinerary days with no real description!

  if (/\b(?:base camp|summit|pass|peak|lake|kunda|pokhari|sunrise|viewpoint|monastery|gompa|temple|stupa|safari|jungle|sightseeing|lumbini|muktinath|poon\s*hill|kala\s*patthar|glacier|acclimatiz|village|heritage|durbar|ghandruk|namche|manang|lo\s*manthang)\b/i.test(`${title} ${desc}`)) {
    score += 4;
  }
  if (/^(?:drive|fly)\s+(?:from\s+)?kathmandu\s+to\b/i.test(title) && desc.length < 100) {
    score -= 2;
  }
  return score;
}

function cleanItineraryDayTitle(rawTitle = '') {
  let lead = cleanHighlightRaw(rawTitle)
    .split(/[–—|]|\s+-\s+|Distance:|Duration:|Trekking\s+Distance|Walking\s+Time/i)[0]
    .replace(/^(?:Drive\s+from\s+|Fly\s+from\s+|Trek\s+from\s+|Hike\s+from\s+|Trek\s+(?!to\b)|Drive\s+(?!to\b))/i, '')
    .replace(/\(\s*\d[\d,]*\s*m[^)]*\)/gi, '')
    .replace(/\b\d[\d,]*\s*m\b/gi, '')
    .replace(/\b\d+(?:\/\d+)?\s*(?:hrs?|hours?|km)\b/gi, '')
    .replace(/,\s*\d*\/?\s*Trek\b.*$/i, '')
    .replace(/\.\s*Visit\s+Poon\b.*$/i, ' & Poon Hill')
    .replace(/\.\s*Drive$/i, '')
    .replace(/\b\d{3,4}\.?\s*$/g, '')
    .replace(/\s+,/g, ',')
    .replace(/\s+/g, ' ')
    .trim();
  return trimTitle(lead, 42);
}

export function deriveSixHighlightCards(trip, extractedHighlights = []) {
  const f = cleanFactsMap(trip);
  const isTour = trip.templateType === 'tour';
  const sourceHl = (extractedHighlights.length ? extractedHighlights : (trip.highlights || []))
    .map(cleanHighlightRaw)
    .filter(s => s.length >= 10);

  const cards = [];
  const seenTitles = new Set();
  const seenDescs = new Set();

  function addCard(title, desc) {
    const t = trimTitle(title, 42);
    const d = trimDesc(desc, 195);
    if (!t || !d || t.length < 6) return false;
    const tKey = t.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
    const dKey = d.toLowerCase().slice(0, 48);
    if (seenTitles.has(tKey) || seenDescs.has(dKey)) return false;
    seenTitles.add(tKey);
    seenDescs.add(dKey);
    cards.push({ title: t, desc: d });
    return true;
  }

  // 1) Convert explicit trip highlights (up to 6)
  for (const raw of sourceHl) {
    if (cards.length >= 6) break;
    const sepMatch = raw.match(/:\s+|\s+[–—]\s+/);
    if (sepMatch && sepMatch.index >= 4 && sepMatch.index <= 56) {
      const prefix = raw.slice(0, sepMatch.index).trim();
      const openParens = (prefix.match(/\(/g) || []).length;
      const closeParens = (prefix.match(/\)/g) || []).length;
      const remainder = raw.slice(sepMatch.index + sepMatch[0].length).trim();
      if (openParens === closeParens && remainder.length >= 18) {
        addCard(prefix, remainder);
        continue;
      }
    }
    if (raw.length <= 72) {
      const title = extractTitleFromSentence(raw, trip);
      const desc = expandShortHighlightDesc(raw, trip);
      addCard(title, desc);
    } else {
      const title = extractTitleFromSentence(raw, trip);
      addCard(title, raw);
    }
  }

  // 2) If < 6 cards, mine up to 2–3 high-scoring itinerary highlights (only days with rich descriptions)
  const maxItinCards = cards.length === 0 ? 3 : Math.min(3, 6 - cards.length);
  if (cards.length < 6 && Array.isArray(trip.itinerary) && maxItinCards > 0) {
    const scored = trip.itinerary
      .map(d => ({ d, score: scoreItineraryDay(d) }))
      .filter(x => x.score >= 2)
      .sort((a, b) => b.score - a.score);

    let addedItin = 0;
    for (const { d } of scored) {
      if (cards.length >= 6 || addedItin >= maxItinCards) break;
      const dayTitle = cleanItineraryDayTitle(d.title);
      const dayDesc = cleanHighlightRaw(d.description || '');
      if (dayTitle.length >= 8 && dayDesc.length >= 45) {
        if (addCard(dayTitle, dayDesc)) addedItin++;
      }
    }
  }

  // 3) Fill remaining slots up to 6 with grounded trip-specific operational & experience cards
  const daysNum = Number(trip.durationDays) || 1;
  const durationLabel = `${daysNum} ${daysNum === 1 ? 'Day' : 'Days'}`;
  const durationAdj = `${daysNum}-day`;
  const regionRaw = trip.regionLabel || 'Nepal';
  const isRemoteRegion = /off the beaten/i.test(regionRaw);
  const regionDisplay = isRemoteRegion ? 'the remote Himalayas' : regionRaw;
  const regionNoun = isRemoteRegion ? 'Remote Himalayan' : regionRaw;
  const maxAlt = Number(trip.maxElevationM) || 0;
  const rawSeason = cleanHighlightRaw(f['best season'] || '');
  const seasonText = (!rawSeason || /^(?:any|all|any\s+season|all\s+season)$/i.test(rawSeason))
    ? 'year-round seasons'
    : rawSeason;
  const altStr = maxAlt
    ? `${maxAlt.toLocaleString()} m`
    : (f['max elevation'] ? cleanHighlightRaw(f['max elevation']) : '');
  const hay = `${trip.sourceSlug || ''} ${trip.title || ''} ${trip.sourceCategory || ''}`.toLowerCase();
  const isPeak = hay.includes('peak') || hay.includes('climbing') || hay.includes('expedition') || maxAlt >= 5800;

  const fallbackPool = [
    {
      title: maxAlt >= 2500 ? `High Altitude Reach (${maxAlt.toLocaleString()} m)` : `${durationLabel} Curated Route`,
      desc: isTour
        ? `A thoughtfully paced ${durationAdj} ${regionNoun} itinerary${altStr ? ` reaching up to ${altStr}` : ''}, balancing signature landmarks with comfortable travel times.`
        : `Well-paced ${durationAdj} Himalayan route across ${regionDisplay}${altStr ? ` reaching a maximum elevation of ${altStr}` : ''} with steady daily acclimatization.`
    },
    {
      title: isTour ? 'Comfortable Hotels & Dining' : 'Mountain Lodges & City Hotels',
      desc: `Includes ${f.accommodation || (isTour ? 'handpicked boutique and star-rated hotels' : 'quality Kathmandu hotels and welcoming local mountain lodges')} selected for comfort and warm hospitality.`
    },
    {
      title: isTour ? 'Private Transport & Transfers' : 'Seamless Transfers & Permits',
      desc: isTour
        ? `Door-to-door ${f.transportation || 'private air-conditioned vehicle'} transfers, airport greetings, and pre-arranged site logistics for effortless sightseeing.`
        : `All required trekking permits, conservation fees, and ${f.transportation || 'ground and domestic transfers'} arranged end-to-end by our Kathmandu team.`
    },
    {
      title: isPeak ? 'Certified Climbing Sherpa Crew' : (isTour ? 'NATHM-Certified Local Guides' : 'Licensed Sherpa Guides & Care'),
      desc: isTour
        ? `Led by government-licensed, English-speaking cultural and nature specialists sharing deep local heritage, history, and flexible daily pacing.`
        : `Guided by government-licensed Himalayan leaders carrying medical oximeters and first-aid kits, supported by dedicated, fairly insured local porters.`
    },
    {
      title: `Prime Seasons & ${f.grade || (isTour ? 'Easy' : 'Moderate')} Pace`,
      desc: `Ideal during ${seasonText}, graded ${f.grade || (isTour ? 'Easy' : 'Moderate')} with guaranteed solo, private, or small-group departures.`
    },
    {
      title: `Authentic ${regionNoun} Heritage`,
      desc: `Meaningful encounters with local Nepalese communities, regional cuisine, and timeless Himalayan traditions operated responsibly with zero hidden costs.`
    }
  ];

  for (const fb of fallbackPool) {
    if (cards.length >= 6) break;
    addCard(fb.title, fb.desc);
  }

  return cards.slice(0, 6);
}

export function getHighlightsShowcaseHeading(trip) {
  const title = trip.title || 'This Journey';
  const regionRaw = trip.regionLabel || 'Nepal';
  const region = /off the beaten/i.test(regionRaw) ? 'the remote Himalayas' : regionRaw;
  const hay = `${trip.sourceSlug || ''} ${title} ${trip.sourceCategory || ''}`.toLowerCase();
  const titleWithArticle = /^(the|a|an|family|honeymoon|luxury|christmas|vesak|best of|short)\b/i.test(title)
    ? title
    : `the ${title}`;

  let subtitle;
  if (trip.templateType === 'tour') {
    if (hay.includes('heli') || hay.includes('helicopter')) {
      subtitle = 'Aerial Himalayan panoramas, iconic mountain landings, and VIP comfort';
    } else if (hay.includes('safari') || hay.includes('national-park') || hay.includes('chitwan') || hay.includes('bardiya')) {
      subtitle = 'Wildlife encounters, jungle excursions, and authentic Tharu cultural heritage';
    } else if (hay.includes('luxury')) {
      subtitle = 'Curated 5-star hospitality, cultural landmarks, and private-guided Himalayan discovery';
    } else {
      subtitle = `Curated cultural heritage, scenic panoramas, and seamless private-guided comfort across ${region}`;
    }
  } else if (hay.includes('luxury')) {
    subtitle = `Curated mountain comfort, heritage villages, and paced ${region} acclimatization`;
  } else if (hay.includes('peak') || hay.includes('climbing') || hay.includes('expedition')) {
    subtitle = 'Alpine summit objectives, staged acclimatization, and certified Sherpa leadership';
  } else {
    subtitle = `Signature Himalayan vistas, mountain heritage, and guided trail experiences across ${region}`;
  }

  return {
    title: `Key Highlights of ${titleWithArticle}`,
    subtitle
  };
}

/**
 * Renders the exact `<!-- 6 High-Impact Highlight Cards -->` HTML block
 * matched to `/trek/annapurna-base-camp-luxury-trek/`.
 */
export function renderHighlightsShowcaseHtml({ title, subtitle, cards, indent = '            ' }) {
  const usedIcons = new Set();
  const cardBlocks = cards.slice(0, 6).map((card, idx) => {
    const iconKey = card.iconKey && HIGHLIGHT_ICONS[card.iconKey]
      ? card.iconKey
      : pickHighlightIconKey(card.title, card.desc || card.descHtml || '', usedIcons);
    usedIcons.add(iconKey);
    const iconSvg = HIGHLIGHT_ICONS[iconKey] || HIGHLIGHT_ICONS.mountain;
    const titleHtml = card.titleHtml || escapeHtmlText(card.title);
    const descHtml = card.descHtml || escapeHtmlText(card.desc);

    return `${indent}    <!-- Card ${idx + 1} -->
${indent}    <article class="highlight-luxury-card">
${indent}      <div class="highlight-luxury-head">
${indent}        <div class="highlight-luxury-icon" aria-hidden="true">
${indent}          ${iconSvg}
${indent}        </div>
${indent}        <h4 class="highlight-luxury-title">${titleHtml}</h4>
${indent}      </div>
${indent}      <p class="highlight-luxury-desc">
${indent}        ${descHtml}
${indent}      </p>
${indent}    </article>`;
  }).join('\n\n');

  return `${indent}<!-- 6 High-Impact Highlight Cards -->
${indent}<div class="highlights-showcase">
${indent}  <div class="highlights-showcase-header">
${indent}    <div class="highlights-showcase-heading-group">
${indent}      <div class="highlights-showcase-icon" aria-hidden="true">
${indent}        ${HIGHLIGHT_SHOWCASE_STAR_ICON}
${indent}      </div>
${indent}      <div>
${indent}        <h3 class="highlights-showcase-title">${escapeHtmlText(title)}</h3>
${indent}        <p class="highlights-showcase-subtitle">${escapeHtmlText(subtitle)}</p>
${indent}      </div>
${indent}    </div>
${indent}  </div>

${indent}  <div class="highlight-card-grid">

${cardBlocks}

${indent}  </div>
${indent}</div>`;
}
