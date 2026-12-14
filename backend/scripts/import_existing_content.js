'use strict';

/**
 * Idempotent JSON/HTML Content Importer for Nepal Unique Treks
 * Parses structured content JSONs (content/trips/*.json, content/blogs/*.json, content/team-live.json)
 * plus regional HTML hubs, static pages, and JS data modules into PostgreSQL via Prisma.
 */
require('dotenv').config({ override: false });
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const cheerio = require('cheerio');
const { PrismaClient } = require('@prisma/client');
const mapper = require('../src/services/packageDomMapper');
const { computeBlogWordCount, splitBlogCategory, extractBlogArticleFromHtml } = require('../src/services/blogContentExtractor');

const prisma = new PrismaClient();
const ROOT_DIR = path.resolve(__dirname, '..', '..');

function loadVisualizerMaps() {
  let altitudeProfiles = {};
  let weatherProfiles = {};
  const makeSandbox = () => ({
    window: { addEventListener: () => {} },
    localStorage: { getItem: () => null, setItem: () => {} },
    document: {
      readyState: 'loading',
      addEventListener: () => {},
      getElementById: () => null,
      querySelectorAll: () => []
    },
    console
  });

  try {
    const altCode = fs
      .readFileSync(path.join(ROOT_DIR, 'js', 'altitude-visualizer.js'), 'utf8')
      .replace(/^\s*export\s+/gm, '');
    const sandbox = makeSandbox();
    vm.runInNewContext(`${altCode}; this.__alt = typeof trekAltitudeProfiles !== 'undefined' ? trekAltitudeProfiles : {};`, sandbox);
    altitudeProfiles = sandbox.__alt || {};
  } catch (err) {
    console.warn('[Importer] Altitude map load notice:', err.message);
  }

  try {
    const wCode = fs
      .readFileSync(path.join(ROOT_DIR, 'js', 'weather-visualizer.js'), 'utf8')
      .replace(/^\s*export\s+/gm, '');
    const sandbox = makeSandbox();
    vm.runInNewContext(`${wCode}; this.__weather = typeof WEATHER_PROFILES !== 'undefined' ? WEATHER_PROFILES : {};`, sandbox);
    weatherProfiles = sandbox.__weather || {};
  } catch (err) {
    console.warn('[Importer] Weather map load notice:', err.message);
  }

  return { altitudeProfiles, weatherProfiles };
}

function parseJsonLd($) {
  const graphs = [];
  $('script[type="application/ld+json"]').each((_i, el) => {
    try {
      const parsed = JSON.parse($(el).html() || '{}');
      graphs.push(parsed);
    } catch (_err) {
      // ignore malformed json-ld
    }
  });
  return graphs;
}

function detectDestinationKey(slug, text, destinationsByKey) {
  const hay = `${slug} ${text}`.toLowerCase();
  const checks = [
    ['everest', ['everest', 'khumbu', 'gokyo', 'island-peak', 'mera-peak', 'lobuche', 'pikey', 'tengboche', 'ebc']],
    ['annapurna', ['annapurna', 'mardi', 'poon-hill', 'khopra', 'mohare', 'panchase', 'tilicho', 'abc']],
    ['manaslu', ['manaslu', 'tsum']],
    ['langtang', ['langtang', 'gosaikunda', 'helambu', 'tamang-heritage', 'chisapani', 'yala-peak']],
    ['mustang', ['mustang', 'nar-phu']],
    ['dolpo', ['dolpo']],
    ['kanchenjunga', ['kanchenjunga']],
    ['makalu', ['makalu']],
    ['rolwaling', ['rolwaling']],
    ['ganesh-himal', ['ganesh', 'ruby-valley']]
  ];
  for (const [key, tokens] of checks) {
    if (tokens.some((t) => hay.includes(t)) && destinationsByKey.has(key)) {
      return destinationsByKey.get(key).id;
    }
  }
  return null;
}

function inferDifficulty(text) {
  const t = (text || '').toLowerCase();
  if (t.includes('strenuous')) return 'STRENUOUS';
  if (t.includes('challenging') || t.includes('hard')) return 'CHALLENGING';
  if (t.includes('easy')) return 'EASY';
  return 'MODERATE';
}

function parseNumberFromText(str) {
  const m = String(str || '').replace(/,/g, '').match(/\d+/);
  return m ? parseInt(m[0], 10) : null;
}

async function importDestinations() {
  const dirs = fs.readdirSync(ROOT_DIR).filter((d) => d.endsWith('-region-treks'));
  const mapByRegion = new Map();

  for (const dir of dirs) {
    const htmlPath = path.join(ROOT_DIR, dir, 'index.html');
    if (!fs.existsSync(htmlPath)) continue;

    const $ = cheerio.load(fs.readFileSync(htmlPath, 'utf8'));
    const metaTitle = $('title').text().trim() || dir;
    const metaDescription = $('meta[name="description"]').attr('content') || null;
    const canonicalUrl = $('link[rel="canonical"]').attr('href') || `https://www.nepaluniquetreks.com/${dir}`;
    const h1 = $('h1').first().text().trim() || dir;
    const regionKey = dir.replace('-region-treks', '');

    let existing = await prisma.destination.findUnique({ where: { slug: dir } });
    let seoId = existing ? existing.seoId : null;
    if (!seoId) {
      const seo = await prisma.seoMeta.create({
        data: { entityType: 'Destination', metaTitle, metaDescription, canonicalUrl, schemaType: 'CollectionPage' }
      });
      seoId = seo.id;
    }

    const dest = await prisma.destination.upsert({
      where: { slug: dir },
      update: { seoId, status: 'PUBLISHED' },
      create: {
        slug: dir,
        name: h1.replace(/\s*\d{4}.*$/, '').trim() || dir,
        regionKey,
        tagline: metaDescription ? metaDescription.slice(0, 240) : null,
        summary: metaDescription,
        seoId,
        status: 'PUBLISHED',
        publishedAt: new Date()
      }
    });
    mapByRegion.set(dest.regionKey, dest);
  }
  console.log(`Imported/synced ${mapByRegion.size} destinations.`);
  return mapByRegion;
}

