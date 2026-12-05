// بيانات الألعاب. الصور: ضعها في images/ وأدرج المسار (حتى 10 صور). بعد التعديل شغّل: node tools/build.js
const GENRES={horror:{ar:"رعب",en:"Horror"},action:{ar:"أكشن",en:"Action"},adventure:{ar:"مغامرات",en:"Adventure"},souls:{ar:"سولز",en:"Souls"},sports:{ar:"رياضة",en:"Sports"},racing:{ar:"سباقات",en:"Racing"},story:{ar:"قصة",en:"Story"},openworld:{ar:"عالم مفتوح",en:"Open world"},platformer:{ar:"منصات",en:"Platformer"}};
const GAMES=[
 {
  "id": 1,
  "title": "Astro Bot",
  "plat": [
   "PS5"
  ],
  "genre": {
   "ar": "مغامرات، منصات",
   "en": "Adventure, Platformer"
  },
  "rentTime": {
   "ar": "10-12 ساعة",
   "en": "10-12 hours"
  },
  "arabic": true,
  "rating": 4.9,
  "sold": 342,
  "year": 2024,
  "story": {
   "ar": "روبوت صغير ينقذ طاقمه المبعثر عبر عوالم مليئة بالمفاجآت.",
   "en": "A tiny robot rescues his scattered crew across playful worlds."
  },
  "images": [],
  "accounts": [
   {
    "kind": "primary",
    "rent": 10000,
    "buy": 45000
   },
   {
    "kind": "secondary",
    "rent": 8000
   }
  ],
  "tags": [
   "adventure",
   "platformer"
  ]
 },
 {
  "id": 2,
  "title": "God of War Ragnarök",
  "plat": [
   "PS4",
   "PS5"
  ],
  "genre": {
   "ar": "أكشن، قصة",
   "en": "Action, Story"
  },
  "rentTime": {
   "ar": "25-30 ساعة",
   "en": "25-30 hours"
  },
  "arabic": true,
  "rating": 4.9,
  "sold": 510,
  "year": 2022,
  "story": {
   "ar": "كريتوس وأتريوس يواجهان نهاية العالم.",
   "en": "Kratos and Atreus face Ragnarök."
  },
  "images": [],
  "accounts": [
   {
    "kind": "primary",
    "rent": 15000,
    "buy": 60000
   },
   {
    "kind": "secondary",
    "rent": 12000
   }
  ],
  "tags": [
   "action",
   "story"
  ]
 },
 {
  "id": 3,
  "title": "EA FC 25",
  "plat": [
   "PS4",
   "PS5"
  ],
  "genre": {
   "ar": "رياضة",
   "en": "Sports"
  },
  "rentTime": {
   "ar": "مفتوح",
   "en": "Open"
  },
  "arabic": true,
  "rating": 4.5,
  "sold": 880,
  "year": 2024,
  "story": {
   "ar": "أحدث نسخ كرة القدم بأطوار متعددة.",
   "en": "The latest football sim."
  },
  "images": [],
  "accounts": [
   {
    "kind": "secondary",
    "rent": 7000,
    "buy": 30000
   }
  ],
  "tags": [
   "sports"
  ]
 },
 {
  "id": 4,
  "title": "Spider-Man 2",
  "plat": [
   "PS5"
  ],
  "genre": {
   "ar": "أكشن، عالم مفتوح",
   "en": "Action, Open world"
  },
  "rentTime": {
   "ar": "15-18 ساعة",
   "en": "15-18 hours"
  },
  "arabic": false,
  "rating": 4.8,
  "sold": 420,
  "year": 2023,
  "story": {
   "ar": "بيتر ومايلز يدافعان عن نيويورك.",
   "en": "Peter and Miles defend New York."
  },
  "images": [],
  "accounts": [
   {
    "kind": "primary",
    "rent": 12000,
    "buy": 50000
   },
   {
    "kind": "secondary",
    "rent": 9000
   }
  ],
  "tags": [
   "action",
   "openworld"
  ]
 },
 {
  "id": 5,
  "title": "The Last of Us Part I",
  "plat": [
   "PS4",
   "PS5"
  ],
  "genre": {
   "ar": "رعب، قصة",
   "en": "Horror, Story"
  },
  "rentTime": {
   "ar": "14-16 ساعة",
   "en": "14-16 hours"
  },
  "arabic": true,
  "rating": 4.9,
  "sold": 600,
  "year": 2013,
  "story": {
   "ar": "رحلة جويل وإيلي في عالم مدمر.",
   "en": "Joel and Ellie's journey."
  },
  "images": [],
  "accounts": [
   {
    "kind": "secondary",
    "rent": 8000,
    "buy": 35000
   }
  ],
  "tags": [
   "horror",
   "story"
  ]
 },
 {
  "id": 6,
  "title": "Resident Evil 4",
  "plat": [
   "PS4",
   "PS5"
  ],
  "genre": {
   "ar": "رعب، أكشن",
   "en": "Horror, Action"
  },
  "rentTime": {
   "ar": "15-17 ساعة",
   "en": "15-17 hours"
  },
  "arabic": true,
  "rating": 4.8,
  "sold": 390,
  "year": 2023,
  "story": {
   "ar": "ليون كينيدي في قرية غامضة.",
   "en": "Leon in a sinister village."
  },
  "images": [],
  "accounts": [
   {
    "kind": "primary",
    "rent": 10000,
    "buy": 40000
   }
  ],
  "tags": [
   "horror",
   "action"
  ]
 },
 {
  "id": 7,
  "title": "Uncharted 4",
  "plat": [
   "PS4"
  ],
  "genre": {
   "ar": "مغامرات",
   "en": "Adventure"
  },
  "rentTime": {
   "ar": "14-16 ساعة",
   "en": "14-16 hours"
  },
  "arabic": true,
  "rating": 4.7,
  "sold": 300,
  "year": 2016,
  "story": {
   "ar": "نيثن دريك في مغامرته الأخيرة.",
   "en": "Nathan Drake's last hunt."
  },
  "images": [],
  "accounts": [
   {
    "kind": "secondary",
    "rent": 6000,
    "buy": 25000
   }
  ],
  "tags": [
   "adventure"
  ]
 },
 {
  "id": 8,
  "title": "Gran Turismo 7",
  "plat": [
   "PS4",
   "PS5"
  ],
  "genre": {
   "ar": "سباقات",
   "en": "Racing"
  },
  "rentTime": {
   "ar": "مفتوح",
   "en": "Open"
  },
  "arabic": true,
  "rating": 4.6,
  "sold": 260,
  "year": 2022,
  "story": {
   "ar": "محاكاة سباقات واقعية.",
   "en": "Realistic racing."
  },
  "images": [],
  "accounts": [
   {
    "kind": "secondary",
    "rent": 7000
   }
  ],
  "tags": [
   "racing"
  ]
 },
 {
  "id": 9,
  "title": "Elden Ring",
  "plat": [
   "PS4",
   "PS5"
  ],
  "tags": [
   "souls",
   "action",
   "openworld"
  ],
  "genre": {
   "ar": "سولز، أكشن",
   "en": "Souls, Action"
  },
  "rentTime": {
   "ar": "30-40 ساعة",
   "en": "30-40 hours"
  },
  "arabic": true,
  "rating": 4.8,
  "sold": 700,
  "year": 2022,
  "story": {
   "ar": "عالم قاسٍ وتحديات صعبة تختبر صبرك.",
   "en": "A brutal world and punishing challenges."
  },
  "images": [],
  "accounts": [
   {
    "kind": "primary",
    "rent": 12000,
    "buy": 45000
   },
   {
    "kind": "secondary",
    "rent": 9000
   }
  ]
 },
 {
  "id": 10,
  "title": "Dark Souls III",
  "plat": [
   "PS4"
  ],
  "tags": [
   "souls",
   "action"
  ],
  "genre": {
   "ar": "سولز",
   "en": "Souls"
  },
  "rentTime": {
   "ar": "30-40 ساعة",
   "en": "30-40 hours"
  },
  "arabic": true,
  "rating": 4.8,
  "sold": 350,
  "year": 2016,
  "story": {
   "ar": "عالم قاسٍ وتحديات صعبة تختبر صبرك.",
   "en": "A brutal world and punishing challenges."
  },
  "images": [],
  "accounts": [
   {
    "kind": "primary",
    "rent": 12000,
    "buy": 45000
   },
   {
    "kind": "secondary",
    "rent": 9000
   }
  ]
 },
 {
  "id": 11,
  "title": "Bloodborne",
  "plat": [
   "PS4"
  ],
  "tags": [
   "souls",
   "horror"
  ],
  "genre": {
   "ar": "سولز، رعب",
   "en": "Souls, Horror"
  },
  "rentTime": {
   "ar": "30-40 ساعة",
   "en": "30-40 hours"
  },
  "arabic": true,
  "rating": 4.8,
  "sold": 330,
  "year": 2015,
  "story": {
   "ar": "عالم قاسٍ وتحديات صعبة تختبر صبرك.",
   "en": "A brutal world and punishing challenges."
  },
  "images": [],
  "accounts": [
   {
    "kind": "primary",
    "rent": 12000,
    "buy": 45000
   },
   {
    "kind": "secondary",
    "rent": 9000
   }
  ]
 }
];
