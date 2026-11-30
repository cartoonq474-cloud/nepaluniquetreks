/**
 * Shared full-bleed photo card renderer for homepage package sections.
 * Used by client-side modules and Node sync scripts.
 */

const STAR_SVG = '<svg width="14" height="14" viewBox="0 0 24 24" fill="#F59E0B" aria-hidden="true"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>';
const FIVE_STARS_HTML = STAR_SVG.repeat(5);
const CLOCK_SVG = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>';

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

export function formatDurationLabel(duration) {
  if (typeof duration === 'number' && Number.isFinite(duration)) {
    const n = Math.max(1, Math.round(duration));
    return `${n} ${n === 1 ? 'Day' : 'Days'}`;
  }
  const str = String(duration ?? '').trim();
  const match = str.match(/^(\d+)\s*days?$/i);
  if (match) {
    const n = Number(match[1]);
    return `${n} ${n === 1 ? 'Day' : 'Days'}`;
  }
  return str;
}

export function formatUsdPrice(price) {
  if (price === null || price === undefined || price === '') {
    return { label: 'Custom quote', value: 'Price on Request', isQuote: true };
  }
  if (typeof price === 'number' && Number.isFinite(price)) {
    return { label: 'Starting from', value: `USD ${price.toLocaleString('en-US')}`, isQuote: false };
  }
  const raw = String(price).trim();
  if (!raw || /quote|request/i.test(raw)) {
    return { label: 'Custom quote', value: 'Price on Request', isQuote: true };
  }
  const numeric = Number(raw.replace(/[^0-9.]/g, ''));
  if (Number.isFinite(numeric) && numeric > 0) {
    return { label: 'Starting from', value: `USD ${numeric.toLocaleString('en-US')}`, isQuote: false };
  }
  return { label: 'Starting from', value: raw, isQuote: false };
}

export function renderPhotoPackageCard({
  cardClasses = 'pkg-photo-card',
  dataAttrs = '',
  image,
  alt,
  duration,
  title,
  href,
  reviews = 0,
  price,
  indent = ''
}) {
  const durationLabel = formatDurationLabel(duration);
  const priceInfo = formatUsdPrice(price);
  const reviewCount = Number(reviews) > 0 ? Number(reviews) : 0;
  const safeTitle = escapeHtml(title);
  const safeHref = escapeHtml(href);
  const safeAlt = escapeHtml(alt || title);
  const safeImg = escapeHtml(image);
  const attrsPart = dataAttrs ? ` ${dataAttrs.trim()}` : '';
  const ratingAria = reviewCount
    ? `Rated 5 out of 5 from ${reviewCount} reviews`
    : 'Rated 5 out of 5';
  const ratingText = reviewCount ? `5 &middot; ${reviewCount} reviews` : '5.0 Rated';
  const priceClass = priceInfo.isQuote ? 'pkg-price-value pkg-price-value--quote' : 'pkg-price-value';

  return [
    `${indent}<article class="${escapeHtml(cardClasses)}"${attrsPart}>`,
    `${indent}  <img loading="lazy" src="${safeImg}" alt="${safeAlt}" class="pkg-photo-img">`,
    `${indent}  <div class="pkg-photo-scrim" aria-hidden="true"></div>`,
    `${indent}  <a href="${safeHref}" class="pkg-card-cover-link" aria-label="View ${safeTitle}"></a>`,
    `${indent}  <div class="pkg-duration-pill">${CLOCK_SVG}<span>${escapeHtml(durationLabel)}</span></div>`,
    `${indent}  <div class="pkg-photo-overlay">`,
    `${indent}    <h3 class="pkg-photo-title">${safeTitle}</h3>`,
    `${indent}    <div class="pkg-rating-row" aria-label="${ratingAria}">`,
    `${indent}      <span class="pkg-stars" aria-hidden="true">${FIVE_STARS_HTML}</span>`,
    `${indent}      <span class="pkg-rating-meta">${ratingText}</span>`,
    `${indent}    </div>`,
    `${indent}    <div class="pkg-photo-footer">`,
    `${indent}      <div class="pkg-price-wrap">`,
    `${indent}        <span class="pkg-price-label">${escapeHtml(priceInfo.label)}</span>`,
    `${indent}        <strong class="${priceClass}">${escapeHtml(priceInfo.value)}</strong>`,
    `${indent}      </div>`,
    `${indent}      <div class="pkg-actions-wrap">`,
    `${indent}        <button type="button" class="pkg-btn-inquire open-inquiry-btn" data-trek-title="${safeTitle}">Inquire</button>`,
    `${indent}        <a href="${safeHref}" class="pkg-btn-view">View Trip <span aria-hidden="true">&rarr;</span></a>`,
    `${indent}      </div>`,
    `${indent}    </div>`,
    `${indent}  </div>`,
    `${indent}</article>`
  ].join('\n');
}
