/**
 * Nepal Tourist Visa Page Interactive Module
 * Includes: Live Visa Fee & Currency Calculator, Interactive KTM Airport Timeline,
 * Carry-On Document Checklist, Searchable Nationality Eligibility Filter, and Accordion FAQs.
 */

const VISA_ICONS = {
  warning: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>',
  tip: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5"/><path d="M9 18h6"/><path d="M10 22h4"/></svg>',
  info: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/></svg>'
};

const FLAG_SVGS = {
  us: '<svg class="visa-country-flag" width="20" height="14" viewBox="0 0 38 26" aria-hidden="true"><rect width="38" height="26" fill="#fff"/><rect y="0" width="38" height="2" fill="#B22234"/><rect y="4" width="38" height="2" fill="#B22234"/><rect y="8" width="38" height="2" fill="#B22234"/><rect y="12" width="38" height="2" fill="#B22234"/><rect y="16" width="38" height="2" fill="#B22234"/><rect y="20" width="38" height="2" fill="#B22234"/><rect y="24" width="38" height="2" fill="#B22234"/><rect width="17" height="14" fill="#3C3B6E"/><circle cx="3.5" cy="3" r="0.8" fill="#fff"/><circle cx="7" cy="3" r="0.8" fill="#fff"/><circle cx="10.5" cy="3" r="0.8" fill="#fff"/><circle cx="14" cy="3" r="0.8" fill="#fff"/><circle cx="5.2" cy="5.5" r="0.8" fill="#fff"/><circle cx="8.7" cy="5.5" r="0.8" fill="#fff"/><circle cx="12.2" cy="5.5" r="0.8" fill="#fff"/><circle cx="3.5" cy="8" r="0.8" fill="#fff"/><circle cx="7" cy="8" r="0.8" fill="#fff"/><circle cx="10.5" cy="8" r="0.8" fill="#fff"/><circle cx="14" cy="8" r="0.8" fill="#fff"/><circle cx="5.2" cy="10.5" r="0.8" fill="#fff"/><circle cx="8.7" cy="10.5" r="0.8" fill="#fff"/><circle cx="12.2" cy="10.5" r="0.8" fill="#fff"/></svg>',
  gb: '<svg class="visa-country-flag" width="20" height="14" viewBox="0 0 60 36" aria-hidden="true"><rect width="60" height="36" fill="#012169"/><path d="M0,0 L60,36 M60,0 L0,36" stroke="#fff" stroke-width="7.2"/><path d="M0,0 L60,36 M60,0 L0,36" stroke="#C8102E" stroke-width="3.6"/><path d="M30,0 V36 M0,18 H60" stroke="#fff" stroke-width="11"/><path d="M30,0 V36 M0,18 H60" stroke="#C8102E" stroke-width="6.5"/></svg>',
  au: '<svg class="visa-country-flag" width="20" height="14" viewBox="0 0 60 36" aria-hidden="true"><rect width="60" height="36" fill="#00008B"/><rect width="30" height="18" fill="#012169"/><path d="M0,0 L30,18 M30,0 L0,18" stroke="#fff" stroke-width="3.6"/><path d="M0,0 L30,18 M30,0 L0,18" stroke="#C8102E" stroke-width="1.8"/><path d="M15,0 V18 M0,9 H30" stroke="#fff" stroke-width="5.5"/><path d="M15,0 V18 M0,9 H30" stroke="#C8102E" stroke-width="3.2"/><circle cx="15" cy="27" r="3" fill="#fff"/><circle cx="45" cy="9" r="1.8" fill="#fff"/><circle cx="39" cy="17" r="1.8" fill="#fff"/><circle cx="51" cy="15" r="1.8" fill="#fff"/><circle cx="45" cy="28" r="1.8" fill="#fff"/><circle cx="48" cy="21" r="1.2" fill="#fff"/></svg>',
  ca: '<svg class="visa-country-flag" width="20" height="14" viewBox="0 0 36 24" aria-hidden="true"><rect width="36" height="24" fill="#fff"/><rect width="9" height="24" fill="#FF0000"/><rect x="27" width="9" height="24" fill="#FF0000"/><path d="M18,5 L19.4,8.6 L22.5,8 L20.8,11 L23.5,12.2 L20.2,14.2 L20.8,16.2 L18.5,15.8 L18.5,19.5 L17.5,19.5 L17.5,15.8 L15.2,16.2 L15.8,14.2 L12.5,12.2 L15.2,11 L13.5,8 L16.6,8.6 Z" fill="#FF0000"/></svg>',
  de: '<svg class="visa-country-flag" width="20" height="14" viewBox="0 0 30 20" aria-hidden="true"><rect width="30" height="6.7" fill="#000"/><rect y="6.6" width="30" height="6.8" fill="#DD0000"/><rect y="13.3" width="30" height="6.7" fill="#FFCE00"/></svg>',
  fr: '<svg class="visa-country-flag" width="20" height="14" viewBox="0 0 30 20" aria-hidden="true"><rect width="10" height="20" fill="#002395"/><rect x="10" width="10" height="20" fill="#fff"/><rect x="20" width="10" height="20" fill="#ED2939"/></svg>',
  nl: '<svg class="visa-country-flag" width="20" height="14" viewBox="0 0 30 20" aria-hidden="true"><rect width="30" height="6.7" fill="#AE1C28"/><rect y="6.6" width="30" height="6.8" fill="#fff"/><rect y="13.3" width="30" height="6.7" fill="#21468B"/></svg>',
  ch: '<svg class="visa-country-flag" width="20" height="14" viewBox="0 0 30 20" aria-hidden="true"><rect width="30" height="20" fill="#FF0000"/><rect x="12.5" y="4" width="5" height="12" fill="#fff"/><rect x="9" y="7.5" width="12" height="5" fill="#fff"/></svg>',
  in: '<svg class="visa-country-flag" width="20" height="14" viewBox="0 0 30 20" aria-hidden="true"><rect width="30" height="6.7" fill="#FF9933"/><rect y="6.6" width="30" height="6.8" fill="#fff"/><rect y="13.3" width="30" height="6.7" fill="#138808"/><circle cx="15" cy="10" r="2.6" fill="none" stroke="#000080" stroke-width="0.9"/><circle cx="15" cy="10" r="0.7" fill="#000080"/></svg>',
  bd: '<svg class="visa-country-flag" width="20" height="14" viewBox="0 0 30 20" aria-hidden="true"><rect width="30" height="20" fill="#006A4E"/><circle cx="13.5" cy="10" r="6" fill="#F42A41"/></svg>',
  bt: '<svg class="visa-country-flag" width="20" height="14" viewBox="0 0 30 20" aria-hidden="true"><polygon points="0,0 30,0 0,20" fill="#FFCC33"/><polygon points="30,0 30,20 0,20" fill="#FF4E12"/><path d="M9,14 C11,11 14,11 16,9 C18,7 20,7 21,5.5 C20,8 18.5,9.5 17,11 C15,13 12,13 9,14 Z" fill="#fff" stroke="#fff" stroke-width="0.8"/></svg>',
  lk: '<svg class="visa-country-flag" width="20" height="14" viewBox="0 0 36 20" aria-hidden="true"><rect width="36" height="20" fill="#FFBE29"/><rect x="1.5" y="1.5" width="4.5" height="17" fill="#00534E"/><rect x="6" y="1.5" width="4.5" height="17" fill="#EB7400"/><rect x="12" y="1.5" width="22.5" height="17" fill="#8D153A"/><circle cx="23.5" cy="10" r="4.2" fill="#FFBE29"/><circle cx="23.5" cy="10" r="2.4" fill="#8D153A"/></svg>',
  mv: '<svg class="visa-country-flag" width="20" height="14" viewBox="0 0 30 20" aria-hidden="true"><rect width="30" height="20" fill="#D21034"/><rect x="4.5" y="4" width="21" height="12" fill="#007E3A"/><circle cx="16.2" cy="10" r="4" fill="#fff"/><circle cx="17.8" cy="10" r="3.4" fill="#007E3A"/></svg>',
  pk: '<svg class="visa-country-flag" width="20" height="14" viewBox="0 0 30 20" aria-hidden="true"><rect width="30" height="20" fill="#01411C"/><rect width="7.5" height="20" fill="#fff"/><circle cx="19" cy="10" r="5" fill="#fff"/><circle cx="20.6" cy="8.8" r="4.3" fill="#01411C"/><polygon points="22,6.8 22.6,8.2 24.1,8.3 22.9,9.2 23.3,10.7 22,9.8 20.7,10.7 21.1,9.2 19.9,8.3 21.4,8.2" fill="#fff"/></svg>',
  cn: '<svg class="visa-country-flag" width="20" height="14" viewBox="0 0 30 20" aria-hidden="true"><rect width="30" height="20" fill="#EE1C25"/><polygon points="6,3.2 6.8,5.6 9.3,5.6 7.3,7.1 8,9.5 6,8 4,9.5 4.7,7.1 2.7,5.6 5.2,5.6" fill="#FF0"/><circle cx="11.5" cy="2.6" r="0.9" fill="#FF0"/><circle cx="13.2" cy="4.8" r="0.9" fill="#FF0"/><circle cx="13.2" cy="7.6" r="0.9" fill="#FF0"/><circle cx="11.5" cy="9.8" r="0.9" fill="#FF0"/></svg>',
  jp: '<svg class="visa-country-flag" width="20" height="14" viewBox="0 0 30 20" aria-hidden="true"><rect width="30" height="20" fill="#fff"/><circle cx="15" cy="10" r="6" fill="#BC002D"/></svg>',
  kr: '<svg class="visa-country-flag" width="20" height="14" viewBox="0 0 30 20" aria-hidden="true"><rect width="30" height="20" fill="#fff"/><path d="M15,5 A5,5 0 0,1 15,15 A2.5,2.5 0 0,1 15,10 A2.5,2.5 0 0,0 15,5 Z" fill="#CD2E3A"/><path d="M15,15 A5,5 0 0,1 15,5 A2.5,2.5 0 0,1 15,10 A2.5,2.5 0 0,0 15,15 Z" fill="#0047A0"/><path d="M5,5 L8,3 M5.8,6.2 L8.8,4.2 M6.6,7.4 L9.6,5.4 M22,3 L25,5 M21.2,4.2 L24.2,6.2 M20.4,5.4 L23.4,7.4 M5,15 L8,17 M5.8,13.8 L8.8,15.8 M6.6,12.6 L9.6,14.6 M22,17 L25,15 M21.2,15.8 L24.2,13.8 M20.4,14.6 L23.4,12.6" stroke="#111" stroke-width="0.9"/></svg>',
  sg: '<svg class="visa-country-flag" width="20" height="14" viewBox="0 0 30 20" aria-hidden="true"><rect width="30" height="10" fill="#EF3340"/><rect y="10" width="30" height="10" fill="#fff"/><circle cx="7.2" cy="5" r="3.4" fill="#fff"/><circle cx="8.6" cy="5" r="3" fill="#EF3340"/><circle cx="10.2" cy="3.2" r="0.7" fill="#fff"/><circle cx="12.1" cy="4.4" r="0.7" fill="#fff"/><circle cx="11.4" cy="6.6" r="0.7" fill="#fff"/><circle cx="9.1" cy="6.6" r="0.7" fill="#fff"/><circle cx="8.4" cy="4.4" r="0.7" fill="#fff"/></svg>',
  my: '<svg class="visa-country-flag" width="20" height="14" viewBox="0 0 36 20" aria-hidden="true"><rect width="36" height="20" fill="#fff"/><rect y="0" width="36" height="2" fill="#CC0001"/><rect y="4" width="36" height="2" fill="#CC0001"/><rect y="8" width="36" height="2" fill="#CC0001"/><rect y="12" width="36" height="2" fill="#CC0001"/><rect y="16" width="36" height="2" fill="#CC0001"/><rect width="18" height="12" fill="#010066"/><circle cx="7.5" cy="6" r="3.6" fill="#FC0"/><circle cx="8.9" cy="6" r="3" fill="#010066"/><circle cx="12.2" cy="6" r="2" fill="#FC0"/></svg>',
  es: '<svg class="visa-country-flag" width="20" height="14" viewBox="0 0 30 20" aria-hidden="true"><rect width="30" height="5" fill="#AA151B"/><rect y="5" width="30" height="10" fill="#F1BF00"/><rect y="15" width="30" height="5" fill="#AA151B"/><rect x="7" y="7" width="3.5" height="5.5" rx="1" fill="#AA151B"/></svg>',
  it: '<svg class="visa-country-flag" width="20" height="14" viewBox="0 0 30 20" aria-hidden="true"><rect width="10" height="20" fill="#009246"/><rect x="10" width="10" height="20" fill="#fff"/><rect x="20" width="10" height="20" fill="#CE2B37"/></svg>',
  nz: '<svg class="visa-country-flag" width="20" height="14" viewBox="0 0 60 36" aria-hidden="true"><rect width="60" height="36" fill="#00247D"/><rect width="30" height="18" fill="#012169"/><path d="M0,0 L30,18 M30,0 L0,18" stroke="#fff" stroke-width="3.6"/><path d="M0,0 L30,18 M30,0 L0,18" stroke="#CC142B" stroke-width="1.8"/><path d="M15,0 V18 M0,9 H30" stroke="#fff" stroke-width="5.5"/><path d="M15,0 V18 M0,9 H30" stroke="#CC142B" stroke-width="3.2"/><circle cx="45" cy="8" r="2.1" fill="#fff"/><circle cx="45" cy="8" r="1.4" fill="#CC142B"/><circle cx="38" cy="16" r="2.1" fill="#fff"/><circle cx="38" cy="16" r="1.4" fill="#CC142B"/><circle cx="52" cy="14" r="1.9" fill="#fff"/><circle cx="52" cy="14" r="1.2" fill="#CC142B"/><circle cx="45" cy="27" r="2.3" fill="#fff"/><circle cx="45" cy="27" r="1.5" fill="#CC142B"/></svg>',
  no: '<svg class="visa-country-flag" width="20" height="14" viewBox="0 0 32 22" aria-hidden="true"><rect width="32" height="22" fill="#BA0C2F"/><rect x="8" width="6" height="22" fill="#fff"/><rect y="8" width="32" height="6" fill="#fff"/><rect x="9.5" width="3" height="22" fill="#00205B"/><rect y="9.5" width="32" height="3" fill="#00205B"/></svg>',
  se: '<svg class="visa-country-flag" width="20" height="14" viewBox="0 0 32 20" aria-hidden="true"><rect width="32" height="20" fill="#006AA7"/><rect x="10" width="4" height="20" fill="#FECC00"/><rect y="8" width="32" height="4" fill="#FECC00"/></svg>',
  dk: '<svg class="visa-country-flag" width="20" height="14" viewBox="0 0 32 22" aria-hidden="true"><rect width="32" height="22" fill="#C60C30"/><rect x="9" width="3.5" height="22" fill="#fff"/><rect y="9.2" width="32" height="3.5" fill="#fff"/></svg>',
  at: '<svg class="visa-country-flag" width="20" height="14" viewBox="0 0 30 20" aria-hidden="true"><rect width="30" height="6.7" fill="#ED2939"/><rect y="6.6" width="30" height="6.8" fill="#fff"/><rect y="13.3" width="30" height="6.7" fill="#ED2939"/></svg>',
  be: '<svg class="visa-country-flag" width="20" height="14" viewBox="0 0 30 22" aria-hidden="true"><rect width="10" height="22" fill="#000"/><rect x="10" width="10" height="22" fill="#FDDA24"/><rect x="20" width="10" height="22" fill="#EF3340"/></svg>',
  ie: '<svg class="visa-country-flag" width="20" height="14" viewBox="0 0 30 20" aria-hidden="true"><rect width="10" height="20" fill="#169B62"/><rect x="10" width="10" height="20" fill="#fff"/><rect x="20" width="10" height="20" fill="#FF883E"/></svg>',
  il: '<svg class="visa-country-flag" width="20" height="14" viewBox="0 0 30 20" aria-hidden="true"><rect width="30" height="20" fill="#fff"/><rect y="2.2" width="30" height="3" fill="#0038B8"/><rect y="14.8" width="30" height="3" fill="#0038B8"/><polygon points="15,6.2 18.2,11.8 11.8,11.8" fill="none" stroke="#0038B8" stroke-width="1"/><polygon points="15,13.8 18.2,8.2 11.8,8.2" fill="none" stroke="#0038B8" stroke-width="1"/></svg>',
  za: '<svg class="visa-country-flag" width="20" height="14" viewBox="0 0 30 20" aria-hidden="true"><rect width="30" height="10" fill="#E03C31"/><rect y="10" width="30" height="10" fill="#001489"/><path d="M0,0 L14,10 L0,20 Z" fill="#000"/><path d="M0,0 L14,10 L0,20 M14,10 H30" fill="none" stroke="#fff" stroke-width="5.2"/><path d="M0,0 L14,10 L0,20 M14,10 H30" fill="none" stroke="#007749" stroke-width="3.2"/><path d="M0,2.6 L10.5,10 L0,17.4 Z" fill="#000" stroke="#FFB81C" stroke-width="1.3"/></svg>',
  br: '<svg class="visa-country-flag" width="20" height="14" viewBox="0 0 30 20" aria-hidden="true"><rect width="30" height="20" fill="#009C3B"/><polygon points="15,2.5 27,10 15,17.5 3,10" fill="#FFDF00"/><circle cx="15" cy="10" r="4.2" fill="#002776"/><path d="M11,9.5 Q15,8.2 19,10.5" fill="none" stroke="#fff" stroke-width="1.1"/></svg>',
  ar: '<svg class="visa-country-flag" width="20" height="14" viewBox="0 0 30 20" aria-hidden="true"><rect width="30" height="6.7" fill="#74ACDF"/><rect y="6.6" width="30" height="6.8" fill="#fff"/><rect y="13.3" width="30" height="6.7" fill="#74ACDF"/><circle cx="15" cy="10" r="2.2" fill="#F6B40E"/></svg>',
  mx: '<svg class="visa-country-flag" width="20" height="14" viewBox="0 0 30 20" aria-hidden="true"><rect width="10" height="20" fill="#006847"/><rect x="10" width="10" height="20" fill="#fff"/><rect x="20" width="10" height="20" fill="#CE1126"/><circle cx="15" cy="10" r="2.3" fill="#7F5539"/><path d="M13,11.2 Q15,12.8 17,11.2" fill="none" stroke="#006847" stroke-width="0.9"/></svg>',
  pl: '<svg class="visa-country-flag" width="20" height="14" viewBox="0 0 30 20" aria-hidden="true"><rect width="30" height="10" fill="#fff"/><rect y="10" width="30" height="10" fill="#DC143C"/></svg>',
  cz: '<svg class="visa-country-flag" width="20" height="14" viewBox="0 0 30 20" aria-hidden="true"><rect width="30" height="10" fill="#fff"/><rect y="10" width="30" height="10" fill="#D7141A"/><polygon points="0,0 15,10 0,20" fill="#11457E"/></svg>',
  ng: '<svg class="visa-country-flag" width="20" height="14" viewBox="0 0 30 20" aria-hidden="true"><rect width="10" height="20" fill="#008751"/><rect x="10" width="10" height="20" fill="#fff"/><rect x="20" width="10" height="20" fill="#008751"/></svg>',
  gh: '<svg class="visa-country-flag" width="20" height="14" viewBox="0 0 30 20" aria-hidden="true"><rect width="30" height="6.7" fill="#CF0921"/><rect y="6.6" width="30" height="6.8" fill="#FCD116"/><rect y="13.3" width="30" height="6.7" fill="#006B3F"/><polygon points="15,7.3 15.8,9.5 18.1,9.5 16.2,10.9 16.9,13.1 15,11.7 13.1,13.1 13.8,10.9 11.9,9.5 14.2,9.5" fill="#000"/></svg>',
  zw: '<svg class="visa-country-flag" width="20" height="14" viewBox="0 0 36 20" aria-hidden="true"><rect width="36" height="20" fill="#006400"/><rect y="2.8" width="36" height="14.4" fill="#FFD200"/><rect y="5.7" width="36" height="8.6" fill="#D40000"/><rect y="8.5" width="36" height="3" fill="#000"/><polygon points="0,0 14,10 0,20" fill="#fff" stroke="#000" stroke-width="0.9"/><polygon points="5.2,7.2 6,9.2 8.1,9.2 6.4,10.5 7,12.5 5.2,11.3 3.4,12.5 4,10.5 2.3,9.2 4.4,9.2" fill="#D40000"/></svg>',
  cm: '<svg class="visa-country-flag" width="20" height="14" viewBox="0 0 30 20" aria-hidden="true"><rect width="10" height="20" fill="#007A5E"/><rect x="10" width="10" height="20" fill="#CE1126"/><rect x="20" width="10" height="20" fill="#FCD116"/><polygon points="15,7.4 15.7,9.5 17.9,9.5 16.1,10.8 16.8,12.9 15,11.6 13.2,12.9 13.9,10.8 12.1,9.5 14.3,9.5" fill="#FCD116"/></svg>',
  et: '<svg class="visa-country-flag" width="20" height="14" viewBox="0 0 30 20" aria-hidden="true"><rect width="30" height="6.7" fill="#078930"/><rect y="6.6" width="30" height="6.8" fill="#FCDD09"/><rect y="13.3" width="30" height="6.7" fill="#DA121A"/><circle cx="15" cy="10" r="4" fill="#0F47AF"/><polygon points="15,6.8 15.8,9 18.1,9 16.2,10.4 16.9,12.6 15,11.2 13.1,12.6 13.8,10.4 11.9,9 14.2,9" fill="none" stroke="#FCDD09" stroke-width="0.7"/></svg>',
  so: '<svg class="visa-country-flag" width="20" height="14" viewBox="0 0 30 20" aria-hidden="true"><rect width="30" height="20" fill="#4189DD"/><polygon points="15,5.2 16.3,9 20.3,9 17.1,11.3 18.3,15.1 15,12.8 11.7,15.1 12.9,11.3 9.7,9 13.7,9" fill="#fff"/></svg>',
  lr: '<svg class="visa-country-flag" width="20" height="14" viewBox="0 0 38 22" aria-hidden="true"><rect width="38" height="22" fill="#fff"/><rect y="0" width="38" height="2" fill="#BF0A30"/><rect y="4" width="38" height="2" fill="#BF0A30"/><rect y="8" width="38" height="2" fill="#BF0A30"/><rect y="12" width="38" height="2" fill="#BF0A30"/><rect y="16" width="38" height="2" fill="#BF0A30"/><rect y="20" width="38" height="2" fill="#BF0A30"/><rect width="12" height="10" fill="#002868"/><polygon points="6,2.3 6.8,4.6 9.2,4.6 7.3,6 8,8.3 6,6.9 4,8.3 4.7,6 2.8,4.6 5.2,4.6" fill="#fff"/></svg>',
  iq: '<svg class="visa-country-flag" width="20" height="14" viewBox="0 0 30 20" aria-hidden="true"><rect width="30" height="6.7" fill="#CE1126"/><rect y="6.6" width="30" height="6.8" fill="#fff"/><rect y="13.3" width="30" height="6.7" fill="#000"/><path d="M8,11 H12 M13.5,9 V11 M16,9 V11 H18.5 M20,9 V11 H22" stroke="#007A3D" stroke-width="1.3" stroke-linecap="round"/></svg>',
  af: '<svg class="visa-country-flag" width="20" height="14" viewBox="0 0 30 20" aria-hidden="true"><rect width="10" height="20" fill="#000"/><rect x="10" width="10" height="20" fill="#BF0000"/><rect x="20" width="10" height="20" fill="#009900"/><circle cx="15" cy="10" r="2.8" fill="none" stroke="#fff" stroke-width="0.9"/><rect x="14" y="8.6" width="2" height="2.8" fill="#fff"/></svg>',
  sy: '<svg class="visa-country-flag" width="20" height="14" viewBox="0 0 30 20" aria-hidden="true"><rect width="30" height="6.7" fill="#CE1126"/><rect y="6.6" width="30" height="6.8" fill="#fff"/><rect y="13.3" width="30" height="6.7" fill="#000"/><polygon points="10.5,8.2 11,9.5 12.4,9.5 11.3,10.3 11.7,11.6 10.5,10.8 9.3,11.6 9.7,10.3 8.6,9.5 10,9.5" fill="#007A3D"/><polygon points="19.5,8.2 20,9.5 21.4,9.5 20.3,10.3 20.7,11.6 19.5,10.8 18.3,11.6 18.7,10.3 17.6,9.5 19,9.5" fill="#007A3D"/></svg>',
  ps: '<svg class="visa-country-flag" width="20" height="14" viewBox="0 0 30 20" aria-hidden="true"><rect width="30" height="6.7" fill="#000"/><rect y="6.6" width="30" height="6.8" fill="#fff"/><rect y="13.3" width="30" height="6.7" fill="#007A3D"/><polygon points="0,0 13,10 0,20" fill="#EE2A35"/></svg>'
};

