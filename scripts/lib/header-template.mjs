export function inferActiveNavSection(relPath = '') {
  const norm = relPath.split('\\').join('/').replace(/^\/+/, '');
  if (!norm || norm === 'index.html') return null;
  if (norm.startsWith('india-tour-packages')) return 'destinations';
  if (norm.startsWith('trek/') || norm.startsWith('nepal-trekking-packages')) return 'treks';
  if (norm.startsWith('tibet-tour-packages')) return 'destinations';
  if (norm.startsWith('bhutan-tour-packages')) return 'destinations';
  if (norm.startsWith('tour/') || norm.startsWith('nepal-tour-packages')) return 'tours';
  if (
    norm.includes('-region-treks') ||
    norm.startsWith('trekking-regions-nepal') ||
    norm.startsWith('restricted-area-treks-nepal') ||
    norm.startsWith('peak-climbing-nepal')
  ) {
    return 'regions';
  }
  if (
    norm.startsWith('nepal-travel-guide') ||
    norm.startsWith('nepal-visa') ||
    norm.startsWith('equipment-checklist') ||
    norm.startsWith('travel-insurance') ||
    norm.startsWith('recommended-medical-kit')
  ) {
    return 'guide';
  }
  if (
    norm.startsWith('about.html') ||
    norm.startsWith('team') ||
    norm.startsWith('careers.html') ||
    norm.startsWith('reviews.html') ||
    norm.startsWith('contact.html') ||
    norm.startsWith('custom-plan.html') ||
    norm.startsWith('legal') ||
    norm.startsWith('terms-and-conditions.html')
  ) {
    return 'company';
  }
  if (norm.startsWith('blog')) return 'blog';
  return null;
}