const mediaCache = new Map();

async function warmMediaCache() {
  const rows = await prisma.mediaAsset.findMany({
    select: { id: true, legacyLocalPath: true, secureUrl: true, cloudinaryPublicId: true }
  });
  for (const row of rows) {
    if (row.legacyLocalPath) {
      mediaCache.set(row.legacyLocalPath.replace(/^\/+/, ''), row);
      mediaCache.set(row.legacyLocalPath, row);
    }
    if (row.secureUrl) {
      mediaCache.set(row.secureUrl, row);
      mediaCache.set(row.secureUrl.replace(/^\/+/, ''), row);
    }
  }
}

async function resolveOrCreateMedia(localOrUrl, altText) {
  if (!localOrUrl) return null;
  const normalized = mapper.normalizeLocalPath(localOrUrl);
  if (!normalized) return null;

  const cached = mediaCache.get(normalized) || mediaCache.get(`/${normalized}`);
  if (cached) return cached;

  let media = await prisma.mediaAsset.findFirst({
    where: {
      OR: [
        { legacyLocalPath: normalized },
        { secureUrl: normalized },
        { legacyLocalPath: `/${normalized}` }
      ]
    }
  });
  if (!media) {
    const publicId = `legacy/${normalized.replace(/[^a-z0-9/_-]+/gi, '-')}`.slice(0, 250);
    media = await prisma.mediaAsset.upsert({
      where: { cloudinaryPublicId: publicId },
      update: {},
      create: {
        cloudinaryPublicId: publicId,
        resourceType: 'IMAGE',
        secureUrl: normalized.startsWith('http') ? normalized : `/${normalized}`,
        legacyLocalPath: normalized.startsWith('http') ? null : normalized,
        folder: normalized.includes('gallery') ? 'gallery' : 'packages',
        title: normalized.split('/').pop(),
        altText: altText || null
      }
    });
  }
  mediaCache.set(normalized, media);
  if (media.secureUrl) mediaCache.set(media.secureUrl, media);
  return media;
}

