/**
 * Nepal Unique Treks & Expeditions Pvt. Ltd. — Booking & Inquiry Modal
 * Matches the clean light expedition inquiry card layout with Nepal Unique Treks brand colors.
 */

import { apiRequest } from './api-client.js';

const OFFICIAL_PHONE = '+9779851023285';
const OFFICIAL_PHONE_DISPLAY = '+977 9851023285';
const OFFICIAL_EMAIL = 'info@nepaluniquetreks.com';

const POPULAR_COUNTRIES = [
  'United States',
  'United Kingdom',
  'Australia',
  'Canada',
  'Germany',
  'France',
  'Switzerland',
  'Netherlands',
  'India',
  'Singapore',
  'Japan'
];

const ALL_COUNTRIES = [
  'Afghanistan', 'Albania', 'Algeria', 'Andorra', 'Argentina', 'Armenia', 'Austria',
  'Azerbaijan', 'Bahrain', 'Bangladesh', 'Belarus', 'Belgium', 'Bhutan', 'Bolivia',
  'Bosnia and Herzegovina', 'Brazil', 'Brunei', 'Bulgaria', 'Cambodia', 'Chile',
  'China', 'Colombia', 'Costa Rica', 'Croatia', 'Cyprus', 'Czech Republic', 'Denmark',
  'Ecuador', 'Egypt', 'Estonia', 'Ethiopia', 'Finland', 'Georgia', 'Greece',
  'Hong Kong', 'Hungary', 'Iceland', 'Indonesia', 'Iran', 'Ireland', 'Israel',
  'Italy', 'Jordan', 'Kazakhstan', 'Kenya', 'Kuwait', 'Kyrgyzstan', 'Laos',
  'Latvia', 'Lebanon', 'Lithuania', 'Luxembourg', 'Malaysia', 'Maldives', 'Malta',
  'Mauritius', 'Mexico', 'Moldova', 'Mongolia', 'Morocco', 'Myanmar', 'Nepal',
  'New Zealand', 'Norway', 'Oman', 'Pakistan', 'Panama', 'Peru', 'Philippines',
  'Poland', 'Portugal', 'Qatar', 'Romania', 'Russia', 'Saudi Arabia', 'Serbia',
  'Slovakia', 'Slovenia', 'South Africa', 'South Korea', 'Spain', 'Sri Lanka',
  'Sweden', 'Taiwan', 'Tanzania', 'Thailand', 'Turkey', 'Ukraine',
  'United Arab Emirates', 'Uruguay', 'Uzbekistan', 'Vietnam', 'Other'
];

