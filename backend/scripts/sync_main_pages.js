'use strict';

require('dotenv').config({ override: false });
const fs = require('fs');
const path = require('path');
const cheerio = require('cheerio');
const { PrismaClient } = require('@prisma/client');
const { ROOT_DIR, MAIN_PAGES_MANIFEST, resolveLiveUrl } = require('../src/services/sectionCmsEngine');

const prisma = new PrismaClient();

async function main() {
  let count = 0;
  for (const p of MAIN_PAGES_MANIFEST) {
    const full = path.join(ROOT_DIR, p.file);
    if (!fs.existsSync(full)) continue;
    const $ = cheerio.load(fs.readFileSync(full, 'utf8'));
    const metaTitle = $('title').text().trim() || p.title;
    const metaDescription = $('meta[name="description"]').attr('content') || null;
    const canonicalUrl = $('link[rel="canonical"]').attr('href') || `https://www.nepaluniquetreks.com${resolveLiveUrl('Page', p.slug)}`;
    const h1 = $('h1').first().text().replace(/\s+/g, ' ').trim() || p.title;

    const existing = await prisma.page.findUnique({ where: { slug: p.slug } });
    let seoId = existing ? existing.seoId : null;
    if (!seoId) {
      const seo = await prisma.seoMeta.create({
        data: {
          entityType: 'Page',
          metaTitle: metaTitle.slice(0, 255),
          metaDescription,
          canonicalUrl,
          schemaType: 'WebPage'
        }
      });
      seoId = seo.id;
    }

    await prisma.page.upsert({
      where: { slug: p.slug },
      update: {},
      create: {
        slug: p.slug,
        title: h1.slice(0, 255),
        templateKey: p.templateKey,
        sectionsJson: { _cmsVersion: 2, heroTitle: h1, metaDescription, sectionOverrides: {} },
        seoId,
        status: 'PUBLISHED',
        publishedAt: new Date()
      }
    });
    count++;
  }
  console.log(`Synced ${count} main pages.`);
}

main()
  .catch((err) => {
    console.error('sync_main_pages failed:', err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
