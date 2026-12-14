import fs from 'fs';
import path from 'path';
import {
  BHUTAN_OUTLINE_COORDS,
  CONTEXT_PEAKS,
  CUSTOM_TRIP_ROUTES,
  NEPAL_OUTLINE_COORDS,
  NEPAL_PLACES,
  PLACE_MATCHERS
} from './nepal-geography.mjs';
import { REPO_ROOT, escapeHtmlText } from './trip-utils.mjs';

let _logoDataUri = null;
export function getLogoDataUri() {
  if (_logoDataUri) return _logoDataUri;
  const logoPath = path.join(REPO_ROOT, 'images', 'logo.png');
  const b64 = fs.readFileSync(logoPath).toString('base64');
  _logoDataUri = `data:image/png;base64,${b64}`;
  return _logoDataUri;
}

function cleanGradeLabel(rawGrade, trip) {
  const g = String(rawGrade || '').replace(/\s+/g, ' ').trim();
  const bad = !g || /^(link|none|n\/a|-)$/i.test(g) || /jan|sep|dec|may|mar|nov/i.test(g);
  if (!bad) {
    if (/^mordaret$/i.test(g)) return 'Moderate';
    if (/^adventure$/i.test(g)) return 'Adventurous';
    if (/^easy\s*tour$/i.test(g)) return 'Easy';
    return g.length > 18 ? g.split(/[\/,]/)[0].trim() : g;
  }
  const alt = Number(trip.maxElevationM || 1400);
  if (trip.templateType === 'tour') return 'Easy';
  if (alt >= 5000) return 'Adventurous';
  if (alt >= 3200) return 'Moderate';
  return 'Easy';
}

function cleanMapHeaderTitle(rawTitle = '') {
  return String(rawTitle || '')
    .replace(/\s*[–—-]\s*Cost\s*(?:&|and)\s*Itinerary(?:\s*for\s*\d{4}(?:\/\d{2,4})?)?/gi, '')
    .replace(/\s*[–—-]\s*\d+\s*Days?(?:\s*to\s*[\d,]+\s*m)?/gi, '')
    .replace(/\s+\d+\s*Days?\s*\|/gi, ' |')
    .replace(/\s+\|\s+Kathmandu,.*$/i, '')
    .replace(/,\s*Complete\s*Guide$/i, '')
    .replace(/\s+\d{4}(?:\/\d{4})?$/i, '')
    .trim()
    .toUpperCase();
}

function inferTransportMode(text = '', prevPlaceKey = null, nextPlaceKey = null, trip = null) {
  const t = String(text || '').toLowerCase();
  if (/\bheli(copter)?\b/.test(t)) return 'heli';
  if (/\b(fly|flight)\b/.test(t)) return 'flight';
  if (/\b(drive|driving|bus|jeep|car|van|overland)\b/.test(t)) {
    if (
      nextPlaceKey === 'lukla' ||
      nextPlaceKey === 'juphal' ||
      nextPlaceKey === 'jumla' ||
      nextPlaceKey === 'suketar' ||
      nextPlaceKey === 'tumlingtar'
    ) {
      return 'flight';
    }
    return 'drive';
  }
  if (/\b(trek|hike|walk|climb|ascend|descend|cross|summit|circuit)\b/.test(t)) return 'trek';
  if (trip?.templateType === 'tour') {
    const farFlightPairs = new Set([
      'kathmandu->pokhara', 'pokhara->kathmandu',
      'kathmandu->nepalgunj', 'nepalgunj->kathmandu',
      'kathmandu->bardiya', 'bardiya->kathmandu',
      'kathmandu->bhairahawa', 'lumbini->kathmandu', 'bhairahawa->kathmandu',
      'kathmandu->lukla', 'lukla->kathmandu'
    ]);
    if (prevPlaceKey && nextPlaceKey && farFlightPairs.has(`${prevPlaceKey}->${nextPlaceKey}`)) {
      return 'flight';
    }
    return 'drive';
  }
  return 'trek';
}

function resolvePlaceAlias(key, regionText) {
  const hay = regionText.toLowerCase();
  if (key === 'dharapani' && /dhaulagiri|beni|muri|babiyachaur/.test(hay)) return 'dharapani_myagdi';
  if (key === 'jagat_manaslu' && /rolwaling|simigaon|beding|dolakha/.test(hay)) return 'jagat_rolwaling';
  if (key === 'syangboche_mustang' && /everest|khumbu|namche|lukla/.test(hay)) return 'everestview';
  if (key === 'merahc' && !/mera/.test(hay) && /lobuche/.test(hay)) return 'lobuchehc';
  if (key === 'tatopani_myagdi' && /tamang|gatlang|thuman|langtang/.test(hay)) return 'thuman';
  if (key === 'chisapani' && /royal|pokhara|begnas|syaklung/.test(hay)) return 'chisopani_royal';
  if (key === 'yakkharka_manang') {
    if (/dhaulagiri|hidden valley/.test(hay)) return 'yakkharka_dhaulagiri';
    if (/dolpo|tarap|shey/.test(hay)) return 'yakkharka_dolpo';
  }
  return key;
}

function extractDayPlaceMentions(title, regionText) {
  const found = [];
  const extraMatchers = [
    ...PLACE_MATCHERS,
    [/\bjagat\b/i, 'jagat_manaslu'],
    [/\bchisapani\b/i, 'chisapani'],
    [/\byak\s*kharka\b/i, 'yakkharka_manang']
  ];

  for (const [re, rawKey] of extraMatchers) {
    const gRe = new RegExp(re.source, re.flags.includes('g') ? re.flags : `${re.flags}g`);
    let m;
    while ((m = gRe.exec(title)) !== null) {
      const start = m.index;
      const end = start + m[0].length;
      const overlaps = found.some(item => !(end <= item.start || start >= item.end));
      if (!overlaps) {
        const key = resolvePlaceAlias(rawKey, regionText);
        if (NEPAL_PLACES[key]) {
          found.push({ key, start, end, matchText: m[0] });
        }
      }
    }
  }
  found.sort((a, b) => a.start - b.start);
  const dedup = [];
  for (const item of found) {
    if (!dedup.length || dedup[dedup.length - 1].key !== item.key) {
      dedup.push(item);
    }
  }
  return dedup;
}

function inferContextRegion(trip, stops) {
  const hay = `${trip.sourceSlug} ${trip.title} ${trip.regionLabel}`.toLowerCase();
  if (/kanchenjunga/.test(hay)) return 'kanchenjunga';
  if (/makalu/.test(hay)) return 'makalu';
  if (/rolwaling/.test(hay)) return 'rolwaling';
  if (/everest|lobuche|cholatse|gokyo|mera|island/.test(hay)) return 'everest';
  if (/rara|bardiya/.test(hay)) return 'rara';
  if (/dolpo/.test(hay)) return 'dolpo';
  if (/mustang|damodar/.test(hay)) return 'mustang';
  if (/dhaulagiri|gorilla|dhorpatan/.test(hay)) return 'dhaulagiri';
  if (/manaslu|rupina|gurung heritage/.test(hay)) return 'manaslu';
  if (/langtang|ganesh|ruby|fikuri|singla/.test(hay)) return 'langtang';
  if (/annapurna|poon hill|ghorepani|ghandruk|thorong|royal|sirubari|ghale/.test(hay)) return 'annapurna';
  if (/chisapani|helambu|panch pokhari|namobuddha|timal|shivapuri|sivapuri|nagarkot|kathmandu valley/.test(hay)) return 'kathmandu';
  if (stops.some(s => s.placeKey === 'lumbini' || s.placeKey === 'chitwan')) return 'national';
  return 'national';
}