const PACKAGE_GROUPS = [
  {
    label: 'Everest (Khumbu) Region',
    items: [
      { value: 'Everest Base Camp Trek', label: 'Everest Base Camp Trek — 15 Days' },
      { value: 'Ama Dablam Base Camp Trek', label: 'Ama Dablam Base Camp Trek — 15 Days' },
      { value: 'Everest Base Camp Cho La Pass Gokyo Trek', label: 'Everest Base Camp Cho La Pass Gokyo Trek — 18 Days' },
      { value: 'Everest Base Camp Helicopter Tour', label: 'Everest Base Camp Helicopter Tour — 1 Day' },
      { value: 'Everest Base Camp Helicopter Tour with Breakfast', label: 'Everest Base Camp Helicopter Tour with Breakfast — 1 Day' },
      { value: 'Everest Base Camp Luxury Trek', label: 'Everest Base Camp Luxury Trek — 13 Days' },
      { value: 'Everest Base Camp Tea House Trek', label: 'Everest Base Camp Tea House Trek — 15 Days' },
      { value: 'Everest Base Camp Trek by Road', label: 'Everest Base Camp Trek by Road — 15 Days' },
      { value: 'Everest Base Camp Trek with Heli Return', label: 'Everest Base Camp Trek with Heli Return — 12 Days' },
      { value: 'Everest Base Camp with Island Peak Climbing', label: 'Everest Base Camp with Island Peak Climbing — 18 Days' },
      { value: 'Everest Base Camp with Lobuche Peak Climbing', label: 'Everest Base Camp with Lobuche Peak Climbing — 16 Days' },
      { value: 'Everest Expedition in Nepal', label: 'Everest Expedition in Nepal — 22 Days' },
      { value: 'Everest High Pass with Island Peak', label: 'Everest High Pass with Island Peak — 18 Days' },
      { value: 'Everest Mini Trek', label: 'Everest Mini Trek — 11 Days' },
      { value: 'Everest Sherpa Village Trek', label: 'Everest Sherpa Village Trek — 8 Days' },
      { value: 'Everest Three High Pass Trek', label: 'Everest Three High Pass Trek — 20 Days' },
      { value: 'Everest View Trek', label: 'Everest View Trek — 7 Days' },
      { value: 'Gokyo Cho La Pass Trek via EBC', label: 'Gokyo Cho La Pass Trek via EBC — 15 Days' },
      { value: 'Gokyo Chola Pass Everest Base Camp Trek', label: 'Gokyo Chola Pass Everest Base Camp Trek — 18 Days' },
      { value: 'Gokyo Renjo La Pass Trek 15 Days', label: 'Gokyo Renjo La Pass Trek — 15 Days' },
      { value: 'Gokyo Valley Trek', label: 'Gokyo Valley Trek — 14 Days' },
      { value: 'Jiri to Everest Base Camp Trek', label: 'Jiri to Everest Base Camp Trek — 20 Days' },
      { value: 'Lobuche Peak Climbing – 19 Days to 6,119m', label: 'Lobuche Peak Climbing (6,119m) — 19 Days' },
      { value: 'Mani Rimdu Festival with Everest Base Camp Trek', label: 'Mani Rimdu Festival with Everest Base Camp Trek — 15 Days' },
      { value: 'Mera Peak Climbing', label: 'Mera Peak Climbing — 16 Days' },
      { value: 'Mera Peak Climbing from Khare', label: 'Mera Peak Climbing from Khare — 3 Days' }
    ]
  },
  {
    label: 'Annapurna Region',
    items: [
      { value: 'Annapurna Base Camp Trek', label: 'Annapurna Base Camp Trek — 13 Days' },
      { value: 'Annapurna Circuit Trek', label: 'Annapurna Circuit Trek — 14 Days' },
      { value: 'Annapurna Base Camp Short Trek', label: 'Annapurna Base Camp Short Trek — 7 Days' },
      { value: 'Annapurna Base Camp with Poon Hill Trek', label: 'Annapurna Base Camp with Poon Hill Trek — 10 Days' },
      { value: 'Annapurna Circuit with Poon Hill Trek', label: 'Annapurna Circuit with Poon Hill Trek — 12 Days' },
      { value: 'Annapurna Circuit with Tilicho Lake Trek', label: 'Annapurna Circuit with Tilicho Lake Trek — 17 Days' },
      { value: 'Annapurna Mini Trek', label: 'Annapurna Mini Trek — 3 Days' },
      { value: 'Annapurna Sunrise View Tour', label: 'Annapurna Sunrise View Tour — 8 Days' },
      { value: 'Christmas & New Year Tour in Nepal 2026/2027', label: 'Christmas & New Year Tour in Nepal 2026/2027 — 12 Days' },
      { value: 'Family Tour in Nepal', label: 'Family Tour in Nepal — 9 Days' },
      { value: 'Ghorepani Poon Hill Trek', label: 'Ghorepani Poon Hill Trek — 9 Days' },
      { value: 'Jomsom Muktinath Trek', label: 'Jomsom Muktinath Trek — 11 Days' },
      { value: 'Kathmandu Pokhara Sunrise Tour', label: 'Kathmandu Pokhara Sunrise Tour — 6 Days' },
      { value: 'Luxury Ghorepani Ghandruk Trek', label: 'Luxury Ghorepani Ghandruk Trek — 10 Days' },
      { value: 'Mardi Himal Peak Climbing', label: 'Mardi Himal Peak Climbing — 13 Days' },
      { value: 'Mardi Himal Trek', label: 'Mardi Himal Trek — 10 Days' },
      { value: 'Mardi Himal Trek from Pokhara', label: 'Mardi Himal Trek from Pokhara — 4 Days' },
      { value: 'Nar Phu Valley Kang La Pass Trek', label: 'Nar Phu Valley Kang La Pass Trek — 15 Days' },
      { value: 'Nar Phu Valley Trek - 11 Days', label: 'Nar Phu Valley Trek — 11 Days' },
      { value: 'Nepal Cultural Tour with Poon Hill Trek', label: 'Nepal Cultural Tour with Poon Hill Trek — 11 Days' },
      { value: 'Thorong La Pass Trek', label: 'Thorong La Pass Trek — 12 Days' }
    ]
  },
  {
    label: 'Manaslu Region',
    items: [
      { value: 'Manaslu Circuit Trek', label: 'Manaslu Circuit Trek — 15 Days' },
      { value: 'Ganesh Himal Rupina la Trek', label: 'Ganesh Himal Rupina La Trek — 18 Days' },
      { value: 'Gurung Heritage Trekking Trail', label: 'Gurung Heritage Trekking Trail — 14 Days' },
      { value: 'Manaslu Circuit Trek package', label: 'Manaslu Circuit Trek Package — 13 Days' },
      { value: 'Manaslu Circuit Trek with Tsum Valley', label: 'Manaslu Circuit Trek with Tsum Valley — 19 Days' },
      { value: 'Manaslu Expedition, Complete Guide', label: 'Manaslu Expedition — 22 Days' },
      { value: 'Short Manaslu Circuit Trek', label: 'Short Manaslu Circuit Trek — 10 Days' },
      { value: 'Tsum Valley Trek', label: 'Tsum Valley Trek — 12 Days' }
    ]
  },
  {
    label: 'Langtang & Ganesh Himal Region',
    items: [
      { value: 'Langtang Valley Trek', label: 'Langtang Valley Trek — 10 Days' },
      { value: 'Langtang Valley Treks', label: 'Langtang Valley Treks — 11 Days' },
      { value: 'Fikuri Hill Trek', label: 'Fikuri Hill Trek — 9 Days' },
      { value: 'Ganesh Himal Base Camp Trek', label: 'Ganesh Himal Base Camp Trek — 14 Days' },
      { value: 'Ganesh Himal Ruby Valley Trek', label: 'Ganesh Himal Ruby Valley Trek — 13 Days' },
      { value: 'Ganesh Himal Singla Pass Trek', label: 'Ganesh Himal Singla Pass Trek — 14 Days' },
      { value: 'Ganesh Himal View Trek', label: 'Ganesh Himal View Trek — 15 Days' },
      { value: 'Langtang Gosaikunda Lake Trek', label: 'Langtang Gosaikunda Lake Trek — 13 Days' },
      { value: 'Langtang Valley Ganjala Pass Helambu Trek', label: 'Langtang Valley Ganjala Pass Helambu Trek — 14 Days' },
      { value: 'Ruby Valley Trekking', label: 'Ruby Valley Trekking — 9 Days' },
      { value: 'Tamang Heritage Trail Trek', label: 'Tamang Heritage Trail Trek — 7 Days' }
    ]
  },
  {
    label: 'Mustang Region',
    items: [
      { value: 'Upper Mustang Trek', label: 'Upper Mustang Trek — 13 Days' },
      { value: 'Mustang Damodar Kunda trek', label: 'Mustang Damodar Kunda Trek — 24 Days' },
      { value: 'Upper Mustang Muktinath Trek', label: 'Upper Mustang Muktinath Trek — 12 Days' },
      { value: 'Upper Mustang Overland Jeep Tour', label: 'Upper Mustang Overland Jeep Tour — 12 Days' },
      { value: 'Upper Mustang Tea House Trek', label: 'Upper Mustang Tea House Trek — 16 Days' },
      { value: 'Upper Mustang Tiji Festival Trek', label: 'Upper Mustang Tiji Festival Trek — 12 Days' }
    ]
  },
  {
    label: 'Peak Climbing in Nepal',
    items: [
      { value: 'Chulu Far East Peak Climbing', label: 'Chulu Far East Peak Climbing — 21 Days' },
      { value: 'Chulu west peak climbing', label: 'Chulu West Peak Climbing — 21 Days' },
      { value: 'Dhaulagiri Trek and Dhampus Peak', label: 'Dhaulagiri Trek and Dhampus Peak — 19 Days' },
      { value: 'Island Peak Climbing', label: 'Island Peak Climbing — 12 Days' },
      { value: 'Mt Cholatse Peak', label: 'Mt Cholatse Peak — 20 Days' },
      { value: 'Naya Kang Peak Climb', label: 'Naya Kang Peak Climb — 16 Days' },
      { value: 'Paldor Peak Climbing', label: 'Paldor Peak Climbing — 14 Days' },
      { value: 'Pisang Peak Climbing', label: 'Pisang Peak Climbing — 19 Days' }
    ]
  },
  {
    label: 'Off The Beaten Trails (Dolpo, Makalu, Kanchenjunga)',
    items: [
      { value: 'Dhaulagiri Base Camp Trek - 18 Days', label: 'Dhaulagiri Base Camp Trek — 18 Days' },
      { value: 'Gorilla Trekking', label: 'Gorilla Trekking — 13 Days' },
      { value: 'Kanchenjunga Trek - 24 Days', label: 'Kanchenjunga Trek — 24 Days' },
      { value: 'Lower Dolpo trek - 18 Days', label: 'Lower Dolpo Trek — 18 Days' },
      { value: 'Makalu Base Camp Trek', label: 'Makalu Base Camp Trek — 22 Days' },
      { value: 'Panch Pokhari Trek', label: 'Panch Pokhari Trek — 7 Days' },
      { value: 'Rara Lake Trek', label: 'Rara Lake Trek — 11 Days' },
      { value: 'Rolwaling Trek', label: 'Rolwaling Trek — 13 Days' },
      { value: 'Upper Dolpo Trek', label: 'Upper Dolpo Trek — 25 Days' }
    ]
  },
  {
    label: 'Short & Easy Treks',
    items: [
      { value: 'Annapurna Panorama Trekking', label: 'Annapurna Panorama Trekking — 4 Days' },
      { value: 'Annapurna Royal Trek - Cost and Itinerary', label: 'Annapurna Royal Trek — 8 Days' },
      { value: 'Chisapani Helambu Trek', label: 'Chisapani Helambu Trek — 6 Days' },
      { value: 'Chisapani Nagarkot Hike', label: 'Chisapani Nagarkot Hike — 3 Days' },
      { value: 'Ghale Gaun Village Tour', label: 'Ghale Gaun Village Tour — 4 Days' },
      { value: 'Ghorepani Ghandruk Trek', label: 'Ghorepani Ghandruk Trek — 5 Days' },
      { value: 'Namobuddha Hiking', label: 'Namobuddha Hiking — 6 Days' },
      { value: 'Sirubari Village Tour', label: 'Sirubari Village Tour — 7 Days' },
      { value: 'Sivapuri Hiking', label: 'Sivapuri Hiking — 1 Day' },
      { value: 'Timal Trek', label: 'Timal Trek — 13 Days' }
    ]
  },
  {
    label: 'Expeditions in Nepal',
    items: [
      { value: 'Himlung Himal Expeditions', label: 'Himlung Himal Expeditions — 16 Days' }
    ]
  },
  {
    label: 'Nepal Tours & Safaris',
    items: [
      { value: 'Bardiya National Park Tour', label: 'Bardiya National Park Tour — 5 Days' },
      { value: 'Buddhist Pilgrimage Tour of Nepal', label: 'Buddhist Pilgrimage Tour of Nepal — 9 Days' },
      { value: 'Honeymoon Tour in Nepal', label: 'Honeymoon Tour in Nepal — 11 Days' },
      { value: 'Kathmandu Lumbini Tours', label: 'Kathmandu Lumbini Tours — 6 Days' },
      { value: 'Kathmandu Pokhara Chitwan Lumbini Tour', label: 'Kathmandu Pokhara Chitwan Lumbini Tour — 11 Days' },
      { value: 'Kathmandu Pokhara Ghandruk Tour', label: 'Kathmandu Pokhara Ghandruk Tour — 7 Days' },
      { value: 'Kathmandu Pokhara Lumbini Tours', label: 'Kathmandu Pokhara Lumbini Tours — 7 Days' },
      { value: 'Kathmandu Pokhara Tour', label: 'Kathmandu Pokhara Tour — 5 Days' },
      { value: 'Kathmandu Valley Day Tours', label: 'Kathmandu Valley Day Tours — 1 Day' },
      { value: 'Kathmandu Valley Nagarkot Tour', label: 'Kathmandu Valley Nagarkot Tour — 6 Days' },
      { value: 'Luxury Holiday in Nepal - 7 Days', label: 'Luxury Holiday in Nepal — 7 Days' },
      { value: 'Nepal Experience Tour 10 Days | Kathmandu, Pokhara, Lumbini & Chitwan', label: 'Nepal Experience Tour — 10 Days' },
      { value: 'Nepal Tours Package', label: 'Nepal Tours Package — 19 Days' },
      { value: 'Safari Holiday', label: 'Safari Holiday (Chitwan) — 7 Days' },
      { value: 'Vesak Day & Buddha Jayanti in Lumbini, Nepal', label: 'Vesak Day & Buddha Jayanti in Lumbini, Nepal — 6 Days' }
    ]
  },
  {
    label: 'Bhutan Tours',
    items: [
      { value: 'Bhutan Tour Packages, 5 Nights, 6 Day', label: 'Bhutan Tour Packages (5 Nights, 6 Days)' },
      { value: 'Nepal & Bhutan Himalayan Combo Tour', label: 'Nepal & Bhutan Himalayan Combo Tour — 12 Days' },
      { value: 'Paro & Tiger\'s Nest Express Tour', label: 'Paro & Tiger\'s Nest Express Tour — 3 Days' },
      { value: 'Short Bhutan Cultural Escape (Paro & Thimphu)', label: 'Short Bhutan Cultural Escape (Paro & Thimphu) — 4 Days' },
      { value: 'Bhutan Tsechu Festival & Punakha Journey', label: 'Bhutan Tsechu Festival & Punakha Journey — 7 Days' },
      { value: 'Luxury Bhutan Boutique & Hot-Stone Wellness Tour', label: 'Luxury Bhutan Boutique & Hot-Stone Wellness Tour — 5 Days' }
    ]
  },
  {
    label: 'Tibet Tours',
    items: [
      { value: 'Lhasa to Kathmandu Tour', label: 'Lhasa to Kathmandu Tour — 10 Days' },
      { value: 'Tibet to Nepal Overland Tour', label: 'Tibet to Nepal Overland Tour — 9 Days' },
      { value: 'Mt. Kailash & Lake Mansarovar Yatra (Custom)', label: 'Mt. Kailash & Lake Mansarovar Yatra (Custom)' }
    ]
  },
  {
    label: 'India & Cross-Border Tours',
    items: [
      { value: 'Classic Golden Triangle Tour: Delhi, Agra & Jaipur', label: 'Classic Golden Triangle Tour: Delhi, Agra & Jaipur — 5 Days' },
      { value: 'Varanasi & Sarnath Spiritual Ganges Tour', label: 'Varanasi & Sarnath Spiritual Ganges Tour — 3 Days' },
      { value: 'Royal Rajasthan Heritage: Jaipur, Jodhpur & Udaipur', label: 'Royal Rajasthan Heritage: Jaipur, Jodhpur & Udaipur — 10 Days' },
      { value: 'Sacred Buddhist Pilgrimage: Bodh Gaya, Sarnath & Lumbini', label: 'Sacred Buddhist Pilgrimage: Bodh Gaya, Sarnath & Lumbini — 8 Days' },
      { value: 'Darjeeling & Sikkim Himalayan Cultural Tour', label: 'Darjeeling & Sikkim Himalayan Cultural Tour — 7 Days' },
      { value: 'Leh Ladakh Monasteries & Pangong Lake Expedition', label: 'Leh Ladakh Monasteries & Pangong Lake Expedition — 7 Days' },
      { value: 'Golden Triangle with Ranthambore Bengal Tiger Safari', label: 'Golden Triangle with Ranthambore Bengal Tiger Safari — 7 Days' },
      { value: 'Kerala Backwaters, Munnar Tea Hills & Ayurveda Retreat', label: 'Kerala Backwaters, Munnar Tea Hills & Ayurveda Retreat — 6 Days' },
      { value: 'Best of Nepal & North India Grand Heritage Circuit', label: 'Best of Nepal & North India Grand Heritage Circuit — 12 Days' }
    ]
  },
  {
    label: 'Custom & Direct Consultation',
    items: [
      { value: 'Direct Inquiry with Dil Gurung', label: 'Direct Inquiry with Dil Gurung (Founder)' },
      { value: 'Tailor-Made Custom Himalayan Itinerary', label: 'Tailor-Made Custom Himalayan Itinerary' },
      { value: 'Other / Need Expert Advice', label: 'Other / Need Expert Advice' }
    ]
  }
];

