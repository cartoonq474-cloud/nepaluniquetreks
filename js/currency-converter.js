/**
 * Global Navbar Currency Converter
 * Converts all USD prices across static HTML and dynamically rendered JS components.
 */

const STORAGE_CURRENCY_KEY = 'nut-currency';
const STORAGE_RATES_KEY = 'nut-fx-rates-v1';
const RATES_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours
const LIVE_RATES_URL = 'https://open.er-api.com/v6/latest/USD';

export const CURRENCIES = [
  { code: 'USD', label: 'USD ($)',   symbol: '$',    defaultRate: 1 },
  { code: 'AUD', label: 'AUD ($)',   symbol: 'A$',   defaultRate: 1.53 },
  { code: 'EUR', label: 'EUR (€)',   symbol: '€',    defaultRate: 0.92 },
  { code: 'CHF', label: 'CHF (CHf)', symbol: 'CHf ', defaultRate: 0.88 },
  { code: 'GBP', label: 'GBP (£)',   symbol: '£',    defaultRate: 0.79 },
  { code: 'CAD', label: 'CAD ($)',   symbol: 'CA$',  defaultRate: 1.38 },
  { code: 'SGD', label: 'SGD ($)',   symbol: 'S$',   defaultRate: 1.34 },
  { code: 'SEK', label: 'SEK (kr)',  symbol: 'SEK ', defaultRate: 10.50 },
  { code: 'DKK', label: 'DKK (Kr.)', symbol: 'DKK ', defaultRate: 6.86 },
  { code: 'AED', label: 'AED (د.إ)', symbol: 'AED ', defaultRate: 3.6725 }
];

const CURRENCY_MAP = new Map(CURRENCIES.map((c) => [c.code, c]));

const SKIP_TAGS = new Set([
  'SCRIPT',
  'STYLE',
  'NOSCRIPT',
  'TEMPLATE',
  'TEXTAREA',
  'INPUT',
  'SELECT',
  'OPTION',
  'CODE',
  'PRE',
  'SVG'
]);

// Matches USD prices only: "USD 1,395", "USD$1500", "USD $1,350", "US$1,395", "$1,395", "$30 USD", "$1,250.50"
// Never matches non-USD dollar symbols (CA$, A$, S$, C$, AU$, NZ$, HK$, etc.) or partial words like "plus 5".
const PRICE_REGEX = /(?:\bUSD\s*\$?\s*|\bUS\$\s*|(?<![A-Za-z])\$)(\d{1,3}(?:,\d{3})*|\d+)(?:\.(\d{1,2}))?(?![\d,]|\.\d)(?:\s*USD\b)?(?!\s*(?:AUD|CAD|SGD|NZD|HKD|EUR|GBP|CHF|SEK|DKK|AED|NPR|INR)\b)/gi;

const originalTextMap = new WeakMap();
const lastAppliedTextMap = new WeakMap();
let rates = Object.fromEntries(CURRENCIES.map((c) => [c.code, c.defaultRate]));
let activeCurrency = loadSavedCurrency();

function loadSavedCurrency() {
  try {
    const saved = localStorage.getItem(STORAGE_CURRENCY_KEY);
    if (saved && CURRENCY_MAP.has(saved)) return saved;
  } catch {
    // Ignore storage errors
  }
  return 'USD';
}

function saveCurrency(code) {
  try {
    localStorage.setItem(STORAGE_CURRENCY_KEY, code);
  } catch {
    // Ignore storage errors
  }
}

function loadCachedRates() {
  try {
    const raw = localStorage.getItem(STORAGE_RATES_KEY);
    if (!raw) return false;
    const parsed = JSON.parse(raw);
    if (!parsed || !parsed.rates || !parsed.timestamp) return false;
    if (Date.now() - parsed.timestamp > RATES_TTL_MS) return false;
    let updated = false;
    for (const c of CURRENCIES) {
      if (c.code !== 'USD' && typeof parsed.rates[c.code] === 'number' && parsed.rates[c.code] > 0) {
        rates[c.code] = parsed.rates[c.code];
        updated = true;
      }
    }
    return updated;
  } catch {
    return false;
  }
}

async function refreshLiveRates() {
  if (loadCachedRates()) return;
  try {
    const res = await fetch(LIVE_RATES_URL, { cache: 'no-store' });
    if (!res.ok) return;
    const data = await res.json();
    if (!data || !data.rates) return;
    const nextRates = {};
    for (const c of CURRENCIES) {
      if (c.code === 'USD') {
        nextRates.USD = 1;
      } else if (typeof data.rates[c.code] === 'number' && data.rates[c.code] > 0) {
        nextRates[c.code] = data.rates[c.code];
        rates[c.code] = data.rates[c.code];
      }
    }
    try {
      localStorage.setItem(
        STORAGE_RATES_KEY,
        JSON.stringify({ timestamp: Date.now(), rates: nextRates })
      );
    } catch {
      // Ignore storage errors
    }
    if (activeCurrency !== 'USD') {
      convertSubtree(document.body);
      dispatchCurrencyChange();
    }
  } catch {
    // Silent fallback to built-in rates
  }
}

