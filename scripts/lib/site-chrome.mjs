import { renderSiteHeader, inferActiveNavSection } from './header-template.mjs';
import { renderSiteFooter } from './footer-template.mjs';

export { renderSiteHeader, inferActiveNavSection, renderSiteFooter };

const HEADER_BLOCK_RE =
  /<header\b[^>]*class="main-header"[^>]*>[\s\S]*?<\/header>(?:\s*<!--(?:(?!-->)[\s\S])*?Mobile Navigation Backdrop(?:(?!-->)[\s\S])*?-->)?(?:\s*<div\b[^>]*class="mobile-nav-backdrop"[^>]*><\/div>)?/i;

const FOOTER_BLOCK_RE = /<footer\b[^>]*class="site-footer"[^>]*>[\s\S]*?<\/footer>/i;

const ASSOC_SECTION_RE =
  /(?:\s*<!--(?:(?!-->)[\s\S])*?Official Accreditations(?:(?!-->)[\s\S])*?-->)?\s*<section\b[^>]*class="associated-with-section"[\s\S]*?<\/section>/gi;

export function applySiteChrome(html, { relPath = '', rootPrefix = '', renderHeader = renderSiteHeader, renderFooter = renderSiteFooter, stripAssociated = false } = {}) {
  let out = html;

  if (stripAssociated) {
    out = out.replace(ASSOC_SECTION_RE, '');
  }

  if (HEADER_BLOCK_RE.test(out)) {
    const headerHtml = renderHeader(rootPrefix, { relPath });
    out = out.replace(HEADER_BLOCK_RE, headerHtml);
  }

  if (FOOTER_BLOCK_RE.test(out)) {
    const footerHtml = renderFooter(rootPrefix);
    out = out.replace(FOOTER_BLOCK_RE, footerHtml);
  }

  return out;
}
