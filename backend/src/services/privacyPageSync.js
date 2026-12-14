'use strict';

const { createPolicyDocSync } = require('./policyDocSync');

const {
  extractSections: extractPrivacyPageSections,
  syncDom: syncPrivacyPageDom,
  loadDefaultsFromHtml: loadPrivacyDefaultsFromHtml
} = createPolicyDocSync({
  htmlFileName: 'privacy-policy.html',
  heroSelector: 'section.privacy-hero',
  containerSelector: 'main.privacy-container',
  cardSelector: '.privacy-card',
  cardClass: 'privacy-card'
});

module.exports = {
  extractPrivacyPageSections,
  syncPrivacyPageDom,
  loadPrivacyDefaultsFromHtml
};
