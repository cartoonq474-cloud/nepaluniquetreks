'use strict';

const fs = require('fs');
const path = require('path');
const cheerio = require('../node_modules/cheerio');
const { prisma, pgPool } = require('../src/db/prisma');
const mapper = require('../src/services/packageDomMapper');

const ROOT_DIR = path.resolve(__dirname, '..', '..');

async function main() {
  const htmlEntries = [];
  for (const dir of ['trek', 'tour']) {
    const base = path.join(ROOT_DIR, dir);
    if (!fs.existsSync(base)) continue;
    for (const slug of fs.readdirSync(base)) {
      const filePath = path.join(base, slug, 'index.html');
      if (fs.existsSync(filePath)) {
        htmlEntries.push({ dir, slug, filePath });
      }
    }
  }

  const allDbPkgs = await prisma.package.findMany({
    include: {
      recommendations: { orderBy: { sortOrder: 'asc' } },
      faqs: { select: { id: true, question: true } },
      itineraryDays: { orderBy: { dayNumber: 'asc' }, select: { id: true, dayNumber: true, accommodation: true, meals: true } }
    }
  });

  const bySlug = new Map(allDbPkgs.map((p) => [p.slug, p]));
  let synced = 0;
  let skipped = 0;

  for (const entry of htmlEntries) {
    const dbPkg = bySlug.get(entry.slug);
    if (!dbPkg) {
      skipped++;
      continue;
    }

    const html = fs.readFileSync(entry.filePath, 'utf8');
    const $ = cheerio.load(html);

    const sectionHeadings = mapper.extractSectionHeadings($);
    const hero = mapper.extractHero($);
    const sidebar = mapper.extractSidebar($);
    const overview = mapper.extractOverview($);
    const itineraryIntro = mapper.extractItineraryIntro($);
    const itinDays = mapper.extractItinerary($);
    const incExc = mapper.extractIncludesExcludes($);
    const dates = mapper.extractDatesAndPrices($, sidebar);
    const packing = mapper.extractPackingList($);
    const rbb = mapper.extractReadBeforeBook($);
    const cta = mapper.extractBookingAndCta($);
    const pageReviews = mapper.extractPageReviews($);
    const faqExtracted = mapper.extractFaqs($);
    const recSlugs = mapper.extractRecommendations($);

    const existingTags = dbPkg.tagsJson && typeof dbPkg.tagsJson === 'object' && !Array.isArray(dbPkg.tagsJson)
      ? dbPkg.tagsJson
      : {};

    const nextTags = {
      ...existingTags,
      sectionHeadings,
      ...(hero.heroMoreText ? { heroMoreText: hero.heroMoreText } : {}),
      ...(hero.heroTileCaptions && hero.heroTileCaptions.length > 0 ? { heroTileCaptions: hero.heroTileCaptions } : {}),
      ...(sidebar.sidebarBadge ? { sidebarBadge: sidebar.sidebarBadge } : {}),
      ...(sidebar.groupDiscountLabel ? { groupDiscountLabel: sidebar.groupDiscountLabel } : {}),
      ...(overview.highlightsTitle ? { highlightsTitle: overview.highlightsTitle } : {}),
      ...(overview.highlightsSubtitle ? { highlightsSubtitle: overview.highlightsSubtitle } : {}),
      ...(overview.whyBookTitle ? { whyBookTitle: overview.whyBookTitle } : {}),
      ...(overview.whyBookIntro ? { whyBookIntro: overview.whyBookIntro } : {}),
      ...(overview.whyBookCards.length > 0 ? { whyBookCards: overview.whyBookCards } : {}),
      ...(itineraryIntro ? { itineraryIntro } : {}),
      ...(incExc.includesIntro ? { includesIntro: incExc.includesIntro } : {}),
      ...(incExc.includesSub ? { includesSub: incExc.includesSub } : {}),
      ...(incExc.excludesSub ? { excludesSub: incExc.excludesSub } : {}),
      ...(incExc.protectionTitle ? { protectionTitle: incExc.protectionTitle } : {}),
      ...(incExc.protectionBody ? { protectionBody: incExc.protectionBody } : {}),
      ...(cta.bookingBanner ? { bookingBanner: cta.bookingBanner } : {}),
      ...(cta.bookingTrustItems && cta.bookingTrustItems.length > 0 ? { bookingTrustItems: cta.bookingTrustItems } : {}),
      ...(cta.bottomCta ? { bottomCta: cta.bottomCta } : {}),
      ...(pageReviews.length > 0 ? { pageReviews } : {}),
      ...(faqExtracted.faqCategories && faqExtracted.faqCategories.length > 0 ? { faqCategories: faqExtracted.faqCategories } : {}),
      ...(faqExtracted.faqGroups && faqExtracted.faqGroups.length > 0 ? { faqGroups: faqExtracted.faqGroups } : {})
    };

    const existingPricing = dbPkg.groupPricingJson && typeof dbPkg.groupPricingJson === 'object' && !Array.isArray(dbPkg.groupPricingJson)
      ? dbPkg.groupPricingJson
      : {};

    const nextPricing = {
      ...existingPricing,
      ...(dates.groupPricingJson.intro ? { intro: dates.groupPricingJson.intro } : {}),
      ...(dates.groupPricingJson.tiers && dates.groupPricingJson.tiers.length > 0 ? { tiers: dates.groupPricingJson.tiers } : {}),
      ...(sidebar.sidebarTiers && sidebar.sidebarTiers.length > 0 ? { sidebarTiers: sidebar.sidebarTiers } : {}),
      ...(sidebar.sidebarBullets && sidebar.sidebarBullets.length > 0 ? { sidebarBullets: sidebar.sidebarBullets } : {})
    };

    const updateData = {
      priceOnRequest: Boolean(sidebar.priceOnRequest),
      groupPricingJson: nextPricing,
      tagsJson: nextTags
    };

    if (hero.heroSummary) updateData.heroSummary = hero.heroSummary;
    if (overview.overviewHtml && overview.overviewHtml.length >= String(dbPkg.overviewHtml || '').length) {
      updateData.overviewHtml = overview.overviewHtml;
    }
    if (overview.highlights && overview.highlights.length > 0) {
      updateData.highlightsJson = overview.highlights;
    }
    if (incExc.includes && incExc.includes.length > 0) {
      updateData.inclusionsJson = incExc.includes;
    }
    if (incExc.excludes && incExc.excludes.length > 0) {
      updateData.exclusionsJson = incExc.excludes;
    }
    if (dates.departureDatesJson && dates.departureDatesJson.length > 0) {
      updateData.departureDatesJson = dates.departureDatesJson;
    }
    if (packing && Array.isArray(packing.categories) && packing.categories.length > 0) {
      updateData.packingListJson = packing;
    }
    if (rbb && Array.isArray(rbb.items) && rbb.items.length > 0) {
      updateData.readBeforeBookJson = rbb;
    }

    await prisma.package.update({
      where: { id: dbPkg.id },
      data: updateData
    });

    // Backfill missing accommodation/meals on itinerary days if present in HTML
    for (const dayRow of dbPkg.itineraryDays) {
      const parsedDay = itinDays.find((d) => d.dayNumber === dayRow.dayNumber);
      if (!parsedDay) continue;
      const dayPatch = {};
      if (!dayRow.accommodation && parsedDay.accommodation) dayPatch.accommodation = parsedDay.accommodation;
      if (!dayRow.meals && parsedDay.meals) dayPatch.meals = parsedDay.meals;
      if (Object.keys(dayPatch).length > 0) {
        await prisma.packageItineraryDay.update({ where: { id: dayRow.id }, data: dayPatch });
      }
    }

    // Repair FAQs if none exist or if any row has broken toggle glyph
    const hasBrokenFaq = (dbPkg.faqs || []).some((f) => !f.question || f.question.trim() === '∨' || f.question.trim().length < 4);
    if (faqExtracted.faqs.length > 0 && ((dbPkg.faqs || []).length === 0 || hasBrokenFaq)) {
      await prisma.packageFaq.deleteMany({ where: { packageId: dbPkg.id } });
      await prisma.packageFaq.createMany({
        data: faqExtracted.faqs.map((f) => ({ ...f, packageId: dbPkg.id }))
      });
    }

    // Backfill recommendations when none stored in DB yet
    if (dbPkg.recommendations.length === 0 && recSlugs.length > 0) {
      const recRows = [];
      for (let i = 0; i < recSlugs.length; i++) {
        const target = bySlug.get(recSlugs[i]);
        if (target && target.id !== dbPkg.id) {
          recRows.push({
            packageId: dbPkg.id,
            recommendedPackageId: target.id,
            sortOrder: i
          });
        }
      }
      if (recRows.length > 0) {
        await prisma.packageRecommendation.createMany({ data: recRows, skipDuplicates: true });
      }
    }

    synced++;
    if (synced % 25 === 0) {
      console.log(`Synced ${synced} / ${htmlEntries.length} packages...`);
    }
  }

  console.log(`DONE: Backfilled ${synced} packages from HTML (${skipped} skipped).`);
}

main()
  .catch((err) => {
    console.error('SYNC_PACKAGES_FAILED:', err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect().catch(() => {});
    await pgPool.end().catch(() => {});
  });