const SEASON_OPTIONS = [
  { value: 'Spring 2027 (Mar – May)', label: 'Spring 2027 (Mar – May)' },
  { value: 'Autumn 2027 (Sep – Nov)', label: 'Autumn 2027 (Sep – Nov)' },
  { value: 'Winter 2026–27 (Dec – Feb)', label: 'Winter 2026–27 (Dec – Feb)' },
  { value: 'March 2027', label: 'March 2027' },
  { value: 'April 2027', label: 'April 2027' },
  { value: 'May 2027', label: 'May 2027' },
  { value: 'September 2027', label: 'September 2027' },
  { value: 'October 2027', label: 'October 2027' },
  { value: 'November 2027', label: 'November 2027' },
  { value: 'Spring 2028 (Mar – May)', label: 'Spring 2028 (Mar – May)' },
  { value: 'Flexible / Open to Advice', label: 'Flexible / Open to Advice' }
];

function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function getTodayIso() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function buildCountryOptionsHtml() {
  const popularHtml = POPULAR_COUNTRIES.map(
    (c) => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`
  ).join('');
  const remaining = ALL_COUNTRIES.filter((c) => !POPULAR_COUNTRIES.includes(c));
  const restHtml = remaining.map(
    (c) => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`
  ).join('');
  return `
    <option value="" disabled selected>Select your country</option>
    <optgroup label="Popular Countries">${popularHtml}</optgroup>
    <optgroup label="All Countries">${restHtml}</optgroup>
  `;
}

function buildPackageOptionsHtml() {
  const groupsHtml = PACKAGE_GROUPS.map((group) => {
    const opts = group.items
      .map((item) => `<option value="${escapeHtml(item.value)}">${escapeHtml(item.label)}</option>`)
      .join('');
    return `<optgroup label="${escapeHtml(group.label)}">${opts}</optgroup>`;
  }).join('');
  return `<option value="" disabled selected>Select your treks or tour package</option>${groupsHtml}`;
}

function buildSeasonOptionsHtml() {
  const opts = SEASON_OPTIONS.map(
    (opt) => `<option value="${escapeHtml(opt.value)}">${escapeHtml(opt.label)}</option>`
  ).join('');
  return `<option value="" disabled selected>Select month or season</option>${opts}`;
}