function shortenChartLabel(label = '', maxLen = 15) {
  let s = String(label || '')
    .replace(/\s*\([^)]*\)/g, '')
    .replace(/\s+National\s+Park/i, '')
    .replace(/\s+Base\s+Camp/i, ' B.C')
    .replace(/\s+High\s+Camp/i, ' H.C')
    .replace(/\s+View\s+Hotel/i, ' View')
    .replace(/\s+Village/i, '')
    .replace(/\s+Gompa/i, '')
    .replace(/\s+Bhanjyang/i, '')
    .replace(/\s+Bazaar/i, '')
    .trim();
  if (s.length > maxLen) s = `${s.slice(0, maxLen - 1).trim()}.`;
  return s || 'Stop';
}

function shortenStopTitle(rawTitle, fallback) {
  if (fallback) return shortenChartLabel(fallback, 15);
  let s = String(rawTitle || '').split(/[–—:(|]/)[0].trim();
  s = s.replace(/^(?:Drive|Trek|Flight|Fly|Hike|Walk|Explore|Visit|Arrival in|Welcome in|Departure from)\s+(?:from\s+.*?\s+to\s+|to\s+|in\s+)?/i, '').trim();
  return shortenChartLabel(s, 15);
}

export function extractTripRoutePlan(trip) {
  const slug = trip.sourceSlug;
  const regionText = `${slug} ${trip.title} ${trip.regionLabel} ${(trip.itinerary || []).map(d => d.title).join(' ')}`;

  if (CUSTOM_TRIP_ROUTES[slug]) {
    const custom = CUSTOM_TRIP_ROUTES[slug];
    const isOneDay = Number(trip.durationDays) === 1;
    const expandedStops = custom.stops.map((s, idx) => ({
      ...s,
      kind: NEPAL_PLACES[s.placeKey]?.kind || 'village',
      day: isOneDay ? idx + 1 : s.day
    }));
    const chartPoints = expandedStops
      .filter((s, idx) => isOneDay || s.day !== null || idx === expandedStops.length - 1)
      .reduce((acc, s) => {
        if (!isOneDay && s.day && acc.some(p => p.dayNum === s.day)) {
          const prev = acc.find(p => p.dayNum === s.day);
          prev.spot = shortenChartLabel(s.chartName || s.label, 15);
          prev.alt = Math.max(prev.alt, s.alt);
          return acc;
        }
        acc.push({
          dayNum: isOneDay ? acc.length + 1 : s.day,
          dayLabel: String(isOneDay ? acc.length + 1 : s.day),
          spot: shortenChartLabel(s.chartName || s.label, 15),
          alt: s.alt,
          isLast: false
        });
        return acc;
      }, []);
    if (chartPoints.length) chartPoints[chartPoints.length - 1].isLast = true;
    const maxAlt = Math.max(Number(trip.maxElevationM || 0), ...expandedStops.map(s => s.alt || 0));
    return {
      ...custom,
      stops: expandedStops,
      maxAlt,
      durationDays: isOneDay ? expandedStops.length : Number(trip.durationDays) || 1,
      displayDaysBadge: Number(trip.durationDays) || 1,
      chartPoints,
      isSingleDayExpanded: isOneDay
    };
  }

  const itinerary = Array.isArray(trip.itinerary) ? trip.itinerary : [];
  const rawStops = [];
  let prevKey = 'kathmandu';
  const isLongMultiRegionTour = trip.templateType === 'tour' && itinerary.length >= 4;

  for (let i = 0; i < itinerary.length; i++) {
    const dayObj = itinerary[i];
    const dayNum = Number(dayObj.day || i + 1);
    const title = String(dayObj.title || '');
    let mentions = extractDayPlaceMentions(title, regionText);

    // On wide multi-city Nepal tours, fold Patan/Bhaktapur sightseeing mentions into Kathmandu so labels don't crowd the valley
    if (isLongMultiRegionTour && mentions.some(m => m.key === 'nagarkot' || m.key === 'kathmandu')) {
      mentions = mentions.filter(m => m.key !== 'patan' && m.key !== 'bhaktapur');
      if (!mentions.length) mentions = [{ key: 'kathmandu' }];
    } else if (isLongMultiRegionTour && mentions.every(m => m.key === 'patan' || m.key === 'bhaktapur')) {
      mentions = [{ key: 'kathmandu' }];
    }

    let chosenMentions = mentions;
    if (mentions.length >= 2 && /^(?:drive|trek|fly|flight|hike|walk)?\s*from\s+/i.test(title) && mentions[0].key === prevKey) {
      chosenMentions = mentions.slice(1);
    }

    if (!chosenMentions.length) {
      if (i === 0 || /departure|final|own program/i.test(title)) {
        chosenMentions = [{ key: 'kathmandu' }];
      } else {
        chosenMentions = [{ key: prevKey }];
      }
    }

    const dayAltRaw = Number(dayObj.altitudeM || 0);
    const chartAlt = Number(trip.chartSeries?.points?.[i]?.altitudeM || 0);

    for (let mIdx = 0; mIdx < chosenMentions.length; mIdx++) {
      const mKey = chosenMentions[mIdx].key;
      const isLastMention = mIdx === chosenMentions.length - 1;
      if (!isLastMention && mKey === prevKey) continue;
      const meta = NEPAL_PLACES[mKey];
      const legText = isLastMention ? title : title.slice(0, (chosenMentions[mIdx].end || 0) + 12);
      const mode = i === 0 && mIdx === 0 && rawStops.length === 0
        ? 'start'
        : inferTransportMode(legText, prevKey, mKey, trip);

      let alt = meta.alt || 1400;
      if (isLastMention) {
        if (dayAltRaw > 50 && dayAltRaw < 9000) {
          // Keep famous high-point's true altitude if day ends back at a lower camp/town
          alt = meta.alt > dayAltRaw && /^(ebc|kalapatthar|poonhill|thorongla|larkyala|abc|merapeak|lobuchepeak|everestsummit|chola|selela|numala|bagala|frenchpass|nangdalo|singlapass|pangsang|rupinala)$/.test(mKey)
            ? meta.alt
            : dayAltRaw;
        } else if (chartAlt > 50 && chartAlt < 9000) {
          alt = chartAlt;
        }
      }
      if ((mKey === 'chitwan' || mKey === 'lumbini' || mKey === 'bardiya') && alt > 450) {
        alt = 150;
      }

      rawStops.push({
        day: isLastMention ? dayNum : null,
        placeKey: mKey,
        label: meta.label,
        alt,
        mode,
        kind: meta.kind,
        chartName: isLastMention ? meta.label : null
      });
      prevKey = mKey;
    }
  }

  // Build per-day Altitude Chart points matching exact itinerary days 1..N
  const chartPoints = itinerary.map((d, i) => {
    const dayNum = Number(d.day || i + 1);
    const matchingStops = rawStops.filter(s => s.day === dayNum);
    const lastStop = matchingStops[matchingStops.length - 1];
    const title = String(d.title || '');
    let alt = lastStop?.alt || Number(d.altitudeM || 0) || Number(trip.chartSeries?.points?.[i]?.altitudeM || 1400);
    if (/departure/i.test(title) && i === itinerary.length - 1) {
      alt = lastStop?.alt || 1400;
    }
    // If day crossed/visited a notable higher viewpoint/basecamp mid-day, reflect peak on chart when it was the climax day
    const dayMaxLandmark = matchingStops.reduce((mx, st) => Math.max(mx, st.alt || 0), 0);
    if (dayMaxLandmark > alt && matchingStops.some(st => st.kind === 'pass' || st.kind === 'peak' || st.placeKey === 'ebc' || st.placeKey === 'kalapatthar' || st.placeKey === 'poonhill')) {
      alt = dayMaxLandmark;
    }
    const isDep = i === itinerary.length - 1 && /depart|final|return to home|your own/i.test(title);
    const spotLabel = isDep ? 'Departure' : shortenStopTitle(title, lastStop?.label);
    return {
      dayNum,
      dayLabel: String(dayNum),
      spot: spotLabel,
      alt: Math.max(100, Math.round(alt)),
      isLast: i === itinerary.length - 1
    };
  });

  const maxChartAlt = Math.max(...chartPoints.map(p => p.alt));
  const tripMax = Number(trip.maxElevationM || 0);
  if (tripMax > maxChartAlt && tripMax < 9000) {
    let bestIdx = -1;
    let bestScore = -1;
    itinerary.forEach((d, idx) => {
      const txt = `${d.title} ${d.description || ''}`.toLowerCase();
      let score = chartPoints[idx].alt;
      if (/summit|kala patthar|poon hill|thorong la|larkya la|french|nangdalo|numa la|sing la|pangsang|rupina|shipton|cho la|sele la|tserko|damodar/.test(txt)) {
        score += 20000;
      } else if (/base camp|peak|pass|lake|view/.test(txt)) {
        score += 10000;
      }
      if (score > bestScore) {
        bestScore = score;
        bestIdx = idx;
      }
    });
    if (bestIdx >= 0 && bestIdx < chartPoints.length - 1) {
      chartPoints[bestIdx].alt = tripMax;
    }
  }

  const contextRegion = inferContextRegion(trip, rawStops);
  const firstPlace = rawStops[0] ? NEPAL_PLACES[rawStops[0].placeKey] : NEPAL_PLACES.kathmandu;
  const midPlace = rawStops[Math.floor(rawStops.length / 2)] ? NEPAL_PLACES[rawStops[Math.floor(rawStops.length / 2)].placeKey] : firstPlace;
  const maxAlt = Math.max(tripMax, ...chartPoints.map(p => p.alt));
  const isTour = trip.templateType === 'tour';
  const hasPass = rawStops.some(s => s.kind === 'pass');

  return {
    routeMode: isTour ? 'tour' : 'trek',
    contextRegion,
    highlightCoord: [midPlace.lon, midPlace.lat],
    legendKindLabel: isTour && !hasPass ? 'Heritage / Park:' : 'Pass / Peak:',
    legendKindType: isTour && !hasPass ? 'temple' : 'pass',
    routeLabel: isTour ? 'Tour Route:' : 'Trekking Route:',
    secondaryLabel: isTour ? 'Flight / Drive:' : 'Drive / Flight:',
    stops: rawStops,
    maxAlt,
    durationDays: Number(trip.durationDays) || itinerary.length || 1,
    displayDaysBadge: Number(trip.durationDays) || itinerary.length || 1,
    chartPoints,
    isSingleDayExpanded: false
  };
}

function projectStopsToCanvas(plan) {
  const uniqueKeys = [...new Set(plan.stops.map(s => s.placeKey))];
  const nonKtmKeys = uniqueKeys.filter(k => k !== 'kathmandu' && k !== 'manthali' && k !== 'nepalgunj' && k !== 'bhairahawa');

  const hasKathmandu = uniqueKeys.includes('kathmandu');
  let detachedKtm = false;
  if (hasKathmandu && nonKtmKeys.length >= 2) {
    const ktm = NEPAL_PLACES.kathmandu;
    const lons = nonKtmKeys.map(k => NEPAL_PLACES[k].lon);
    const lats = nonKtmKeys.map(k => NEPAL_PLACES[k].lat);
    const spanLon = Math.max(...lons) - Math.min(...lons);
    const spanLat = Math.max(...lats) - Math.min(...lats);
    const minDistToKtm = Math.min(...nonKtmKeys.map(k => {
      const p = NEPAL_PLACES[k];
      return Math.hypot(p.lon - ktm.lon, p.lat - ktm.lat);
    }));
    if (minDistToKtm > 0.85 && Math.max(spanLon, spanLat) < 2.2) {
      detachedKtm = true;
    }
  }

  const mapKeys = detachedKtm ? nonKtmKeys : uniqueKeys;
  const coords = mapKeys.map(k => NEPAL_PLACES[k]);
  const ctxPeaks = CONTEXT_PEAKS[plan.contextRegion] || [];

  let minLon = Math.min(...coords.map(c => c.lon));
  let maxLon = Math.max(...coords.map(c => c.lon));
  let minLat = Math.min(...coords.map(c => c.lat));
  let maxLat = Math.max(...coords.map(c => c.lat));

  const nearbyPeaks = ctxPeaks.filter(pk => {
    const padLon = Math.max(0.25, (maxLon - minLon) * 0.45);
    const padLat = Math.max(0.20, (maxLat - minLat) * 0.45);
    return pk.lon >= minLon - padLon && pk.lon <= maxLon + padLon && pk.lat >= minLat - padLat && pk.lat <= maxLat + padLat;
  });

  for (const pk of nearbyPeaks) {
    minLon = Math.min(minLon, pk.lon);
    maxLon = Math.max(maxLon, pk.lon);
    minLat = Math.min(minLat, pk.lat);
    maxLat = Math.max(maxLat, pk.lat);
  }

  const lonSpan = Math.max(0.08, maxLon - minLon);
  const latSpan = Math.max(0.06, maxLat - minLat);

  const boxLeft = detachedKtm ? 315 : 325;
  const boxRight = 1190;
  const boxTop = 235;
  const boxBottom = detachedKtm ? 1130 : 1245;
  const boxW = boxRight - boxLeft;
  const boxH = boxBottom - boxTop;

  const cosLat = 0.883;
  const scale = Math.min(boxW / (lonSpan * cosLat), boxH / latSpan) * 0.88;
  const midLon = (minLon + maxLon) / 2;
  const midLat = (minLat + maxLat) / 2;
  const cx = (boxLeft + boxRight) / 2;
  const cy = (boxTop + boxBottom) / 2;

  const projectPoint = (lon, lat) => ({
    x: Math.round(cx + (lon - midLon) * cosLat * scale),
    y: Math.round(cy - (lat - midLat) * scale)
  });

  const positions = new Map();
  for (const k of mapKeys) {
    const p = NEPAL_PLACES[k];
    positions.set(k, projectPoint(p.lon, p.lat));
  }

  if (detachedKtm) {
    const trailMeanLon = coords.reduce((a, c) => a + c.lon, 0) / Math.max(1, coords.length);
    const ktmOnRight = trailMeanLon < NEPAL_PLACES.kathmandu.lon - 0.5;
    if (ktmOnRight) {
      positions.set('kathmandu', { x: 830, y: 1265 });
      if (uniqueKeys.includes('nepalgunj')) positions.set('nepalgunj', { x: 430, y: 1255 });
      if (uniqueKeys.includes('bhairahawa')) positions.set('bhairahawa', { x: 590, y: 1255 });
      if (uniqueKeys.includes('manthali')) positions.set('manthali', { x: 690, y: 1275 });
    } else {
      positions.set('kathmandu', { x: 155, y: 1250 });
      if (uniqueKeys.includes('manthali')) positions.set('manthali', { x: 335, y: 1305 });
      if (uniqueKeys.includes('nepalgunj')) positions.set('nepalgunj', { x: 350, y: 1270 });
      if (uniqueKeys.includes('bhairahawa')) positions.set('bhairahawa', { x: 350, y: 1270 });
    }
  }

  // Spread any two places closer than 78px so badges and labels breathe cleanly
  const keyList = [...positions.keys()];
  for (let pass = 0; pass < 5; pass++) {
    for (let i = 0; i < keyList.length; i++) {
      for (let j = i + 1; j < keyList.length; j++) {
        const a = positions.get(keyList[i]);
        const b = positions.get(keyList[j]);
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 78) {
          const ux = dist > 0.1 ? dx / dist : 0.85;
          const uy = dist > 0.1 ? dy / dist : -0.55;
          const push = (78 - dist) / 2;
          a.x = Math.round(Math.max(100, Math.min(1200, a.x - ux * push)));
          a.y = Math.round(Math.max(225, Math.min(1320, a.y - uy * push)));
          b.x = Math.round(Math.max(100, Math.min(1200, b.x + ux * push)));
          b.y = Math.round(Math.max(225, Math.min(1320, b.y + uy * push)));
        }
      }
    }
  }

  let nepalInsetPos = { x: 960, y: 1185 };
  const rightOccupied = [...positions.values()].some(pt => pt.x > 875 && pt.y > 1110);
  const leftOccupied = [...positions.values()].some(pt => pt.x < 375 && pt.y > 1110);
  if (rightOccupied && !leftOccupied) {
    nepalInsetPos = { x: 35, y: 1185 };
  } else if (rightOccupied && leftOccupied) {
    nepalInsetPos = { x: 35, y: 760 };
  }

  const peakPositions = nearbyPeaks
    .map(pk => ({ ...pk, ...projectPoint(pk.lon, pk.lat) }))
    .filter(pk => {
      if (pk.x < 320 || pk.x > 1210 || pk.y < 200 || pk.y > 1100) return false;
      const tooCloseStop = [...positions.values()].some(pt => Math.hypot(pt.x - pk.x, pt.y - pk.y) < 105);
      const inNepalBox = pk.x > nepalInsetPos.x - 40 && pk.x < nepalInsetPos.x + 320 && pk.y > nepalInsetPos.y - 40;
      return !tooCloseStop && !inNepalBox;
    })
    .slice(0, 5);

  return { positions, peakPositions, nepalInsetPos, detachedKtm };
}

