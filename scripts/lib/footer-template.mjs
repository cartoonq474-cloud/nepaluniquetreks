export function renderSiteFooter(rootPrefix = '') {
  const p = rootPrefix;
  return `<footer class="site-footer" id="site-footer" role="contentinfo">
    <!-- Tier 1: Atmospheric Pre-Footer CTA Hero -->
    <div class="footer-cta-band">
      <div class="container footer-cta-container">
        <div class="footer-cta-content">
          <p class="footer-cta-eyebrow">YOUR JOURNEY &middot; YOUR PACE &middot; YOUR HIMALAYAS</p>
          <h2 class="footer-cta-heading">Your Himalayan Adventure <em class="footer-cta-accent">Starts Here.</em></h2>
          <p class="footer-cta-subcopy">Tell us where you dream of walking. Our Kathmandu-based trekking specialists design safe, personalized itineraries backed by local expertise since 2014.</p>
          <div class="footer-cta-actions">
            <a class="footer-btn-gold" href="${p}custom-plan.html">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="m8 3 4 8 5-5 5 15H2L8 3z"/>
              </svg>
              <span>Plan My Trek</span>
              <span aria-hidden="true">&#8594;</span>
            </a>
            <a class="footer-btn-ghost" href="https://wa.me/9779851023285" target="_blank" rel="noopener noreferrer">
              <svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981z"/>
              </svg>
              <span>Talk to a Local Expert</span>
            </a>
          </div>
          <ul class="footer-cta-points" aria-label="Trip guarantees">
            <li><span class="footer-point-check" aria-hidden="true">&#10003;</span> Personalized Itineraries</li>
            <li><span class="footer-point-check" aria-hidden="true">&#10003;</span> Licensed Local Guides</li>
            <li><span class="footer-point-check" aria-hidden="true">&#10003;</span> No-Obligation Inquiry</li>
          </ul>
        </div>
      </div>
    </div>

    <!-- Tier 2: Minimalist 4-Pillar Trust Bar -->
    <div class="footer-trust-bar">
      <div class="container footer-trust-grid">
        <div class="footer-trust-item">
          <span class="footer-trust-icon" aria-hidden="true">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
              <path d="m9 12 2 2 4-4"/>
            </svg>
          </span>
          <div>
            <strong>Government Registered</strong>
            <span>TAAN &amp; NTB licensed since 2014</span>
          </div>
        </div>

        <div class="footer-trust-item">
          <span class="footer-trust-icon" aria-hidden="true">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
              <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
              <circle cx="9" cy="7" r="4"/>
              <path d="M23 21v-2a4 4 0 0 0-3-3.87"/>
              <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
            </svg>
          </span>
          <div>
            <strong>Veteran Local Team</strong>
            <span>Senior Himalayan guides since 2004</span>
          </div>
        </div>

        <div class="footer-trust-item">
          <span class="footer-trust-icon" aria-hidden="true">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
              <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
            </svg>
          </span>
          <div>
            <strong>4.9 / 5 Traveler Rating</strong>
            <span>Verified Google &amp; TripAdvisor reviews</span>
          </div>
        </div>

        <div class="footer-trust-item">
          <span class="footer-trust-icon" aria-hidden="true">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
              <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
              <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
            </svg>
          </span>
          <div>
            <strong>Direct Thamel Support</strong>
            <span>Zero middlemen, transparent terms</span>
          </div>
        </div>
      </div>
    </div>

    <!-- Tier 3: Editorial Navigation Grid -->
    <div class="footer-nav-band">
      <div class="container footer-editorial-grid">
        <div class="footer-brand-col">
          <a class="footer-brand-logo-link" href="${p}index.html" aria-label="Nepal Unique Treks Home">
            <img class="footer-brand-logo" src="${p}images/logo.png" alt="Nepal Unique Treks &amp; Expeditions Logo" width="122" height="80" loading="lazy">
          </a>
          <p class="footer-brand-desc">Authentic, safety-first Himalayan trekking and cultural journeys operated directly from Kathmandu since 2014.</p>
          <ul class="footer-contact-stack">
            <li>
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>
              <span>Thamel, Kathmandu, Nepal</span>
            </li>
            <li>
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>
              <a href="mailto:info@nepaluniquetreks.com">info@nepaluniquetreks.com</a>
            </li>
            <li>
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>
              <a href="tel:+9779851023285">+977 9851023285</a>
            </li>
          </ul>
        </div>

        <nav class="footer-links-col" aria-label="Explore Regions">
          <h3 class="footer-col-heading">
            <button type="button" class="footer-col-toggle" aria-expanded="false" aria-controls="footer-menu-regions">
              <span>Explore Regions</span>
              <span class="footer-col-chevron" aria-hidden="true">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>
              </span>
            </button>
          </h3>
          <div class="footer-links-panel" id="footer-menu-regions">
            <ul class="footer-links-menu">
              <li><a href="${p}everest-region-treks/"><span>Everest Region</span><span class="footer-link-arrow" aria-hidden="true">&#8250;</span></a></li>
              <li><a href="${p}annapurna-region-treks/"><span>Annapurna Region</span><span class="footer-link-arrow" aria-hidden="true">&#8250;</span></a></li>
              <li><a href="${p}langtang-region-treks/"><span>Langtang Region</span><span class="footer-link-arrow" aria-hidden="true">&#8250;</span></a></li>
              <li><a href="${p}manaslu-region-treks/"><span>Manaslu Region</span><span class="footer-link-arrow" aria-hidden="true">&#8250;</span></a></li>
              <li><a href="${p}mustang-region-treks/"><span>Upper Mustang</span><span class="footer-link-arrow" aria-hidden="true">&#8250;</span></a></li>
              <li><a href="${p}nepal-trekking-packages/"><span>All Trekking Packages</span><span class="footer-link-arrow" aria-hidden="true">&#8250;</span></a></li>
            </ul>
          </div>
        </nav>

        <nav class="footer-links-col" aria-label="Popular Treks">
          <h3 class="footer-col-heading">
            <button type="button" class="footer-col-toggle" aria-expanded="false" aria-controls="footer-menu-treks">
              <span>Popular Treks</span>
              <span class="footer-col-chevron" aria-hidden="true">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>
              </span>
            </button>
          </h3>
          <div class="footer-links-panel" id="footer-menu-treks">
            <ul class="footer-links-menu">
              <li><a href="${p}trek/everest-base-camp-trek/"><span>Everest Base Camp Trek</span><span class="footer-link-arrow" aria-hidden="true">&#8250;</span></a></li>
              <li><a href="${p}trek/annapurna-circuit-trek/"><span>Annapurna Circuit Trek</span><span class="footer-link-arrow" aria-hidden="true">&#8250;</span></a></li>
              <li><a href="${p}trek/annapurna-base-camp-trek/"><span>Annapurna Base Camp</span><span class="footer-link-arrow" aria-hidden="true">&#8250;</span></a></li>
              <li><a href="${p}trek/langtang-valley-trek/"><span>Langtang Valley Trek</span><span class="footer-link-arrow" aria-hidden="true">&#8250;</span></a></li>
              <li><a href="${p}trek/manaslu-circuit-trek/"><span>Manaslu Circuit Trek</span><span class="footer-link-arrow" aria-hidden="true">&#8250;</span></a></li>
              <li><a href="${p}peak-climbing-nepal/"><span>Peak Climbing Nepal</span><span class="footer-link-arrow" aria-hidden="true">&#8250;</span></a></li>
            </ul>
          </div>
        </nav>

        <nav class="footer-links-col" aria-label="Plan Your Trip">
          <h3 class="footer-col-heading">
            <button type="button" class="footer-col-toggle" aria-expanded="false" aria-controls="footer-menu-plan">
              <span>Plan Your Trip</span>
              <span class="footer-col-chevron" aria-hidden="true">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>
              </span>
            </button>
          </h3>
          <div class="footer-links-panel" id="footer-menu-plan">
            <ul class="footer-links-menu">
              <li><a href="${p}nepal-travel-guide/"><span>Travel Guide &amp; Permits</span><span class="footer-link-arrow" aria-hidden="true">&#8250;</span></a></li>
              <li><a href="${p}nepal-visa/"><span>Nepal Visa Guide</span><span class="footer-link-arrow" aria-hidden="true">&#8250;</span></a></li>
              <li><a href="${p}travel-insurance/"><span>Travel Insurance</span><span class="footer-link-arrow" aria-hidden="true">&#8250;</span></a></li>
              <li><a href="${p}equipment-checklist/"><span>Equipment Checklist</span><span class="footer-link-arrow" aria-hidden="true">&#8250;</span></a></li>
              <li><a href="${p}recommended-medical-kit/"><span>Health &amp; Medical Kit</span><span class="footer-link-arrow" aria-hidden="true">&#8250;</span></a></li>
              <li><a href="${p}custom-plan.html"><span>Custom Trip Planner</span><span class="footer-link-arrow" aria-hidden="true">&#8250;</span></a></li>
            </ul>
          </div>
        </nav>

        <nav class="footer-links-col" aria-label="Our Company">
          <h3 class="footer-col-heading">
            <button type="button" class="footer-col-toggle" aria-expanded="false" aria-controls="footer-menu-company">
              <span>Our Company</span>
              <span class="footer-col-chevron" aria-hidden="true">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>
              </span>
            </button>
          </h3>
          <div class="footer-links-panel" id="footer-menu-company">
            <ul class="footer-links-menu">
              <li><a href="${p}about.html"><span>About Us</span><span class="footer-link-arrow" aria-hidden="true">&#8250;</span></a></li>
              <li><a href="${p}team.html"><span>Meet Our Team</span><span class="footer-link-arrow" aria-hidden="true">&#8250;</span></a></li>
              <li><a href="${p}reviews.html"><span>Guest Reviews</span><span class="footer-link-arrow" aria-hidden="true">&#8250;</span></a></li>
              <li><a href="${p}blogs.html"><span>Travel Blog</span><span class="footer-link-arrow" aria-hidden="true">&#8250;</span></a></li>
              <li><a href="${p}careers.html"><span>Careers</span><span class="footer-link-arrow" aria-hidden="true">&#8250;</span></a></li>
              <li><a href="${p}legal/"><span>Legal Documents &amp; Licenses</span><span class="footer-link-arrow" aria-hidden="true">&#8250;</span></a></li>
              <li><a href="${p}contact.html"><span>Contact Office</span><span class="footer-link-arrow" aria-hidden="true">&#8250;</span></a></li>
            </ul>
          </div>
        </nav>
      </div>
    </div>

    <!-- Tier 4A: Clean Affiliations & Traveler Ratings Strip -->
    <div class="footer-affiliations-band">
      <div class="container footer-affiliations-row">
        <div class="footer-affiliations-left">
          <span class="footer-affiliations-label">REGISTRATIONS &amp; AFFILIATIONS</span>
          <div class="footer-associations-logos">
            <a href="https://www.tourism.gov.np/" target="_blank" rel="noopener noreferrer" title="Government of Nepal — Ministry of Culture, Tourism &amp; Civil Aviation">
              <img src="${p}images/associations/nepal-government.svg" alt="Government of Nepal" width="38" height="32" loading="lazy">
            </a>
            <a href="https://ntb.gov.np/" target="_blank" rel="noopener noreferrer" title="Nepal Tourism Board (NTB)">
              <img src="${p}images/associations/nepal-tourism-board.svg" alt="Nepal Tourism Board" width="68" height="32" loading="lazy">
            </a>
            <a href="https://www.taan.org.np/" target="_blank" rel="noopener noreferrer" title="Trekking Agencies' Association of Nepal (TAAN)">
              <img src="${p}images/associations/taan.svg" alt="TAAN" width="24" height="32" loading="lazy">
            </a>
            <a href="https://www.nepalmountaineering.org/" target="_blank" rel="noopener noreferrer" title="Nepal Mountaineering Association (NMA)">
              <img src="${p}images/trust/nma.png" alt="Nepal Mountaineering Association" width="32" height="32" loading="lazy">
            </a>
            <a href="https://keepnepal.org/" target="_blank" rel="noopener noreferrer" title="Kathmandu Environmental Education Project (KEEP)">
              <img src="${p}images/associations/keep.svg" alt="KEEP Nepal Clean" width="24" height="32" loading="lazy">
            </a>
            <a href="https://travelife.info/" target="_blank" rel="noopener noreferrer" title="Travelife Sustainability Partner">
              <img src="${p}images/associations/travelife.svg" alt="Travelife Partner" width="74" height="30" loading="lazy">
            </a>
            <a href="https://www.gteanepal.org/" target="_blank" rel="noopener noreferrer" title="Gurung Tourism Entrepreneurs' Association, Nepal (GTEAN) — Gandaki Province">
              <img src="${p}images/associations/gtean.png" alt="Gurung Tourism Entrepreneurs' Association (GTEAN)" width="32" height="32" loading="lazy">
            </a>
            <a href="https://www.vitofnepal.org.np/" target="_blank" rel="noopener noreferrer" title="Village Tourism Promotion Forum Nepal (VITOF-Nepal)">
              <img src="${p}images/associations/vitof-nepal.png" alt="Village Tourism Promotion Forum Nepal (VITOF-Nepal)" width="49" height="32" loading="lazy">
            </a>
          </div>
        </div>

        <div class="footer-ratings-right">
          <a href="${p}reviews.html" class="footer-rating-chip" aria-label="View Google Reviews 4.9 out of 5">
            <span class="footer-google-badge" aria-hidden="true">
              <svg width="15" height="15" viewBox="0 0 24 24" aria-hidden="true">
                <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"/>
                <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.11 0-5.74-2.1-6.68-4.93H1.41v3.15C3.39 21.32 7.42 24 12 24z"/>
                <path fill="#FBBC05" d="M5.32 14.27c-.24-.72-.38-1.49-.38-2.27s.14-1.53.38-2.27V6.58H1.41C.51 8.37 0 10.13 0 12s.51 3.63 1.41 5.42l3.91-3.15z"/>
                <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.42 0 3.39 2.68 1.41 6.58l3.91 3.15c.94-2.83 3.57-4.98 6.68-4.98z"/>
              </svg>
            </span>
            <div>
              <strong>4.9 / 5 <span class="footer-chip-stars" aria-hidden="true">&#9733;&#9733;&#9733;&#9733;&#9733;</span></strong>
              <span>Google Verified Reviews</span>
            </div>
          </a>
          <a href="${p}reviews.html" class="footer-rating-chip" aria-label="View Tripadvisor Excellence Reviews">
            <span class="footer-ta-badge" aria-hidden="true">
              <svg width="26" height="26" viewBox="0 0 32 32" aria-hidden="true">
                <circle cx="16" cy="16" r="16" fill="#34E0A1"/>
                <path fill="#000000" fill-rule="nonzero" d="M25.8824268,12.8786482 L27.8131566,10.778073 L23.5315909,10.778073 C21.3881395,9.31391346 18.7995111,8.46118829 15.9999552,8.46118829 C13.2039423,8.46118829 10.6225347,9.3157523 8.48262639,10.778073 L4.19034164,10.778073 L6.12107146,12.8786482 C4.93762544,13.958402 4.19572359,15.5137408 4.19572359,17.2406741 C4.19572359,20.4996692 6.83799208,23.1418929 10.0969872,23.1418929 C11.6451501,23.1418929 13.0556247,22.5448103 14.1086033,21.568704 L16,23.6281521 L17.8913967,21.5704979 C18.9443753,22.5466043 20.3530559,23.1418929 21.9012188,23.1418929 C25.1602139,23.1418929 27.8060255,20.4996692 27.8060255,17.2406741 C27.8077747,15.5119468 27.0659177,13.9566529 25.8824268,12.8786482 Z M10.0987364,21.2343951 C7.89267494,21.2343951 6.1050153,19.4467355 6.1050153,17.2406741 C6.1050153,15.0346127 7.89271979,13.2469082 10.0987364,13.2469082 C12.3047529,13.2469082 14.0924574,15.0346127 14.0924574,17.2406741 C14.0924574,19.4467355 12.3047529,21.2343951 10.0987364,21.2343951 Z M16.0017491,17.1244688 C16.0017491,14.4965073 14.0907083,12.2404386 11.568233,11.2768453 C12.9322435,10.7065379 14.4285602,10.3901241 15.9999552,10.3901241 C17.5713501,10.3901241 19.0694159,10.7065379 20.4334712,11.2768453 C17.9128348,12.2422326 16.0017491,14.4965522 16.0017491,17.1244688 Z M21.9030128,21.2343951 C19.6969513,21.2343951 17.9092469,19.4467355 17.9092469,17.2406741 C17.9092469,15.0346127 19.6969513,13.2469082 21.9030128,13.2469082 C24.1090742,13.2469082 25.8967338,15.0346127 25.8967338,17.2406741 C25.8967338,19.4467355 24.1090293,21.2343951 21.9030128,21.2343951 Z M21.9030128,15.145436 C20.746342,15.145436 19.8095687,16.0822093 19.8095687,17.2388801 C19.8095687,18.3955061 20.746342,19.3322794 21.9030128,19.3322794 C23.0596387,19.3322794 23.996412,18.3955061 23.996412,17.2388801 C23.9963672,16.0840033 23.0596387,15.145436 21.9030128,15.145436 Z M12.1921356,17.2406741 C12.1921356,18.3973001 11.2553623,19.3340734 10.0987364,19.3340734 C8.9421104,19.3340734 8.0053371,18.3973001 8.0053371,17.2406741 C8.0053371,16.0840033 8.9421104,15.1472274 10.0987364,15.1472274 C11.2553623,15.145436 12.1921356,16.0840033 12.1921356,17.2406741 Z"/>
              </svg>
            </span>
            <div>
              <strong>Excellence <span class="footer-chip-stars" aria-hidden="true">&#9733;&#9733;&#9733;&#9733;&#9733;</span></strong>
              <span>Tripadvisor Verified</span>
            </div>
          </a>
          <a href="${p}reviews.html" class="footer-rating-chip" aria-label="View Facebook Verified Reviews 5.0 out of 5">
            <span class="footer-fb-badge" aria-hidden="true">
              <svg width="26" height="26" viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="12" cy="12" r="12" fill="#1877F2"/>
                <path fill="#ffffff" d="M16.671 15.469l.532-3.47h-3.328V9.748c0-.949.465-1.874 1.956-1.874h1.514V4.92s-1.374-.235-2.686-.235c-2.741 0-4.533 1.662-4.533 4.669v2.645H7.078v3.47h3.048v8.385a12.1 12.1 0 0 0 3.749 0v-8.385h2.796z"/>
              </svg>
            </span>
            <div>
              <strong>5.0 / 5 <span class="footer-chip-stars" aria-hidden="true">&#9733;&#9733;&#9733;&#9733;&#9733;</span></strong>
              <span>Facebook Verified Reviews</span>
            </div>
          </a>
        </div>
      </div>
    </div>

    <!-- Tier 4B: Minimalist Legal & Social Base -->
    <div class="footer-bottom-strip">
      <div class="container footer-bottom-container">
        <div class="footer-bottom-left">
          &copy; 2026 Nepal Unique Treks &amp; Expeditions (P.) Ltd. All Rights Reserved.
        </div>

        <nav class="footer-bottom-center" aria-label="Legal and Utility Links">
          <a href="${p}legal/">Legal &amp; Licenses</a>
          <span class="footer-bottom-sep" aria-hidden="true">&middot;</span>
          <a href="${p}privacy-policy.html">Privacy Policy</a>
          <span class="footer-bottom-sep" aria-hidden="true">&middot;</span>
          <a href="${p}terms-and-conditions.html">Terms &amp; Conditions</a>
          <span class="footer-bottom-sep" aria-hidden="true">&middot;</span>
          <a href="${p}contact.html">Contact Us</a>
        </nav>

        <div class="footer-legal-right">
          <div class="footer-social-row" aria-label="Social Media">
            <a href="https://www.facebook.com/nepaluniquetreks" target="_blank" rel="noopener noreferrer" class="footer-social-circle" aria-label="Facebook">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/></svg>
            </a>
            <a href="https://www.instagram.com/nepaluniquetreks/?hl=en" target="_blank" rel="noopener noreferrer" class="footer-social-circle" aria-label="Instagram">
              <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true"><defs><radialGradient id="footer-ig-grad" cx="30%" cy="107%" r="150%"><stop offset="0%" stop-color="#fdf497"/><stop offset="5%" stop-color="#fdf497"/><stop offset="45%" stop-color="#fd5949"/><stop offset="60%" stop-color="#d6249f"/><stop offset="90%" stop-color="#285AEB"/></radialGradient></defs><path fill="url(#footer-ig-grad)" d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/></svg>
            </a>
            <a href="https://www.youtube.com/@nepaluniquetreks" target="_blank" rel="noopener noreferrer" class="footer-social-circle" aria-label="YouTube">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/></svg>
            </a>
            <a href="https://www.linkedin.com/in/nepaluniquetreks/" target="_blank" rel="noopener noreferrer" class="footer-social-circle" aria-label="LinkedIn">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.79-1.75-1.764s.784-1.764 1.75-1.764 1.75.79 1.75 1.764-.783 1.764-1.75 1.764zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z"/></svg>
            </a>
            <a href="https://twitter.com/nepalunique" target="_blank" rel="noopener noreferrer" class="footer-social-circle" aria-label="X (Twitter)">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>
            </a>
          </div>
          <button type="button" class="footer-back-to-top" aria-label="Back to top" onclick="window.scrollTo({ top: 0, behavior: 'smooth' });">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m18 15-6-6-6 6"/></svg>
            <span class="footer-back-to-top-label">Top</span>
          </button>
        </div>
      </div>
    </div>
    <a
      class="floating-whatsapp-btn"
      href="https://wa.me/9779851023285?text=Hello%20Nepal%20Unique%20Treks%2C%20I%20would%20like%20to%20inquire%20about%20a%20trek."
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with Nepal Unique Treks on WhatsApp"
      title="Chat on WhatsApp"
    >
      <svg width="30" height="30" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M12.031 2c-5.516 0-9.969 4.453-9.969 9.969 0 1.766.469 3.484 1.344 5L2 22l5.141-1.344c1.469.797 3.125 1.219 4.89 1.219 5.516 0 9.969-4.453 9.969-9.969S17.547 2 12.031 2zm5.813 14.125c-.25.703-1.438 1.344-2 1.422-.516.078-1.172.109-1.891-.125-.438-.141-.984-.328-1.688-.641-2.969-1.281-4.906-4.266-5.047-4.453-.141-.203-1.203-1.609-1.203-3.063s.766-2.172 1.031-2.469c.266-.297.578-.375.781-.375.188 0 .391.016.563.016.172 0 .422-.063.656.5.25.594.844 2.047.922 2.203.078.156.125.328.031.531-.094.203-.156.328-.297.5-.156.172-.313.391-.453.516-.141.156-.297.313-.125.609.172.297.766 1.266 1.641 2.047 1.125 1 2.078 1.313 2.375 1.469.297.141.469.125.641-.078.172-.203.75-.875.953-1.172.203-.297.406-.25.672-.156.281.094 1.734.813 2.031.969.297.156.5.219.578.344.078.125.078.734-.172 1.438z"/>
      </svg>
    </a>
  </footer>`;
}