export function getCurrentCurrency() {
  return activeCurrency;
}

export function getCurrencySymbol(code = activeCurrency) {
  const curr = CURRENCY_MAP.get(code) || CURRENCY_MAP.get('USD');
  return curr.symbol;
}

export function formatConvertedAmount(usdAmount, targetCode = activeCurrency, style = 'symbol') {
  const curr = CURRENCY_MAP.get(targetCode) || CURRENCY_MAP.get('USD');
  const rate = rates[curr.code] ?? curr.defaultRate;
  const converted = usdAmount * rate;
  const rounded = converted < 10 && usdAmount % 1 !== 0
    ? Number(converted.toFixed(2))
    : Math.round(converted);
  const formattedNum = rounded.toLocaleString('en-US', {
    maximumFractionDigits: rounded % 1 === 0 ? 0 : 2
  });

  if (style === 'code') {
    return `${curr.code} ${formattedNum}`;
  }
  return `${curr.symbol}${formattedNum}`;
}

export function formatPrice(usdAmount) {
  return formatConvertedAmount(Number(usdAmount) || 0, activeCurrency, 'symbol');
}

function shouldSkipElement(el) {
  if (!el || el.nodeType !== Node.ELEMENT_NODE) return false;
  if (SKIP_TAGS.has(el.tagName)) return true;
  if (el.closest('[data-currency-switcher], [data-no-currency], [contenteditable="true"]')) {
    return true;
  }
  return false;
}

function convertTextContent(originalText, targetCode) {
  if (targetCode === 'USD') return originalText;

  return originalText.replace(PRICE_REGEX, (fullMatch, intPart, decPart) => {
    const numStr = decPart ? `${intPart.replace(/,/g, '')}.${decPart}` : intPart.replace(/,/g, '');
    const usdAmount = parseFloat(numStr);
    if (!Number.isFinite(usdAmount) || usdAmount <= 0) return fullMatch;

    // Preserve trailing/leading space only if needed; use "CODE 1,234" when source used "USD ..."
    const isCodeStyle = /^\s*USD\b/i.test(fullMatch) && !/\$/.test(fullMatch);
    return formatConvertedAmount(usdAmount, targetCode, isCodeStyle ? 'code' : 'symbol');
  });
}

function processTextNode(textNode) {
  const value = textNode.nodeValue;
  if (!value || !value.trim()) return;
  const parent = textNode.parentElement;
  if (!parent || shouldSkipElement(parent)) return;

  let original = originalTextMap.get(textNode);
  if (original === undefined) {
    PRICE_REGEX.lastIndex = 0;
    if (!PRICE_REGEX.test(value)) return;
    original = value;
    originalTextMap.set(textNode, original);
  }

  const nextValue = convertTextContent(original, activeCurrency);
  lastAppliedTextMap.set(textNode, nextValue);
  if (textNode.nodeValue !== nextValue) {
    textNode.nodeValue = nextValue;
  }
}

function convertSubtree(root) {
  if (!root) return;
  if (root.nodeType === Node.TEXT_NODE) {
    processTextNode(root);
    return;
  }

  if (root.nodeType !== Node.ELEMENT_NODE || shouldSkipElement(root)) return;

  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      if (shouldSkipElement(node.parentElement)) {
        return NodeFilter.FILTER_REJECT;
      }
      if (originalTextMap.has(node)) {
        return NodeFilter.FILTER_ACCEPT;
      }
      if (!node.nodeValue || (!node.nodeValue.includes('$') && !/USD/i.test(node.nodeValue))) {
        return NodeFilter.FILTER_SKIP;
      }
      return NodeFilter.FILTER_ACCEPT;
    }
  });

  const nodes = [];
  let current = walker.nextNode();
  while (current) {
    nodes.push(current);
    current = walker.nextNode();
  }

  for (const node of nodes) {
    processTextNode(node);
  }
}

function dispatchCurrencyChange() {
  window.dispatchEvent(
    new CustomEvent('currencychange', {
      detail: { currency: activeCurrency, rate: rates[activeCurrency] ?? 1 }
    })
  );
}

