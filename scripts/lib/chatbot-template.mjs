export function renderChatbotWidget(rootPrefix = '') {
  const p = rootPrefix;
  return `<!-- Website Assistant Chatbot Widget -->
<aside id="nut-chatbot-root" class="nut-chatbot" data-root-prefix="${p}" aria-label="Website Assistant Chatbot">
  <button
    type="button"
    id="nut-chatbot-launcher"
    class="nut-chatbot-launcher"
    aria-label="Open Website Assistant chat"
    aria-expanded="false"
    aria-controls="nut-chatbot-window"
    title="Chat with Website Assistant"
  >
    <span class="nut-chatbot-pulse" aria-hidden="true"></span>
    <svg class="nut-chatbot-launcher-icon" width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
      <path d="M8 10h.01"/>
      <path d="M12 10h.01"/>
      <path d="M16 10h.01"/>
    </svg>
    <span class="nut-chatbot-launcher-dot" aria-hidden="true"></span>
  </button>

  <section
    id="nut-chatbot-window"
    class="nut-chatbot-window"
    role="dialog"
    aria-modal="false"
    aria-labelledby="nut-chatbot-title"
    hidden
  >
    <header class="nut-chatbot-header">
      <div class="nut-chatbot-identity">
        <div class="nut-chatbot-avatar-wrap">
          <img
            id="nut-chatbot-avatar"
            class="nut-chatbot-avatar"
            src="${p}images/logo.png"
            alt="Website Assistant avatar"
            width="38"
            height="38"
          >
          <span class="nut-chatbot-avatar-badge" aria-hidden="true"></span>
        </div>
        <div class="nut-chatbot-heading">
          <h2 id="nut-chatbot-title" class="nut-chatbot-title">Website Assistant</h2>
          <p class="nut-chatbot-status">
            <span class="nut-chatbot-status-dot" aria-hidden="true"></span>
            <span id="nut-chatbot-status-text">Online</span>
          </p>
        </div>
      </div>

      <div class="nut-chatbot-header-actions">
        <button
          type="button"
          id="nut-chatbot-clear"
          class="nut-chatbot-icon-btn"
          aria-label="Clear conversation"
          title="Clear conversation"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M3 6h18"/>
            <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/>
            <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>
          </svg>
        </button>
        <button
          type="button"
          id="nut-chatbot-minimize"
          class="nut-chatbot-icon-btn"
          aria-label="Minimize chat"
          title="Minimize"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <line x1="5" y1="12" x2="19" y2="12"/>
          </svg>
        </button>
        <button
          type="button"
          id="nut-chatbot-close"
          class="nut-chatbot-icon-btn"
          aria-label="Close chat"
          title="Close"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <line x1="18" y1="6" x2="6" y2="18"/>
            <line x1="6" y1="6" x2="18" y2="18"/>
          </svg>
        </button>
      </div>
    </header>

    <div
      id="nut-chatbot-messages"
      class="nut-chatbot-messages"
      role="log"
      aria-live="polite"
      aria-relevant="additions"
      tabindex="0"
    ></div>

    <div
      id="nut-chatbot-quick-replies"
      class="nut-chatbot-quick-replies"
      aria-label="Quick reply options"
    ></div>

    <form id="nut-chatbot-form" class="nut-chatbot-form" novalidate>
      <button
        type="button"
        id="nut-chatbot-menu-btn"
        class="nut-chatbot-menu-btn"
        aria-label="Show main menu"
        title="Main Menu"
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <rect x="3" y="3" width="7" height="7" rx="1"/>
          <rect x="14" y="3" width="7" height="7" rx="1"/>
          <rect x="3" y="14" width="7" height="7" rx="1"/>
          <rect x="14" y="14" width="7" height="7" rx="1"/>
        </svg>
      </button>
      <label for="nut-chatbot-input" class="nut-chatbot-sr-only">Type your message</label>
      <input
        type="text"
        id="nut-chatbot-input"
        class="nut-chatbot-input"
        placeholder="Ask a question..."
        autocomplete="off"
        maxlength="400"
      >
      <button
        type="submit"
        id="nut-chatbot-send"
        class="nut-chatbot-send"
        aria-label="Send message"
        title="Send"
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <line x1="22" y1="2" x2="11" y2="13"/>
          <polygon points="22 2 15 22 11 13 2 9 22 2"/>
        </svg>
      </button>
    </form>
  </section>
</aside>`;
}