function evalQuadBezier(p1, cx, cy, p2, t) {
  const u = 1 - t;
  return {
    x: u * u * p1.x + 2 * u * t * cx + t * t * p2.x,
    y: u * u * p1.y + 2 * u * t * cy + t * t * p2.y
  };
}

function buildCurvedSegmentPath(p1, p2, curveSign = 1, bendRatio = 0.14) {
  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  const dist = Math.hypot(dx, dy) || 1;
  const nx = -dy / dist;
  const ny = dx / dist;
  const offset = Math.min(58, dist * bendRatio) * curveSign;
  const cx = (p1.x + p2.x) / 2 + nx * offset;
  const cy = (p1.y + p2.y) / 2 + ny * offset;
  const samples = [0.2, 0.35, 0.5, 0.65, 0.8].map(t => evalQuadBezier(p1, cx, cy, p2, t));
  return {
    d: `M ${p1.x} ${p1.y} Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${p2.x} ${p2.y}`,
    mid: {
      ...evalQuadBezier(p1, cx, cy, p2, 0.5),
      angleDeg: (Math.atan2(dy, dx) * 180) / Math.PI
    },
    samples
  };
}

function overlapArea(a, b, pad = 5) {
  const x1 = Math.max(a.x - pad, b.x);
  const y1 = Math.max(a.y - pad, b.y);
  const x2 = Math.min(a.x + a.w + pad, b.x + b.w);
  const y2 = Math.min(a.y + a.h + pad, b.y + b.h);
  if (x2 <= x1 || y2 <= y1) return 0;
  return (x2 - x1) * (y2 - y1);
}