function updateSwitcherUI() {
  const curr = CURRENCY_MAP.get(activeCurrency) || CURRENCY_MAP.get('USD');
  document.querySelectorAll('[data-currency-switcher]').forEach((switcher) => {
    const activeLabel = switcher.querySelector('[data-currency-active-label]');
    if (activeLabel) {
      activeLabel.textContent = curr.label;
    }
    switcher.querySelectorAll('[data-currency-option]').forEach((opt) => {
      const isSelected = opt.getAttribute('data-currency-option') === curr.code;
      opt.classList.toggle('is-active', isSelected);
      opt.setAttribute('aria-selected', isSelected ? 'true' : 'false');
    });
  });
}

function closeAllSwitchers(except = null) {
  document.querySelectorAll('[data-currency-switcher].is-open').forEach((sw) => {
    if (sw === except) return;
    sw.classList.remove('is-open');
    const btn = sw.querySelector('.currency-switcher-btn');
    if (btn) btn.setAttribute('aria-expanded', 'false');
  });
}

export function setCurrency(code) {
  if (!CURRENCY_MAP.has(code)) return;
  activeCurrency = code;
  saveCurrency(code);
  updateSwitcherUI();
  convertSubtree(document.body);
  dispatchCurrencyChange();
}

function buildSwitchers() {
  const switchers = document.querySelectorAll('[data-currency-switcher]');
  if (!switchers.length) return;

  switchers.forEach((switcher) => {
    const btn = switcher.querySelector('.currency-switcher-btn');
    const menu = switcher.querySelector('.currency-switcher-menu');
    if (!btn || !menu) return;

    menu.innerHTML = '';
    CURRENCIES.forEach((curr) => {
      const option = document.createElement('button');
      option.type = 'button';
      option.className = 'currency-switcher-option';
      option.setAttribute('role', 'option');
      option.setAttribute('data-currency-option', curr.code);
      option.textContent = curr.label;
      option.addEventListener('click', (e) => {
        e.stopPropagation();
        setCurrency(curr.code);
        closeAllSwitchers();
        btn.focus();
      });
      menu.appendChild(option);
    });

    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const willOpen = !switcher.classList.contains('is-open');
      closeAllSwitchers(switcher);
      switcher.classList.toggle('is-open', willOpen);
      btn.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
      if (willOpen) {
        const activeOpt = menu.querySelector('.currency-switcher-option.is-active') || menu.firstElementChild;
        if (activeOpt) activeOpt.focus();
      }
    });

    menu.addEventListener('keydown', (e) => {
      const options = Array.from(menu.querySelectorAll('.currency-switcher-option'));
      const idx = options.indexOf(document.activeElement);
      if (e.key === 'Escape') {
        e.preventDefault();
        closeAllSwitchers();
        btn.focus();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        const next = options[(idx + 1) % options.length];
        if (next) next.focus();
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        const prev = options[(idx - 1 + options.length) % options.length];
        if (prev) prev.focus();
      }
    });
  });

  document.addEventListener('click', (e) => {
    if (!e.target.closest('[data-currency-switcher]')) {
      closeAllSwitchers();
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeAllSwitchers();
    }
  });

  updateSwitcherUI();
}

function observeDomChanges() {
  if (!document.body || typeof MutationObserver === 'undefined') return;
  const observer = new MutationObserver((mutations) => {
    for (const m of mutations) {
      if (m.type === 'childList') {
        if (activeCurrency === 'USD') continue;
        m.addedNodes.forEach((node) => {
          if (node.nodeType === Node.TEXT_NODE) {
            if (lastAppliedTextMap.get(node) === node.nodeValue) return;
            convertSubtree(node);
          } else if (node.nodeType === Node.ELEMENT_NODE) {
            convertSubtree(node);
          }
        });
      } else if (m.type === 'characterData' && m.target) {
        const val = m.target.nodeValue;
        if (lastAppliedTextMap.get(m.target) === val) continue;
        const parent = m.target.parentElement;
        if (!parent || shouldSkipElement(parent)) continue;
        PRICE_REGEX.lastIndex = 0;
        if (PRICE_REGEX.test(val)) {
          originalTextMap.set(m.target, val);
          if (activeCurrency !== 'USD') {
            convertSubtree(m.target);
          }
        } else {
          originalTextMap.delete(m.target);
        }
      }
    }
  });

  observer.observe(document.body, {
    childList: true,
    subtree: true,
    characterData: true
  });
}

function initCurrencyConverter() {
  window.getCurrentCurrency = getCurrentCurrency;
  window.formatPrice = formatPrice;
  window.NUTCurrency = {
    getCurrency: getCurrentCurrency,
    getSymbol: getCurrencySymbol,
    setCurrency,
    formatPrice,
    convertAll: () => convertSubtree(document.body)
  };

  buildSwitchers();
  if (activeCurrency !== 'USD') {
    convertSubtree(document.body);
  }
  observeDomChanges();
  refreshLiveRates();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initCurrencyConverter);
} else {
  initCurrencyConverter();
}
