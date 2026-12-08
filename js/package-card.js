/**
 * Shared full-bleed photo card renderer for homepage package sections.
 * Used by client-side modules and Node sync scripts.
 */

const STAR_SVG = '<svg width="14" height="14" viewBox="0 0 24 24" fill="#F59E0B" aria-hidden="true"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>';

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
    ? `${durationLabel}, rated 5.0 out of 5 from ${reviewCount} reviews`
    : `${durationLabel}, rated 5.0 out of 5`;
  const reviewCountHtml = reviewCount ? ` <span class="pkg-rating-count">(${reviewCount})</span>` : '';
  const priceClass = priceInfo.isQuote ? 'pkg-price-value pkg-price-value--quote' : 'pkg-price-value';

  return [
    `${indent}<article class="${escapeHtml(cardClasses)}"${attrsPart}>`,
    `${indent}  <div class="pkg-photo-media">`,
    `${indent}    <a href="${safeHref}" class="pkg-photo-media-link" aria-label="View ${safeTitle}">`,
    `${indent}      <img loading="lazy" src="${safeImg}" alt="${safeAlt}" class="pkg-photo-img">`,
    `${indent}    </a>`,
    `${indent}  </div>`,
    `${indent}  <div class="pkg-photo-body">`,
    `${indent}    <div class="pkg-meta-rating-row" aria-label="${escapeHtml(ratingAria)}">`,
    `${indent}      <span class="pkg-meta-duration">${escapeHtml(durationLabel)}</span>`,
    `${indent}      <span class="pkg-meta-dot" aria-hidden="true">&bull;</span>`,
    `${indent}      <span class="pkg-rating-inline"><span class="pkg-star-icon" aria-hidden="true">${STAR_SVG}</span><span class="pkg-rating-score">5.0</span>${reviewCountHtml}</span>`,
    `${indent}    </div>`,
    `${indent}    <h3 class="pkg-photo-title"><a href="${safeHref}" class="pkg-title-link">${safeTitle}</a></h3>`,
    `${indent}    <div class="pkg-photo-footer">`,
    `${indent}      <div class="pkg-price-wrap">`,
    `${indent}        <span class="pkg-price-label">${escapeHtml(priceInfo.label)}</span>`,
    `${indent}        <strong class="${priceClass}">${escapeHtml(priceInfo.value)}</strong>`,
    `${indent}      </div>`,
    `${indent}      <div class="pkg-actions-wrap">`,
    `${indent}        <a href="${safeHref}" class="pkg-btn-view">VIEW TRIP</a>`,
    `${indent}      </div>`,
    `${indent}    </div>`,
    `${indent}  </div>`,
    `${indent}</article>`
  ].join('\n');
}
