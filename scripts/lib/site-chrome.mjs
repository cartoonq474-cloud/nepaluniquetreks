import { renderSiteHeader, inferActiveNavSection } from './header-template.mjs';
import { renderSiteFooter } from './footer-template.mjs';
import { renderChatbotWidget } from './chatbot-template.mjs';

export { renderSiteHeader, inferActiveNavSection, renderSiteFooter, renderChatbotWidget };

const HEADER_BLOCK_RE =
  /<header\b[^>]*class="main-header"[^>]*>[\s\S]*?<\/header>(?:\s*<!--(?:(?!-->)[\s\S])*?Mobile Navigation Backdrop(?:(?!-->)[\s\S])*?-->)?(?:\s*<div\b[^>]*class="mobile-nav-backdrop"[^>]*><\/div>)?/i;

const FOOTER_BLOCK_RE = /<footer\b[^>]*class="site-footer"[^>]*>[\s\S]*?<\/footer>/i;

const INDEX_CSS_VERSION = '189';
const MEGA_MENU_JS_VERSION = '2';

const INDEX_CSS_RE = /(<link\b[^>]*href="[^"]*index\.css)(?:\?[^"]*)?("[^>]*>)/i;
const MEGA_MENU_JS_RE = /(<script\b[^>]*src="[^"]*js\/mega-menu\.js)(?:\?[^"]*)?("[^>]*><\/script>)/i;
const CHATBOT_CSS_RE = /<link\b[^>]*href="[^"]*css\/chatbot\.css(?:\?[^"]*)?"[^>]*>/i;
const CHATBOT_WIDGET_RE =
  /(?:\s*<!--\s*Website Assistant Chatbot Widget\s*-->)?\s*<aside\b[^>]*id="nut-chatbot-root"[\s\S]*?<\/aside>/i;
const CHATBOT_JS_RE = /<script\b[^>]*src="[^"]*js\/chatbot\.js(?:\?[^"]*)?"[^>]*><\/script>/i;
const CURRENCY_JS_RE = /<script\b[^>]*src="[^"]*js\/currency-converter\.js(?:\?[^"]*)?"[^>]*><\/script>/i;

const ASSOC_SECTION_RE =
  /(?:\s*<!--(?:(?!-->)[\s\S])*?Official Accreditations(?:(?!-->)[\s\S])*?-->)?\s*<section\b[^>]*class="associated-with-section"[\s\S]*?<\/section>/gi;

export function applySiteChrome(html, { relPath = '', rootPrefix = '', renderHeader = renderSiteHeader, renderFooter = renderSiteFooter, stripAssociated = false } = {}) {
  let out = html;

  if (stripAssociated) {
    out = out.replace(ASSOC_SECTION_RE, '');
  }

  if (INDEX_CSS_RE.test(out)) {
    out = out.replace(INDEX_CSS_RE, `$1?v=${INDEX_CSS_VERSION}$2`);
  }

  if (HEADER_BLOCK_RE.test(out)) {
    const headerHtml = renderHeader(rootPrefix, { relPath });
    out = out.replace(HEADER_BLOCK_RE, headerHtml);

    if (MEGA_MENU_JS_RE.test(out)) {
      out = out.replace(MEGA_MENU_JS_RE, `$1?v=${MEGA_MENU_JS_VERSION}$2`);
    } else if (/<\/body>/i.test(out)) {
      out = out.replace(/<\/body>/i, `  <script type="module" src="${rootPrefix}js/mega-menu.js?v=${MEGA_MENU_JS_VERSION}"></script>\n</body>`);
    }

    const currencyScriptTag = `<script type="module" src="${rootPrefix}js/currency-converter.js"></script>`;
    if (CURRENCY_JS_RE.test(out)) {
      out = out.replace(CURRENCY_JS_RE, currencyScriptTag);
    } else if (/<\/body>/i.test(out)) {
      out = out.replace(/<\/body>/i, `  ${currencyScriptTag}\n</body>`);
    }
  }

  if (FOOTER_BLOCK_RE.test(out)) {
    const footerHtml = renderFooter(rootPrefix);
    out = out.replace(FOOTER_BLOCK_RE, footerHtml);

    const cssTag = `<link rel="stylesheet" href="${rootPrefix}css/chatbot.css?v=2">`;
    if (CHATBOT_CSS_RE.test(out)) {
      out = out.replace(CHATBOT_CSS_RE, cssTag);
    } else if (/<\/head>/i.test(out)) {
      out = out.replace(/<\/head>/i, `  ${cssTag}\n</head>`);
    }

    const widgetHtml = renderChatbotWidget(rootPrefix);
    if (CHATBOT_WIDGET_RE.test(out)) {
      out = out.replace(CHATBOT_WIDGET_RE, `\n  ${widgetHtml}`);
    } else if (/<\/body>/i.test(out)) {
      out = out.replace(/<\/body>/i, `\n  ${widgetHtml}\n</body>`);
    }

    const scriptTag = `<script type="module" src="${rootPrefix}js/chatbot.js?v=2"></script>`;
    if (CHATBOT_JS_RE.test(out)) {
      out = out.replace(CHATBOT_JS_RE, scriptTag);
    } else if (/<\/body>/i.test(out)) {
      out = out.replace(/<\/body>/i, `  ${scriptTag}\n</body>`);
    }
  }

  return out;
}