export function renderSiteHeader(rootPrefix = '', options = {}) {
  const p = rootPrefix;
  const active = options.activeSection ?? inferActiveNavSection(options.relPath || '');
  const ctaLabel =
    active === 'treks' ? 'Book Trek' :
    active === 'tours' ? 'Book Tour' :
    'Book Trip';
  const navCls = (key) => (active === key ? 'nav-link active' : 'nav-link');

  return `<header class="main-header">
    <div class="container flex-between">
      <a href="${p}index.html" class="logo-brand" aria-label="Nepal Unique Treks">
        <img src="${p}images/logo.png" alt="Nepal Unique Treks Logo">
      </a>

      <!-- Mobile Header Quick Actions & Hamburger -->
      <div class="mobile-header-actions">
        <div class="currency-switcher currency-switcher--mobile" data-currency-switcher>
          <button type="button" class="currency-switcher-btn" aria-haspopup="listbox" aria-expanded="false" aria-label="Select currency">
            <span class="currency-switcher-code" data-currency-active-label>USD ($)</span>
            <svg class="currency-switcher-caret" width="10" height="6" viewBox="0 0 10 6" fill="none" aria-hidden="true"><path d="M1 1L5 5L9 1" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>
          </button>
          <div class="currency-switcher-menu" role="listbox" aria-label="Currency options"></div>
        </div>
        <button type="button" class="mobile-header-book-btn open-inquiry-btn" data-trek-title="Tailor-Made Custom Himalayan Itinerary" aria-label="${ctaLabel}">
          <span>Book</span>
        </button>
        <button class="mobile-nav-toggle" aria-label="Toggle navigation" aria-expanded="false">
          <span class="hamburger-bar"></span>
          <span class="hamburger-bar"></span>
          <span class="hamburger-bar"></span>
        </button>
      </div>

      <!-- Navigation Links -->
      <nav>
        <ul class="nav-menu">
          <!-- Destinations Dropdown (Nepal, India, Tibet, Bhutan) -->
          <li class="nav-item-dropdown nav-destinations-item">
            <div class="nav-link-row">
              <span class="${navCls('destinations')}">Destinations <span class="nav-link-arrow-desktop"><svg width="10" height="6" viewBox="0 0 10 6" fill="none"><path d="M1 1L5 5L9 1" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></span></span>
              <button type="button" class="mobile-dropdown-arrow" aria-label="Toggle Destinations submenu"><svg width="12" height="12" viewBox="0 0 12 12" fill="none"><path d="M2.5 4.5L6 8L9.5 4.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
            </div>
            <div class="nav-dropdown-menu nav-destinations-menu">
              <div class="nav-dest-sidebar" role="tablist" aria-label="Destinations">
                <button type="button" class="nav-dest-country active" data-dest-target="dest-panel-nepal" role="tab" aria-selected="true" aria-controls="dest-panel-nepal">
                  <span>Nepal</span>
                  <svg class="nav-submenu-arrow" width="6" height="10" viewBox="0 0 6 10" fill="none" aria-hidden="true"><path d="M1 1L5 5L1 9" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>
                </button>
                <button type="button" class="nav-dest-country" data-dest-target="dest-panel-india" role="tab" aria-selected="false" aria-controls="dest-panel-india">
                  <span>India</span>
                  <svg class="nav-submenu-arrow" width="6" height="10" viewBox="0 0 6 10" fill="none" aria-hidden="true"><path d="M1 1L5 5L1 9" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>
                </button>
                <button type="button" class="nav-dest-country" data-dest-target="dest-panel-tibet" role="tab" aria-selected="false" aria-controls="dest-panel-tibet">
                  <span>Tibet</span>
                  <svg class="nav-submenu-arrow" width="6" height="10" viewBox="0 0 6 10" fill="none" aria-hidden="true"><path d="M1 1L5 5L1 9" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>
                </button>
                <button type="button" class="nav-dest-country" data-dest-target="dest-panel-bhutan" role="tab" aria-selected="false" aria-controls="dest-panel-bhutan">
                  <span>Bhutan</span>
                  <svg class="nav-submenu-arrow" width="6" height="10" viewBox="0 0 6 10" fill="none" aria-hidden="true"><path d="M1 1L5 5L1 9" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>
                </button>
              </div>

              <div class="nav-dest-panels">
                <!-- Nepal -->
                <div class="nav-dest-panel active" id="dest-panel-nepal" role="tabpanel">
                  <div class="nav-submenu-heading">Nepal Packages</div>
                  <a href="${p}nepal-trekking-packages/" class="nav-dropdown-link-rich">
                    <div class="nav-dropdown-rich-title">Nepal Trekking Packages</div>
                    <div class="nav-dropdown-rich-sub">Himalayan treks across Everest, Annapurna &amp; more</div>
                  </a>
                  <a href="${p}nepal-tour-packages/" class="nav-dropdown-link-rich">
                    <div class="nav-dropdown-rich-title">Nepal Tour Packages</div>
                    <div class="nav-dropdown-rich-sub">Cultural heritage, wildlife safari &amp; heli tours</div>
                  </a>
                </div>

                <!-- India -->
                <div class="nav-dest-panel" id="dest-panel-india" role="tabpanel">
                  <div class="nav-submenu-heading">India Packages</div>
                  <a href="${p}india-tour-packages/" class="nav-dropdown-link-rich">
                    <div class="nav-dropdown-rich-title">India Tour Packages</div>
                    <div class="nav-dropdown-rich-sub">Golden Triangle, Varanasi, Buddhist Circuit, Sikkim &amp; Ladakh</div>
                  </a>
                </div>

                <!-- Tibet -->
                <div class="nav-dest-panel" id="dest-panel-tibet" role="tabpanel">
                  <div class="nav-submenu-heading">Tibet Packages</div>
                  <a href="${p}tour/lhasa-to-kathmandu-tour/" class="nav-dropdown-link-rich">
                    <div class="nav-dropdown-rich-title">Lhasa to Kathmandu Tour</div>
                    <div class="nav-dropdown-rich-sub">Potala Palace, Jokhang Temple, Sera &amp; Drepung cultural journey</div>
                  </a>
                  <a href="${p}tour/tibet-to-nepal-overland-tour/" class="nav-dropdown-link-rich">
                    <div class="nav-dropdown-rich-title">Tibet to Nepal Overland Tour (9 Days)</div>
                    <div class="nav-dropdown-rich-sub">Lhasa, Yamdrok Lake, Everest Base Camp North &amp; Kathmandu</div>
                  </a>
                </div>

                <!-- Bhutan -->
                <div class="nav-dest-panel" id="dest-panel-bhutan" role="tabpanel">
                  <div class="nav-submenu-heading">Bhutan Packages</div>
                  <a href="${p}bhutan-tour-packages/" class="nav-dropdown-link-rich">
                    <div class="nav-dropdown-rich-title">Bhutan Tour Packages</div>
                    <div class="nav-dropdown-rich-sub">All Bhutan tours, SDF &amp; visa guide, Paro, Thimphu &amp; Punakha</div>
                  </a>
                  <a href="${p}tour/bhutan-tour-packages/" class="nav-dropdown-link-rich">
                    <div class="nav-dropdown-rich-title">Bhutan Tour Package (6 Days)</div>
                    <div class="nav-dropdown-rich-sub">Paro, Tiger's Nest, Thimphu &amp; Punakha cultural journey</div>
                  </a>
                </div>
              </div>
            </div>
          </li>

          <!-- Mega Menu Dropdown for Nepal Treks -->
          <li class="nav-item-dropdown mega-nav-item">
            <div class="nav-link-row">
              <a href="${p}nepal-trekking-packages/" class="${navCls('treks')}">Nepal Treks <span class="nav-link-arrow-desktop"><svg width="10" height="6" viewBox="0 0 10 6" fill="none"><path d="M1 1L5 5L9 1" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></span></a>
              <button type="button" class="mobile-dropdown-arrow" aria-label="Toggle Nepal Treks submenu"><svg width="12" height="12" viewBox="0 0 12 12" fill="none"><path d="M2.5 4.5L6 8L9.5 4.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
            </div>
            <!-- Mobile Accordion Menu for Nepal Treks -->
            <div class="mobile-accordion-menu">
              <a href="${p}nepal-trekking-packages/" class="mobile-accordion-overview-link">Explore All 34+ Trek Packages
                →</a>
              <div class="mobile-accordion-group-title">Popular Himalayan Treks</div>
              <a href="${p}trek/mera-peak-climbing/" class="nav-dropdown-link"><span>Mera Peak Climbing</span> <span
                  class="days-badge">18 DAYS</span></a>
              <a href="${p}trek/everest-base-camp-trek/" class="nav-dropdown-link"><span>Everest Base Camp Trek</span> <span
                  class="days-badge">14 DAYS</span></a>
              <a href="${p}trek/everest-base-camp-luxury-trek/" class="nav-dropdown-link"><span>Everest Base Camp Luxury
                  Trek</span> <span class="days-badge">12 DAYS</span></a>
              <a href="${p}trek/luxury-ghorepani-ghandruk-trek/" class="nav-dropdown-link"><span>Luxury Ghorepani Ghandruk
                  Trek</span> <span class="days-badge">10 DAYS</span></a>
              <a href="${p}trek/everest-base-camp-with-cho-la-pass-trek/" class="nav-dropdown-link"><span>EBC with Cho La
                  Pass Trek</span> <span class="days-badge">18 DAYS</span></a>
              <a href="${p}trek/annapurna-circuit-trek/" class="nav-dropdown-link"><span>Annapurna Circuit Trek</span> <span
                  class="days-badge">13 DAYS</span></a>
              <a href="${p}trek/manaslu-circuit-trek/" class="nav-dropdown-link"><span>Manaslu Circuit Trek</span> <span
                  class="days-badge">13 DAYS</span></a>
              <a href="${p}trek/annapurna-base-camp-trek/" class="nav-dropdown-link"><span>Annapurna Base Camp Trek</span>
                <span class="days-badge">12 DAYS</span></a>
              <a href="${p}trek/langtang-valley-trek/" class="nav-dropdown-link"><span>Langtang Valley Trek</span> <span
                  class="days-badge">8 DAYS</span></a>
              <a href="${p}trek/ghorepani-poon-hill-trek/" class="nav-dropdown-link"><span>Ghorepani Poon Hill Trek</span>
                <span class="days-badge">4 DAYS</span></a>
              <a href="${p}trek/mardi-himal-trek/" class="nav-dropdown-link"><span>Mardi Base Camp Trek</span> <span
                  class="days-badge">6 DAYS</span></a>
              <a href="${p}trek/everest-three-passes-trek/" class="nav-dropdown-link"><span>Everest Three Passes Trek</span>
                <span class="days-badge">19 DAYS</span></a>
              <a href="${p}trek/kanchenjunga-base-camp-trek/" class="nav-dropdown-link"><span>Kanchenjunga Circuit
                  Trek</span> <span class="days-badge">18 DAYS</span></a>
            </div>
            <div class="mega-menu-dropdown">
              <div class="mega-menu-container">

                <!-- Left Sidebar Navigation -->
                <div class="mega-menu-sidebar">
                  <div class="mega-sidebar-item active" data-target="tab-popular">Popular Treks in Nepal</div>
                  <div class="mega-sidebar-item" data-target="tab-annapurna">Annapurna</div>
                  <div class="mega-sidebar-item" data-target="tab-everest">Everest</div>
                  <div class="mega-sidebar-item" data-target="tab-manaslu">Manaslu</div>
                  <div class="mega-sidebar-item" data-target="tab-langtang">Langtang</div>
                  <div class="mega-sidebar-item" data-target="tab-kanchenjunga">Kanchenjunga</div>
                  <div class="mega-sidebar-item" data-target="tab-dolpo">Dolpo</div>
                  <div class="mega-sidebar-item" data-target="tab-makalu">Makalu</div>
                  <div class="mega-sidebar-item" data-target="tab-rolwaling">Rolwaling</div>
                  <div class="mega-sidebar-item" data-target="tab-farwest">Far West</div>
                  <div class="mega-sidebar-item" data-target="tab-ganesh">Ganesh Himal</div>
                </div>

                <!-- Right Content Area -->
                <div class="mega-menu-content-wrap">
                  <div class="mega-top-bar">
                    <span class="mega-top-badge"><span class="mega-pulse-dot"></span> 34+ Handcrafted Packages</span>
                    <div class="mega-top-actions">
                      <a href="${p}nepal-trekking-packages/" class="mega-view-all-link">View All Treks →</a>
                      <button class="mega-talk-pill open-inquiry-btn">Confused? Let's Talk ↗</button>
                    </div>
                  </div>

                  <!-- Tab 1: Popular Treks in Nepal (Default 4-Column Grid) -->
                  <div class="mega-tab-content active" id="tab-popular">
                    <div class="mega-content-grid">
                      <div class="mega-col">
                        <div class="mega-col-title">Two weeks Trek</div>
                        <a href="${p}trek/everest-base-camp-trek/" class="mega-trek-link"><span>Everest Base Camp
                            Trek</span> <span class="days-badge">14 DAYS</span></a>
                        <a href="${p}trek/manaslu-circuit-trek/" class="mega-trek-link"><span>Manaslu Circuit Trek</span>
                          <span class="days-badge">13 DAYS</span></a>
                        <a href="${p}trek/annapurna-circuit-trek/" class="mega-trek-link"><span>Annapurna Circuit
                            Trek</span> <span class="days-badge">13 DAYS</span></a>
                        <a href="${p}trek/annapurna-base-camp-trek/" class="mega-trek-link"><span>Annapurna Base Camp
                            Trek</span> <span class="days-badge">12 DAYS</span></a>
                      </div>

                      <div class="mega-col">
                        <div class="mega-col-title">One week Treks</div>
                        <a href="${p}trek/langtang-valley-trek/" class="mega-trek-link"><span>Langtang Valley Trek</span>
                          <span class="days-badge">8 DAYS</span></a>
                        <a href="${p}trek/ghorepani-poon-hill-trek/" class="mega-trek-link"><span>Ghorepani Poon Hill
                            Trek</span> <span class="days-badge">4 DAYS</span></a>
                        <a href="${p}trek/mardi-himal-trek/" class="mega-trek-link"><span>Mardi Base Camp Trek</span> <span
                            class="days-badge">6 DAYS</span></a>
                        <a href="${p}trek/everest-view-trek/" class="mega-trek-link"><span>Everest View Trek</span> <span
                            class="days-badge">7 DAYS</span></a>
                      </div>

                      <div class="mega-col">
                        <div class="mega-col-title">Remote and Unexplored</div>
                        <a href="${p}trek/kanchenjunga-base-camp-trek/" class="mega-trek-link"><span>Kanchenjunga Circuit
                            Trek</span> <span class="days-badge">18 DAYS</span></a>
                        <a href="${p}trek/manaslu-tsum-valley-trek/" class="mega-trek-link"><span>Manaslu Tsum Valley
                            Trek</span> <span class="days-badge">18 DAYS</span></a>
                        <a href="${p}trek/nar-phu-valley-trek/" class="mega-trek-link"><span>Narphu Valley Trek</span> <span
                            class="days-badge">16 DAYS</span></a>
                      </div>

                      <div class="mega-col">
                        <div class="mega-col-title">Camping Off the Grid – Extreme Wilderness</div>
                        <a href="${p}trek/dhaulagiri-circuit-trek/" class="mega-trek-link"><span>Dhaulagiri Circuit
                            Trek</span> <span class="days-badge">16 DAYS</span></a>
                        <a href="${p}trek/rolwaling-valley-trek/" class="mega-trek-link"><span>Sherpani Col Pass Trek</span>
                          <span class="days-badge">22 DAYS</span></a>
                        <a href="${p}dolpo-region-treks/" class="mega-trek-link"><span>Upper Dolpo Circuit Trek</span> <span
                            class="days-badge">24 DAYS</span></a>
                      </div>
                    </div>
                  </div>

                  <!-- Tab 2: Annapurna -->
                  <div class="mega-tab-content" id="tab-annapurna">
                    <div class="mega-content-grid">
                      <div class="mega-col">
                        <div class="mega-col-title">Classic Treks</div>
                        <a href="${p}trek/luxury-ghorepani-ghandruk-trek/" class="mega-trek-link"
                          style="color: var(--color-copper-orange); font-weight: 700;"><span>Luxury Ghorepani Ghandruk
                            Trek</span> <span class="days-badge"
                            style="background: var(--color-copper-orange); color: white;">10 DAYS</span></a>
                        <a href="${p}trek/annapurna-base-camp-trek/" class="mega-trek-link"><span>Annapurna Base Camp
                            Trek</span> <span class="days-badge">12 DAYS</span></a>
                        <a href="${p}trek/annapurna-circuit-trek/" class="mega-trek-link"><span>Annapurna Circuit
                            Trek</span> <span class="days-badge">13 DAYS</span></a>
                        <a href="${p}trek/annapurna-circuit-trek-with-tilicho-lake/" class="mega-trek-link"><span>Annapurna
                            Circuit with Tilicho Lake</span> <span class="days-badge">16 DAYS</span></a>
                      </div>
                      <div class="mega-col">
                        <div class="mega-col-title">Short &amp; Panoramic</div>
                        <a href="${p}trek/ghorepani-poon-hill-trek/" class="mega-trek-link"><span>Ghorepani Poon Hill
                            Trek</span> <span class="days-badge">4 DAYS</span></a>
                        <a href="${p}trek/mardi-himal-trek/" class="mega-trek-link"><span>Mardi Himal Ridge Trek</span>
                          <span class="days-badge">6 DAYS</span></a>
                        <a href="${p}trek/annapurna-base-camp-short-trek/" class="mega-trek-link"><span>Annapurna Base Camp
                            Short Trek</span> <span class="days-badge">7 DAYS</span></a>
                      </div>
                    </div>
                  </div>

                  <!-- Tab 3: Everest -->
                  <div class="mega-tab-content" id="tab-everest">
                    <div class="mega-content-grid">
                      <div class="mega-col">
                        <div class="mega-col-title">High Expedition</div>
                        <a href="${p}trek/mera-peak-climbing/" class="mega-trek-link"><span>Mera Peak Climbing</span>
                          <span class="days-badge">18 DAYS</span></a>
                        <a href="${p}trek/everest-base-camp-trek/" class="mega-trek-link"><span>Everest Base Camp
                            Trek</span> <span class="days-badge">14 DAYS</span></a>
                        <a href="${p}trek/everest-base-camp-luxury-trek/" class="mega-trek-link"><span>Everest Base Camp
                            Luxury Trek</span> <span class="days-badge">12 DAYS</span></a>
                        <a href="${p}trek/everest-three-passes-trek/" class="mega-trek-link"><span>Everest Three Passes
                            Trek</span> <span class="days-badge">19 DAYS</span></a>
                        <a href="${p}trek/everest-base-camp-with-cho-la-pass-trek/" class="mega-trek-link"><span>Everest
                            Base Camp with Cho La Pass</span> <span class="days-badge">19 DAYS</span></a>
                      </div>
                      <div class="mega-col">
                        <div class="mega-col-title">Scenic &amp; Cultural</div>
                        <a href="${p}trek/gokyo-lakes-trek/" class="mega-trek-link"><span>Gokyo Lakes Trek</span> <span
                            class="days-badge">12 DAYS</span></a>
                        <a href="${p}trek/everest-view-trek/" class="mega-trek-link"><span>Everest View Trek</span> <span
                            class="days-badge">7 DAYS</span></a>
                        <a href="${p}trek/everest-sherpa-village-trek/" class="mega-trek-link"><span>Everest Sherpa Village
                            Trek</span> <span class="days-badge">8 DAYS</span></a>
                      </div>
                    </div>
                  </div>

                  <!-- Tab 4: Manaslu -->
                  <div class="mega-tab-content" id="tab-manaslu">
                    <div class="mega-content-grid">
                      <div class="mega-col">
                        <div class="mega-col-title">Circuit &amp; Passes</div>
                        <a href="${p}trek/manaslu-circuit-trek/" class="mega-trek-link"><span>Manaslu Circuit Trek</span>
                          <span class="days-badge">13 DAYS</span></a>
                        <a href="${p}trek/manaslu-tsum-valley-trek/" class="mega-trek-link"><span>Manaslu &amp; Tsum Valley
                            Combo</span> <span class="days-badge">18 DAYS</span></a>
                      </div>
                      <div class="mega-col">
                        <div class="mega-col-title">Restricted Valley</div>
                        <a href="${p}trek/tsum-valley-trek/" class="mega-trek-link"><span>Hidden Tsum Valley Trek</span>
                          <span class="days-badge">14 DAYS</span></a>
                      </div>
                    </div>
                  </div>

                  <!-- Tab 5: Langtang -->
                  <div class="mega-tab-content" id="tab-langtang">
                    <div class="mega-content-grid">
                      <div class="mega-col">
                        <div class="mega-col-title">Valley &amp; Lakes</div>
                        <a href="${p}trek/langtang-valley-trek/" class="mega-trek-link"><span>Langtang Valley Trek</span>
                          <span class="days-badge">8 DAYS</span></a>
                        <a href="${p}trek/langtang-gosaikunda-trek/" class="mega-trek-link"><span>Langtang Gosaikunda Lake
                            Trek</span> <span class="days-badge">13 DAYS</span></a>
                      </div>
                      <div class="mega-col">
                        <div class="mega-col-title">Heritage &amp; Ridge</div>
                        <a href="${p}trek/tamang-heritage-trail-trek/" class="mega-trek-link"><span>Tamang Heritage
                            Trail</span> <span class="days-badge">9 DAYS</span></a>
                        <a href="${p}trek/helambu-trek/" class="mega-trek-link"><span>Helambu Circuit Trek</span> <span
                            class="days-badge">6 DAYS</span></a>
                      </div>
                    </div>
                  </div>

                  <!-- Tab 6: Kanchenjunga -->
                  <div class="mega-tab-content" id="tab-kanchenjunga">
                    <div class="mega-content-grid">
                      <div class="mega-col">
                        <div class="mega-col-title">Far Eastern Wilderness</div>
                        <a href="${p}trek/kanchenjunga-base-camp-trek/" class="mega-trek-link"><span>Kanchenjunga Circuit
                            Trek</span> <span class="days-badge">18 DAYS</span></a>
                        <a href="${p}kanchenjunga-region-treks/" class="mega-trek-link"><span>Kanchenjunga North &amp;
                            South</span> <span class="days-badge">22 DAYS</span></a>
                      </div>
                    </div>
                  </div>

                  <!-- Tab 7: Dolpo -->
                  <div class="mega-tab-content" id="tab-dolpo">
                    <div class="mega-content-grid">
                      <div class="mega-col">
                        <div class="mega-col-title">Trans-Himalayan Plateau</div>
                        <a href="${p}dolpo-region-treks/" class="mega-trek-link"><span>Upper Dolpo Circuit Trek</span> <span
                            class="days-badge">24 DAYS</span></a>
                        <a href="${p}dolpo-region-treks/" class="mega-trek-link"><span>Lower Dolpo &amp; Phoksundo Lake</span>
                          <span class="days-badge">15 DAYS</span></a>
                      </div>
                    </div>
                  </div>

                  <!-- Tab 8: Makalu -->
                  <div class="mega-tab-content" id="tab-makalu">
                    <div class="mega-content-grid">
                      <div class="mega-col">
                        <div class="mega-col-title">High Alpine Sanctuary</div>
                        <a href="${p}trek/makalu-base-camp-trek/" class="mega-trek-link"><span>Makalu Base Camp Trek</span>
                          <span class="days-badge">16 DAYS</span></a>
                      </div>
                    </div>
                  </div>

                  <!-- Tab 9: Rolwaling -->
                  <div class="mega-tab-content" id="tab-rolwaling">
                    <div class="mega-content-grid">
                      <div class="mega-col">
                        <div class="mega-col-title">Glacial Pass Expedition</div>
                        <a href="${p}trek/rolwaling-valley-trek/" class="mega-trek-link"><span>Rolwaling &amp; Tashi Lapcha
                            Pass</span> <span class="days-badge">19 DAYS</span></a>
                      </div>
                    </div>
                  </div>

                  <!-- Tab 10: Far West & Mustang -->
                  <div class="mega-tab-content" id="tab-farwest">
                    <div class="mega-content-grid">
                      <div class="mega-col">
                        <div class="mega-col-title">Forbidden Kingdom &amp; Rara</div>
                        <a href="${p}trek/upper-mustang-trek/" class="mega-trek-link"><span>Upper Mustang Kingdom
                            Trek</span> <span class="days-badge">14 DAYS</span></a>
                        <a href="${p}trek/rara-lake-trek/" class="mega-trek-link"><span>Rara Lake Wilderness Trek</span>
                          <span class="days-badge">10 DAYS</span></a>
                      </div>
                    </div>
                  </div>

                  <!-- Tab 11: Ganesh Himal -->
                  <div class="mega-tab-content" id="tab-ganesh">
                    <div class="mega-content-grid">
                      <div class="mega-col">
                        <div class="mega-col-title">Ruby Valley &amp; Foothills</div>
                        <a href="${p}trek/ruby-valley-trek/" class="mega-trek-link"><span>Ganesh Himal Ruby Valley
                            Trek</span> <span class="days-badge">11 DAYS</span></a>
                      </div>
                    </div>
                  </div>

                </div>
              </div>
            </div>
          </li>

          <!-- Standard Tour Packages Dropdown -->
          <li class="nav-item-dropdown">
            <div class="nav-link-row">
              <a href="${p}nepal-tour-packages/" class="${navCls('tours')}">Nepal Tours <span class="nav-link-arrow-desktop"><svg width="10" height="6" viewBox="0 0 10 6" fill="none"><path d="M1 1L5 5L9 1" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></span></a>
              <button type="button" class="mobile-dropdown-arrow" aria-label="Toggle Nepal Tours submenu"><svg width="12" height="12" viewBox="0 0 12 12" fill="none"><path d="M2.5 4.5L6 8L9.5 4.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
            </div>
            <div class="nav-dropdown-menu">
              <a href="${p}tour/kathmandu-pokhara-tour/" class="nav-dropdown-link"><span>Kathmandu Pokhara Tour</span> <span class="days-badge">5 DAYS</span></a>
              <a href="${p}tour/nepal-tours-package/" class="nav-dropdown-link"><span>Best of Nepal Tour</span> <span class="days-badge">8 DAYS</span></a>
              <a href="${p}tour/chitwan-national-park-safari/" class="nav-dropdown-link"><span>Chitwan Jungle Safari</span> <span class="days-badge">4 DAYS</span></a>
              <a href="${p}tour/annapurna-sunrise-view-tour/" class="nav-dropdown-link"><span>Annapurna Sunrise Tour</span> <span class="days-badge">5 DAYS</span></a>
              <a href="${p}tour/kathmandu-lumbini-tours/" class="nav-dropdown-link"><span>Lumbini Buddhist Tour</span> <span class="days-badge">6 DAYS</span></a>
              <a href="${p}tour/everest-base-camp-helicopter-tour/" class="nav-dropdown-link"><span>Everest Helicopter Tour</span> <span class="days-badge">1 DAY</span></a>
              <a href="${p}nepal-tour-packages/" class="dropdown-footer-link"><span>Explore All Tour Packages</span> <span>→</span></a>
            </div>
          </li>

          <!-- Standard Trekking Regions Dropdown -->
          <li class="nav-item-dropdown">
            <div class="nav-link-row">
              <a href="${p}trekking-regions-nepal/" class="${navCls('regions')}">Regions <span class="nav-link-arrow-desktop"><svg width="10" height="6" viewBox="0 0 10 6" fill="none"><path d="M1 1L5 5L9 1" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></span></a>
              <button type="button" class="mobile-dropdown-arrow" aria-label="Toggle Regions submenu"><svg width="12" height="12" viewBox="0 0 12 12" fill="none"><path d="M2.5 4.5L6 8L9.5 4.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
            </div>
            <div class="nav-dropdown-menu dropdown-grid-2col">
              <div>
                <a href="${p}everest-region-treks/" class="nav-dropdown-link">Everest Region Treks</a>
                <a href="${p}annapurna-region-treks/" class="nav-dropdown-link">Annapurna Region Treks</a>
                <a href="${p}langtang-region-treks/" class="nav-dropdown-link">Langtang Region Treks</a>
                <a href="${p}manaslu-region-treks/" class="nav-dropdown-link">Manaslu Region Treks</a>
                <a href="${p}mustang-region-treks/" class="nav-dropdown-link">Mustang Region Treks</a>
                <a href="${p}dolpo-region-treks/" class="nav-dropdown-link">Dolpo Region Treks</a>
              </div>
              <div>
                <a href="${p}kanchenjunga-region-treks/" class="nav-dropdown-link">Kanchenjunga Region Treks</a>
                <a href="${p}ganesh-himal-region-treks/" class="nav-dropdown-link">Ganesh Himal Region Treks</a>
                <a href="${p}makalu-region-treks/" class="nav-dropdown-link">Makalu Region Treks</a>
                <a href="${p}rolwaling-region-treks/" class="nav-dropdown-link">Rolwaling Region Treks</a>
                <a href="${p}restricted-area-treks-nepal/" class="nav-dropdown-link">Restricted Area Treks</a>
                <a href="${p}peak-climbing-nepal/" class="nav-dropdown-link">Peak Climbing in Nepal</a>
              </div>
              <a href="${p}trekking-regions-nepal/" class="dropdown-footer-link"><span>All Trekking Regions Guide</span> <span>→</span></a>
            </div>
          </li>

          <!-- Travel Guide Dropdown -->
          <li class="nav-item-dropdown">
            <div class="nav-link-row">
              <a href="${p}nepal-travel-guide/" class="${navCls('guide')}">Travel Guide <span class="nav-link-arrow-desktop"><svg width="10" height="6" viewBox="0 0 10 6" fill="none"><path d="M1 1L5 5L9 1" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></span></a>
              <button type="button" class="mobile-dropdown-arrow" aria-label="Toggle Travel Guide submenu"><svg width="12" height="12" viewBox="0 0 12 12" fill="none"><path d="M2.5 4.5L6 8L9.5 4.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
            </div>
            <div class="nav-dropdown-menu">
              <a href="${p}nepal-visa/" class="nav-dropdown-link-rich">
                <div class="nav-dropdown-rich-title">Nepal Visa Guide</div>
                <div class="nav-dropdown-rich-sub">On-arrival visa fees &amp; requirements</div>
              </a>
              <a href="${p}equipment-checklist/" class="nav-dropdown-link-rich">
                <div class="nav-dropdown-rich-title">Equipment Checklist</div>
                <div class="nav-dropdown-rich-sub">Layering, gear &amp; packing list</div>
              </a>
              <a href="${p}travel-insurance/" class="nav-dropdown-link-rich">
                <div class="nav-dropdown-rich-title">Travel Insurance</div>
                <div class="nav-dropdown-rich-sub">Emergency evacuation &amp; 6,000m cover</div>
              </a>
              <a href="${p}recommended-medical-kit/" class="nav-dropdown-link-rich">
                <div class="nav-dropdown-rich-title">Medical Kit</div>
                <div class="nav-dropdown-rich-sub">Altitude medication &amp; first-aid essentials</div>
              </a>
              <a href="${p}nepal-travel-guide/" class="dropdown-footer-link"><span>Complete Travel Guide</span> <span>→</span></a>
            </div>
          </li>

          <!-- Company Info Dropdown (Non-page Trigger) -->
          <li class="nav-item-dropdown">
            <div class="nav-link-row">
              <span class="${navCls('company')}">Company Info <span class="nav-link-arrow-desktop"><svg width="10" height="6" viewBox="0 0 10 6" fill="none"><path d="M1 1L5 5L9 1" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></span></span>
              <button type="button" class="mobile-dropdown-arrow" aria-label="Toggle Company Info submenu"><svg width="12" height="12" viewBox="0 0 12 12" fill="none"><path d="M2.5 4.5L6 8L9.5 4.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
            </div>
            <div class="nav-dropdown-menu">
              <a href="${p}about.html" class="nav-dropdown-link-rich">
                <div class="nav-dropdown-rich-title">About Us</div>
                <div class="nav-dropdown-rich-sub">Our Himalayan legacy &amp; values</div>
              </a>
              <a href="${p}team.html" class="nav-dropdown-link-rich">
                <div class="nav-dropdown-rich-title">Our Mountain Team</div>
                <div class="nav-dropdown-rich-sub">Licensed guides &amp; expedition leaders</div>
              </a>
              <a href="${p}careers.html" class="nav-dropdown-link-rich">
                <div class="nav-dropdown-rich-title">Careers &amp; Jobs</div>
                <div class="nav-dropdown-rich-sub">Join our growing team</div>
              </a>
              <a href="${p}reviews.html" class="nav-dropdown-link-rich">
                <div class="nav-dropdown-rich-title">Reviews &amp; Testimonials</div>
                <div class="nav-dropdown-rich-sub">What our global trekkers say</div>
              </a>
              <a href="${p}contact.html" class="nav-dropdown-link-rich">
                <div class="nav-dropdown-rich-title">Contact Us</div>
                <div class="nav-dropdown-rich-sub">Get in touch with our Kathmandu team</div>
              </a>
              <a href="${p}custom-plan.html" class="nav-dropdown-link-rich">
                <div class="nav-dropdown-rich-title">Custom Plan</div>
                <div class="nav-dropdown-rich-sub">Design your tailor-made Himalayan itinerary</div>
              </a>
              <a href="${p}legal/" class="nav-dropdown-link-rich">
                <div class="nav-dropdown-rich-title">Legal Documents &amp; Licenses</div>
                <div class="nav-dropdown-rich-sub">Govt. registrations, TAAN &amp; NRB licenses</div>
              </a>
              <a href="${p}terms-and-conditions.html" class="nav-dropdown-link-rich">
                <div class="nav-dropdown-rich-title">Terms &amp; Conditions</div>
                <div class="nav-dropdown-rich-sub">Booking policies, cancellations &amp; guidelines</div>
              </a>
            </div>
          </li>

          <li><a href="${p}blog/" class="${navCls('blog')}">Blog</a></li>

          <!-- Mobile Drawer Action Strip -->
          <li class="mobile-nav-drawer-actions">
            <button class="btn btn-primary open-inquiry-btn mobile-drawer-cta" data-trek-title="Tailor-Made Custom Himalayan Itinerary">
              <span>${ctaLabel}</span> <span>↗</span>
            </button>
            <a href="https://wa.me/9779851023285" target="_blank" rel="noopener noreferrer" class="mobile-drawer-whatsapp">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                <path
                  d="M12.031 6.172c-3.181 0-5.767 2.586-5.768 5.766-.001 1.298.38 2.27 1.019 3.287l-.582 2.128 2.182-.573c.978.58 1.911.928 3.145.929 3.178 0 5.767-2.587 5.768-5.766.001-3.187-2.575-5.77-5.764-5.771zm3.392 8.244c-.144.405-.837.774-1.17.824-.299.045-.677.063-1.092-.069-.252-.08-.575-.187-.988-.365-1.739-.751-2.874-2.502-2.961-2.617-.087-.116-.708-.94-.708-1.793s.448-1.273.607-1.446c.159-.173.346-.217.462-.217l.332.006c.106.005.249-.04.39.298.144.347.491 1.2.534 1.287.043.087.072.188.014.304-.058.116-.087.188-.173.289l-.26.304c-.087.086-.177.18-.076.354.101.174.449.741.964 1.201.662.591 1.221.774 1.394.86.173.086.275.072.376-.044.101-.116.433-.506.549-.68.116-.173.231-.145.39-.086s1.011.477 1.184.564.289.13.332.202c.045.072.045.419-.099.824z" />
              </svg>
              <span>Chat on WhatsApp</span>
            </a>
            <div class="mobile-drawer-trust-note">
              <span style="display:inline-flex;align-items:center;gap:4px;"><svg width="13" height="13" viewBox="0 0 24 24" fill="#F59E0B" aria-hidden="true"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg> 4.9/5 Rated</span> • <span>Local Guides Since 2014</span> • <span>Thamel Direct</span>
            </div>
          </li>
        </ul>
      </nav>

      <div class="header-desktop-actions">
        <div class="currency-switcher currency-switcher--desktop" data-currency-switcher>
          <button type="button" class="currency-switcher-btn" aria-haspopup="listbox" aria-expanded="false" aria-label="Select currency">
            <span class="currency-switcher-code" data-currency-active-label>USD ($)</span>
            <svg class="currency-switcher-caret" width="10" height="6" viewBox="0 0 10 6" fill="none" aria-hidden="true"><path d="M1 1L5 5L9 1" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>
          </button>
          <div class="currency-switcher-menu" role="listbox" aria-label="Currency options"></div>
        </div>
        <button class="btn btn-primary open-inquiry-btn header-book-trek-btn" data-trek-title="Tailor-Made Custom Himalayan Itinerary">
          <span>${ctaLabel}</span>
          <span class="btn-arrow" aria-hidden="true">↗</span>
        </button>
      </div>
    </div>
  </header>

  <!-- Mobile Navigation Backdrop Overlay -->
  <div class="mobile-nav-backdrop" id="mobile-nav-backdrop" aria-hidden="true"></div>`;
}