document.addEventListener('DOMContentLoaded', () => {
  initVisaCalculator();
  initDocumentChecklist();
  initNationalityFilter();
  initFaqAccordions();
  initScrollspy();
});

/* ==========================================================================
   1. Live Visa Fee & Currency Calculator
   ========================================================================== */
function initVisaCalculator() {
  const daysSlider = document.getElementById('visa-days-slider');
  const daysValueSpan = document.getElementById('visa-days-value');
  const currencySelect = document.getElementById('visa-currency-select');
  const resultTier = document.getElementById('visa-calc-tier');
  const resultPrice = document.getElementById('visa-calc-price');
  const resultConverted = document.getElementById('visa-calc-converted');
  const resultBuffer = document.getElementById('visa-calc-buffer');
  const presetPills = document.querySelectorAll('.visa-preset-pill');

  if (!daysSlider || !daysValueSpan) return;

  // Approximate FX conversion rates relative to USD
  const rates = {
    USD: { symbol: '$', rate: 1.0 },
    EUR: { symbol: '€', rate: 0.92 },
    GBP: { symbol: '£', rate: 0.79 },
    AUD: { symbol: 'A$', rate: 1.52 },
    CAD: { symbol: 'C$', rate: 1.37 },
    INR: { symbol: '₹', rate: 86.5 }
  };

  function formatBufferAlert(iconSvg, htmlText) {
    return `<div class="visa-buffer-inner"><span class="visa-buffer-icon">${iconSvg}</span><div>${htmlText}</div></div>`;
  }

  function calculate(days, currency) {
    let tierTitle = '';
    let feeUSD = 0;
    let bufferMsg = '';

    days = parseInt(days, 10);
    daysValueSpan.textContent = `${days} Day${days > 1 ? 's' : ''}`;

    if (days <= 15) {
      tierTitle = '15-Day Multiple Entry Tourist Visa';
      feeUSD = 30;
      if (days >= 12 && days <= 15) {
        bufferMsg = formatBufferAlert(
          VISA_ICONS.warning,
          '<strong>Flight Delay Safety Buffer:</strong> If your planned trek or holiday is 12–15 days (e.g. Everest Base Camp or Langtang Valley), we strongly recommend buying the <strong>30-Day Visa ($50)</strong>. Mountain flight delays at Lukla or road delays can easily add 1–2 days, causing costly overstay fines ($45+ extension) on a 15-day visa.'
        );
      }
    } else if (days <= 30) {
      tierTitle = '30-Day Multiple Entry Tourist Visa (Most Popular)';
      feeUSD = 50;
      if (days >= 27 && days <= 30) {
        bufferMsg = formatBufferAlert(
          VISA_ICONS.tip,
          '<strong>Extended Buffer Tip:</strong> If your trip is 28–30 days, consider extending your visa in Kathmandu/Pokhara or opting for the 90-day visa ($125) if you plan side excursions into Bhutan or India.'
        );
      }
    } else if (days <= 90) {
      tierTitle = '90-Day Multiple Entry Tourist Visa';
      feeUSD = 125;
    } else {
      const extraDays = days - 90;
      const extensionUSD = 45 + Math.max(0, extraDays - 15) * 3;
      tierTitle = `90-Day Visa + ${extraDays} Days In-Country Extension`;
      feeUSD = 125 + extensionUSD;
      bufferMsg = formatBufferAlert(
        VISA_ICONS.info,
        '<strong>In-Country Extension Required:</strong> The Department of Immigration issues a maximum 90-day visa upon arrival. For stays beyond 90 days, you must visit the Immigration Office in Kathmandu or Pokhara to extend at $45 for 15 days + $3/day thereafter (up to the 150-day calendar year maximum).'
      );
    }

    const { symbol, rate } = rates[currency] || rates.USD;
    const convertedAmount = Math.round(feeUSD * rate);

    resultTier.textContent = tierTitle;
    resultPrice.textContent = `$${feeUSD} USD`;

    if (currency !== 'USD') {
      resultConverted.textContent = `Approx. ${symbol}${convertedAmount} ${currency} (Subject to live bank counter FX rates)`;
      resultConverted.style.display = 'block';
    } else {
      resultConverted.textContent = 'Payable in crisp cash USD or major foreign currencies (EUR, GBP, AUD, CAD) at KTM airport bank desk.';
      resultConverted.style.display = 'block';
    }

    if (bufferMsg) {
      resultBuffer.innerHTML = bufferMsg;
      resultBuffer.style.display = 'block';
    } else {
      resultBuffer.style.display = 'none';
    }
  }

  daysSlider.addEventListener('input', (e) => {
    const val = parseInt(e.target.value, 10);
    // Unset preset active unless matches
    presetPills.forEach(pill => {
      pill.classList.toggle('active', parseInt(pill.dataset.days, 10) === val);
    });
    calculate(val, currencySelect.value);
  });

  currencySelect.addEventListener('change', () => {
    calculate(daysSlider.value, currencySelect.value);
  });

  presetPills.forEach(pill => {
    pill.addEventListener('click', () => {
      presetPills.forEach(p => p.classList.remove('active'));
      pill.classList.add('active');
      const days = parseInt(pill.dataset.days, 10);
      daysSlider.value = days;
      calculate(days, currencySelect.value);
    });
  });

  // Initial run
  calculate(daysSlider.value, currencySelect.value);
}