function boxesOverlap(a, b, pad = 6) {
  return overlapArea(a, b, pad) > 0;
}

function renderIconsAndBadgesSvg(plan, layout) {
  const { positions, peakPositions, nepalInsetPos } = layout;

  const placeInfoMap = new Map();
  for (const s of plan.stops) {
    if (!placeInfoMap.has(s.placeKey)) {
      placeInfoMap.set(s.placeKey, {
        key: s.placeKey,
        label: s.label,
        alt: s.alt,
        kind: NEPAL_PLACES[s.placeKey]?.kind || 'village',
        days: []
      });
    }
    const entry = placeInfoMap.get(s.placeKey);
    if (s.day && !entry.days.includes(s.day)) entry.days.push(s.day);
    if (s.alt && s.alt > entry.alt) entry.alt = s.alt;
  }

  const segments = [];
  const seenSegPairs = new Map();
  for (let i = 1; i < plan.stops.length; i++) {
    const prev = plan.stops[i - 1];
    const curr = plan.stops[i];
    if (prev.placeKey === curr.placeKey) continue;
    const p1 = positions.get(prev.placeKey);
    const p2 = positions.get(curr.placeKey);
    if (!p1 || !p2) continue;

    const pairKey = [prev.placeKey, curr.placeKey].sort().join('--');
    const seenCount = seenSegPairs.get(pairKey) || 0;
    seenSegPairs.set(pairKey, seenCount + 1);
    const isReturnDup = seenCount > 0;

    const sign = seenCount % 2 === 0 ? 1 : -1;
    const bend = curr.mode === 'flight' || curr.mode === 'heli' ? (isReturnDup ? 0.25 : 0.19) : (isReturnDup ? 0.16 : 0.11);
    const seg = buildCurvedSegmentPath(p1, p2, sign, bend);

    segments.push({
      from: prev.placeKey,
      to: curr.placeKey,
      mode: curr.mode === 'start' ? (plan.routeMode === 'tour' ? 'tour' : 'trek') : (plan.routeMode === 'tour' && curr.mode === 'drive' ? 'tour' : curr.mode),
      isReturnDup,
      ...seg
    });
  }

  const segPathsHtml = segments.map((seg, idx) => {
    if (seg.mode === 'flight' || seg.mode === 'heli') {
      const icon = seg.mode === 'heli'
        ? `<g transform="translate(${seg.mid.x.toFixed(1)}, ${seg.mid.y.toFixed(1)})">
             <circle r="13" fill="#FFFFFF" stroke="#0E5A9E" stroke-width="2"/>
             <path d="M-7 -3 h14 M0 -3 v3 M-5 2 h10 a3 3 0 0 1 0 5 h-7 l-3 -2 z" fill="#0F766E" stroke="#0F766E" stroke-width="1"/>
           </g>`
        : `<g transform="translate(${seg.mid.x.toFixed(1)}, ${seg.mid.y.toFixed(1)}) rotate(${seg.mid.angleDeg.toFixed(1)})">
             <circle r="13" fill="#0F8A5F"/>
             <path d="M-6 0 L2 -2 L6 -8 L8 -8 L5 -1 L9 0 L5 1 L8 8 L6 8 L2 2 Z" fill="#FFFFFF"/>
           </g>`;
      return `<path d="${seg.d}" fill="none" stroke="#1F2937" stroke-width="4.5" stroke-dasharray="2 10" stroke-linecap="round"/>\n${icon}`;
    }
    if (seg.mode === 'tour') {
      if (seg.isReturnDup) {
        return `<path d="${seg.d}" fill="none" stroke="#0E5A9E" stroke-width="3" stroke-dasharray="6 5" opacity="0.7"/>`;
      }
      const busBadge = idx % 2 === 0
        ? `<g transform="translate(${seg.mid.x.toFixed(1)}, ${seg.mid.y.toFixed(1)})">
             <rect x="-12" y="-8" width="24" height="15" rx="4" fill="#0E5A9E" stroke="#FFFFFF" stroke-width="1.5"/>
             <rect x="-9" y="-5" width="7" height="5" rx="1" fill="#E0F2FE"/>
             <rect x="0" y="-5" width="8" height="5" rx="1" fill="#E0F2FE"/>
             <circle cx="-6" cy="8" r="2.6" fill="#1E293B"/>
             <circle cx="6" cy="8" r="2.6" fill="#1E293B"/>
           </g>`
        : '';
      return `<path d="${seg.d}" fill="none" stroke="#0E5A9E" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>\n${busBadge}`;
    }
    if (seg.mode === 'drive') {
      if (seg.isReturnDup) {
        return `<path d="${seg.d}" fill="none" stroke="#374151" stroke-width="3" stroke-dasharray="6 5" opacity="0.65"/>`;
      }
      const busIcon = idx % 2 === 0
        ? `<g transform="translate(${seg.mid.x.toFixed(1)}, ${seg.mid.y.toFixed(1)})">
             <rect x="-12" y="-8" width="24" height="15" rx="4" fill="#1F2937" stroke="#FFFFFF" stroke-width="1.5"/>
             <rect x="-9" y="-5" width="7" height="5" rx="1" fill="#E5E7EB"/>
             <rect x="0" y="-5" width="8" height="5" rx="1" fill="#E5E7EB"/>
             <circle cx="-6" cy="8" r="2.6" fill="#111827"/>
             <circle cx="6" cy="8" r="2.6" fill="#111827"/>
           </g>`
        : '';
      return `<path d="${seg.d}" fill="none" stroke="#1F2937" stroke-width="6.5" stroke-linecap="round"/>
              <path d="${seg.d}" fill="none" stroke="#FFFFFF" stroke-width="3" stroke-dasharray="10 9" stroke-linecap="butt"/>
              ${busIcon}`;
    }
    if (seg.isReturnDup) {
      return `<path d="${seg.d}" fill="none" stroke="#0E5A9E" stroke-width="3" stroke-dasharray="6 5" opacity="0.75"/>`;
    }
    const trekkerBadge = idx % 2 === 1
      ? `<g transform="translate(${seg.mid.x.toFixed(1)}, ${seg.mid.y.toFixed(1)})">
           <circle r="11" fill="#FFFFFF" stroke="#0E5A9E" stroke-width="2"/>
           <circle cx="0" cy="-4.5" r="2.2" fill="#E87722"/>
           <path d="M-1 -2 L1 3 L-3 7 M1 3 L4 7 M-3 1 L3 0" stroke="#0E5A9E" stroke-width="2" fill="none" stroke-linecap="round"/>
         </g>`
      : '';
    return `<path d="${seg.d}" fill="none" stroke="#0E5A9E" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>\n${trekkerBadge}`;
  }).join('\n');

  // Filter peaks so no peak sits too close to a segment path either
  const cleanPeaks = peakPositions.filter(pk =>
    !segments.some(seg => seg.samples.some(sp => Math.hypot(sp.x - pk.x, sp.y - pk.y) < 55))
  );

  // Two-pass layout: Pass 1 places ALL icons, day badges, path sample points, and peak boxes into placedBoxes
  const placedBoxes = [
    { x: 0, y: 0, w: 345, h: 195 },
    { x: 400, y: 0, w: 905, h: 165 },
    { x: 12, y: 225, w: 285, h: 425 },
    { x: nepalInsetPos.x - 10, y: nepalInsetPos.y - 10, w: 325, h: 195 },
  ];

  for (const seg of segments) {
    for (const sp of seg.samples) {
      placedBoxes.push({ x: sp.x - 12, y: sp.y - 12, w: 24, h: 24 });
    }
  }
  for (const pk of cleanPeaks) {
    placedBoxes.push({ x: pk.x - 58, y: pk.y - 22, w: 116, h: 76 });
  }

  const totalDays = plan.durationDays;
  const nodeVisuals = [];

  for (const [key, info] of placeInfoMap.entries()) {
    const pt = positions.get(key);
    if (!pt) continue;

    placedBoxes.push({ x: pt.x - 16, y: pt.y - 16, w: 32, h: 32 });

    let featureSvg = '';
    if (key === 'kathmandu') {
      featureSvg = `<g transform="translate(${pt.x}, ${pt.y - 38})">
        <path d="M-32 14 Q0 -14 32 14 Z" fill="#0E5A9E"/>
        <rect x="-10" y="-12" width="20" height="12" fill="#1D70B8" stroke="#FFFFFF" stroke-width="1"/>
        <circle cx="-4" cy="-6" r="1.5" fill="#FFFFFF"/>
        <circle cx="4" cy="-6" r="1.5" fill="#FFFFFF"/>
        <polygon points="-8,-12 8,-12 0,-28" fill="#0E5A9E"/>
        <line x1="0" y1="-28" x2="0" y2="-34" stroke="#0E5A9E" stroke-width="2.5"/>
        <path d="M-26 14 L-18 6 M26 14 L18 6" stroke="#FFFFFF" stroke-width="1.5" stroke-dasharray="3 2"/>
      </g>`;
      placedBoxes.push({ x: pt.x - 36, y: pt.y - 74, w: 72, h: 52 });
    } else if (info.kind === 'pass') {
      featureSvg = `<g transform="translate(${pt.x}, ${pt.y - 24})">
        <line x1="0" y1="16" x2="0" y2="-8" stroke="#1F2937" stroke-width="2.5"/>
        <polygon points="0,-8 18,-3 0,3" fill="#D93025"/>
      </g>`;
      placedBoxes.push({ x: pt.x - 10, y: pt.y - 34, w: 28, h: 28 });
    } else if (info.kind === 'camp') {
      featureSvg = `<g transform="translate(${pt.x}, ${pt.y - 22})">
        <polygon points="-14,12 0,-8 14,12" fill="#0F766E"/>
        <polygon points="-5,12 0,0 5,12" fill="#FFFFFF"/>
      </g>`;
      placedBoxes.push({ x: pt.x - 16, y: pt.y - 32, w: 32, h: 24 });
    } else if (info.kind === 'lake') {
      featureSvg = `<ellipse cx="${pt.x}" cy="${pt.y - 18}" rx="18" ry="7" fill="#38BDF8" stroke="#0284C7" stroke-width="1.5"/>`;
      placedBoxes.push({ x: pt.x - 20, y: pt.y - 27, w: 40, h: 18 });
    } else if (info.kind === 'wildlife') {
      featureSvg = `<g transform="translate(${pt.x}, ${pt.y - 24})">
        <circle r="13" fill="#0F766E"/>
        <path d="M-6 5 L0 -7 L6 5 Z M-4 7 H4" fill="#FFFFFF"/>
      </g>`;
      placedBoxes.push({ x: pt.x - 15, y: pt.y - 39, w: 30, h: 30 });
    } else if (info.kind === 'stupa' || info.kind === 'temple') {
      featureSvg = `<g transform="translate(${pt.x}, ${pt.y - 22})">
        <rect x="-9" y="0" width="18" height="10" fill="#0F766E" rx="1"/>
        <polygon points="-11,0 11,0 0,-12" fill="#0E5A9E"/>
      </g>`;
      placedBoxes.push({ x: pt.x - 13, y: pt.y - 36, w: 26, h: 26 });
    } else if (info.kind === 'airport') {
      featureSvg = `<g transform="translate(${pt.x}, ${pt.y - 22})">
        <circle r="10" fill="#0F8A5F"/>
        <path d="M-5 0 L1 -1.5 L4 -6 L6 -6 L4 -1 L7 0 L4 1 L6 6 L4 6 L1 1.5 Z" fill="#FFFFFF"/>
      </g>`;
      placedBoxes.push({ x: pt.x - 12, y: pt.y - 34, w: 24, h: 24 });
    }

    let badgesSvg = '';
    let badgeHalfSpan = 16;
    if (info.days.length > 0) {
      const sortedDays = [...info.days].sort((a, b) => a - b);
      const badgeGap = 30;
      const startOffsetX = -((sortedDays.length - 1) * badgeGap) / 2;
      badgeHalfSpan = Math.abs(startOffsetX) + 18;
      const badgeY = key === 'kathmandu' ? pt.y + 28 : pt.y;
      badgesSvg = sortedDays.map((d, bIdx) => {
        const bx = pt.x + startOffsetX + bIdx * badgeGap;
        const fill = d === 1 ? '#0F9D58' : (d === totalDays ? '#D93025' : '#E87722');
        placedBoxes.push({ x: bx - 15, y: badgeY - 15, w: 30, h: 30 });
        return `<g transform="translate(${bx.toFixed(1)}, ${badgeY.toFixed(1)})">
          <circle r="13.5" fill="${fill}" stroke="#FFFFFF" stroke-width="2"/>
          <text y="5" text-anchor="middle" font-size="14.5" font-weight="800" fill="#FFFFFF">${d}</text>
        </g>`;
      }).join('');
    } else {
      badgesSvg = `<circle cx="${pt.x}" cy="${pt.y}" r="5.5" fill="#FACC15" stroke="#0E5A9E" stroke-width="2"/>`;
    }

    nodeVisuals.push({ key, info, pt, featureSvg, badgesSvg, badgeHalfSpan });
  }

  // Pass 2: Place ALL text labels after every badge/icon/path box is registered
  const nodesHtml = [];
  for (const nv of nodeVisuals) {
    const { key, info, pt, featureSvg, badgesSvg, badgeHalfSpan } = nv;
    const hasAlt = info.alt && info.alt > 80;
    const labelLine1 = info.label;
    const labelLine2 = hasAlt ? `${info.alt}m` : '';
    const estW = Math.max(labelLine1.length * 10.5, labelLine2.length * 10) + 14;
    const estH = labelLine2 ? 42 : 24;
    const offX = badgeHalfSpan + 8;

    const candidates = key === 'kathmandu'
      ? [
          { dx: 0, dy: 64, anchor: 'middle' },
          { dx: 0, dy: -84, anchor: 'middle' },
          { dx: offX + 6, dy: 4, anchor: 'start' },
          { dx: -(offX + 6), dy: 4, anchor: 'end' },
        ]
      : [
          { dx: offX, dy: -4, anchor: 'start' },
          { dx: -offX, dy: -4, anchor: 'end' },
          { dx: 0, dy: -48, anchor: 'middle' },
          { dx: 0, dy: 38, anchor: 'middle' },
          { dx: offX + 4, dy: -34, anchor: 'start' },
          { dx: -(offX + 4), dy: -34, anchor: 'end' },
          { dx: offX + 4, dy: 32, anchor: 'start' },
          { dx: -(offX + 4), dy: 32, anchor: 'end' },
          { dx: offX + 24, dy: -4, anchor: 'start' },
          { dx: -(offX + 24), dy: -4, anchor: 'end' },
          { dx: 0, dy: 58, anchor: 'middle' },
          { dx: 0, dy: -68, anchor: 'middle' },
        ];

    let chosen = candidates[0];
    let chosenBox = null;
    let bestScore = Infinity;
    const expandedCandidates = [
      ...candidates,
      { dx: offX + 42, dy: -22, anchor: 'start' },
      { dx: -(offX + 42), dy: -22, anchor: 'end' },
      { dx: offX + 42, dy: 28, anchor: 'start' },
      { dx: -(offX + 42), dy: 28, anchor: 'end' },
      { dx: 0, dy: -82, anchor: 'middle' },
      { dx: 0, dy: 74, anchor: 'middle' }
    ];
    for (let cIdx = 0; cIdx < expandedCandidates.length; cIdx++) {
      const cand = expandedCandidates[cIdx];
      const tx = pt.x + cand.dx;
      const ty = pt.y + cand.dy;
      const bx = cand.anchor === 'start' ? tx : cand.anchor === 'end' ? tx - estW : tx - estW / 2;
      const box = { x: bx, y: ty - 16, w: estW, h: estH };
      if (box.x < 16 || box.x + box.w > 1288 || box.y < 185 || box.y + box.h > 1390) continue;
      let penalty = cIdx * 4;
      for (const ob of placedBoxes) {
        penalty += overlapArea(box, ob, 5) * 10;
      }
      if (penalty < bestScore) {
        bestScore = penalty;
        chosen = cand;
        chosenBox = box;
        if (penalty === cIdx * 4) break; // Zero overlap found
      }
    }
    if (!chosenBox) {
      const tx = pt.x + chosen.dx;
      const ty = pt.y + chosen.dy;
      const bx = chosen.anchor === 'start' ? tx : chosen.anchor === 'end' ? tx - estW : tx - estW / 2;
      chosenBox = { x: bx, y: ty - 16, w: estW, h: estH };
    }
    placedBoxes.push(chosenBox);

    const lx = pt.x + chosen.dx;
    const ly = pt.y + chosen.dy;
    const labelSvg = `
      <g>
        <text x="${lx}" y="${ly}" text-anchor="${chosen.anchor}" font-size="18.5" font-weight="700" fill="#0F6A5B" stroke="#FFFFFF" stroke-width="4.5" paint-order="stroke">${escapeHtmlText(labelLine1)}</text>
        ${labelLine2 ? `<text x="${lx}" y="${ly + 20}" text-anchor="${chosen.anchor}" font-size="17" font-weight="600" fill="#0F6A5B" stroke="#FFFFFF" stroke-width="4" paint-order="stroke">${escapeHtmlText(labelLine2)}</text>` : ''}
      </g>`;

    nodesHtml.push(`${featureSvg}\n${badgesSvg}\n${labelSvg}`);
  }

  const peaksHtml = cleanPeaks.map(pk => `
    <g transform="translate(${pk.x}, ${pk.y})">
      <polygon points="-28,12 -10,-16 4,4 14,-8 28,12" fill="#164B7A"/>
      <polygon points="-10,-16 -2,4 -16,12 -24,12" fill="#FFFFFF" opacity="0.88"/>
      <polygon points="14,-8 19,4 9,12 4,12" fill="#93C5FD" opacity="0.75"/>
      <text x="0" y="30" text-anchor="middle" font-size="16" font-weight="700" fill="#0F6A5B" stroke="#FFFFFF" stroke-width="4" paint-order="stroke">${escapeHtmlText(pk.name)}</text>
      <text x="0" y="48" text-anchor="middle" font-size="15" font-weight="600" fill="#0F6A5B" stroke="#FFFFFF" stroke-width="4" paint-order="stroke">${escapeHtmlText(pk.alt)}</text>
    </g>
  `).join('\n');

  return { segPathsHtml, nodesHtml: nodesHtml.join('\n'), peaksHtml };
}