export function getModalTemplate(trekTitle = '', departureInfo = '') {
  const safeTitle = escapeHtml(trekTitle);
  const safeDeparture = escapeHtml(departureInfo);
  const todayIso = getTodayIso();

  return `
    <div class="modal-card nut-inq-card" role="dialog" aria-modal="true" aria-labelledby="modal-trek-title">
      <button id="modal-close-btn" class="modal-close nut-inq-close" aria-label="Close Inquiry Modal" type="button">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
        </svg>
      </button>

      <!-- Header -->
      <div class="nut-inq-header">
        <h3 id="modal-trek-title" class="nut-inq-title">Plan Your Himalayan Trip</h3>
        <p class="nut-inq-subtitle">
          Get a custom itinerary &amp; quote from our Kathmandu Sherpa team within 2&ndash;4 hours.
        </p>

        <div class="nut-inq-dep-chip" id="inq-departure-tag" style="${safeDeparture ? 'display: inline-flex;' : 'display: none;'}">
          ${safeDeparture ? `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg><span>Departure: ${safeDeparture}</span>` : ''}
        </div>
      </div>

      <!-- Form -->
      <form id="custom-inquiry-form" class="nut-inq-form" action="https://formsubmit.co/${OFFICIAL_EMAIL}" method="POST" novalidate>
        <input type="hidden" name="_captcha" value="false">
        <input type="hidden" name="_template" value="table">
        <input type="hidden" name="_autoresponse" value="Namaste from Nepal Unique Treks & Expeditions! Thank you for inquiring. Founder & Managing Director Dil Gurung and our Senior Expedition Team in Kathmandu have received your details and are preparing your personalized route itinerary, gear list, and quotation. We will reach out within 2–4 hours.">
        <input type="hidden" id="inq-hidden-trek" name="trekTitle" value="${safeTitle}">
        <input type="hidden" id="inq-hidden-departure" name="departureDate" value="${safeDeparture}">
        <input type="hidden" id="inq-date-mode" name="dateMode" value="exact">

        <!-- Row 1: Full Name & Email Address -->
        <div class="nut-inq-grid-2">
          <div class="nut-inq-field">
            <label class="nut-inq-label" for="inq-name">Full Name <span class="req">*</span></label>
            <input type="text" id="inq-name" name="name" class="nut-inq-input nut-inq-input--plain" placeholder="Sarah Jenkins" autocomplete="name" aria-describedby="inq-name-error" required>
            <span class="nut-inq-err" id="inq-name-error" role="alert">Please enter your full name</span>
          </div>

          <div class="nut-inq-field">
            <label class="nut-inq-label" for="inq-email">Email Address <span class="req">*</span></label>
            <input type="email" id="inq-email" name="email" class="nut-inq-input nut-inq-input--plain" placeholder="sarah@example.com" autocomplete="email" aria-describedby="inq-email-error" required>
            <span class="nut-inq-err" id="inq-email-error" role="alert">Please enter a valid email address</span>
          </div>
        </div>

        <!-- Row 2: Country & WhatsApp / Phone -->
        <div class="nut-inq-grid-2">
          <div class="nut-inq-field">
            <label class="nut-inq-label" for="inq-country">Country <span class="req">*</span></label>
            <div class="nut-inq-control nut-inq-select-wrap nut-inq-control--has-icon">
              <span class="nut-inq-icon" aria-hidden="true">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>
              </span>
              <select id="inq-country" name="country" class="nut-inq-select" autocomplete="country-name" aria-describedby="inq-country-error" required>
                ${buildCountryOptionsHtml()}
              </select>
              <span class="nut-inq-chevron" aria-hidden="true">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>
              </span>
            </div>
            <span class="nut-inq-err" id="inq-country-error" role="alert">Please select your country</span>
          </div>

          <div class="nut-inq-field">
            <label class="nut-inq-label" for="inq-phone">WhatsApp / Phone <span class="req">*</span></label>
            <div class="nut-inq-control nut-inq-control--has-icon">
              <span class="nut-inq-icon" aria-hidden="true">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>
              </span>
              <input type="tel" id="inq-phone" name="phone" class="nut-inq-input" placeholder="+1 (555) 000-0000" autocomplete="tel" aria-describedby="inq-phone-error" required>
            </div>
            <span class="nut-inq-err" id="inq-phone-error" role="alert">Please enter a valid WhatsApp or phone number</span>
          </div>
        </div>

        <!-- Row 3: Trek or Tour Package -->
        <div class="nut-inq-field">
          <label class="nut-inq-label" for="inq-package">Trek or Tour Package <span class="req">*</span></label>
          <div class="nut-inq-control nut-inq-select-wrap">
            <select id="inq-package" name="package" class="nut-inq-select nut-inq-select--plain" aria-describedby="inq-package-error" required>
              ${buildPackageOptionsHtml()}
            </select>
            <span class="nut-inq-chevron" aria-hidden="true">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>
            </span>
          </div>
          <span class="nut-inq-err" id="inq-package-error" role="alert">Please select a trek or tour package</span>
        </div>

        <!-- Row 4: Target Travel Dates & Travelers -->
        <div class="nut-inq-grid-2 nut-inq-grid-prefs">
          <div class="nut-inq-field">
            <div class="nut-inq-label-row">
              <label class="nut-inq-label nut-inq-label--inline" id="inq-date-label" for="inq-exact-date">
                <span>Target Travel Dates <span class="req">*</span></span>
              </label>
              <div class="nut-inq-seg" role="tablist" aria-label="Travel date input mode">
                <button type="button" class="nut-inq-seg-btn active" data-date-mode="exact" role="tab" aria-selected="true">Exact Date</button>
                <button type="button" class="nut-inq-seg-btn" data-date-mode="month" role="tab" aria-selected="false">Month / Season</button>
              </div>
            </div>

            <div class="nut-inq-control" id="inq-exact-date-wrap">
              <input type="date" id="inq-exact-date" name="exactDate" class="nut-inq-input nut-inq-input--plain nut-inq-date-input" min="${todayIso}" aria-describedby="inq-date-error">
            </div>

            <div class="nut-inq-control nut-inq-select-wrap" id="inq-season-date-wrap" style="display: none;">
              <select id="inq-season-date" name="seasonDate" class="nut-inq-select nut-inq-select--plain" aria-describedby="inq-date-error" required>
                ${buildSeasonOptionsHtml()}
              </select>
              <span class="nut-inq-chevron" aria-hidden="true">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>
              </span>
            </div>

            <span class="nut-inq-err" id="inq-date-error" role="alert">Please select your target travel date or season</span>
          </div>

          <div class="nut-inq-field nut-inq-field--travelers">
            <div class="nut-inq-label-row nut-inq-label-row--bottom">
              <label class="nut-inq-label nut-inq-label--inline" for="inq-trekkers">Travelers</label>
            </div>
            <div class="nut-inq-control nut-inq-select-wrap nut-inq-control--has-icon">
              <span class="nut-inq-icon" aria-hidden="true">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
              </span>
              <select id="inq-trekkers" name="trekkers" class="nut-inq-select">
                <option value="1 Person (Solo)">1 Person (Solo)</option>
                <option value="2 Persons (Most Popular)" selected>2 Persons (Popular)</option>
                <option value="3–4 Persons (Small Group)">3–4 Persons (Small Group)</option>
                <option value="5–9 Persons (Group Deal)">5–9 Persons (Group Deal)</option>
                <option value="10+ Persons (Large Group)">10+ Persons (Large Group)</option>
              </select>
              <span class="nut-inq-chevron" aria-hidden="true">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>
              </span>
            </div>
          </div>
        </div>

        <!-- Row 5: Message -->
        <div class="nut-inq-field">
          <label class="nut-inq-label" for="inq-notes">
            <span>Your message <span class="nut-inq-opt">(Optional)</span></span>
          </label>
          <textarea id="inq-notes" name="notes" class="nut-inq-textarea" rows="3" placeholder="Share your fitness level, pace preference, or any questions..."></textarea>
        </div>

        <!-- Submit Button & Reassurance -->
        <div class="nut-inq-actions">
          <button type="submit" id="inq-submit-btn" class="nut-inq-submit">
            <span>Send Inquiry &amp; Get Proposal</span>
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>
          </button>

          <p class="nut-inq-reassure">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/></svg>
            <span>No payment required &bull; Free custom route plan</span>
          </p>
        </div>
      </form>

      <!-- Bottom 3-Pillar Trust Bar -->
      <div class="nut-inq-trust-bar">
        <span class="nut-inq-trust-item">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
          <span>2&ndash;4 Hr Response</span>
        </span>
        <span class="nut-inq-trust-item">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="6"/><path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11"/></svg>
          <span>Sherpa Certified</span>
        </span>
        <span class="nut-inq-trust-item">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/></svg>
          <span>No Booking Fees</span>
        </span>
      </div>
    </div>
  `;
}

function matchTitleToOption(title, selectEl) {
  if (!title || !selectEl || title.includes('Leave a Review')) return null;

  const rawNorm = title.toLowerCase().replace(/[^a-z0-9]/g, '');

  for (let i = 0; i < selectEl.options.length; i++) {
    const opt = selectEl.options[i];
    if (!opt.value) continue;
    const optRawVal = opt.value.toLowerCase().replace(/[^a-z0-9]/g, '');
    const optRawText = opt.text.toLowerCase().replace(/[^a-z0-9]/g, '');
    if (rawNorm === optRawVal || rawNorm === optRawText || optRawVal.includes(rawNorm) || rawNorm.includes(optRawVal)) {
      return opt;
    }
  }

  const words = title.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 3);
  for (let i = 0; i < selectEl.options.length; i++) {
    const opt = selectEl.options[i];
    if (!opt.value) continue;
    const optText = opt.text.toLowerCase();
    for (const w of words) {
      if (optText.includes(w)) {
        return opt;
      }
    }
  }

  return null;
}