/* ==========================================================================
   2. Interactive Document Checklist
   ========================================================================== */
function initDocumentChecklist() {
  const checkItems = document.querySelectorAll('.visa-check-item');
  const countSpan = document.getElementById('visa-check-count');
  const percentSpan = document.getElementById('visa-check-percent');
  const fillBar = document.getElementById('visa-check-fill');
  const resetBtn = document.getElementById('visa-check-reset');
  const printBtn = document.getElementById('visa-check-print');

  if (!checkItems.length || !countSpan) return;

  const total = checkItems.length;
  const STORAGE_KEY = 'nepal_visa_checklist_saved';

  let saved = {};
  try {
    saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
  } catch (e) {
    saved = {};
  }

  function updateProgress() {
    let checkedCount = 0;
    checkItems.forEach((item, idx) => {
      if (item.classList.contains('checked')) {
        checkedCount++;
        saved[idx] = true;
      } else {
        delete saved[idx];
      }
    });

    const percent = Math.round((checkedCount / total) * 100);
    countSpan.textContent = `${checkedCount} of ${total} items ready`;
    percentSpan.textContent = `${percent}%`;
    fillBar.style.width = `${percent}%`;

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
    } catch (e) {}
  }

  // Restore saved
  checkItems.forEach((item, idx) => {
    if (saved[idx]) {
      item.classList.add('checked');
    }
    item.addEventListener('click', () => {
      item.classList.toggle('checked');
      updateProgress();
    });
  });

  updateProgress();

  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      checkItems.forEach(item => item.classList.remove('checked'));
      saved = {};
      try {
        localStorage.removeItem(STORAGE_KEY);
      } catch (e) {}
      updateProgress();
    });
  }

  if (printBtn) {
    printBtn.addEventListener('click', () => {
      window.print();
    });
  }
}