function renderNepalInsetSvg(plan, pos) {
  if (plan.contextRegion === 'bhutan') {
    const minLon = 88.68, maxLon = 92.20, minLat = 26.68, maxLat = 28.30;
    const w = 290, h = 152;
    const mapX = lon => ((lon - minLon) / (maxLon - minLon)) * w;
    const mapY = lat => h - ((lat - minLat) / (maxLat - minLat)) * h;
    const pts = BHUTAN_OUTLINE_COORDS.map(([lon, lat]) => `${mapX(lon).toFixed(1)},${mapY(lat).toFixed(1)}`).join(' ');

    const [hlon, hlat] = plan.highlightCoord || [89.62, 27.50];
    const hx = mapX(hlon);
    const hy = mapY(hlat);
    const textX = hx < 150 ? 185 : 108;
    const textY = 92;

    return `<g transform="translate(${pos.x}, ${pos.y})">
      <polygon points="${pts}" fill="#FFFFFF" stroke="#0E5A9E" stroke-width="2.5" stroke-linejoin="round"/>
      <ellipse cx="${hx.toFixed(1)}" cy="${hy.toFixed(1)}" rx="22" ry="14" fill="#0E5A9E" opacity="0.92"/>
      <text x="${textX}" y="${textY}" text-anchor="middle" font-size="20" font-weight="800" fill="#0E5A9E" stroke="#FFFFFF" stroke-width="3.5" paint-order="stroke" letter-spacing="1.5">BHUTAN</text>
    </g>`;
  }

  const minLon = 80.05, maxLon = 88.20, minLat = 26.35, maxLat = 30.45;
  const w = 290, h = 152;
  const mapX = lon => ((lon - minLon) / (maxLon - minLon)) * w;
  const mapY = lat => h - ((lat - minLat) / (maxLat - minLat)) * h;
  const pts = NEPAL_OUTLINE_COORDS.map(([lon, lat]) => `${mapX(lon).toFixed(1)},${mapY(lat).toFixed(1)}`).join(' ');

  const [hlon, hlat] = plan.highlightCoord || [85.32, 27.71];
  const hx = mapX(hlon);
  const hy = mapY(hlat);
  // Position NEPAL label cleanly on opposite horizontal side of highlight marker if near center
  const textX = hx > 110 && hx < 190 ? (hx > 150 ? 96 : 202) : 150;
  const textY = hy > 78 && hy < 118 ? 64 : 102;

  return `<g transform="translate(${pos.x}, ${pos.y})">
    <polygon points="${pts}" fill="#FFFFFF" stroke="#0E5A9E" stroke-width="2.5" stroke-linejoin="round"/>
    <ellipse cx="${hx.toFixed(1)}" cy="${hy.toFixed(1)}" rx="17" ry="11" fill="#0E5A9E" opacity="0.92"/>
    <text x="${textX}" y="${textY}" text-anchor="middle" font-size="20" font-weight="800" fill="#0E5A9E" stroke="#FFFFFF" stroke-width="3.5" paint-order="stroke" letter-spacing="1.5">NEPAL</text>
  </g>`;
}