async function importPackages(destinationsByKey, altitudeProfiles, weatherProfiles) {
  let count = 0;
  const pendingRecommendations = [];
  const slugToId = new Map();
  const importedSlugs = new Set();

  // 1. Primary JSON-first import from content/trips/*.json
  const tripsJsonDir = path.join(ROOT_DIR, 'content', 'trips');
  if (fs.existsSync(tripsJsonDir)) {
    const jsonFiles = fs.readdirSync(tripsJsonDir).filter((f) => f.endsWith('.json')).sort();
    for (const file of jsonFiles) {
      let trip;
      try {
        trip = JSON.parse(fs.readFileSync(path.join(tripsJsonDir, file), 'utf8'));
      } catch (_err) {
        continue;
      }

      const slug = (trip.sourceSlug || file.replace(/\.json$/, '')).toLowerCase().trim();
      if (!slug || importedSlugs.has(slug)) continue;
      importedSlugs.add(slug);

      const folder = trip.templateType === 'tour' ? 'tour' : 'trek';
      const title = (trip.title || slug).trim();
      const durationDays = Math.max(1, parseInt(trip.durationDays, 10) || parseNumberFromText(trip.durationDisplay) || 7);
      const maxAltitudeM = trip.maxElevationM ? parseInt(trip.maxElevationM, 10) : parseNumberFromText(trip.facts && trip.facts['max elevation']);
      const maxAltitudeFt = maxAltitudeM ? Math.round(maxAltitudeM * 3.28084) : null;
      const difficulty = inferDifficulty((trip.facts && trip.facts.grade) || '');
      const type = slug.includes('peak') || slug.includes('climbing')
        ? 'PEAK_CLIMB'
        : (trip.templateType === 'tour' ? 'TOUR' : 'TREK');

      const destinationId = detectDestinationKey(slug, `${title} ${trip.regionLabel || ''} ${trip.sourceCategory || ''}`, destinationsByKey);
      const primaryPriceUsd = Number(trip.pricing && trip.pricing.primaryPriceUsd) || 995;
      const luxuryPriceUsd = trip.pricing && trip.pricing.luxuryPriceUsd ? Number(trip.pricing.luxuryPriceUsd) : null;
      const priceOnRequest = Boolean(trip.pricing && trip.pricing.priceOnRequest);
      const metaTitle = trip.seoTitle || `${title} — ${durationDays} Days — Nepal Unique Treks`;
      const metaDescription = trip.metaDescription || trip.heroLead || null;
      const canonicalUrl = `https://www.nepaluniquetreks.com/${folder}/${slug}/`;

      const tripFacts = Object.entries(trip.facts || {}).map(([category, value]) => ({
        category,
        value: String(value || ''),
        subtitle: ''
      }));

      const firstCost = Array.isArray(trip.packagesCost) && trip.packagesCost[0] ? trip.packagesCost[0] : null;
      const inclusionsJson = firstCost && Array.isArray(firstCost.includes) ? firstCost.includes : undefined;
      const exclusionsJson = firstCost && Array.isArray(firstCost.excludes) ? firstCost.excludes : undefined;

      const groupPricingJson = trip.pricing
        ? {
            packages: trip.pricing.packages || [],
            groupTiers: trip.pricing.groupTiers || []
          }
        : undefined;

      const departureDatesJson = Array.isArray(trip.liveAvailability) && trip.liveAvailability.length
        ? trip.liveAvailability
        : undefined;

      const bestSeasonStr = trip.facts && trip.facts['best season'] ? String(trip.facts['best season']) : null;
      const bestSeasonsJson = bestSeasonStr ? bestSeasonStr.split(/[&,]/).map((s) => s.trim()).filter(Boolean) : undefined;

      const routeMapMedia = trip.mapImage
        ? await resolveOrCreateMedia(trip.mapImage, `${title} Route Map`)
        : null;

      let existing = await prisma.package.findUnique({
        where: { slug },
        include: { _count: { select: { itineraryDays: true, galleries: true } } }
      });

      let seoId = existing ? existing.seoId : null;
      if (!seoId) {
        const seo = await prisma.seoMeta.create({
          data: { entityType: 'Package', metaTitle, metaDescription, canonicalUrl, schemaType: 'TouristTrip' }
        });
        seoId = seo.id;
      }

      const trekKey = await (async () => {
        const collision = await prisma.package.findUnique({ where: { trekKey: slug } });
        if (collision && collision.slug !== slug) return `${slug}-${folder}`;
        return slug;
      })();

      const pkg = await prisma.package.upsert({
        where: { slug },
        update: {
          title,
          type,
          durationDays,
          maxAltitudeM,
          maxAltitudeFt,
          difficulty,
          startingPriceUsd: primaryPriceUsd,
          luxuryPriceUsd,
          priceOnRequest,
          destinationId: existing && existing.destinationId ? undefined : destinationId,
          heroSummary: trip.heroLead || metaDescription,
          overviewHtml: trip.overviewHtml || undefined,
          highlightsJson: Array.isArray(trip.highlights) && trip.highlights.length ? trip.highlights : undefined,
          tripFactsJson: tripFacts.length ? tripFacts : undefined,
          inclusionsJson,
          exclusionsJson,
          groupPricingJson,
          departureDatesJson,
          bestSeasonsJson,
          altitudeProfileJson: trip.altitudeProfile || altitudeProfiles[slug] || undefined,
          weatherProfileJson: (trip.altitudeProfile && trip.altitudeProfile.weatherPoints)
            ? { weatherPoints: trip.altitudeProfile.weatherPoints }
            : (weatherProfiles[slug] || undefined),
          routeMapMediaId: routeMapMedia ? routeMapMedia.id : undefined,
          seoId,
          status: 'PUBLISHED'
        },
        create: {
          slug,
          trekKey,
          type,
          title,
          durationDays,
          maxAltitudeM,
          maxAltitudeFt,
          difficulty,
          startingPriceUsd: primaryPriceUsd,
          luxuryPriceUsd,
          priceOnRequest,
          destinationId,
          heroSummary: trip.heroLead || metaDescription,
          overviewHtml: trip.overviewHtml || null,
          highlightsJson: Array.isArray(trip.highlights) && trip.highlights.length ? trip.highlights : undefined,
          tripFactsJson: tripFacts.length ? tripFacts : undefined,
          inclusionsJson,
          exclusionsJson,
          groupPricingJson,
          departureDatesJson,
          bestSeasonsJson,
          altitudeProfileJson: trip.altitudeProfile || altitudeProfiles[slug] || undefined,
          weatherProfileJson: (trip.altitudeProfile && trip.altitudeProfile.weatherPoints)
            ? { weatherPoints: trip.altitudeProfile.weatherPoints }
            : (weatherProfiles[slug] || undefined),
          routeMapMediaId: routeMapMedia ? routeMapMedia.id : null,
          seoId,
          status: 'PUBLISHED',
          publishedAt: new Date()
        }
      });

      slugToId.set(pkg.slug, pkg.id);

      const galleryList = Array.isArray(trip.galleryImages) ? trip.galleryImages : [];
      if (galleryList.length > 0 && (!existing || existing._count.galleries === 0)) {
        const slots = ['HERO_MAIN', 'HERO_TILE_1', 'HERO_TILE_2', 'HERO_TILE_3', 'HERO_TILE_4'];
        const galleryRows = [];
        for (let i = 0; i < galleryList.length; i++) {
          const media = await resolveOrCreateMedia(galleryList[i], `${title} Photo ${i + 1}`);
          if (media) {
            galleryRows.push({
              packageId: pkg.id,
              mediaId: media.id,
              slot: slots[i] || 'GALLERY',
              sortOrder: i,
              caption: `${title} Photo ${i + 1}`
            });
          }
        }
        if (galleryRows.length > 0) {
          await prisma.packageGallery.createMany({ data: galleryRows });
        }
      }

      const itin = Array.isArray(trip.itinerary) ? trip.itinerary : [];
      if (itin.length > 0 && (!existing || existing._count.itineraryDays === 0)) {
        const dayRows = itin.map((d, idx) => ({
          packageId: pkg.id,
          dayNumber: parseInt(d.day, 10) || idx + 1,
          title: String(d.title || `Day ${idx + 1}`).slice(0, 255),
          altitudeM: d.altitudeM ? parseInt(d.altitudeM, 10) : null,
          durationHours: d.walkingTime ? String(d.walkingTime).slice(0, 80) : null,
          distanceKm: d.distanceKm ? String(d.distanceKm).slice(0, 80) : null,
          accommodation: d.accommodation ? String(d.accommodation).slice(0, 180) : null,
          meals: d.meals ? String(d.meals).slice(0, 180) : null,
          descriptionHtml: d.description ? `<p>${String(d.description)}</p>` : null
        }));
        await prisma.packageItineraryDay.createMany({ data: dayRows, skipDuplicates: true });
      }

      count++;
    }
  }

  // 2. Fallback HTML pass for any trek/tour HTML not already imported via content/trips/*.json
  const groups = [
    { dir: 'trek', defaultType: 'TREK' },
    { dir: 'tour', defaultType: 'TOUR' }
  ];

  for (const grp of groups) {
    const baseDir = path.join(ROOT_DIR, grp.dir);
    if (!fs.existsSync(baseDir)) continue;

    for (const slug of fs.readdirSync(baseDir)) {
      if (importedSlugs.has(slug)) continue;
      const htmlPath = path.join(baseDir, slug, 'index.html');
      if (!fs.existsSync(htmlPath)) continue;

      const rawHtml = fs.readFileSync(htmlPath, 'utf8');
      if (/<meta\s+http-equiv=["']refresh["']/i.test(rawHtml) || /<title>\s*Redirecting to/i.test(rawHtml)) {
        continue;
      }
      const $ = cheerio.load(rawHtml);
      const wrapper = $('[data-trek-details-wrapper]').first();
      const rawTrekKey = wrapper.attr('data-trek-key') || slug;
      const trekKey = await (async () => {
        const collision = await prisma.package.findUnique({ where: { trekKey: rawTrekKey } });
        if (collision && collision.slug !== slug) return slug;
        return rawTrekKey;
      })();

      const metaTitle = $('title').text().trim() || slug;
      const metaDescription = $('meta[name="description"]').attr('content') || null;
      const canonicalUrl = $('link[rel="canonical"]').attr('href') || `https://www.nepaluniquetreks.com/${grp.dir}/${slug}`;
      const h1Text = $('h1').first().text().trim() || metaTitle;
      const title = h1Text.replace(/\s*[—-]\s*\d+\s*Days?$/i, '').trim() || h1Text;
      const durMatch = (h1Text + ' ' + metaTitle).match(/(\d+)\s*Days?/i);
      const durationDays = durMatch ? parseInt(durMatch[1], 10) : 7;

      const altEl = $('[data-altitude-m]').first();
      const maxAltitudeM = altEl.attr('data-altitude-m') ? parseInt(altEl.attr('data-altitude-m'), 10) : null;
      const maxAltitudeFt = maxAltitudeM ? Math.round(maxAltitudeM * 3.28084) : null;

      const hero = mapper.extractHero($);
      const sidebar = mapper.extractSidebar($);
      const tripFacts = mapper.extractTripFacts($);
      const overview = mapper.extractOverview($);
      const itineraryDays = mapper.extractItinerary($);
      const incExc = mapper.extractIncludesExcludes($);
      const datesAndPrices = mapper.extractDatesAndPrices($, sidebar);
      const packingList = mapper.extractPackingList($);
      const readBeforeBook = mapper.extractReadBeforeBook($);
      const baseAlt = altitudeProfiles[rawTrekKey] || altitudeProfiles[slug] || null;
      const baseWeather = weatherProfiles[rawTrekKey] || weatherProfiles[slug] || null;
      const altitudeProfileJson = mapper.extractAltitudeDetails($, baseAlt);
      const weatherProfileJson = mapper.extractWeatherDetails($, baseWeather);
      const routeMap = mapper.extractRouteMap($);
      const ctaMeta = mapper.extractBookingAndCta($);
      const faqExtracted = mapper.extractFaqs($);
      const recSlugs = mapper.extractRecommendations($);

      const type = slug.includes('peak') || slug.includes('climbing')
        ? 'PEAK_CLIMB'
        : grp.defaultType;

      const destinationId = detectDestinationKey(slug, title, destinationsByKey);
      const difficulty = inferDifficulty($('.trip-fact-item').text());

      let existing = await prisma.package.findUnique({
        where: { slug },
        include: {
          _count: { select: { itineraryDays: true, faqs: true, galleries: true, recommendations: true } }
        }
      });
      let seoId = existing ? existing.seoId : null;
      if (!seoId) {
        const seo = await prisma.seoMeta.create({
          data: { entityType: 'Package', metaTitle, metaDescription, canonicalUrl, schemaType: 'TouristTrip' }
        });
        seoId = seo.id;
      }

      const routeMapMedia = routeMap && routeMap.imageUrl
        ? await resolveOrCreateMedia(routeMap.imageUrl, routeMap.altText || `${title} Route Map`)
        : null;

      const tagsPayload = {
        whyBookTitle: overview.whyBookTitle,
        whyBookCards: overview.whyBookCards,
        bookingBanner: ctaMeta.bookingBanner,
        bottomCta: ctaMeta.bottomCta,
        routeMap,
        faqCategories: faqExtracted.faqCategories
      };

      const isEmptyArr = (v) => !Array.isArray(v) || v.length === 0;
      const needsAltEnrich = !existing || !existing.altitudeProfileJson || typeof existing.altitudeProfileJson !== 'object' || !Array.isArray(existing.altitudeProfileJson.overnightTable);
      const needsWeatherEnrich = !existing || !existing.weatherProfileJson || typeof existing.weatherProfileJson !== 'object' || !Array.isArray(existing.weatherProfileJson.seasonCards);
      const needsPricingEnrich = !existing || !existing.groupPricingJson || Array.isArray(existing.groupPricingJson);
      const needsPackingEnrich = !existing || !existing.packingListJson || isEmptyArr(existing.packingListJson.categories);
      const needsDetailsEnrich = !existing || !existing.readBeforeBookJson || Array.isArray(existing.readBeforeBookJson);

      const pkg = await prisma.package.upsert({
        where: { slug },
        update: {
          title,
          durationDays,
          maxAltitudeM,
          maxAltitudeFt,
          difficulty,
          destinationId: existing && existing.destinationId ? undefined : destinationId,
          ...((!existing || !existing.heroSummary || existing.heroSummary === metaDescription) && hero.heroSummary ? { heroSummary: hero.heroSummary } : {}),
          ...((!existing || Number(existing.startingPriceUsd) === 995) && sidebar.startingPriceUsd ? { startingPriceUsd: sidebar.startingPriceUsd } : {}),
          ...(existing && isEmptyArr(existing.tripFactsJson) && tripFacts.length ? { tripFactsJson: tripFacts } : {}),
          ...(existing && isEmptyArr(existing.highlightsJson) && overview.highlights.length ? { highlightsJson: overview.highlights } : {}),
          ...(existing && !existing.overviewHtml && overview.overviewHtml ? { overviewHtml: overview.overviewHtml } : {}),
          ...(existing && isEmptyArr(existing.inclusionsJson) && incExc.includes.length ? { inclusionsJson: incExc.includes } : {}),
          ...(existing && isEmptyArr(existing.exclusionsJson) && incExc.excludes.length ? { exclusionsJson: incExc.excludes } : {}),
          ...(needsPricingEnrich ? { groupPricingJson: datesAndPrices.groupPricingJson } : {}),
          ...(existing && isEmptyArr(existing.departureDatesJson) && datesAndPrices.departureDatesJson.length ? { departureDatesJson: datesAndPrices.departureDatesJson } : {}),
          ...(needsPackingEnrich && packingList.categories.length ? { packingListJson: packingList } : {}),
          ...(needsDetailsEnrich && readBeforeBook.items.length ? { readBeforeBookJson: readBeforeBook } : {}),
          ...(needsAltEnrich ? { altitudeProfileJson } : {}),
          ...(needsWeatherEnrich ? { weatherProfileJson } : {}),
          ...(existing && !existing.tagsJson ? { tagsJson: tagsPayload } : {}),
          ...(existing && !existing.routeMapMediaId && routeMapMedia ? { routeMapMediaId: routeMapMedia.id } : {}),
          seoId,
          status: 'PUBLISHED'
        },
        create: {
          slug,
          trekKey,
          type,
          title,
          durationDays,
          maxAltitudeM,
          maxAltitudeFt,
          difficulty,
          startingPriceUsd: sidebar.startingPriceUsd,
          destinationId,
          heroSummary: hero.heroSummary || metaDescription,
          overviewHtml: overview.overviewHtml,
          tripFactsJson: tripFacts.length ? tripFacts : undefined,
          highlightsJson: overview.highlights.length ? overview.highlights : undefined,
          inclusionsJson: incExc.includes.length ? incExc.includes : undefined,
          exclusionsJson: incExc.excludes.length ? incExc.excludes : undefined,
          groupPricingJson: datesAndPrices.groupPricingJson,
          departureDatesJson: datesAndPrices.departureDatesJson.length ? datesAndPrices.departureDatesJson : undefined,
          packingListJson: packingList.categories.length ? packingList : undefined,
          readBeforeBookJson: readBeforeBook.items.length ? readBeforeBook : undefined,
          altitudeProfileJson,
          weatherProfileJson,
          tagsJson: tagsPayload,
          routeMapMediaId: routeMapMedia ? routeMapMedia.id : null,
          seoId,
          status: 'PUBLISHED',
          publishedAt: new Date()
        }
      });

      slugToId.set(pkg.slug, pkg.id);
      if (recSlugs.length > 0 && (!existing || existing._count.recommendations === 0)) {
        pendingRecommendations.push({ packageId: pkg.id, recSlugs });
      }

      if (hero.heroGallery.length > 0 && (!existing || existing._count.galleries === 0)) {
        const galleryRows = [];
        for (const item of hero.heroGallery) {
          const media = await resolveOrCreateMedia(item.src, item.altText || title);
          if (media) {
            galleryRows.push({
              packageId: pkg.id,
              mediaId: media.id,
              slot: item.slot,
              sortOrder: item.sortOrder,
              caption: item.caption || item.altText || null
            });
          }
        }
        if (galleryRows.length > 0) {
          await prisma.packageGallery.createMany({ data: galleryRows });
        }
      }

      // Enrich itinerary days if none exist OR existing rows lack meta-box fields while HTML has them
      if (itineraryDays.length > 0) {
        const existingDays = existing
          ? await prisma.packageItineraryDay.findMany({ where: { packageId: pkg.id } })
          : [];
        const missingMeta = existingDays.length > 0 && existingDays.every((d) => !d.routeSummary && !d.activityType && !d.accommodation && !d.meals);
        if (existingDays.length === 0 || (missingMeta && itineraryDays.some((d) => d.routeSummary || d.activityType || d.accommodation || d.meals))) {
          if (existingDays.length > 0) {
            await prisma.packageItineraryDay.deleteMany({ where: { packageId: pkg.id } });
          }
          await prisma.packageItineraryDay.createMany({
            data: itineraryDays.map((d) => ({ ...d, packageId: pkg.id })),
            skipDuplicates: true
          });
        }
      }

      if (faqExtracted.faqs.length > 0 && (!existing || existing._count.faqs === 0)) {
        await prisma.packageFaq.createMany({
          data: faqExtracted.faqs.map((f) => ({ ...f, packageId: pkg.id }))
        });
      }

      count++;
    }
  }

  for (const item of pendingRecommendations) {
    const recRows = [];
    item.recSlugs.forEach((rSlug, idx) => {
      const targetId = slugToId.get(rSlug);
      if (targetId && targetId !== item.packageId) {
        recRows.push({
          packageId: item.packageId,
          recommendedPackageId: targetId,
          sortOrder: idx
        });
      }
    });
    if (recRows.length > 0) {
      await prisma.packageRecommendation.createMany({
        data: recRows,
        skipDuplicates: true
      });
    }
  }

  console.log(`Imported/synced ${count} trek & tour packages.`);
}

async function importBlogs(options = {}) {
  const forceStandaloneSync = Boolean(options.forceStandaloneSync);
  const defaultAuthor = await prisma.authorProfile.upsert({
    where: { slug: 'dil-gurung' },
    update: {},
    create: {
      slug: 'dil-gurung',
      name: 'Dil Gurung',
      roleTitle: 'Founder & Managing Director',
      experience: '22+ Years Guiding',
      summits: 'Himalayan Trail Specialist'
    }
  });

  const seenSlugs = new Set();

  // 1. Primary JSON + body.html import from content/blogs/*.json
  const blogsContentDir = path.join(ROOT_DIR, 'content', 'blogs');
  if (fs.existsSync(blogsContentDir)) {
    const blogJsonFiles = fs.readdirSync(blogsContentDir).filter((f) => f.endsWith('.json')).sort();
    for (const file of blogJsonFiles) {
      let art;
      try {
        art = JSON.parse(fs.readFileSync(path.join(blogsContentDir, file), 'utf8'));
      } catch (_err) {
        continue;
      }

      const slug = String(art.slug || file.replace(/\.json$/, '')).replace(/^\/+|\/+$/g, '');
      if (!slug || seenSlugs.has(slug)) continue;
      seenSlugs.add(slug);

      const bodyHtmlPath = path.join(blogsContentDir, `${slug}.body.html`);
      const bodyHtml = fs.existsSync(bodyHtmlPath) ? fs.readFileSync(bodyHtmlPath, 'utf8') : '';

      const { catName, catSlug, subCategory } = splitBlogCategory(art.category);
      const category = await prisma.blogCategory.upsert({
        where: { slug: catSlug },
        update: {},
        create: { slug: catSlug, name: catName }
      });

      const existing = await prisma.blogPost.findUnique({ where: { slug } });
      let seoId = existing ? existing.seoId : null;
      if (!seoId) {
        const seo = await prisma.seoMeta.create({
          data: {
            entityType: 'BlogPost',
            metaTitle: art.seoTitle || art.title,
            metaDescription: art.metaDescription || art.excerpt || null,
            canonicalUrl: `https://www.nepaluniquetreks.com/blog/${slug}/`,
            schemaType: 'Article'
          }
        });
        seoId = seo.id;
      }

      const heroPath = (art.hero && art.hero.image) || art.featuredImage || null;
      const heroAlt = (art.hero && art.hero.imageAlt) || art.featuredImageAlt || art.title;
      const heroMedia = heroPath ? await resolveOrCreateMedia(heroPath, heroAlt) : null;
      const sectionsJson = bodyHtml ? [{ id: 'article-body', h2: art.title, content: bodyHtml }] : undefined;
      const wordCount = art.wordCount || computeBlogWordCount((art.hero && art.hero.lead) || art.excerpt, null, sectionsJson, []);
      const readingMinutes = Math.max(1, Math.ceil(wordCount / 220));
      const parsedPubDate = art.datePublished ? new Date(art.datePublished) : null;
      const publishedAt = parsedPubDate && !Number.isNaN(parsedPubDate.getTime()) ? parsedPubDate : new Date();

      await prisma.blogPost.upsert({
        where: { slug },
        update: {
          title: art.title,
          h1: art.title,
          subCategory,
          excerpt: art.excerpt || art.metaDescription || null,
          lead: (art.hero && art.hero.lead) || art.excerpt || null,
          sectionsJson,
          wordCount,
          readingMinutes,
          categoryId: category.id,
          authorId: defaultAuthor.id,
          heroMediaId: heroMedia ? heroMedia.id : undefined,
          heroCaption: (art.hero && art.hero.imageCaption) || null,
          seoId,
          status: 'PUBLISHED'
        },
        create: {
          slug,
          title: art.title,
          h1: art.title,
          subCategory,
          excerpt: art.excerpt || art.metaDescription || null,
          lead: (art.hero && art.hero.lead) || art.excerpt || null,
          sectionsJson,
          wordCount,
          readingMinutes,
          categoryId: category.id,
          authorId: defaultAuthor.id,
          heroMediaId: heroMedia ? heroMedia.id : null,
          heroCaption: (art.hero && art.hero.imageCaption) || null,
          seoId,
          status: 'PUBLISHED',
          publishedAt
        }
      });
    }
  }

  // 2. Optional legacy data/blog/articles.js support if present
  let legacyArticles = [];
  try {
    const loaded = require('../../data/blog/articles');
    if (Array.isArray(loaded && loaded.articles)) legacyArticles = loaded.articles;
  } catch (_err) {
    legacyArticles = [];
  }

  for (const art of legacyArticles) {
    const slug = art.slug.replace(/^\//, '').replace(/\/+$/, '');
    if (seenSlugs.has(slug)) continue;
    seenSlugs.add(slug);

    const { catName, catSlug, subCategory } = splitBlogCategory(art.category);
    const category = await prisma.blogCategory.upsert({
      where: { slug: catSlug },
      update: {},
      create: { slug: catSlug, name: catName }
    });

    const existing = await prisma.blogPost.findUnique({ where: { slug } });
    let seoId = existing ? existing.seoId : null;
    if (!seoId) {
      const seo = await prisma.seoMeta.create({
        data: {
          entityType: 'BlogPost',
          metaTitle: art.title,
          metaDescription: art.desc || null,
          canonicalUrl: `https://www.nepaluniquetreks.com/blog/${slug}/`,
          schemaType: 'Article'
        }
      });
      seoId = seo.id;
    }

    const faqs = Array.isArray(art.faqs) ? art.faqs : (Array.isArray(art.faq) ? art.faq : []);
    const quickAnswerJson = (art.quickAnswerTitle || art.quickAnswerContent || art.quickAnswerCtaText)
      ? {
          title: art.quickAnswerTitle || 'Quick Summary & Essential Takeaways',
          content: art.quickAnswerContent || '',
          ctaText: art.quickAnswerCtaText || ''
        }
      : undefined;
    const sectionsJson = Array.isArray(art.sections) ? art.sections : undefined;
    const tocJson = Array.isArray(sectionsJson)
      ? sectionsJson.filter((s) => s && s.h2).map((s, i) => ({ id: s.id, title: s.h2, order: i + 1 }))
      : undefined;
    const heroMedia = art.heroImg ? await resolveOrCreateMedia(art.heroImg, art.heroAlt || art.h1 || art.title) : null;
    const wordCount = computeBlogWordCount(art.lead, quickAnswerJson, sectionsJson, faqs);
    const readingMinutes = parseNumberFromText(art.readingTime) || Math.max(1, Math.ceil(wordCount / 220));
    const parsedPubDate = art.publishedDateAttr ? new Date(art.publishedDateAttr) : null;
    const publishedAt = parsedPubDate && !Number.isNaN(parsedPubDate.getTime()) ? parsedPubDate : new Date();

    await prisma.blogPost.upsert({
      where: { slug },
      update: {
        title: art.title,
        h1: art.h1 || art.title,
        breadcrumbTitle: art.breadcrumbTitle || null,
        subCategory,
        excerpt: art.desc || null,
        lead: art.lead || null,
        quickAnswerJson,
        tocJson,
        sectionsJson,
        faqJson: faqs.length ? faqs : undefined,
        wordCount,
        readingMinutes,
        categoryId: category.id,
        authorId: defaultAuthor.id,
        heroMediaId: heroMedia ? heroMedia.id : undefined,
        heroCaption: art.heroCaption || null,
        seoId,
        status: 'PUBLISHED'
      },
      create: {
        slug,
        title: art.title,
        h1: art.h1 || art.title,
        breadcrumbTitle: art.breadcrumbTitle || null,
        subCategory,
        excerpt: art.desc || null,
        lead: art.lead || null,
        quickAnswerJson,
        tocJson,
        sectionsJson,
        faqJson: faqs.length ? faqs : undefined,
        wordCount,
        readingMinutes,
        categoryId: category.id,
        authorId: defaultAuthor.id,
        heroMediaId: heroMedia ? heroMedia.id : null,
        heroCaption: art.heroCaption || null,
        seoId,
        status: 'PUBLISHED',
        publishedAt
      }
    });
  }

  // Also index & hydrate any standalone /blog/<slug>/index.html directories not in articles.js
  const blogDir = path.join(ROOT_DIR, 'blog');
  if (fs.existsSync(blogDir)) {
    for (const slug of fs.readdirSync(blogDir)) {
      if (seenSlugs.has(slug)) continue;
      const htmlPath = path.join(blogDir, slug, 'index.html');
      if (!fs.existsSync(htmlPath)) continue;
      const rawHtml = fs.readFileSync(htmlPath, 'utf8');
      if (/<meta\s+http-equiv=["']refresh["']/i.test(rawHtml) || /<title>\s*Redirecting to/i.test(rawHtml)) {
        // Ensure stale redirect stubs are never kept as PUBLISHED BlogPost records
        const staleRedirect = await prisma.blogPost.findUnique({ where: { slug } });
        if (staleRedirect) {
          await prisma.blogPost.delete({ where: { id: staleRedirect.id } });
          if (staleRedirect.seoId) {
            const shared = await prisma.blogPost.count({ where: { seoId: staleRedirect.seoId } });
            if (shared === 0) {
              await prisma.seoMeta.delete({ where: { id: staleRedirect.seoId } }).catch(() => {});
            }
          }
        }
        continue;
      }

      const parsed = extractBlogArticleFromHtml(rawHtml, slug);
      const category = await prisma.blogCategory.upsert({
        where: { slug: parsed.catSlug },
        update: {},
        create: { slug: parsed.catSlug, name: parsed.catName }
      });

      const heroMedia = parsed.heroImgRaw ? await resolveOrCreateMedia(parsed.heroImgRaw, parsed.heroAlt) : null;
      const existing = await prisma.blogPost.findUnique({ where: { slug } });
      let seoId = existing ? existing.seoId : null;
      if (!seoId) {
        const seo = await prisma.seoMeta.create({
          data: {
            entityType: 'BlogPost',
            metaTitle: parsed.title,
            metaDescription: parsed.desc,
            canonicalUrl: parsed.canonical,
            schemaType: 'Article'
          }
        });
        seoId = seo.id;
      }

      const needsHydration = !existing
        || forceStandaloneSync
        || !Array.isArray(existing.sectionsJson)
        || existing.sectionsJson.length === 0
        || !existing.wordCount;

      const contentFields = {
        breadcrumbTitle: parsed.breadcrumbTitle,
        subCategory: parsed.subCategory,
        excerpt: existing && existing.excerpt ? existing.excerpt : parsed.desc,
        lead: parsed.lead || null,
        quickAnswerJson: parsed.quickAnswerJson || undefined,
        tocJson: parsed.tocJson.length ? parsed.tocJson : undefined,
        sectionsJson: parsed.sectionsJson.length ? parsed.sectionsJson : undefined,
        faqJson: parsed.faqJson.length ? parsed.faqJson : undefined,
        readingMinutes: parsed.readingMinutes,
        wordCount: parsed.wordCount,
        categoryId: category.id,
        heroMediaId: heroMedia ? heroMedia.id : undefined,
        heroCaption: parsed.heroCaption,
        seoId
      };

      await prisma.blogPost.upsert({
        where: { slug },
        update: needsHydration ? contentFields : { seoId },
        create: {
          slug,
          title: parsed.title,
          h1: parsed.h1,
          authorId: defaultAuthor.id,
          status: 'PUBLISHED',
          publishedAt: parsed.publishedAt,
          ...contentFields
        }
      });
      seenSlugs.add(slug);
    }
  }

  console.log(`Imported/synced ${seenSlugs.size} blog posts.`);
}

async function importPagesTeamAndRedirects() {
  // Team members from content/team-live.json + team/*.html
  let teamCount = 0;
  const teamJsonPath = path.join(ROOT_DIR, 'content', 'team-live.json');
  const seenTeamSlugs = new Set();
  if (fs.existsSync(teamJsonPath)) {
    try {
      const teamData = JSON.parse(fs.readFileSync(teamJsonPath, 'utf8'));
      for (const [key, entry] of Object.entries(teamData)) {
        if (key === 'our-team' || !entry || !entry.h1) continue;
        const slug = key.replace(/-\d+$/, '').toLowerCase();
        seenTeamSlugs.add(slug);
        const name = String(entry.h1).split(/[–—|]/)[0].trim();
        const role = Array.isArray(entry.texts) && entry.texts[0] ? String(entry.texts[0]).slice(0, 140) : 'Team Member';
        const bioHtml = Array.isArray(entry.paragraphs) && entry.paragraphs.length
          ? entry.paragraphs.map((p) => `<p>${String(p)}</p>`).join('\n')
          : null;
        await prisma.teamMember.upsert({
          where: { slug },
          update: {},
          create: {
            slug,
            name,
            role,
            countryBadge: 'NEPAL',
            bioHtml,
            sortOrder: teamCount,
            isActive: true
          }
        });
        teamCount++;
      }
    } catch (_err) {
      // fall through to team/*.html
    }
  }

  const teamDir = path.join(ROOT_DIR, 'team');
  if (fs.existsSync(teamDir)) {
    for (const file of fs.readdirSync(teamDir)) {
      if (!file.endsWith('.html')) continue;
      const slug = file.replace(/\.html$/, '');
      if (seenTeamSlugs.has(slug)) continue;
      const $ = cheerio.load(fs.readFileSync(path.join(teamDir, file), 'utf8'));
      const name = $('h1').first().text().trim() || slug.replace(/-/g, ' ');
      const role = $('h2, .team-role, p').first().text().trim().slice(0, 140) || 'Team Member';

      await prisma.teamMember.upsert({
        where: { slug },
        update: {},
        create: {
          slug,
          name,
          role,
          countryBadge: 'NEPAL',
          sortOrder: teamCount,
          isActive: true
        }
      });
      teamCount++;
    }
  }

  // Core editable pages (all 20 main pages from sectionCmsEngine manifest)
  const { MAIN_PAGES_MANIFEST } = require('../src/services/sectionCmsEngine');
  const corePages = MAIN_PAGES_MANIFEST;

  let pageCount = 0;
  for (const p of corePages) {
    const full = path.join(ROOT_DIR, p.file);
    if (!fs.existsSync(full)) continue;
    const $ = cheerio.load(fs.readFileSync(full, 'utf8'));
    const metaTitle = $('title').text().trim() || p.slug;
    const metaDescription = $('meta[name="description"]').attr('content') || null;
    const canonicalUrl = $('link[rel="canonical"]').attr('href') || null;
    const h1 = $('h1').first().text().trim() || metaTitle;

    const existing = await prisma.page.findUnique({ where: { slug: p.slug } });
    let seoId = existing ? existing.seoId : null;
    if (!seoId) {
      const seo = await prisma.seoMeta.create({
        data: { entityType: 'Page', metaTitle, metaDescription, canonicalUrl, schemaType: 'WebPage' }
      });
      seoId = seo.id;
    }

    await prisma.page.upsert({
      where: { slug: p.slug },
      update: {},
      create: {
        slug: p.slug,
        title: h1,
        templateKey: p.templateKey,
        sectionsJson: { heroTitle: h1, metaDescription },
        seoId,
        status: 'PUBLISHED',
        publishedAt: new Date()
      }
    });
    pageCount++;
  }

  // _redirects
  const redirectsPath = path.join(ROOT_DIR, '_redirects');
  let redirectCount = 0;
  if (fs.existsSync(redirectsPath)) {
    const existingRedirects = await prisma.redirectRule.findMany({ select: { fromPath: true } });
    const existingFromSet = new Set(existingRedirects.map((r) => r.fromPath));
    const lines = fs.readFileSync(redirectsPath, 'utf8').split(/\r?\n/);
    const pendingRedirects = [];
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const parts = trimmed.split(/\s+/);
      if (parts.length >= 2) {
        const fromPath = parts[0];
        const toPath = parts[1];
        const statusCode = parts[2] && parts[2].includes('302') ? 302 : 301;
        redirectCount++;
        if (!existingFromSet.has(fromPath)) {
          existingFromSet.add(fromPath);
          pendingRedirects.push({ fromPath, toPath, statusCode, isActive: true });
        }
      }
    }
    const CHUNK = 200;
    for (let i = 0; i < pendingRedirects.length; i += CHUNK) {
      await prisma.redirectRule.createMany({ data: pendingRedirects.slice(i, i + CHUNK), skipDuplicates: true });
    }
  }

  console.log(`Imported/synced ${teamCount} team profiles, ${pageCount} core pages, and ${redirectCount} redirects.`);
}

async function main() {
  console.log('Starting existing website content ingestion...');
  await warmMediaCache();
  const { altitudeProfiles, weatherProfiles } = loadVisualizerMaps();
  const destinationsByKey = await importDestinations();
  await importPackages(destinationsByKey, altitudeProfiles, weatherProfiles);
  await importBlogs();
  await importPagesTeamAndRedirects();
  console.log('Website content ingestion complete.');
}

if (require.main === module) {
  main()
    .catch((err) => {
      console.error('Content import failed:', err);
      process.exitCode = 1;
    })
    .finally(async () => {
      await prisma.$disconnect();
    });
}

module.exports = {
  importBlogs,
  extractBlogArticleFromHtml,
  warmMediaCache
};