/* ==========================================================================
   3. Searchable Nationality & Eligibility Filter
   ========================================================================== */
function initNationalityFilter() {
  const searchInput = document.getElementById('visa-nat-search');
  const filterPills = document.querySelectorAll('.visa-nat-pill');
  const resultsGrid = document.getElementById('visa-nat-results');

  if (!resultsGrid) return;

  const countryData = [
    { country: 'United States', code: 'us', cat: 'voa', status: 'On-Arrival', fee: '$30 / $50 / $125', note: 'Eligible for 15, 30, or 90 days visa on arrival at KTM.' },
    { country: 'United Kingdom', code: 'gb', cat: 'voa', status: 'On-Arrival', fee: '$30 / $50 / $125', note: 'Eligible for 15, 30, or 90 days visa on arrival at KTM.' },
    { country: 'Australia', code: 'au', cat: 'voa', status: 'On-Arrival', fee: '$30 / $50 / $125', note: 'Eligible for 15, 30, or 90 days visa on arrival at KTM.' },
    { country: 'Canada', code: 'ca', cat: 'voa', status: 'On-Arrival', fee: '$30 / $50 / $125', note: 'Eligible for 15, 30, or 90 days visa on arrival at KTM.' },
    { country: 'Germany', code: 'de', cat: 'voa', status: 'On-Arrival', fee: '$30 / $50 / $125', note: 'Eligible for 15, 30, or 90 days visa on arrival at KTM.' },
    { country: 'France', code: 'fr', cat: 'voa', status: 'On-Arrival', fee: '$30 / $50 / $125', note: 'Eligible for 15, 30, or 90 days visa on arrival at KTM.' },
    { country: 'Netherlands', code: 'nl', cat: 'voa', status: 'On-Arrival', fee: '$30 / $50 / $125', note: 'Eligible for 15, 30, or 90 days visa on arrival at KTM.' },
    { country: 'Switzerland', code: 'ch', cat: 'voa', status: 'On-Arrival', fee: '$30 / $50 / $125', note: 'Eligible for 15, 30, or 90 days visa on arrival at KTM.' },
    { country: 'India', code: 'in', cat: 'exempt', status: 'Visa Exempt', fee: 'Free (No Visa)', note: 'No visa required. Must present valid Indian Passport or Voter ID Card.' },
    { country: 'Bangladesh', code: 'bd', cat: 'saarc', status: 'Gratis 30 Days', fee: 'Free (First 30 Days)', note: 'SAARC Member: First 30 days in a calendar year gratis (free of charge).' },
    { country: 'Bhutan', code: 'bt', cat: 'saarc', status: 'Gratis 30 Days', fee: 'Free (First 30 Days)', note: 'SAARC Member: First 30 days in a calendar year gratis (free of charge).' },
    { country: 'Sri Lanka', code: 'lk', cat: 'saarc', status: 'Gratis 30 Days', fee: 'Free (First 30 Days)', note: 'SAARC Member: First 30 days in a calendar year gratis (free of charge).' },
    { country: 'Maldives', code: 'mv', cat: 'saarc', status: 'Gratis 30 Days', fee: 'Free (First 30 Days)', note: 'SAARC Member: First 30 days in a calendar year gratis (free of charge).' },
    { country: 'Pakistan', code: 'pk', cat: 'saarc', status: 'Gratis 30 Days', fee: 'Free (First 30 Days)', note: 'SAARC Member: First 30 days gratis. Standard entry clearance rules apply.' },
    { country: 'China', code: 'cn', cat: 'gratis-cn', status: 'Gratis Visa', fee: 'Free of Charge', note: 'Chinese citizens receive gratis (free) tourist visa on arrival under bilateral pact.' },
    { country: 'Japan', code: 'jp', cat: 'voa', status: 'On-Arrival', fee: '$30 / $50 / $125', note: 'Eligible for 15, 30, or 90 days visa on arrival at KTM.' },
    { country: 'South Korea', code: 'kr', cat: 'voa', status: 'On-Arrival', fee: '$30 / $50 / $125', note: 'Eligible for 15, 30, or 90 days visa on arrival at KTM.' },
    { country: 'Singapore', code: 'sg', cat: 'voa', status: 'On-Arrival', fee: '$30 / $50 / $125', note: 'Eligible for 15, 30, or 90 days visa on arrival at KTM.' },
    { country: 'Malaysia', code: 'my', cat: 'voa', status: 'On-Arrival', fee: '$30 / $50 / $125', note: 'Eligible for 15, 30, or 90 days visa on arrival at KTM.' },
    { country: 'Spain', code: 'es', cat: 'voa', status: 'On-Arrival', fee: '$30 / $50 / $125', note: 'Eligible for 15, 30, or 90 days visa on arrival at KTM.' },
    { country: 'Italy', code: 'it', cat: 'voa', status: 'On-Arrival', fee: '$30 / $50 / $125', note: 'Eligible for 15, 30, or 90 days visa on arrival at KTM.' },
    { country: 'New Zealand', code: 'nz', cat: 'voa', status: 'On-Arrival', fee: '$30 / $50 / $125', note: 'Eligible for 15, 30, or 90 days visa on arrival at KTM.' },
    { country: 'Norway', code: 'no', cat: 'voa', status: 'On-Arrival', fee: '$30 / $50 / $125', note: 'Eligible for 15, 30, or 90 days visa on arrival at KTM.' },
    { country: 'Sweden', code: 'se', cat: 'voa', status: 'On-Arrival', fee: '$30 / $50 / $125', note: 'Eligible for 15, 30, or 90 days visa on arrival at KTM.' },
    { country: 'Denmark', code: 'dk', cat: 'voa', status: 'On-Arrival', fee: '$30 / $50 / $125', note: 'Eligible for 15, 30, or 90 days visa on arrival at KTM.' },
    { country: 'Austria', code: 'at', cat: 'voa', status: 'On-Arrival', fee: '$30 / $50 / $125', note: 'Eligible for 15, 30, or 90 days visa on arrival at KTM.' },
    { country: 'Belgium', code: 'be', cat: 'voa', status: 'On-Arrival', fee: '$30 / $50 / $125', note: 'Eligible for 15, 30, or 90 days visa on arrival at KTM.' },
    { country: 'Ireland', code: 'ie', cat: 'voa', status: 'On-Arrival', fee: '$30 / $50 / $125', note: 'Eligible for 15, 30, or 90 days visa on arrival at KTM.' },
    { country: 'Israel', code: 'il', cat: 'voa', status: 'On-Arrival', fee: '$30 / $50 / $125', note: 'Eligible for 15, 30, or 90 days visa on arrival at KTM.' },
    { country: 'South Africa', code: 'za', cat: 'voa', status: 'On-Arrival', fee: '$30 / $50 / $125', note: 'Eligible for 15, 30, or 90 days visa on arrival at KTM.' },
    { country: 'Brazil', code: 'br', cat: 'voa', status: 'On-Arrival', fee: '$30 / $50 / $125', note: 'Eligible for 15, 30, or 90 days visa on arrival at KTM.' },
    { country: 'Argentina', code: 'ar', cat: 'voa', status: 'On-Arrival', fee: '$30 / $50 / $125', note: 'Eligible for 15, 30, or 90 days visa on arrival at KTM.' },
    { country: 'Mexico', code: 'mx', cat: 'voa', status: 'On-Arrival', fee: '$30 / $50 / $125', note: 'Eligible for 15, 30, or 90 days visa on arrival at KTM.' },
    { country: 'Poland', code: 'pl', cat: 'voa', status: 'On-Arrival', fee: '$30 / $50 / $125', note: 'Eligible for 15, 30, or 90 days visa on arrival at KTM.' },
    { country: 'Czech Republic', code: 'cz', cat: 'voa', status: 'On-Arrival', fee: '$30 / $50 / $125', note: 'Eligible for 15, 30, or 90 days visa on arrival at KTM.' },
    { country: 'Nigeria', code: 'ng', cat: 'embassy', status: 'Embassy Visa', fee: 'Advance Only', note: 'NOT eligible for On-Arrival. Must secure visa at a Nepalese Embassy before travel.' },
    { country: 'Ghana', code: 'gh', cat: 'embassy', status: 'Embassy Visa', fee: 'Advance Only', note: 'NOT eligible for On-Arrival. Must secure visa at a Nepalese Embassy before travel.' },
    { country: 'Zimbabwe', code: 'zw', cat: 'embassy', status: 'Embassy Visa', fee: 'Advance Only', note: 'NOT eligible for On-Arrival. Must secure visa at a Nepalese Embassy before travel.' },
    { country: 'Cameroon', code: 'cm', cat: 'embassy', status: 'Embassy Visa', fee: 'Advance Only', note: 'NOT eligible for On-Arrival. Must secure visa at a Nepalese Embassy before travel.' },
    { country: 'Ethiopia', code: 'et', cat: 'embassy', status: 'Embassy Visa', fee: 'Advance Only', note: 'NOT eligible for On-Arrival. Must secure visa at a Nepalese Embassy before travel.' },
    { country: 'Somalia', code: 'so', cat: 'embassy', status: 'Embassy Visa', fee: 'Advance Only', note: 'NOT eligible for On-Arrival. Must secure visa at a Nepalese Embassy before travel.' },
    { country: 'Liberia', code: 'lr', cat: 'embassy', status: 'Embassy Visa', fee: 'Advance Only', note: 'NOT eligible for On-Arrival. Must secure visa at a Nepalese Embassy before travel.' },
    { country: 'Iraq', code: 'iq', cat: 'embassy', status: 'Embassy Visa', fee: 'Advance Only', note: 'NOT eligible for On-Arrival. Must secure visa at a Nepalese Embassy before travel.' },
    { country: 'Afghanistan', code: 'af', cat: 'embassy', status: 'Embassy Visa', fee: 'Advance Only', note: 'NOT eligible for On-Arrival. Must secure visa at a Nepalese Embassy before travel.' },
    { country: 'Syria', code: 'sy', cat: 'embassy', status: 'Embassy Visa', fee: 'Advance Only', note: 'NOT eligible for On-Arrival. Must secure visa at a Nepalese Embassy before travel.' },
    { country: 'Palestine', code: 'ps', cat: 'embassy', status: 'Embassy Visa', fee: 'Advance Only', note: 'NOT eligible for On-Arrival. Must secure visa at a Nepalese Embassy before travel.' }
  ];

  let currentCategory = 'all';
  let searchQuery = '';

  function renderCountries() {
    resultsGrid.innerHTML = '';

    const filtered = countryData.filter(item => {
      const matchCat = (currentCategory === 'all') ||
        (currentCategory === 'voa' && (item.cat === 'voa' || item.cat === 'gratis-cn')) ||
        (currentCategory === 'saarc' && item.cat === 'saarc') ||
        (currentCategory === 'exempt' && item.cat === 'exempt') ||
        (currentCategory === 'embassy' && item.cat === 'embassy');

      const matchSearch = item.country.toLowerCase().includes(searchQuery.toLowerCase());
      return matchCat && matchSearch;
    });

    if (filtered.length === 0) {
      resultsGrid.innerHTML = `
        <div style="grid-column: 1 / -1; text-align: center; padding: 30px; color: #65736B;">
          <p style="margin: 0; font-size: 1rem; font-weight: 700; color: #1B2921;">No nationality match found for "${searchQuery}".</p>
          <p style="margin: 4px 0 0 0; font-size: 0.88rem;">Citizens of most countries not listed in the 12 advance visa nations are fully eligible for Visa on Arrival at KTM.</p>
        </div>
      `;
      return;
    }

    filtered.forEach(item => {
      let badgeClass = 'visa-status-voa';
      if (item.cat === 'saarc' || item.cat === 'gratis-cn') badgeClass = 'visa-status-gratis';
      if (item.cat === 'exempt') badgeClass = 'visa-status-exempt';
      if (item.cat === 'embassy') badgeClass = 'visa-status-embassy';

      const flagSvg = FLAG_SVGS[item.code] || '';
      const noteHtml = item.cat === 'embassy'
        ? `<span class="visa-embassy-warn">${VISA_ICONS.warning}<span>${item.note}</span></span>`
        : item.note;

      const card = document.createElement('div');
      card.className = 'visa-country-card';
      card.innerHTML = `
        <div class="visa-country-top">
          <span class="visa-country-name">${flagSvg}<span>${item.country}</span></span>
          <span class="visa-badge-status ${badgeClass}">${item.status}</span>
        </div>
        <p class="visa-country-desc">
          <strong>Fee:</strong> ${item.fee}<br>
          ${noteHtml}
        </p>
      `;
      resultsGrid.appendChild(card);
    });
  }

  filterPills.forEach(pill => {
    pill.addEventListener('click', () => {
      filterPills.forEach(p => p.classList.remove('active'));
      pill.classList.add('active');
      currentCategory = pill.dataset.cat;
      renderCountries();
    });
  });

  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      searchQuery = e.target.value.trim();
      renderCountries();
    });
  }

  // Initial render
  renderCountries();
}

