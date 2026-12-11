/**
 * Nepal Unique Treks — Basic Rule-Based Website Assistant Chatbot
 *
 * Pure Vanilla JavaScript (ES Module), zero external dependencies,
 * XSS-safe DOM rendering, session history persistence, and keyword matching.
 */

import { CHATBOT_CONFIG } from './chatbot-config.js';

function formatTime(isoOrDate) {
  const date = isoOrDate ? new Date(isoOrDate) : new Date();
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function normalizeText(str) {
  return String(str || '')
    .toLowerCase()
    .replace(/[^\w\s&]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function escapeRegExp(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function hasWordMatch(normalizedInput, phrase) {
  const normPhrase = normalizeText(phrase);
  if (!normPhrase) return false;
  const regex = new RegExp(`(?:^|\\s)${escapeRegExp(normPhrase)}(?:$|\\s)`, 'i');
  return regex.test(normalizedInput);
}

function buildWhatsAppUrl(customText) {
  const phone = String(CHATBOT_CONFIG.whatsappNumber || '').replace(/[^\d]/g, '');
  const text = encodeURIComponent(customText || CHATBOT_CONFIG.whatsappDefaultText || '');
  return `https://wa.me/${phone}?text=${text}`;
}

function createEl(tag, className, textContent) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (typeof textContent === 'string') el.textContent = textContent;
  return el;
}

function getMainMenuLabels() {
  return CHATBOT_CONFIG.mainMenu.map((item) => item.label);
}

function matchUserMessage(rawInput) {
  const norm = normalizeText(rawInput);
  if (!norm) return null;

  // 1. Explicit Main Menu request
  if (norm === 'main menu' || norm === 'menu' || norm === 'options' || norm === 'start') {
    return {
      title: 'Main Menu',
      text: 'Please choose one of the options below or type your question:',
      quickReplies: getMainMenuLabels()
    };
  }

  // 2. Direct Main Menu label match
  const menuHit = CHATBOT_CONFIG.mainMenu.find((m) => normalizeText(m.label) === norm);
  if (menuHit) {
    const intent = CHATBOT_CONFIG.intents.find((item) => item.id === menuHit.id);
    if (intent) return formatIntentReply(intent);
  }

  // 3. Direct FAQ question match or FAQ keyword match
  for (const faq of CHATBOT_CONFIG.faqs) {
    if (normalizeText(faq.question) === norm) {
      return {
        title: faq.question,
        text: faq.answer,
        links: faq.links || null,
        quickReplies: faq.quickReplies || ['Frequently Asked Questions', 'Main Menu']
      };
    }
  }

  // 4. Greetings
  if (CHATBOT_CONFIG.greetings.patterns.some((p) => hasWordMatch(norm, p))) {
    return {
      text: CHATBOT_CONFIG.greetings.response,
      quickReplies: CHATBOT_CONFIG.greetings.quickReplies || getMainMenuLabels()
    };
  }

  // 5. Farewells / Thanks
  if (CHATBOT_CONFIG.farewells.patterns.some((p) => hasWordMatch(norm, p))) {
    return {
      text: CHATBOT_CONFIG.farewells.response,
      quickReplies: CHATBOT_CONFIG.farewells.quickReplies || ['Main Menu']
    };
  }

  // 6. Keyword scoring across Intents and FAQs
  let bestMatch = null;
  let bestScore = 0;

  for (const intent of CHATBOT_CONFIG.intents) {
    let score = 0;
    for (const kw of intent.keywords) {
      const normKw = normalizeText(kw);
      if (norm === normKw) {
        score += 10;
      } else if (hasWordMatch(norm, normKw)) {
        score += normKw.includes(' ') ? 5 : 3;
      } else if (normKw.length >= 5 && norm.includes(normKw)) {
        score += 2;
      }
    }
    if (score > bestScore) {
      bestScore = score;
      bestMatch = formatIntentReply(intent);
    }
  }

  for (const faq of CHATBOT_CONFIG.faqs) {
    let score = 0;
    for (const kw of faq.keywords) {
      const normKw = normalizeText(kw);
      if (norm === normKw) {
        score += 10;
      } else if (hasWordMatch(norm, normKw)) {
        score += normKw.includes(' ') ? 5 : 3;
      } else if (normKw.length >= 5 && norm.includes(normKw)) {
        score += 2;
      }
    }
    if (score > bestScore) {
      bestScore = score;
      bestMatch = {
        title: faq.question,
        text: faq.answer,
        links: faq.links || null,
        quickReplies: faq.quickReplies || ['Frequently Asked Questions', 'Main Menu']
      };
    }
  }

  if (bestMatch && bestScore > 0) {
    return bestMatch;
  }

  // 7. Unknown question -> Safe Fallback + WhatsApp Redirection
  return {
    text: CHATBOT_CONFIG.fallback.message,
    showWhatsAppButton: Boolean(CHATBOT_CONFIG.fallback.showWhatsAppButton),
    whatsappContext: `Hello, I have a question: "${rawInput.trim().slice(0, 140)}"`,
    links: CHATBOT_CONFIG.fallback.links || null,
    quickReplies: CHATBOT_CONFIG.fallback.quickReplies || getMainMenuLabels()
  };
}

function formatIntentReply(intent) {
  const listItems = intent.listKey && Array.isArray(CHATBOT_CONFIG[intent.listKey])
    ? CHATBOT_CONFIG[intent.listKey]
    : null;

  return {
    title: intent.title || null,
    text: intent.response,
    highlights: intent.highlights || null,
    listItems,
    note: intent.note || null,
    showContactCard: Boolean(intent.showContactCard),
    showHoursCard: Boolean(intent.showHoursCard),
    showWhatsAppButton: Boolean(intent.showWhatsAppButton),
    links: intent.links || null,
    quickReplies: intent.quickReplies || getMainMenuLabels()
  };
}

function initChatbot() {
  const root = document.getElementById('nut-chatbot-root');
  if (!root || root.dataset.nutChatbotInit === '1') return;
  root.dataset.nutChatbotInit = '1';

  const launcher = document.getElementById('nut-chatbot-launcher');
  const chatWindow = document.getElementById('nut-chatbot-window');
  const messagesEl = document.getElementById('nut-chatbot-messages');
  const quickRepliesEl = document.getElementById('nut-chatbot-quick-replies');
  const form = document.getElementById('nut-chatbot-form');
  const input = document.getElementById('nut-chatbot-input');
  const clearBtn = document.getElementById('nut-chatbot-clear');
  const minimizeBtn = document.getElementById('nut-chatbot-minimize');
  const closeBtn = document.getElementById('nut-chatbot-close');
  const menuBtn = document.getElementById('nut-chatbot-menu-btn');
  const titleEl = document.getElementById('nut-chatbot-title');
  const statusEl = document.getElementById('nut-chatbot-status-text');
  const avatarEl = document.getElementById('nut-chatbot-avatar');

  if (!launcher || !chatWindow || !messagesEl || !quickRepliesEl || !form || !input) {
    return;
  }

  const prefix = root.dataset.rootPrefix || '';

  function resolvePageUrl(url) {
    if (!url) return '#';
    if (/^(https?:|mailto:|tel:|#|\/)/i.test(url)) return url;
    return `${prefix}${url}`;
  }

  // Apply config branding
  if (CHATBOT_CONFIG.primaryColor) {
    root.style.setProperty('--nut-chat-primary', CHATBOT_CONFIG.primaryColor);
  }
  if (titleEl && CHATBOT_CONFIG.chatbotName) {
    titleEl.textContent = CHATBOT_CONFIG.chatbotName;
  }
  if (statusEl && CHATBOT_CONFIG.statusText) {
    statusEl.textContent = CHATBOT_CONFIG.statusText;
  }
  if (avatarEl && CHATBOT_CONFIG.logo) {
    avatarEl.src = resolvePageUrl(CHATBOT_CONFIG.logo);
  }

  let typingTimer = null;
  let state = loadSession();

  function loadSession() {
    try {
      const raw = sessionStorage.getItem(CHATBOT_CONFIG.storageKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.messages)) {
          return {
            isOpen: Boolean(parsed.isOpen),
            messages: parsed.messages
          };
        }
      }
    } catch {
      // Ignore storage access errors in restricted contexts
    }
    return { isOpen: false, messages: [] };
  }

  function saveSession() {
    try {
      sessionStorage.setItem(CHATBOT_CONFIG.storageKey, JSON.stringify(state));
    } catch {
      // Ignore storage quota/privacy mode errors
    }
  }

  function scrollToBottom() {
    messagesEl.scrollTop = messagesEl.scrollHeight;
    window.requestAnimationFrame(() => {
      messagesEl.scrollTop = messagesEl.scrollHeight;
    });
  }

  function syncMobileBodyLock(locked) {
    const isMobileSheet = window.matchMedia('(max-width: 480px)').matches;
    const shouldLock = Boolean(locked && isMobileSheet);
    document.documentElement.classList.toggle('nut-chatbot-mobile-lock', shouldLock);
    document.body.classList.toggle('nut-chatbot-mobile-lock', shouldLock);
  }

  function renderBotBubbleContent(bubble, payload) {
    if (payload.title) {
      bubble.appendChild(createEl('h3', 'nut-chatbot-msg-title', payload.title));
    }

    if (payload.text) {
      bubble.appendChild(createEl('p', 'nut-chatbot-msg-text', payload.text));
    }

    if (Array.isArray(payload.highlights) && payload.highlights.length > 0) {
      const ul = createEl('ul', 'nut-chatbot-list');
      for (const item of payload.highlights) {
        ul.appendChild(createEl('li', '', item));
      }
      bubble.appendChild(ul);
    }

    if (Array.isArray(payload.listItems) && payload.listItems.length > 0) {
      const ul = createEl('ul', 'nut-chatbot-list');
      for (const item of payload.listItems) {
        const li = createEl('li');
        if (item.url) {
          const strong = createEl('strong');
          const link = createEl('a', 'nut-chatbot-list-link', item.title);
          link.href = resolvePageUrl(item.url);
          strong.appendChild(link);
          li.appendChild(strong);
        } else {
          li.appendChild(createEl('strong', '', item.title));
        }
        li.appendChild(document.createTextNode(item.detail));
        ul.appendChild(li);
      }
      bubble.appendChild(ul);
    }

    if (payload.showContactCard) {
      const card = createEl('div', 'nut-chatbot-info-card');
      const rows = [
        { label: 'Phone / WhatsApp', value: CHATBOT_CONFIG.contactInfo.phone, href: `tel:${CHATBOT_CONFIG.contactInfo.phone.replace(/\s+/g, '')}` },
        { label: 'Email', value: CHATBOT_CONFIG.contactInfo.email, href: `mailto:${CHATBOT_CONFIG.contactInfo.email}` },
        { label: 'Office Address', value: CHATBOT_CONFIG.contactInfo.address }
      ];
      for (const row of rows) {
        const rowEl = createEl('div', 'nut-chatbot-info-row');
        rowEl.appendChild(createEl('span', 'nut-chatbot-info-label', row.label));
        if (row.href) {
          const link = createEl('a', 'nut-chatbot-info-link', row.value);
          link.href = row.href;
          rowEl.appendChild(link);
        } else {
          rowEl.appendChild(createEl('span', '', row.value));
        }
        card.appendChild(rowEl);
      }
      bubble.appendChild(card);
    }

    if (payload.showHoursCard) {
      const card = createEl('div', 'nut-chatbot-info-card');
      const rows = [
        { label: 'Regular Hours', value: CHATBOT_CONFIG.businessHours.weekdays },
        { label: 'Saturday', value: CHATBOT_CONFIG.businessHours.saturday },
        { label: 'Timezone', value: CHATBOT_CONFIG.businessHours.timezone },
        { label: 'Trip Support', value: CHATBOT_CONFIG.businessHours.emergency }
      ];
      for (const row of rows) {
        const rowEl = createEl('div', 'nut-chatbot-info-row');
        rowEl.appendChild(createEl('span', 'nut-chatbot-info-label', row.label));
        rowEl.appendChild(createEl('span', '', row.value));
        card.appendChild(rowEl);
      }
      bubble.appendChild(card);
    }

    if (payload.note) {
      bubble.appendChild(createEl('p', 'nut-chatbot-msg-note', payload.note));
    }

    if (Array.isArray(payload.links) && payload.links.length > 0) {
      const linksWrap = createEl('div', 'nut-chatbot-page-links');
      for (const item of payload.links) {
        if (!item?.label || !item?.url) continue;
        const a = createEl('a', 'nut-chatbot-page-link');
        a.href = resolvePageUrl(item.url);
        a.textContent = `${item.label} →`;
        linksWrap.appendChild(a);
      }
      if (linksWrap.childElementCount > 0) {
        bubble.appendChild(linksWrap);
      }
    }

    if (payload.showWhatsAppButton) {
      const waLink = createEl('a', 'nut-chatbot-wa-cta');
      waLink.href = buildWhatsAppUrl(payload.whatsappContext);
      waLink.target = '_blank';
      waLink.rel = 'noopener noreferrer';
      waLink.textContent = 'Chat on WhatsApp';
      bubble.appendChild(waLink);
    }
  }

  function appendMessageToDOM(entry) {
    const isUser = entry.sender === 'user';
    const wrapper = createEl('div', `nut-chatbot-msg ${isUser ? 'nut-chatbot-msg--user' : 'nut-chatbot-msg--bot'}`);
    const bubble = createEl('div', 'nut-chatbot-bubble');

    if (isUser) {
      // Strict XSS protection: always render user input via textContent
      bubble.appendChild(createEl('p', 'nut-chatbot-msg-text', entry.text));
    } else {
      renderBotBubbleContent(bubble, entry);
    }

    const timeEl = createEl('span', 'nut-chatbot-time', formatTime(entry.timestamp));
    wrapper.appendChild(bubble);
    wrapper.appendChild(timeEl);
    messagesEl.appendChild(wrapper);
    scrollToBottom();
  }

  function renderQuickReplies(options) {
    quickRepliesEl.textContent = '';
    if (!Array.isArray(options) || options.length === 0) return;

    for (const label of options) {
      const btn = createEl('button', 'nut-chatbot-chip', label);
      btn.type = 'button';
      btn.addEventListener('click', () => {
        handleUserInput(label);
      });
      quickRepliesEl.appendChild(btn);
    }
  }

  function showTypingIndicator() {
    removeTypingIndicator();
    const wrapper = createEl('div', 'nut-chatbot-msg nut-chatbot-msg--bot');
    wrapper.id = 'nut-chatbot-typing-row';
    const typing = createEl('div', 'nut-chatbot-typing');
    typing.setAttribute('aria-label', 'Website Assistant is typing');
    typing.appendChild(document.createElement('span'));
    typing.appendChild(document.createElement('span'));
    typing.appendChild(document.createElement('span'));
    wrapper.appendChild(typing);
    messagesEl.appendChild(wrapper);
    scrollToBottom();
  }

  function removeTypingIndicator() {
    const existing = document.getElementById('nut-chatbot-typing-row');
    if (existing) existing.remove();
  }

  function seedWelcomeConversation() {
    const welcomeEntry = {
      sender: 'bot',
      text: CHATBOT_CONFIG.welcomeMessage,
      quickReplies: getMainMenuLabels(),
      timestamp: new Date().toISOString()
    };
    state.messages = [welcomeEntry];
    saveSession();
    messagesEl.textContent = '';
    appendMessageToDOM(welcomeEntry);
    renderQuickReplies(welcomeEntry.quickReplies);
  }

  function restoreConversation() {
    if (state.messages.length === 0) {
      seedWelcomeConversation();
      return;
    }
    messagesEl.textContent = '';
    const lastBot = [...state.messages].reverse().find((m) => m.sender === 'bot');
    renderQuickReplies(lastBot?.quickReplies || getMainMenuLabels());
    for (const msg of state.messages) {
      appendMessageToDOM(msg);
    }
    scrollToBottom();
  }

  function syncFloatingButtonClearance() {
    launcher.style.bottom = '';
    const launcherRect = launcher.getBoundingClientRect();
    if (launcherRect.width === 0 || launcherRect.height === 0) return;

    const obstacles = document.querySelectorAll(
      '.floating-whatsapp-btn, .mobile-book-cta, .mobile-sticky-bottom-bar'
    );
    let minAllowedBottomEdge = Infinity;

    for (const el of obstacles) {
      const style = window.getComputedStyle(el);
      if (style.display === 'none' || style.visibility === 'hidden') continue;
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) continue;

      // Only guard against elements that horizontally overlap the launcher's column
      const horizontallyOverlaps =
        rect.left < launcherRect.right && rect.right > launcherRect.left;
      if (!horizontallyOverlaps) continue;

      const targetBottomEdge = rect.top - 10;
      if (targetBottomEdge < minAllowedBottomEdge) {
        minAllowedBottomEdge = targetBottomEdge;
      }
    }

    if (minAllowedBottomEdge < Infinity && launcherRect.bottom > minAllowedBottomEdge) {
      const requiredBottomPx = Math.ceil(window.innerHeight - minAllowedBottomEdge);
      launcher.style.bottom = `${requiredBottomPx}px`;
    }
  }

  function openChat() {
    chatWindow.hidden = false;
    launcher.classList.add('is-hidden');
    launcher.setAttribute('aria-expanded', 'true');
    syncMobileBodyLock(true);
    state.isOpen = true;
    saveSession();
    scrollToBottom();
    window.setTimeout(() => {
      input.focus();
    }, 60);
  }

  function closeChat() {
    if (typingTimer) {
      window.clearTimeout(typingTimer);
      typingTimer = null;
      removeTypingIndicator();
    }
    chatWindow.hidden = true;
    launcher.classList.remove('is-hidden');
    launcher.setAttribute('aria-expanded', 'false');
    syncMobileBodyLock(false);
    state.isOpen = false;
    saveSession();
    launcher.focus();
  }

  function clearConversation() {
    if (typingTimer) {
      window.clearTimeout(typingTimer);
      typingTimer = null;
      removeTypingIndicator();
    }
    seedWelcomeConversation();
    input.focus();
  }

  function handleUserInput(rawText) {
    const text = String(rawText || '').trim();
    if (!text) return;

    if (typingTimer) {
      window.clearTimeout(typingTimer);
      typingTimer = null;
      removeTypingIndicator();
    }

    const userEntry = {
      sender: 'user',
      text,
      timestamp: new Date().toISOString()
    };
    state.messages.push(userEntry);
    saveSession();
    appendMessageToDOM(userEntry);
    renderQuickReplies([]);
    showTypingIndicator();

    const minDelay = CHATBOT_CONFIG.typingDelayMs?.min ?? 350;
    const maxDelay = CHATBOT_CONFIG.typingDelayMs?.max ?? 650;
    const delay = Math.floor(minDelay + Math.random() * Math.max(0, maxDelay - minDelay));

    typingTimer = window.setTimeout(() => {
      typingTimer = null;
      removeTypingIndicator();
      const reply = matchUserMessage(text);
      if (!reply) return;

      const botEntry = {
        sender: 'bot',
        ...reply,
        timestamp: new Date().toISOString()
      };
      state.messages.push(botEntry);
      saveSession();
      // Render quick replies first so messagesEl height updates before scrolling
      renderQuickReplies(botEntry.quickReplies || getMainMenuLabels());
      appendMessageToDOM(botEntry);
      scrollToBottom();
    }, delay);
  }

  // Event Listeners (Bound once per page load)
  launcher.addEventListener('click', openChat);
  if (minimizeBtn) minimizeBtn.addEventListener('click', closeChat);
  if (closeBtn) closeBtn.addEventListener('click', closeChat);
  if (clearBtn) clearBtn.addEventListener('click', clearConversation);
  if (menuBtn) {
    menuBtn.addEventListener('click', () => {
      handleUserInput('Main Menu');
    });
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const val = input.value;
    if (!val.trim()) return;
    input.value = '';
    handleUserInput(val);
  });

  chatWindow.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      closeChat();
    }
  });

  window.addEventListener('resize', () => {
    syncMobileBodyLock(!chatWindow.hidden);
    syncFloatingButtonClearance();
  });
  window.addEventListener('load', syncFloatingButtonClearance, { once: true });

  // Initialize UI from session
  restoreConversation();
  syncFloatingButtonClearance();
  window.requestAnimationFrame(syncFloatingButtonClearance);
  if (state.isOpen) {
    chatWindow.hidden = false;
    launcher.classList.add('is-hidden');
    launcher.setAttribute('aria-expanded', 'true');
    syncMobileBodyLock(true);
    scrollToBottom();
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initChatbot, { once: true });
} else {
  initChatbot();
}