function renderAltitudeChartSvg(plan, logoUri) {
  const pts = plan.chartPoints || [];
  const boxX = 78, boxY = 1420, boxW = 1200, boxH = 318;
  const plotLeft = 145, plotRight = 1230, plotTop = 1458, plotBottom = 1712;
  const dataLeft = 188, dataRight = 1222;
  const dataW = dataRight - dataLeft;
  const plotH = plotBottom - plotTop;

  const maxDataAlt = Math.max(500, ...pts.map(p => p.alt || 0), plan.maxAlt || 0);
  let stepM = 1000;
  let yMax = 6000;
  if (maxDataAlt <= 2400) {
    stepM = 500;
    yMax = Math.max(1500, Math.ceil(maxDataAlt / 500) * 500 + 250);
  } else if (maxDataAlt <= 6000) {
    stepM = 1000;
    yMax = 6000;
  } else {
    stepM = 1000;
    yMax = Math.ceil(maxDataAlt / 1000) * 1000;
  }

  const ticks = [];
  for (let v = stepM; v <= yMax; v += stepM) {
    ticks.push(v);
  }
  const yMin = maxDataAlt <= 2400 ? 0 : 200;
  const yForAlt = alt => plotBottom - ((Math.max(yMin, alt) - yMin) / Math.max(1, yMax - yMin)) * plotH;

  const gridHtml = ticks.map(v => {
    const yy = yForAlt(v).toFixed(1);
    const lbl = v >= 1000 ? `${(v / 1000).toString().replace(/\.0$/, '')}k` : `${v}m`;
    return `<line x1="${plotLeft}" y1="${yy}" x2="${plotRight}" y2="${yy}" stroke="#E5E7EB" stroke-width="1.5"/>
            <text x="${plotLeft - 14}" y="${Number(yy) + 6}" text-anchor="end" font-size="21" font-weight="500" fill="#1F2937">${lbl}</text>`;
  }).join('\n');

  const n = Math.max(1, pts.length);
  const chartCoords = pts.map((p, idx) => {
    const x = n === 1 ? (dataLeft + dataRight) / 2 : dataLeft + (idx / (n - 1)) * dataW;
    const y = yForAlt(p.alt);
    return { ...p, x, y };
  });

  const polylinePts = chartCoords.map(c => `${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' ');
  const labelFontSize = n >= 20 ? 15 : n >= 15 ? 16.5 : 18.5;
  const xLabelSize = n >= 20 ? 15 : n >= 16 ? 16.5 : 18;

  const dotsAndLabelsHtml = chartCoords.map((c, idx) => {
    const prevY = idx > 0 ? chartCoords[idx - 1].y : c.y;
    const nextY = idx < n - 1 ? chartCoords[idx + 1].y : c.y;
    const putBelow = c.y > prevY + 12 && c.y > nextY + 12 && c.y < plotBottom - 26;
    const ty = putBelow ? c.y + 22 : c.y - 14;
    return `<circle cx="${c.x.toFixed(1)}" cy="${c.y.toFixed(1)}" r="6" fill="#FACC15" stroke="#0E5A9E" stroke-width="1.5"/>
            <text x="${c.x.toFixed(1)}" y="${ty.toFixed(1)}" text-anchor="middle" font-size="${labelFontSize}" font-weight="700" fill="#0F6A5B" stroke="#FFFFFF" stroke-width="4" paint-order="stroke">${c.alt}</text>`;
  }).join('\n');

  const xAxisHtml = chartCoords.map((c, idx) => {
    const color = c.isLast ? '#DC2626' : '#0F6A5B';
    const dayStr = c.dayLabel || String(idx + 1);
    return `${!plan.isSingleDayExpanded ? `<text x="${c.x.toFixed(1)}" y="1768" text-anchor="middle" font-size="18" font-weight="600" fill="#1F2937">${escapeHtmlText(dayStr)}</text>` : ''}
            <text x="${c.x.toFixed(1)}" y="1790" text-anchor="end" font-size="${xLabelSize}" font-weight="600" fill="${color}" transform="rotate(-33 ${c.x.toFixed(1)} 1790)">${escapeHtmlText(c.spot)}</text>`;
  }).join('\n');

  return `
    <!-- Bottom Altitude Chart Panel -->
    <g>
      <rect x="${boxX}" y="${boxY}" width="${boxW}" height="${boxH}" rx="18" fill="#FFFFFF" stroke="#2B2B2B" stroke-width="1.8"/>
      <image href="${logoUri}" x="560" y="1475" width="230" height="140" opacity="0.12" preserveAspectRatio="xMidYMid meet"/>
      <rect x="1038" y="${boxY - 14}" width="186" height="28" fill="#FFFFFF"/>
      <text x="1131" y="${boxY + 7}" text-anchor="middle" font-size="23" font-weight="800" fill="#111827">Altitude Chart</text>

      <text x="34" y="1590" text-anchor="middle" font-size="22" font-weight="600" fill="#1F2937" transform="rotate(-90 34 1590)">Height in Meters</text>

      ${gridHtml}
      <polyline points="${polylinePts}" fill="none" stroke="#0E5A9E" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"/>
      ${dotsAndLabelsHtml}

      <text x="48" y="1768" text-anchor="start" font-size="20" font-weight="700" fill="#1F2937">${plan.isSingleDayExpanded ? 'STAGE' : 'DAYS'}</text>
      ${xAxisHtml}
    </g>
  `;
}

export function renderRouteMapHtml(trip) {
  const plan = extractTripRoutePlan(trip);
  const layout = projectStopsToCanvas(plan);
  const logoUri = getLogoDataUri();
  const { segPathsHtml, nodesHtml, peaksHtml } = renderIconsAndBadgesSvg(plan, layout);
  const nepalInsetSvg = renderNepalInsetSvg(plan, layout.nepalInsetPos);
  const altitudeChartSvg = renderAltitudeChartSvg(plan, logoUri);

  const upperTitle = cleanMapHeaderTitle(trip.title);
  const titleFontSize = upperTitle.length > 40 ? 31 : upperTitle.length > 26 ? 35 : 41;
  const daysNum = plan.displayDaysBadge || plan.durationDays;
  const daysUnit = daysNum === 1 ? 'DAY' : 'DAYS';
  const gradeDisplay = cleanGradeLabel(trip.facts?.grade, trip);
  const maxAltDisplay = `${Number(plan.maxAlt || trip.maxElevationM || 1400)}m`;

  const legendKindIcon = plan.legendKindType === 'temple'
    ? `<g transform="translate(178, -5)"><rect x="-7" y="-1" width="14" height="8" fill="#0F766E" rx="1"/><polygon points="-9,-1 9,-1 0,-10" fill="#0E5A9E"/></g>`
    : `<g transform="translate(174, -5)"><line x1="0" y1="7" x2="0" y2="-9" stroke="#1F2937" stroke-width="2"/><polygon points="0,-9 14,-5 0,0" fill="#D93025"/></g>`;

  const endBadgeNum = plan.isSingleDayExpanded ? plan.durationDays : daysNum;

  const legendItems = [
    { label: 'Difficulty level:', value: `<text x="164" y="0" font-size="16" font-weight="600" fill="#0F6A5B">${escapeHtmlText(gradeDisplay)}</text>` },
    { label: 'Max. Altitude:', value: `<text x="164" y="0" font-size="16" font-weight="600" fill="#0F6A5B">${escapeHtmlText(maxAltDisplay)}</text>` },
    { label: plan.routeLabel || 'Trekking Route:', value: `<line x1="164" y1="-5" x2="275" y2="-5" stroke="#0E5A9E" stroke-width="5.5" stroke-linecap="round"/>` },
    { label: plan.secondaryLabel || 'Drive / Flight:', value: `<line x1="164" y1="-5" x2="275" y2="-5" stroke="#374151" stroke-width="3" stroke-dasharray="6 5"/>` },
    { label: plan.legendKindLabel || 'Pass / Landmark:', value: legendKindIcon },
    { label: 'Lake:', value: `<ellipse cx="182" cy="-5" rx="14" ry="5.5" fill="#38BDF8" stroke="#0284C7" stroke-width="1"/>` },
    { label: 'Starting Point:', value: `<g transform="translate(182, -5)"><circle r="11" fill="#0F9D58"/><text y="4" text-anchor="middle" font-size="13" font-weight="800" fill="#FFFFFF">1</text></g>` },
    { label: 'Ending Point:', value: `<g transform="translate(182, -5)"><circle r="11" fill="#D93025"/><text y="4" text-anchor="middle" font-size="13" font-weight="800" fill="#FFFFFF">${endBadgeNum}</text></g>` }
  ];

  const legendRowsSvg = legendItems.map((item, idx) => `
    <g transform="translate(0, ${idx * 27})">
      <text x="150" y="0" text-anchor="end" font-size="15.5" font-weight="600" fill="#0B4B85">${escapeHtmlText(item.label)}</text>
      ${item.value}
    </g>
  `).join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body {
      width: 1305px;
      height: 1905px;
      overflow: hidden;
      background: #FFFFFF;
      font-family: "Bahnschrift", "Segoe UI", Arial, sans-serif;
    }
    .canvas {
      position: relative;
      width: 1305px;
      height: 1905px;
      background: #FFFFFF;
    }
    .top-logo {
      position: absolute;
      left: 26px;
      top: 14px;
      width: 288px;
      height: auto;
    }
    .top-title {
      position: absolute;
      right: 140px;
      top: 28px;
      max-width: 810px;
      text-align: right;
      color: #0E5A9E;
      font-size: ${titleFontSize}px;
      font-weight: 800;
      line-height: 1.16;
      letter-spacing: 0.4px;
      text-transform: uppercase;
    }
    .days-ribbon {
      position: absolute;
      right: 28px;
      top: 0;
      width: 92px;
      height: 130px;
      background: linear-gradient(180deg, #0D589B 0%, #146AB6 100%);
      color: #FFFFFF;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      box-shadow: 0 5px 12px rgba(13, 88, 155, 0.25);
    }
    .days-ribbon::after {
      content: "";
      position: absolute;
      bottom: -10px;
      right: 0;
      width: 0;
      height: 0;
      border-top: 10px solid #083B6B;
      border-right: 12px solid transparent;
    }
    .days-num {
      font-size: 46px;
      font-weight: 800;
      line-height: 0.95;
    }
    .days-lbl {
      font-size: 22px;
      font-weight: 700;
      letter-spacing: 0.8px;
      margin-top: 3px;
    }
  </style>
</head>
<body>
  <div class="canvas">
    <img class="top-logo" src="${logoUri}" alt="Nepal Unique Treks" />
    <div class="top-title">${escapeHtmlText(upperTitle)}</div>
    <div class="days-ribbon">
      <div class="days-num">${daysNum}</div>
      <div class="days-lbl">${daysUnit}</div>
    </div>

    <svg xmlns="http://www.w3.org/2000/svg" width="1305" height="1905" viewBox="0 0 1305 1905" style="position:absolute; inset:0; font-family:'Bahnschrift','Segoe UI',Arial,sans-serif;">
      <image href="${logoUri}" x="360" y="680" width="590" height="360" opacity="0.08" preserveAspectRatio="xMidYMid meet"/>

      <g transform="translate(76, 285)">
        <text x="0" y="-34" text-anchor="middle" font-size="25" font-weight="800" fill="#0B4B85">N</text>
        <polygon points="0,-24 -18,22 0,10" fill="#0E5A9E"/>
        <polygon points="0,-24 18,22 0,10" fill="#093E70"/>
      </g>

      <g transform="translate(22, 388)">
        <rect x="0" y="-14" width="96" height="27" rx="13.5" fill="#0B4B85"/>
        <text x="48" y="5" text-anchor="middle" font-size="16" font-weight="700" fill="#FFFFFF">Legend</text>
        <line x1="90" y1="9" x2="275" y2="9" stroke="#0B4B85" stroke-width="3.5" stroke-linecap="round"/>
        <g transform="translate(0, 38)">
          ${legendRowsSvg}
        </g>
      </g>

      ${segPathsHtml}
      ${peaksHtml}
      ${nodesHtml}
      ${nepalInsetSvg}
      ${altitudeChartSvg}
    </svg>
  </div>
</body>
</html>`;
}