/* ==========================================================================
   4. FAQ Accordions
   ========================================================================== */
function initFaqAccordions() {
  const faqItems = document.querySelectorAll('.visa-faq-item');
  faqItems.forEach(item => {
    const header = item.querySelector('.visa-faq-header');
    if (header) {
      header.addEventListener('click', () => {
        const isActive = item.classList.contains('active');
        // Close others for clean single-view accordion experience
        faqItems.forEach(i => i.classList.remove('active'));
        if (!isActive) {
          item.classList.add('active');
        }
      });
    }
  });
}

/* ==========================================================================
   5. Scrollspy for Sticky Sub-Navigation
   ========================================================================== */
function initScrollspy() {
  const links = document.querySelectorAll('.visa-subnav-link');
  const sections = [];

  links.forEach(link => {
    const targetId = link.getAttribute('href');
    if (targetId && targetId.startsWith('#')) {
      const section = document.querySelector(targetId);
      if (section) {
        sections.push({ id: targetId, section, link });
      }
    }
  });

  if (!sections.length) return;

  function onScroll() {
    const scrollPos = window.scrollY + 160;

    sections.forEach(({ section, link }) => {
      const top = section.offsetTop;
      const height = section.offsetHeight;

      if (scrollPos >= top && scrollPos < top + height) {
        links.forEach(l => l.classList.remove('active'));
        link.classList.add('active');
      }
    });
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
}
