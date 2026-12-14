/**
 * Nepal Unique Treks — Basic Rule-Based Chatbot Configuration
 *
 * Update company details, branding, menu options, FAQs, services, pricing,
 * and keyword-based responses here without modifying core chatbot logic.
 */

export const CHATBOT_CONFIG = {
  // Branding & Identity
  companyName: 'Nepal Unique Treks & Expeditions',
  chatbotName: 'Website Assistant',
  statusText: 'Online',
  logo: 'images/logo.png',
  primaryColor: '#22845F',

  // Welcome Message
  welcomeMessage:
    "Hello! Welcome to our website. I'm your virtual assistant. How can I help you today?",

  // WhatsApp & Contact Redirection
  whatsappNumber: '9779851023285',
  whatsappDefaultText:
    'Hello Nepal Unique Treks, I have a question and would like to speak with your team.',

  contactInfo: {
    phone: '+977 9851023285',
    email: 'info@nepaluniquetreks.com',
    address: '16 - Sorhakhutte, Thamel, Kathmandu, Nepal',
    website: 'https://www.nepaluniquetreks.com'
  },

  // Business Hours
  businessHours: {
    timezone: 'Nepal Standard Time (NPT, UTC+5:45)',
    weekdays: 'Sunday – Friday: 8:00 AM – 7:00 PM',
    saturday: 'Saturday: 9:00 AM – 5:00 PM',
    emergency: '24/7 WhatsApp & emergency trekker support for active trips'
  },

  // Typing Indicator Delay (ms)
  typingDelayMs: {
    min: 350,
    max: 650
  },

  // Session Storage Key
  storageKey: 'nut_chatbot_session_v1',

  // Main Chatbot Menu (Required Interactive Options)
  mainMenu: [
    { id: 'about', label: 'About Us' },
    { id: 'services', label: 'Our Services' },
    { id: 'pricing', label: 'Pricing & Packages' },
    { id: 'faq', label: 'Frequently Asked Questions' },
    { id: 'contact', label: 'Contact Us' },
    { id: 'hours', label: 'Business Hours' },
    { id: 'team', label: 'Talk to Our Team' }
  ],

  // Common Greeting Patterns
  greetings: {
    patterns: [
      'hi',
      'hello',
      'hey',
      'namaste',
      'good morning',
      'good afternoon',
      'good evening',
      'howdy',
      'hola',
      'greetings'
    ],
    response:
      'Namaste! Welcome to Nepal Unique Treks & Expeditions. How can I assist you with your Himalayan trek or Nepal tour today?',
    quickReplies: ['About Us', 'Our Services', 'Pricing & Packages', 'Talk to Our Team']
  },

  // Gratitude / Closing Patterns
  farewells: {
    patterns: ['thanks', 'thank you', 'bye', 'goodbye', 'see you', 'cheers', 'ok thank you'],
    response:
      'You are very welcome! Safe travels, and feel free to reach out anytime if you need help planning your Nepal adventure.',
    quickReplies: ['Main Menu', 'Talk to Our Team']
  },

  // Fallback Response (When question is unknown)
  fallback: {
    message:
      "Sorry, I couldn't find an answer to your question. Please contact our support team for further assistance.",
    showWhatsAppButton: true,
    links: [
      { label: 'Contact Page', url: 'contact.html' },
      { label: 'Plan a Custom Trip', url: 'custom-plan.html' }
    ],
    quickReplies: ['Frequently Asked Questions', 'Contact Us', 'Talk to Our Team', 'Main Menu']
  },

  // Structured Services Data
  services: [
    {
      title: 'Himalayan Teahouse Trekking',
      detail: 'Guided treks in Everest, Annapurna, Langtang, Manaslu, Mustang & Dolpo.',
      url: 'nepal-trekking-packages.html'
    },
    {
      title: 'Nepal Cultural & Wildlife Tours',
      detail: 'Kathmandu Valley UNESCO heritage, Pokhara, Lumbini & Chitwan Safari.',
      url: 'nepal-tour-packages.html'
    },
    {
      title: 'Peak Climbing & Expeditions',
      detail: 'Island Peak, Mera Peak & Lobuche East with certified climbing sherpas.',
      url: 'peak-climbing-nepal/index.html'
    },
    {
      title: 'Custom & Private Itineraries',
      detail: 'Tailor-made routes, private pacing, airport pickups, permits & domestic flights.',
      url: 'custom-plan.html'
    }
  ],

  // Structured Pricing & Packages Data
  pricing: [
    {
      title: 'Everest Base Camp Trek (14 Days)',
      detail: 'From USD $1,350 per person — includes Lukla flights, permits, guide & teahouses.',
      url: 'trek/everest-base-camp-trek/index.html'
    },
    {
      title: 'Annapurna Base Camp / Circuit',
      detail: 'From USD $950 per person — customizable private or small-group departures.',
      url: 'annapurna-region-treks/index.html'
    },
    {
      title: 'Langtang Valley Trek (8–10 Days)',
      detail: 'From USD $690 per person — accessible Himalayan valley near Kathmandu.',
      url: 'langtang-region-treks/index.html'
    },
    {
      title: 'Manaslu Circuit Trek (14–16 Days)',
      detail: 'From USD $1,290 per person — includes restricted area permits & local guide.',
      url: 'manaslu-region-treks/index.html'
    },
    {
      title: 'Cultural & Family Tours (5–10 Days)',
      detail: 'From USD $550 per person — private vehicle, boutique hotels & city guides.',
      url: 'nepal-tour-packages.html'
    }
  ],

  // Frequently Asked Questions
  faqs: [
    {
      id: 'faq-season',
      question: 'Best time to trek in Nepal?',
      keywords: ['best time', 'season', 'weather', 'month', 'when to trek', 'monsoon', 'spring', 'autumn'],
      answer:
        'The two prime trekking seasons in Nepal are Autumn (September–November) for crystal-clear mountain views and Spring (March–May) for blooming rhododendrons and mild temperatures. Winter (December–February) and Monsoon (June–August) are great for lower-altitude or rain-shadow treks like Upper Mustang and Dolpo.',
      links: [
        { label: 'Nepal Travel Guide', url: 'nepal-travel-guide.html' },
        { label: 'Browse All Treks', url: 'nepal-trekking-packages.html' }
      ],
      quickReplies: ['Pricing & Packages', 'Permits & Visa', 'Talk to Our Team']
    },
    {
      id: 'faq-permits',
      question: 'What permits & visa do I need?',
      keywords: ['permit', 'permits', 'tims', 'visa', 'entry', 'national park', 'restricted'],
      answer:
        'Most travelers receive a Nepal Tourist Visa on arrival at Tribhuvan International Airport (15/30/90 days). For trekking, you need region-specific permits such as Sagarmatha/Annapurna National Park fees, TIMS card, or Restricted Area Permits (Manaslu, Upper Mustang, Dolpo). We arrange all trekking permits for you before departure.',
      links: [
        { label: 'Nepal Visa Guide', url: 'nepal-visa.html' },
        { label: 'Contact Us', url: 'contact.html' }
      ],
      quickReplies: ['Best time to trek in Nepal?', 'Altitude & Safety', 'Talk to Our Team']
    },
    {
      id: 'faq-altitude',
      question: 'Altitude & Safety',
      keywords: ['altitude', 'ams', 'sickness', 'safety', 'oxygen', 'evacuation', 'helicopter', 'insurance'],
      answer:
        'Your safety is our top priority. Our itineraries include gradual acclimatization days, experienced first-aid-trained guides carrying pulse oximeters, and 24/7 Kathmandu operations support. We require comprehensive travel insurance covering high-altitude trekking and emergency helicopter evacuation.',
      links: [
        { label: 'Travel Insurance Guide', url: 'travel-insurance.html' },
        { label: 'Meet Our Team', url: 'team.html' }
      ],
      quickReplies: ['Packing & Gear', 'Best time to trek in Nepal?', 'Talk to Our Team']
    },
    {
      id: 'faq-packing',
      question: 'Packing & Gear',
      keywords: ['pack', 'packing', 'gear', 'equipment', 'clothes', 'sleeping bag', 'porter'],
      answer:
        'Essentials include layered moisture-wicking clothing, a warm down jacket, broken-in trekking boots, sun protection, and a -15°C sleeping bag. Porters carry up to 20 kg (for 2 trekkers) in our provided duffel bag, while you carry a light daypack. Down jackets and sleeping bags can also be rented in Thamel, Kathmandu.',
      links: [
        { label: 'Equipment Checklist', url: 'equipment-checklist.html' }
      ],
      quickReplies: ['Altitude & Safety', 'Pricing & Packages', 'Main Menu']
    },
    {
      id: 'faq-booking',
      question: 'How do I book & pay?',
      keywords: ['book', 'booking', 'deposit', 'payment', 'cancel', 'cancellation', 'private', 'solo'],
      answer:
        'You can reserve any trek or custom itinerary with a 20% advance deposit, and pay the remaining balance upon arrival in Kathmandu. Both private and small-group departures are available with flexible date changes.',
      links: [
        { label: 'Plan Your Custom Trip', url: 'custom-plan.html' },
        { label: 'Contact Us', url: 'contact.html' }
      ],
      quickReplies: ['Pricing & Packages', 'Contact Us', 'Talk to Our Team']
    }
  ],

  // Predefined Keyword Intents (Rule-Based Matching)
  intents: [
    {
      id: 'about',
      keywords: ['about', 'about us', 'company', 'who are you', 'agency', 'licensed', 'history', 'taan', 'ntb'],
      title: 'About Nepal Unique Treks',
      response:
        'Nepal Unique Treks & Expeditions (P.) Ltd. is a government-registered, TAAN & NTB licensed trekking and tour operator based in Thamel, Kathmandu since 2014. Led by veteran Himalayan guides with field experience since 2004, we operate authentic, safety-first treks, cultural tours, and peak climbing expeditions with zero middlemen.',
      highlights: [
        'TAAN & Nepal Tourism Board (NTB) Licensed',
        '4.9 / 5 Traveler Rating across Google & TripAdvisor',
        'Direct Kathmandu Operations & Local Support'
      ],
      links: [
        { label: 'About Us Page', url: 'about.html' },
        { label: 'Meet Our Guides', url: 'team.html' },
        { label: 'Traveler Reviews', url: 'reviews.html' }
      ],
      quickReplies: ['Our Services', 'Pricing & Packages', 'Contact Us', 'Talk to Our Team']
    },
    {
      id: 'services',
      keywords: ['service', 'services', 'our services', 'offer', 'what do you do', 'treks', 'tours', 'climbing'],
      title: 'Our Services',
      response:
        'We offer end-to-end Himalayan travel services operated directly from Kathmandu:',
      listKey: 'services',
      links: [
        { label: 'All Trekking Packages', url: 'nepal-trekking-packages.html' },
        { label: 'Nepal Tour Packages', url: 'nepal-tour-packages.html' },
        { label: 'Plan Custom Trip', url: 'custom-plan.html' }
      ],
      quickReplies: ['Pricing & Packages', 'Frequently Asked Questions', 'Talk to Our Team']
    },
    {
      id: 'pricing',
      keywords: ['price', 'pricing', 'cost', 'package', 'packages', 'how much', 'budget', 'rate', 'rates', 'fee'],
      title: 'Pricing & Popular Packages',
      response:
        'Our transparent package rates vary by group size, season, and customization. Here are starting prices for our most popular trips:',
      listKey: 'pricing',
      note: 'All packages include licensed local guides, permits, and Kathmandu airport transfers.',
      links: [
        { label: 'View All Packages', url: 'nepal-trekking-packages.html' },
        { label: 'Request Custom Quote', url: 'custom-plan.html' }
      ],
      quickReplies: ['Our Services', 'How do I book & pay?', 'Talk to Our Team']
    },
    {
      id: 'faq',
      keywords: ['faq', 'faqs', 'frequently asked', 'questions', 'help', 'info', 'information'],
      title: 'Frequently Asked Questions',
      response:
        'Here are the most common questions travelers ask us. Select a topic below to view the answer:',
      links: [
        { label: 'Nepal Travel Guide', url: 'nepal-travel-guide.html' },
        { label: 'Nepal Visa Info', url: 'nepal-visa.html' }
      ],
      quickReplies: [
        'Best time to trek in Nepal?',
        'What permits & visa do I need?',
        'Altitude & Safety',
        'Packing & Gear',
        'How do I book & pay?'
      ]
    },
    {
      id: 'contact',
      keywords: ['contact', 'contact us', 'email', 'phone', 'address', 'location', 'office', 'thamel', 'kathmandu', 'call'],
      title: 'Contact Information',
      response:
        'You can reach our Kathmandu team directly through any of the channels below:',
      showContactCard: true,
      links: [
        { label: 'Open Contact Page', url: 'contact.html' },
        { label: 'Plan a Custom Trip', url: 'custom-plan.html' }
      ],
      quickReplies: ['Business Hours', 'Talk to Our Team', 'Main Menu']
    },
    {
      id: 'hours',
      keywords: ['hour', 'hours', 'business hours', 'open', 'opening', 'time', 'schedule', 'working'],
      title: 'Business Hours',
      response:
        'Our Thamel, Kathmandu office and travel desk operate on the following schedule:',
      showHoursCard: true,
      links: [
        { label: 'Contact Us Page', url: 'contact.html' }
      ],
      quickReplies: ['Contact Us', 'Talk to Our Team', 'Main Menu']
    },
    {
      id: 'team',
      keywords: ['team', 'human', 'agent', 'expert', 'whatsapp', 'support', 'talk to our team', 'speak', 'representative', 'live'],
      title: 'Talk to Our Team',
      response:
        'Our Kathmandu trekking specialists are ready to help you plan a custom itinerary or answer detailed trip questions directly on WhatsApp.',
      showWhatsAppButton: true,
      links: [
        { label: 'Meet Our Team', url: 'team.html' },
        { label: 'Contact Page', url: 'contact.html' }
      ],
      quickReplies: ['Contact Us', 'Business Hours', 'Main Menu']
    },
    {
      id: 'everest',
      keywords: ['everest', 'ebc', 'kala patthar', 'lukla', 'namche', 'gokyo'],
      title: 'Everest Region Treks',
      response:
        'Our flagship Everest Base Camp Trek (14 days, from USD $1,350) takes you through Sagarmatha National Park to Everest Base Camp (5,364m) and Kala Patthar (5,545m). We also run Gokyo Lakes, Three Passes, and Everest Panorama treks.',
      links: [
        { label: 'Everest Base Camp Trek', url: 'trek/everest-base-camp-trek/index.html' },
        { label: 'All Everest Treks', url: 'everest-region-treks/index.html' }
      ],
      quickReplies: ['Pricing & Packages', 'Best time to trek in Nepal?', 'Talk to Our Team']
    },
    {
      id: 'annapurna',
      keywords: ['annapurna', 'abc', 'mardi', 'poon hill', 'ghorepani', 'pokhara', 'circuit', 'thorong'],
      title: 'Annapurna Region Treks',
      response:
        'The Annapurna region offers diverse trails from the 5-day Mardi Himal & Poon Hill treks to the classic Annapurna Base Camp (10–12 days) and Annapurna Circuit (starting from USD $950).',
      links: [
        { label: 'All Annapurna Treks', url: 'annapurna-region-treks/index.html' }
      ],
      quickReplies: ['Pricing & Packages', 'Best time to trek in Nepal?', 'Talk to Our Team']
    },
    {
      id: 'langtang',
      keywords: ['langtang', 'kyanjin', 'gosainkunda', 'helambu'],
      title: 'Langtang Region Treks',
      response:
        'Langtang Valley Trek (8–10 days, from USD $690) is our closest Himalayan valley trek from Kathmandu, offering Tamang culture, glacier views, and Kyanjin Ri (4,773m) without domestic flights.',
      links: [
        { label: 'All Langtang Treks', url: 'langtang-region-treks/index.html' }
      ],
      quickReplies: ['Pricing & Packages', 'What permits & visa do I need?', 'Talk to Our Team']
    },
    {
      id: 'manaslu',
      keywords: ['manaslu', 'larkya', 'tsum'],
      title: 'Manaslu Circuit Trek',
      response:
        'The Manaslu Circuit Trek (14–16 days, from USD $1,290) circles Mt. Manaslu (8,163m) across the dramatic Larkya La Pass (5,106m). Because it is a restricted area, a licensed guide and special permit (which we arrange) are required.',
      links: [
        { label: 'All Manaslu Treks', url: 'manaslu-region-treks/index.html' }
      ],
      quickReplies: ['What permits & visa do I need?', 'Pricing & Packages', 'Talk to Our Team']
    }
  ]
};
