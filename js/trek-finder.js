/**
 * Interactive Trek Finder & Search Filter (Full-Bleed Photo Card Design)
 */
import { renderPhotoPackageCard } from './package-card.js';

const resolveImageUrl = (image) => {
  if (/^https?:\/\//i.test(image)) return image;
  const cleanPath = image.replace(/^(?:\.\.\/)+/, '').replace(/^\/+/, '');
  const rootUrl = new URL(import.meta.url);
  rootUrl.pathname = rootUrl.pathname.replace(/\/(?:js|assets)\/[^/]+$/, '/');
  return new URL(cleanPath, rootUrl).href;
};

export const sampleTreks = [
  {
    id: "dhaulagiri-circuit-trek",
    slug: "dhaulagiri-circuit-trek",
    title: "Dhaulagiri Circuit Trek",
    region: "annapurna",
    subregion: "Myagdi & Kali Gandaki Valley",
    durationDays: 18,
    difficulty: "challenging",
    maxAltitudeM: 5360,
    basePriceUSD: 2650,
    reviews: 34,
    summary: "Wilderness high-altitude expedition circuit crossing French Pass (5,360m) and Dhampus Pass (5,250m) with supported camping at Dhaulagiri Base Camp.",
    bestSeason: ["spring", "autumn"],
    image: "images/packages/treks/annapurna/dhaulagiri-base-camp-trek-18-days.jpg",
    tags: ["EXPEDITION CAMPING", "HIGH PASSES", "REMOTE WILDERNESS", "CHALLENGING"]
  },
  {
    id: "pikey-peak-trek",
    slug: "pikey-peak-trek",
    title: "Pikey Peak Trek",
    region: "everest",
    subregion: "Lower Everest / Solukhumbu",
    durationDays: 9,
    difficulty: "moderate",
    maxAltitudeM: 4065,
    basePriceUSD: 890,
    reviews: 41,
    summary: "Overland Himalayan trek via Dhap to Pikey Peak (4,065m) for sunrise views of Everest, Kanchenjunga & Makalu, visiting ancient Sherpa villages & monasteries.",
    bestSeason: ["spring", "autumn"],
    image: "images/treks/pikey-peak/pikey-peak-himalayan-sunrise-01.jpg",
    tags: ["PANORAMA", "SHERPA CULTURE", "OVERLAND", "EASY-MODERATE"]
  },
  {
    id: "ebc-trek",
    slug: "everest-base-camp-trek",
    title: "Everest Base Camp Trek",
    region: "everest",
    subregion: "Solukhumbu, Everest Region",
    durationDays: 15,
    difficulty: "challenging",
    maxAltitudeM: 5545,
    basePriceUSD: 1395,
    reviews: 142,
    summary: "Full teahouse trek to Everest Base Camp (5,364m) and Kala Patthar (5,545m) via Namche Bazaar & Tengboche monastery.",
    bestSeason: ["spring", "autumn"],
    image: "images/treks/everest-base-camp/everest-base-camp-trekking-group-mountain-panorama-11.jpg",
    tags: ["CLASSIC", "HIGH ALTITUDE", "TEAHOUSE"]
  },
  {
    id: "abc-trek",
    slug: "annapurna-base-camp-trek",
    title: "Annapurna Base Camp Trek",
    region: "annapurna",
    subregion: "Gandaki, Annapurna Region",
    durationDays: 13,
    difficulty: "moderate",
    maxAltitudeM: 4130,
    basePriceUSD: 1100,
    reviews: 98,
    summary: "Spectacular journey through rhododendron forests into the heart of Annapurna Sanctuary and natural Jhinu hot springs.",
    bestSeason: ["spring", "autumn", "winter"],
    image: "images/treks/annapurna-base-camp/annapurna-base-camp-annapurna-range-sunrise-03.jpg",
    tags: ["HOT SPRINGS", "SANCTUARY", "POPULAR"]
  },
  {
    id: "manaslu-circuit",
    slug: "manaslu-circuit-trek",
    title: "Manaslu Circuit Trek",
    region: "manaslu",
    subregion: "Gorkha, Manaslu Region",
    durationDays: 15,
    difficulty: "challenging",
    maxAltitudeM: 5106,
    basePriceUSD: 1050,
    reviews: 64,
    summary: "Pristine restricted circuit around Mount Manaslu (8,163m) crossing snow-covered Larke La Pass.",
    bestSeason: ["spring", "autumn"],
    image: "images/treks/manaslu-circuit/manaslu-circuit-village-prayer-flags-13.jpg",
    tags: ["RESTRICTED AREA", "CULTURE", "REMOTE"]
  },
  {
    id: "mardi-himal",
    slug: "mardi-himal-trek",
    title: "Mardi Himal Trek",
    region: "annapurna",
    subregion: "Kaski, Annapurna Region",
    durationDays: 10,
    difficulty: "moderate",
    maxAltitudeM: 4500,
    basePriceUSD: 895,
    reviews: 48,
    summary: "Hidden gem ridge trail offering face-to-face vistas of Mount Fishtail (Machhapuchhre) and Annapurna South.",
    bestSeason: ["spring", "autumn", "winter"],
    image: "images/treks/mardi-himal/mardi-himal-high-camp-sunrise-06.jpg",
    tags: ["SHORT TREK", "RIDGE VIEW", "BEGINNER"]
  },
  {
    id: "gokyo-lakes",
    slug: "gokyo-lakes-and-cho-la-pass",
    title: "Gokyo Cho La Pass Trek",
    region: "everest",
    subregion: "Solukhumbu, Everest Region",
    durationDays: 15,
    difficulty: "challenging",
    maxAltitudeM: 5360,
    basePriceUSD: 1500,
    reviews: 76,
    summary: "Breathtaking turquoise high-altitude lakes, Ngozumpa glacier, and technical Cho La pass crossing.",
    bestSeason: ["spring", "autumn"],
    image: "images/treks/gokyo-lakes/gokyo-trek-turquoise-lake-panorama-13.jpg",
    tags: ["TURQUOISE LAKES", "HIGH PASS", "GLACIER"]
  },
  {
    id: "langtang-gosaikunda",
    slug: "langtang-gosaikunda-trek",
    title: "Langtang Gosaikunda Trek",
    region: "langtang",
    subregion: "Rasuwa, Langtang Region",
    durationDays: 13,
    difficulty: "moderate-strenuous",
    maxAltitudeM: 4610,
    basePriceUSD: 795,
    reviews: 52,
    summary: "Combines the glacial valley of Langtang, sacred alpine lakes at Gosaikunda (4,380m), and scenic Laurebina Pass (4,610m).",
    bestSeason: ["spring", "autumn"],
    image: "images/treks/langtang-gosaikunda/langtang-gosaikunda-sacred-alpine-lake-panoramic-view-01.jpg",
    tags: ["HOLY LAKES", "HIGH PASS", "TAMANG CULTURE"]
  },
  {
    id: "langtang-valley",
    slug: "langtang-valley-trek",
    title: "Langtang Valley Trek",
    region: "langtang",
    subregion: "Rasuwa, Langtang Region",
    durationDays: 10,
    difficulty: "moderate",
    maxAltitudeM: 3870,
    basePriceUSD: 295,
    reviews: 84,
    summary: "Valley of glaciers close to Kathmandu featuring rich Tamang heritage, yak cheese factories, and Kyanjin Gompa.",
    bestSeason: ["spring", "autumn"],
    image: "images/treks/langtang-valley/langtang-trek-snowy-mountain-landscape-05.jpg",
    tags: ["TAMANG CULTURE", "VALLEY", "SCENIC"]
  }
];

export function initTrekFinder(containerId, treks = sampleTreks) {
  const container = document.getElementById(containerId);
  if (!container) return;

  const renderCards = (filtered) => {
    if (filtered.length === 0) {
      container.innerHTML = `<div class="exotic-trek-card" style="padding: 40px; text-align: center; grid-column: 1 / -1;"><p style="color:#65736B;">No treks matched your selected destination. Please try selecting another category!</p></div>`;
      return;
    }

    container.innerHTML = filtered.map(t => renderPhotoPackageCard({
      cardClasses: 'exotic-trek-card pkg-photo-card',
      dataAttrs: `data-trek-id="${t.id}" data-region="${t.region}"`,
      image: resolveImageUrl(t.image),
      alt: t.title,
      duration: t.durationDays,
      title: t.title,
      href: `trek/${t.slug}/`,
      reviews: t.reviews || 45,
      price: t.basePriceUSD
    })).join('\n');
  };

  renderCards(treks);

  // Bind Destination Pill Bar Buttons
  const pillBtns = document.querySelectorAll('.dest-pill-btn');
  pillBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const region = btn.getAttribute('data-region');
      
      // Update Active State
      pillBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');

      // Filter Treks
      if (!region || region === 'all') {
        renderCards(treks);
      } else {
        renderCards(treks.filter(t => t.region === region));
      }
    });
  });
}

document.addEventListener('DOMContentLoaded', () => {
  initTrekFinder('treks-grid-container');
});
