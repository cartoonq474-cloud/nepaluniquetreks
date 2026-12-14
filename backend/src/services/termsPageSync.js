'use strict';

const { createPolicyDocSync } = require('./policyDocSync');

const {
  extractSections: extractTermsPageSections,
  syncDom: syncTermsPageDom,
  loadDefaultsFromHtml: loadTermsDefaultsFromHtml
} = createPolicyDocSync({
  htmlFileName: 'terms-and-conditions.html',
  heroSelector: 'section.terms-hero',
  containerSelector: 'main.terms-container',
  cardSelector: '.terms-card',
  cardClass: 'terms-card'
});

module.exports = {
  extractTermsPageSections,
  syncTermsPageDom,
  loadTermsDefaultsFromHtml
};