export function setupInquiryModal() {
  let modalOverlay = document.getElementById('inquiry-modal');

  if (!modalOverlay) {
    modalOverlay = document.createElement('div');
    modalOverlay.id = 'inquiry-modal';
    modalOverlay.className = 'modal-overlay';
    modalOverlay.style.display = 'none';
    modalOverlay.innerHTML = getModalTemplate();
    document.body.appendChild(modalOverlay);
  } else if (!modalOverlay.querySelector('.nut-inq-card')) {
    modalOverlay.className = 'modal-overlay';
    modalOverlay.style.display = 'none';
    modalOverlay.innerHTML = getModalTemplate();
  }

  let lastFocusedEl = null;

  const getEl = (id) => modalOverlay.querySelector(`#${id}`);

  const closeAllDropdowns = (exceptWrap = null) => {
    modalOverlay.querySelectorAll('.nut-inq-select-wrap.is-open').forEach((wrap) => {
      if (wrap === exceptWrap) return;
      wrap.classList.remove('is-open');
      const trig = wrap.querySelector('.nut-inq-select-trigger');
      if (trig) trig.setAttribute('aria-expanded', 'false');
    });
  };

  const syncCustomDropdown = (selectEl) => {
    if (!selectEl || !selectEl.parentElement) return;
    const wrap = selectEl.parentElement;
    const labelEl = wrap.querySelector('.nut-inq-select-value');
    const menuEl = wrap.querySelector('.nut-inq-menu-list');
    const idx = selectEl.selectedIndex;
    const opt = idx >= 0 && selectEl.options ? selectEl.options[idx] : null;
    const isPlaceholder = !opt || !opt.value;

    if (labelEl) {
      labelEl.textContent = opt ? opt.textContent.trim() : '';
      labelEl.classList.toggle('is-placeholder', isPlaceholder);
    }

    if (menuEl) {
      menuEl.querySelectorAll('.nut-inq-menu-item').forEach((itemBtn) => {
        const isSel = itemBtn.getAttribute('data-value') === selectEl.value && Boolean(selectEl.value);
        itemBtn.classList.toggle('is-selected', isSel);
        itemBtn.setAttribute('aria-selected', isSel ? 'true' : 'false');
      });
    }
  };

  const renderDropdownOptions = (selectEl, listEl, query = '') => {
    if (!selectEl || !listEl) return;
    const q = query.trim().toLowerCase();
    const parts = [];
    let matchCount = 0;

    const appendOption = (opt) => {
      if (opt.disabled && !opt.value) return;
      const text = opt.textContent.trim();
      if (q && !text.toLowerCase().includes(q) && !opt.value.toLowerCase().includes(q)) {
        return;
      }
      matchCount += 1;
      const isSelected = selectEl.value === opt.value && Boolean(opt.value);
      const splitIdx = text.lastIndexOf(' — ');
      const mainText = splitIdx > -1 ? text.slice(0, splitIdx) : text;
      const metaText = splitIdx > -1 ? text.slice(splitIdx + 3) : '';
      parts.push(`
        <button
          type="button"
          class="nut-inq-menu-item${isSelected ? ' is-selected' : ''}"
          role="option"
          aria-selected="${isSelected ? 'true' : 'false'}"
          data-value="${escapeHtml(opt.value)}"
        >
          <span class="nut-inq-menu-item-label">${escapeHtml(mainText)}</span>
          ${metaText ? `<span class="nut-inq-menu-item-meta">${escapeHtml(metaText)}</span>` : ''}
          <svg class="nut-inq-menu-check" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>
        </button>
      `);
    };

    Array.from(selectEl.children).forEach((child) => {
      if (child.tagName === 'OPTGROUP') {
        const groupLabel = child.getAttribute('label') || '';
        const groupOpts = Array.from(child.children).filter((o) => {
          if (o.disabled && !o.value) return false;
          if (!q) return true;
          const t = o.textContent.trim().toLowerCase();
          return t.includes(q) || o.value.toLowerCase().includes(q) || groupLabel.toLowerCase().includes(q);
        });
        if (groupOpts.length) {
          parts.push(`<div class="nut-inq-menu-group">${escapeHtml(groupLabel)}</div>`);
          groupOpts.forEach((o) => {
            matchCount += 1;
            const text = o.textContent.trim();
            const isSelected = selectEl.value === o.value && Boolean(o.value);
            const splitIdx = text.lastIndexOf(' — ');
            const mainText = splitIdx > -1 ? text.slice(0, splitIdx) : text;
            const metaText = splitIdx > -1 ? text.slice(splitIdx + 3) : '';
            parts.push(`
              <button
                type="button"
                class="nut-inq-menu-item${isSelected ? ' is-selected' : ''}"
                role="option"
                aria-selected="${isSelected ? 'true' : 'false'}"
                data-value="${escapeHtml(o.value)}"
              >
                <span class="nut-inq-menu-item-label">${escapeHtml(mainText)}</span>
                ${metaText ? `<span class="nut-inq-menu-item-meta">${escapeHtml(metaText)}</span>` : ''}
                <svg class="nut-inq-menu-check" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>
              </button>
            `);
          });
        }
      } else if (child.tagName === 'OPTION') {
        appendOption(child);
      }
    });

    if (!matchCount) {
      parts.push(`<div class="nut-inq-menu-empty">No matching options found</div>`);
    }

    listEl.innerHTML = parts.join('');
  };

  const setupCustomDropdown = (selectEl, { searchable = false, searchPlaceholder = 'Search...', placement = 'down' } = {}) => {
    if (!selectEl || !selectEl.parentElement) return;
    const wrap = selectEl.parentElement;

    if (wrap.dataset.customReady === '1') {
      const listEl = wrap.querySelector('.nut-inq-menu-list');
      const searchInput = wrap.querySelector('.nut-inq-menu-search-input');
      renderDropdownOptions(selectEl, listEl, searchInput ? searchInput.value : '');
      syncCustomDropdown(selectEl);
      return;
    }

    wrap.dataset.customReady = '1';
    wrap.classList.add('has-nut-custom-select');
    if (placement === 'up') wrap.classList.add('nut-inq-select-wrap--up');

    selectEl.tabIndex = -1;
    selectEl.setAttribute('aria-hidden', 'true');
    selectEl.classList.add('nut-inq-native-hidden');

    const triggerBtn = document.createElement('button');
    triggerBtn.type = 'button';
    triggerBtn.className = 'nut-inq-select-trigger';
    triggerBtn.setAttribute('aria-haspopup', 'listbox');
    triggerBtn.setAttribute('aria-expanded', 'false');
    if (selectEl.id) triggerBtn.setAttribute('data-for', selectEl.id);

    const valSpan = document.createElement('span');
    valSpan.className = 'nut-inq-select-value';
    triggerBtn.appendChild(valSpan);

    const menu = document.createElement('div');
    menu.className = `nut-inq-menu${placement === 'up' ? ' nut-inq-menu--up' : ''}`;
    menu.setAttribute('role', 'listbox');

    if (searchable) {
      const searchBox = document.createElement('div');
      searchBox.className = 'nut-inq-menu-search';
      searchBox.innerHTML = `
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
        <input type="search" class="nut-inq-menu-search-input" placeholder="${escapeHtml(searchPlaceholder)}" aria-label="${escapeHtml(searchPlaceholder)}" autocomplete="off">
      `;
      menu.appendChild(searchBox);
    }

    const listEl = document.createElement('div');
    listEl.className = 'nut-inq-menu-list';
    menu.appendChild(listEl);

    wrap.insertBefore(triggerBtn, selectEl);
    wrap.appendChild(menu);

    const searchInput = menu.querySelector('.nut-inq-menu-search-input');
    renderDropdownOptions(selectEl, listEl, '');
    syncCustomDropdown(selectEl);

    triggerBtn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      const willOpen = !wrap.classList.contains('is-open');
      closeAllDropdowns(wrap);
      wrap.classList.toggle('is-open', willOpen);
      triggerBtn.setAttribute('aria-expanded', willOpen ? 'true' : 'false');

      if (willOpen) {
        if (searchInput) {
          searchInput.value = '';
          renderDropdownOptions(selectEl, listEl, '');
          setTimeout(() => searchInput.focus(), 20);
        } else {
          const selItem = listEl.querySelector('.nut-inq-menu-item.is-selected');
          if (selItem) selItem.scrollIntoView({ block: 'nearest' });
        }
      }
    });

    if (searchInput) {
      searchInput.addEventListener('click', (e) => e.stopPropagation());
      searchInput.addEventListener('input', () => {
        renderDropdownOptions(selectEl, listEl, searchInput.value);
      });
    }

    listEl.addEventListener('click', (e) => {
      const itemBtn = e.target.closest('.nut-inq-menu-item');
      if (!itemBtn) return;
      e.preventDefault();
      e.stopPropagation();
      const nextVal = itemBtn.getAttribute('data-value') || '';
      selectEl.value = nextVal;
      selectEl.dispatchEvent(new Event('change', { bubbles: true }));
      syncCustomDropdown(selectEl);
      closeAllDropdowns();
      triggerBtn.focus();
    });

    selectEl.addEventListener('change', () => {
      syncCustomDropdown(selectEl);
    });
  };

  const setDateMode = (mode) => {
    const normalized = mode === 'month' ? 'month' : 'exact';
    const modeInput = getEl('inq-date-mode');
    const exactWrap = getEl('inq-exact-date-wrap');
    const seasonWrap = getEl('inq-season-date-wrap');
    const dateLabel = getEl('inq-date-label');
    const dateErr = getEl('inq-date-error');
    const exactInput = getEl('inq-exact-date');
    const seasonSelect = getEl('inq-season-date');

    closeAllDropdowns();
    if (modeInput) modeInput.value = normalized;
    if (exactWrap) exactWrap.style.display = normalized === 'exact' ? 'flex' : 'none';
    if (seasonWrap) seasonWrap.style.display = normalized === 'month' ? 'flex' : 'none';
    if (dateLabel) {
      dateLabel.setAttribute('for', normalized === 'exact' ? 'inq-exact-date' : 'inq-season-date');
    }
    if (exactInput) exactInput.classList.remove('has-error');
    if (seasonSelect) seasonSelect.classList.remove('has-error');
    if (dateErr) dateErr.style.display = 'none';

    modalOverlay.querySelectorAll('.nut-inq-seg-btn').forEach((btn) => {
      const isActive = btn.getAttribute('data-date-mode') === normalized;
      btn.classList.toggle('active', isActive);
      btn.setAttribute('aria-selected', isActive ? 'true' : 'false');
    });

    if (normalized === 'month' && seasonSelect) {
      setupCustomDropdown(seasonSelect, { searchable: false, placement: 'up' });
      syncCustomDropdown(seasonSelect);
    }
  };

  const clearFormErrors = () => {
    modalOverlay.querySelectorAll('.has-error').forEach((el) => {
      el.classList.remove('has-error');
      el.removeAttribute('aria-invalid');
    });
    modalOverlay.querySelectorAll('.nut-inq-err').forEach((el) => {
      el.style.display = 'none';
    });
    const submitErrBanner = getEl('inq-submit-error');
    if (submitErrBanner) {
      submitErrBanner.style.display = 'none';
      submitErrBanner.innerHTML = '';
    }
  };

  const bindInteractiveControls = () => {
    const packageSelect = getEl('inq-package');
    const countrySelect = getEl('inq-country');
    const seasonSelect = getEl('inq-season-date');
    const trekkersSelect = getEl('inq-trekkers');

    if (countrySelect) {
      setupCustomDropdown(countrySelect, {
        searchable: true,
        searchPlaceholder: 'Search country...',
        placement: 'down'
      });
    }
    if (packageSelect) {
      setupCustomDropdown(packageSelect, {
        searchable: true,
        searchPlaceholder: 'Search 136+ treks & tours...',
        placement: 'down'
      });
    }
    if (seasonSelect) {
      setupCustomDropdown(seasonSelect, {
        searchable: false,
        placement: 'up'
      });
    }
    if (trekkersSelect) {
      setupCustomDropdown(trekkersSelect, {
        searchable: false,
        placement: 'up'
      });
    }

    if (packageSelect) {
      packageSelect.addEventListener('change', () => {
        const hiddenTrekInput = getEl('inq-hidden-trek');
        if (hiddenTrekInput && packageSelect.value) {
          hiddenTrekInput.value = packageSelect.value;
        }
      });
    }

    modalOverlay.querySelectorAll('.nut-inq-seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        setDateMode(btn.getAttribute('data-date-mode'));
      });
    });

    if (modalOverlay.dataset.delegateReady !== '1') {
      modalOverlay.dataset.delegateReady = '1';
      modalOverlay.addEventListener('click', (e) => {
        const lbl = e.target.closest('label[for]');
        if (lbl && modalOverlay.contains(lbl)) {
          const targetId = lbl.getAttribute('for');
          const customTrig = targetId ? modalOverlay.querySelector(`.nut-inq-select-trigger[data-for="${targetId}"]`) : null;
          if (customTrig) {
            e.preventDefault();
            customTrig.click();
            return;
          }
        }
        if (!e.target.closest('.nut-inq-select-wrap')) {
          closeAllDropdowns();
        }
      });
    }
  };

  const openModal = (title = '', departure = '') => {
    lastFocusedEl = document.activeElement instanceof HTMLElement ? document.activeElement : null;

    let displayTitle = String(title || '').trim();
    if (/^(inquire about:|book \/ inquire:)/i.test(displayTitle)) {
      displayTitle = displayTitle.replace(/^(inquire about:|book \/ inquire:)\s*/i, '').trim();
    }

    const modalTitle = getEl('modal-trek-title');
    const hiddenTrekInput = getEl('inq-hidden-trek');
    const departureTag = getEl('inq-departure-tag');
    const hiddenDepartureInput = getEl('inq-hidden-departure');
    const packageSelect = getEl('inq-package');
    const exactDateInput = getEl('inq-exact-date');
    const seasonSelect = getEl('inq-season-date');

    if (hiddenTrekInput) hiddenTrekInput.value = displayTitle || 'Custom Himalayan Trip';
    if (modalTitle) {
      modalTitle.textContent = displayTitle.toLowerCase().includes('dil gurung')
        ? 'Inquire Directly with Dil Gurung'
        : 'Plan Your Himalayan Trip';
    }

    if (departureTag) {
      if (departure) {
        departureTag.innerHTML = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg><span>Departure: ${escapeHtml(departure)}</span>`;
        departureTag.style.display = 'inline-flex';
        if (hiddenDepartureInput) hiddenDepartureInput.value = departure;
        if (/^\d{4}-\d{2}-\d{2}$/.test(departure) && exactDateInput) {
          setDateMode('exact');
          exactDateInput.value = departure;
        } else if (seasonSelect) {
          setDateMode('month');
          const existing = Array.from(seasonSelect.options).find((o) => o.value === departure);
          if (!existing) {
            const opt = document.createElement('option');
            opt.value = departure;
            opt.text = departure;
            seasonSelect.insertBefore(opt, seasonSelect.options[1] || null);
          }
          seasonSelect.value = departure;
          setupCustomDropdown(seasonSelect, { searchable: false, placement: 'up' });
          syncCustomDropdown(seasonSelect);
        }
      } else {
        departureTag.textContent = '';
        departureTag.style.display = 'none';
        if (hiddenDepartureInput) hiddenDepartureInput.value = '';
      }
    }

    if (packageSelect) {
      const isGeneric = !displayTitle || /tailor-made custom/i.test(displayTitle);
      if (!isGeneric) {
        const matchOpt = matchTitleToOption(displayTitle, packageSelect);
        if (matchOpt) {
          packageSelect.value = matchOpt.value;
        } else if (displayTitle.toLowerCase().includes('dil gurung') || displayTitle.toLowerCase().includes('founder')) {
          packageSelect.value = 'Direct Inquiry with Dil Gurung';
        } else {
          const customGroup = packageSelect.querySelector('optgroup:last-of-type') || packageSelect;
          const alreadyExists = Array.from(packageSelect.options).some((o) => o.value === displayTitle);
          if (!alreadyExists) {
            const newOpt = document.createElement('option');
            newOpt.value = displayTitle;
            newOpt.text = displayTitle;
            customGroup.insertBefore(newOpt, customGroup.firstChild);
          }
          packageSelect.value = displayTitle;
        }
      }
      setupCustomDropdown(packageSelect, {
        searchable: true,
        searchPlaceholder: 'Search 136+ treks & tours...',
        placement: 'down'
      });
      syncCustomDropdown(packageSelect);
    }

    const trekkersSelect = getEl('inq-trekkers');
    if (trekkersSelect) {
      setupCustomDropdown(trekkersSelect, { searchable: false, placement: 'up' });
      syncCustomDropdown(trekkersSelect);
    }

    closeAllDropdowns();
    clearFormErrors();

    modalOverlay.style.display = 'flex';
    requestAnimationFrame(() => {
      modalOverlay.classList.add('active');
    });
    document.body.style.overflow = 'hidden';

    setTimeout(() => {
      const nameInput = getEl('inq-name');
      if (nameInput) nameInput.focus();
    }, 100);
  };

  const closeModal = () => {
    closeAllDropdowns();
    modalOverlay.classList.remove('active');
    setTimeout(() => {
      modalOverlay.style.display = 'none';
    }, 200);
    document.body.style.overflow = '';
    if (lastFocusedEl && typeof lastFocusedEl.focus === 'function') {
      lastFocusedEl.focus();
      lastFocusedEl = null;
    }
  };

  const handleFieldInteraction = (e) => {
    const target = e.target;
    if (!target || !target.classList.contains('has-error')) return;
    target.classList.remove('has-error');
    target.removeAttribute('aria-invalid');
    const errId = target.getAttribute('aria-describedby') || `${target.id}-error`;
    const errEl = errId ? getEl(errId) : null;
    if (errEl) errEl.style.display = 'none';
  };
  modalOverlay.addEventListener('input', handleFieldInteraction);
  modalOverlay.addEventListener('change', handleFieldInteraction);

  document.addEventListener('click', (e) => {
    if (e.target.closest('.play-video-trigger, .video-card, .video-story-card, .video-thumb-card, .video-review-card, [data-video-src], [data-video-url]')) {
      return;
    }

    const closeTrigger = e.target.closest('.modal-close, #modal-close-btn, #close-inquiry-modal, #inq-success-close-btn');
    if (closeTrigger && modalOverlay.contains(closeTrigger)) {
      closeModal();
      return;
    }

    if (e.target === modalOverlay) {
      closeModal();
      return;
    }

    const btn = e.target.closest([
      '.open-inquiry-btn',
      '.open-inquiry-modal-btn',
      '.open-inquiry-modal-trigger',
      '.btn-journey-pill',
      '.btn-book-now',
      '#btn-select-private-date',
      '.btn-leave-review',
      '.founder-badge-link',
      '.founder-read-bio-btn',
      '.mega-talk-pill',
      '.mobile-drawer-cta',
      '[data-inquiry-type]'
    ].join(', '));

    if (btn) {
      e.preventDefault();

      let title = btn.getAttribute('data-trek-title') || btn.getAttribute('data-inquiry-type');
      let departureInfo = '';

      const depRow = btn.closest('.departure-item-row');
      if (depRow) {
        const depTitleEl = depRow.querySelector('.departure-title');
        const depPriceEl = depRow.querySelector('.departure-price');
        if (depTitleEl) {
          departureInfo = depTitleEl.textContent.trim();
          if (depPriceEl) departureInfo += ` (${depPriceEl.textContent.trim()})`;
        }
      }

      if (!title) {
        const pageH1 = document.querySelector('h1');
        const h1Text = pageH1 ? pageH1.textContent.trim().replace(/\s+/g, ' ') : '';
        const isGenericHeroH1 = !h1Text || h1Text.length > 55 || /local trekking agency/i.test(h1Text);
        title = isGenericHeroH1 ? '' : h1Text;
      }

      const inquiryMessage = btn.getAttribute('data-inquiry-message');
      const inquiryNotes = getEl('inq-notes');
      if (inquiryMessage && inquiryNotes) {
        inquiryNotes.value = inquiryMessage;
      }

      openModal(title, departureInfo);
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modalOverlay.classList.contains('active')) {
      const openWrap = modalOverlay.querySelector('.nut-inq-select-wrap.is-open');
      if (openWrap) {
        closeAllDropdowns();
        const trig = openWrap.querySelector('.nut-inq-select-trigger');
        if (trig) trig.focus();
        return;
      }
      closeModal();
    }
  });

  const markFieldInvalid = (el, errorId) => {
    if (!el) return;
    el.classList.add('has-error');
    el.setAttribute('aria-invalid', 'true');
    const errEl = getEl(errorId);
    if (errEl) errEl.style.display = 'block';
  };

  const attachFormSubmit = () => {
    const inquiryForm = modalOverlay.querySelector('#custom-inquiry-form') || modalOverlay.querySelector('form');
    if (!inquiryForm) return;

    inquiryForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      clearFormErrors();

      const nameEl = getEl('inq-name');
      const emailEl = getEl('inq-email');
      const countryEl = getEl('inq-country');
      const phoneEl = getEl('inq-phone');
      const packageEl = getEl('inq-package');
      const dateModeEl = getEl('inq-date-mode');
      const exactDateEl = getEl('inq-exact-date');
      const seasonDateEl = getEl('inq-season-date');
      const trekkersEl = getEl('inq-trekkers');
      const notesEl = getEl('inq-notes');
      const hiddenTrekEl = getEl('inq-hidden-trek');
      const hiddenDepEl = getEl('inq-hidden-departure');
      const submitBtn = getEl('inq-submit-btn');

      let isValid = true;
      let firstInvalid = null;

      const nameVal = nameEl ? nameEl.value.trim() : '';
      if (!nameVal || nameVal.length < 2) {
        isValid = false;
        markFieldInvalid(nameEl, 'inq-name-error');
        if (!firstInvalid) firstInvalid = nameEl;
      }

      const emailVal = emailEl ? emailEl.value.trim() : '';
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailVal || !emailRegex.test(emailVal)) {
        isValid = false;
        markFieldInvalid(emailEl, 'inq-email-error');
        if (!firstInvalid) firstInvalid = emailEl;
      }

      const countryVal = countryEl ? countryEl.value.trim() : '';
      if (!countryVal) {
        isValid = false;
        markFieldInvalid(countryEl, 'inq-country-error');
        if (!firstInvalid) firstInvalid = countryEl;
      }

      const phoneVal = phoneEl ? phoneEl.value.trim() : '';
      if (!phoneVal || phoneVal.replace(/\D/g, '').length < 6) {
        isValid = false;
        markFieldInvalid(phoneEl, 'inq-phone-error');
        if (!firstInvalid) firstInvalid = phoneEl;
      }

      const packageVal = packageEl ? packageEl.value.trim() : '';
      if (!packageVal) {
        isValid = false;
        markFieldInvalid(packageEl, 'inq-package-error');
        if (!firstInvalid) firstInvalid = packageEl;
      }

      const dateMode = dateModeEl ? dateModeEl.value : 'exact';
      const targetDate = dateMode === 'exact'
        ? (exactDateEl ? exactDateEl.value.trim() : '')
        : (seasonDateEl ? seasonDateEl.value.trim() : '');

      if (!targetDate) {
        isValid = false;
        const activeDateEl = dateMode === 'exact' ? exactDateEl : seasonDateEl;
        markFieldInvalid(activeDateEl, 'inq-date-error');
        if (!firstInvalid) firstInvalid = activeDateEl;
      }

      if (!isValid) {
        if (firstInvalid) {
          const customTrig = firstInvalid.parentElement && firstInvalid.parentElement.querySelector('.nut-inq-select-trigger');
          (customTrig || firstInvalid).focus();
        }
        return;
      }

      const selectedPackage = packageVal || (hiddenTrekEl && hiddenTrekEl.value) || 'Custom Himalayan Trip';
      const departureDate = hiddenDepEl ? hiddenDepEl.value : '';
      const trekkers = trekkersEl && trekkersEl.value ? trekkersEl.value : '2 Persons (Most Popular)';
      const notes = notesEl ? notesEl.value.trim() : '';

      try {
        localStorage.setItem(
          'nepal_unique_last_inquiry',
          JSON.stringify({
            trekTitle: selectedPackage,
            departureDate,
            dateMode,
            targetDate,
            country: countryVal,
            name: nameVal,
            email: emailVal,
            phone: phoneVal,
            trekkers,
            notes,
            submittedAt: new Date().toISOString()
          })
        );
      } catch (_err) {}

      const originalBtnHtml = submitBtn ? submitBtn.innerHTML : '';
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.innerHTML = `
          <span class="nut-inq-spinner" aria-hidden="true"></span>
          <span>Sending Your Inquiry...</span>
        `;
      }

      const waSummary =
        `Namaste Nepal Unique Treks! I just sent a trip inquiry on your website.\n\n` +
        `• Name: ${nameVal}\n` +
        `• Country: ${countryVal}\n` +
        `• Trip: ${selectedPackage}\n` +
        `• Target Travel Dates (${dateMode === 'exact' ? 'Exact Date' : 'Month / Season'}): ${targetDate}\n` +
        `• Travelers: ${trekkers}\n` +
        (notes ? `• Notes: ${notes}\n` : '');

      const waUrl = `https://wa.me/9779851023285?text=${encodeURIComponent(waSummary)}`;

      const emailPayload = {
        'Trip / Package': selectedPackage,
        'Full Name': nameVal,
        'Email Address': emailVal,
        'Country': countryVal,
        'WhatsApp / Phone': phoneVal,
        'Target Travel Dates': `${targetDate} (${dateMode === 'exact' ? 'Exact Date' : 'Month / Season'})`,
        'Travelers': trekkers,
        'Your Message': notes || 'None provided',
        'Source Page': window.location.href,
        'Submitted At (NPT)': `${new Date().toLocaleString('en-US', { timeZone: 'Asia/Kathmandu' })} (NPT)`,
        _subject: `[Trip Proposal Inquiry] ${selectedPackage} - ${nameVal}`,
        _replyto: emailVal,
        _template: 'table',
        _captcha: 'false'
      };

      const slugMatch = window.location.pathname.match(/\/(?:trek|tour)\/([a-z0-9-]+)\/?/i);
      const derivedPackageSlug = slugMatch ? slugMatch[1].toLowerCase() : undefined;

      let refCode = '';
      let finalWaUrl = waUrl;
      let shouldSendFormSubmit = true;
      let apiRes = null;

      try {
        apiRes = await apiRequest('/public/inquiries', {
          method: 'POST',
          body: JSON.stringify({
            name: nameVal,
            email: emailVal,
            phone: phoneVal,
            travelersLabel: trekkers,
            preferredDate: targetDate || departureDate || 'Flexible',
            subject: `Inquiry: ${selectedPackage}`.slice(0, 255),
            message: notes.length >= 3 ? notes : (notes ? `Quick trip inquiry for ${selectedPackage} (${notes})` : `Quick trip inquiry for ${selectedPackage}`),
            packageSlug: derivedPackageSlug,
            packageTitle: selectedPackage.slice(0, 255),
            source: 'MODAL',
            sourceUrl: window.location.href,
            customPlanJson: {
              country: countryVal,
              dateMode,
              targetDate,
              travelers: trekkers
            },
            clientEmailFallback: true
          })
        });
        if (apiRes && apiRes.referenceCode) refCode = apiRes.referenceCode;
        if (apiRes && apiRes.whatsappUrl) finalWaUrl = apiRes.whatsappUrl;
        if (apiRes && apiRes.emailSent) shouldSendFormSubmit = false;
      } catch (err) {
        console.error('Backend inquiry submission failed:', err);
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.innerHTML = originalBtnHtml;
        }
        let errBanner = getEl('inq-submit-error');
        if (!errBanner) {
          errBanner = document.createElement('div');
          errBanner.id = 'inq-submit-error';
          errBanner.className = 'nut-inq-submit-error';
          errBanner.setAttribute('role', 'alert');
          const actionsWrap = inquiryForm.querySelector('.nut-inq-actions');
          if (actionsWrap) {
            actionsWrap.insertBefore(errBanner, actionsWrap.firstChild);
          } else {
            inquiryForm.appendChild(errBanner);
          }
        }
        const rawErr = (err && err.message) ? err.message : 'Unable to reach our booking server right now.';
        errBanner.innerHTML = `<span>Could not save your inquiry on the server: ${escapeHtml(rawErr)} Please try again or <a href="${escapeHtml(waUrl)}" target="_blank" rel="noopener noreferrer">message us on WhatsApp</a>.</span>`;
        errBanner.style.display = 'flex';
        return;
      }

      if (shouldSendFormSubmit) {
        try {
          fetch(`https://formsubmit.co/ajax/${OFFICIAL_EMAIL}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
            body: JSON.stringify(emailPayload)
          }).catch((err) => console.warn('Dispatch note:', err));
        } catch (_err) {}
      }

      const card = inquiryForm.closest('.modal-card');
      if (!card) {
        alert(`Thank you! Your inquiry${refCode ? ` (${refCode})` : ''} has been submitted. Dil Gurung will contact you shortly.`);
        closeModal();
        inquiryForm.reset();
        return;
      }

      card.innerHTML = `
        <button id="modal-close-btn" class="modal-close nut-inq-close" aria-label="Close Inquiry Modal" type="button">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
          </svg>
        </button>
        <div class="nut-inq-success">
          <div class="nut-inq-success-icon">
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#176B4B" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <polyline points="20 6 9 17 4 12"/>
            </svg>
          </div>
          <h3 class="nut-inq-success-title">Proposal Request Sent! Namaste, ${escapeHtml(nameVal)}</h3>
          <p class="nut-inq-success-desc">
            Dil Gurung and our Kathmandu team have received your inquiry. Expect your custom itinerary &amp; confirmed quote within <strong>2&ndash;4 hours</strong>.
          </p>
          ${refCode ? `<div class="nut-inq-ref-pill">Reference: <strong>${escapeHtml(refCode)}</strong></div>` : ''}

          <div class="nut-inq-summary-box">
            <div class="nut-inq-summary-row"><span>Package</span><strong>${escapeHtml(selectedPackage)}</strong></div>
            <div class="nut-inq-summary-row"><span>Target Dates</span><strong>${escapeHtml(targetDate)}</strong></div>
            <div class="nut-inq-summary-row"><span>Travelers</span><strong>${escapeHtml(trekkers)}</strong></div>
            <div class="nut-inq-summary-row"><span>Country</span><strong>${escapeHtml(countryVal)}</strong></div>
          </div>

          <div class="nut-inq-success-actions">
            <a href="${escapeHtml(finalWaUrl)}" target="_blank" rel="noopener noreferrer" class="nut-inq-submit" style="text-decoration: none;">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12.04 2c-5.46 0-9.91 4.45-9.91 9.91 0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.816 9.816 0 0 0 12.04 2z"/></svg>
              <span>Chat on WhatsApp for Instant Reply</span>
            </a>
            <button type="button" id="inq-success-done-btn" class="nut-inq-back-btn">
              Close &amp; Back to Page
            </button>
          </div>
          <div class="nut-inq-success-foot">
            Direct Phone / WhatsApp: <a href="tel:${OFFICIAL_PHONE}">${OFFICIAL_PHONE_DISPLAY}</a> &bull; Email: <a href="mailto:${OFFICIAL_EMAIL}">${OFFICIAL_EMAIL}</a>
          </div>
        </div>
      `;

      const doneBtn = card.querySelector('#inq-success-done-btn');
      if (doneBtn) {
        doneBtn.addEventListener('click', () => {
          closeModal();
          setTimeout(() => {
            modalOverlay.innerHTML = getModalTemplate();
            bindInteractiveControls();
            attachFormSubmit();
          }, 260);
        });
      }
    });
  };

  bindInteractiveControls();
  attachFormSubmit();

  if (typeof window !== 'undefined' && ['#inquiry-modal', '#book', '#inquire'].includes(window.location.hash)) {
    const pageH1 = document.querySelector('h1');
    const autoTitle = pageH1 && pageH1.textContent.trim() ? pageH1.textContent.trim() : '';
    openModal(autoTitle);
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', setupInquiryModal);
} else {
  setupInquiryModal();
}
