(function () {
  const shareCard = document.querySelector('.blog-share-card');
  if (!shareCard) return;

  const getShareUrl = () => {
    const canonical = document.querySelector('link[rel="canonical"]')?.getAttribute('href');
    if (canonical && /^https?:\/\//i.test(canonical)) return canonical;
    return window.location.href;
  };

  const getShareTitle = () => {
    const h1 = document.querySelector('.blog-post-hero h1, h1');
    return h1?.textContent?.trim() || document.title;
  };

  const shareUrl = getShareUrl();
  const shareTitle = getShareTitle();
  const encodedUrl = encodeURIComponent(shareUrl);
  const encodedTitle = encodeURIComponent(shareTitle);

  const shareLinks = {
    facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`,
    twitter: `https://twitter.com/intent/tweet?url=${encodedUrl}&text=${encodedTitle}`,
    linkedin: `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`,
    whatsapp: `https://api.whatsapp.com/send?text=${encodeURIComponent(`${shareTitle} — ${shareUrl}`)}`
  };

  for (const [network, href] of Object.entries(shareLinks)) {
    const linkEl = shareCard.querySelector(`[data-share="${network}"]`);
    if (linkEl) {
      linkEl.setAttribute('href', href);
    }
  }

  async function copyToClipboard(text) {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return;
    }
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    textarea.style.pointerEvents = 'none';
    document.body.appendChild(textarea);
    textarea.select();
    document.execCommand('copy');
    document.body.removeChild(textarea);
  }

  const copyBtn = shareCard.querySelector('[data-share="copy"]');
  const nativeBtn = shareCard.querySelector('[data-share="native"]');

  const COPY_ICON_SVG =
    '<rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>';
  const CHECK_ICON_SVG = '<polyline points="20 6 9 17 4 12"/>';

  let copyResetTimer = null;

  function showCopiedFeedback() {
    if (!copyBtn) return;
    const label = copyBtn.querySelector('.blog-share-copy-label');
    const icon = copyBtn.querySelector('.blog-share-copy-icon');

    copyBtn.classList.add('is-copied');
    if (label) label.textContent = 'Copied!';
    if (icon) icon.innerHTML = CHECK_ICON_SVG;

    if (copyResetTimer) window.clearTimeout(copyResetTimer);
    copyResetTimer = window.setTimeout(() => {
      copyBtn.classList.remove('is-copied');
      if (label) label.textContent = 'Copy Link';
      if (icon) icon.innerHTML = COPY_ICON_SVG;
    }, 2200);
  }

  if (copyBtn) {
    copyBtn.addEventListener('click', async () => {
      try {
        await copyToClipboard(getShareUrl());
        showCopiedFeedback();
      } catch {
        // Ignore clipboard errors in restricted contexts
      }
    });
  }

  if (nativeBtn) {
    nativeBtn.addEventListener('click', async () => {
      const currentUrl = getShareUrl();
      const currentTitle = getShareTitle();
      if (navigator.share) {
        try {
          await navigator.share({
            title: currentTitle,
            text: currentTitle,
            url: currentUrl
          });
          return;
        } catch (err) {
          if (err && err.name === 'AbortError') return;
        }
      }
      try {
        await copyToClipboard(currentUrl);
        showCopiedFeedback();
      } catch {
        // Ignore clipboard errors in restricted contexts
      }
    });
  }
})();
