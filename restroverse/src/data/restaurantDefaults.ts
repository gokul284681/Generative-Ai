import type {
  CouponOffer,
  DeliveryZone,
  DiningTable,
  MansionZone,
  MenuItem,
  PaymentMethodConfig,
} from "@/types/restroverse";

export const IS_DEVELOPMENT_DATA = true;

export const DEFAULT_MANSION_ZONES: MansionZone[] = [
  { id: "facade", name: "Street Facade (Mugappu)", subtitle: "Chunnam lime-plaster entrance & terracotta eaves", description: "Traditional Nattukottai Chettiar street-facing elevation with Burma teak shutters and welcoming brass oil lamps." },
  { id: "thinnai", name: "Raised Thinnai", subtitle: "Shaded granite plinth & turned teak pillars", description: "Elevated front verandah paved in handmade Athangudi cement tiles where guests are traditionally received with warmth." },
  { id: "entrance_hall", name: "Reception & Entrance Hall", subtitle: "Marble threshold & carved teak doorway", description: "Cool shaded entrance hall bridging the front verandah and the central open-air courtyard." },
  { id: "mutram", name: "Central Mutram Courtyard", subtitle: "Open-to-sky rainwater court & Athangudi tiles", description: "The heart of every Chettinad mansion—open to morning sunlight with colonnaded circulation and natural cross-breeze." },
  { id: "corridor", name: "Heritage Corridor (Pattalai)", subtitle: "Colonnaded walkway around the courtyard", description: "Spacious colonnaded galleries linking the sunlit Mutram to the dining hall and reception wings." },
  { id: "dining_hall", name: "Chettinad Dining Hall", subtitle: "Burma teak tables & banana-leaf hospitality", description: "Refined heritage dining hall featuring handcrafted wooden tables, brass serving vessels, and calm daylight." },
  { id: "takeaway_counter", name: "Heritage Takeaway Counter", subtitle: "Freshly packed Chettinad meals & brass canisters", description: "Dedicated front-wing collection counter for swift, warm parcel pickup with zero wait at the dining hall." },
];

export const DEFAULT_DELIVERY_ZONES: DeliveryZone[] = [
  { id: "karaikudi-core", name: "Karaikudi Heritage Core", serviceable: true, eta_minutes: "25–35 mins", delivery_fee: 35, min_order: 250 },
  { id: "kanadukathan", name: "Kanadukathan Mansion Avenue", serviceable: true, eta_minutes: "30–40 mins", delivery_fee: 45, min_order: 300 },
  { id: "athangudi", name: "Athangudi Promenade", serviceable: true, eta_minutes: "30–45 mins", delivery_fee: 45, min_order: 300 },
  { id: "pallathur", name: "Pallathur & Kothamangalam", serviceable: true, eta_minutes: "35–50 mins", delivery_fee: 60, min_order: 400 },
  { id: "outer-highway", name: "Outer Highway (Beyond 12 km)", serviceable: false, eta_minutes: "Unavailable", delivery_fee: 0, min_order: 0 },
];

export const DEFAULT_TABLES: DiningTable[] = [
  { id: "T1", number: "T-01", capacity: 2, category: "Couple", location: "Courtyard", status: "available", position: [-3.0, -4.4] },
  { id: "T2", number: "T-02", capacity: 4, category: "Family", location: "Courtyard", status: "available", position: [3.0, -4.4] },
  { id: "T3", number: "T-03", capacity: 4, category: "Family", location: "Courtyard", status: "reserved", position: [-5.4, -5.6] },
  { id: "T4", number: "T-04", capacity: 2, category: "Couple", location: "Indoor", status: "available", position: [-4.8, -10.6] },
  { id: "T5", number: "T-05", capacity: 6, category: "Family", location: "Indoor", status: "available", position: [-1.6, -10.6] },
  { id: "T6", number: "T-06", capacity: 4, category: "Family", location: "Indoor", status: "occupied", position: [1.6, -10.6] },
  { id: "T7", number: "T-07", capacity: 8, category: "Group", location: "Indoor", status: "available", position: [4.8, -10.6] },
  { id: "T8", number: "T-08", capacity: 2, category: "Couple", location: "Courtyard", status: "available", position: [5.4, -5.6] },
  { id: "T9", number: "T-09", capacity: 4, category: "Family", location: "Indoor", status: "reserved", position: [-3.2, -12.2] },
  { id: "T10", number: "T-10", capacity: 6, category: "Group", location: "Courtyard", status: "available", position: [3.2, -12.2] },
];

export const DEFAULT_COUPONS: CouponOffer[] = [
  { code: "VANAKKAM10", title: "10% Heritage Welcome", description: "10% off up to ₹150 on orders ₹300+", minSubtotal: 300, discountType: "percent", value: 10, maxDiscount: 150 },
  { code: "VIRUNDHU50", title: "₹50 Virundhu Privilege", description: "Flat ₹50 off on orders ₹500+", minSubtotal: 500, discountType: "flat", value: 50 },
];

export const DEFAULT_PAYMENT_METHODS: PaymentMethodConfig[] = [
  { id: "upi", label: "UPI / Instant App", subtitle: "GPay, PhonePe, BHIM (Sandbox Test Mode)", modes: ["dine-in", "takeaway", "delivery"], isSandboxOnline: true },
  { id: "qr", label: "Dynamic Heritage QR", subtitle: "Scan & pay via any UPI app (Sandbox)", modes: ["dine-in", "takeaway", "delivery"], isSandboxOnline: true },
  { id: "card", label: "Debit / Credit Card", subtitle: "Tokenized gateway checkout (no raw card stored)", modes: ["dine-in", "takeaway", "delivery"], isSandboxOnline: true },
  { id: "pay_at_table", label: "Pay at Table", subtitle: "Settle with brass bill tray after dining", modes: ["dine-in"], isSandboxOnline: false },
  { id: "pay_at_counter", label: "Pay at Teak Counter", subtitle: "Settle upon takeaway collection", modes: ["takeaway"], isSandboxOnline: false },
  { id: "cash_on_delivery", label: "Cash on Delivery", subtitle: "Pay courier upon doorstep arrival", modes: ["delivery"], isSandboxOnline: false },
];

export const DEFAULT_MENU_CATEGORIES: string[] = [
  "Chettinad Specialities",
  "Traditional Vegetarian",
  "Traditional Non-Vegetarian",
  "Forgotten Flavours",
  "Chettinad Virundhu",
  "Traditional Breakfast",
  "Rice and Biryani",
  "Chicken Specialities",
  "Mutton Specialities",
  "Seafood",
  "Traditional Snacks",
  "Heritage Sweets",
  "Traditional Beverages",
  "Seasonal Specialities",
];

// Compact local fallback matching backend/data.py when FastAPI is offline
export const DEFAULT_MENU_ITEMS: MenuItem[] = [
  {
    "id": "chettinad-chicken",
    "tamilName": "செட்டிநாடு கோழி குழம்பு",
    "name": "Chettinad Chicken Kuzhambu",
    "categories": [
      "Chettinad Specialities",
      "Traditional Non-Vegetarian",
      "Chicken Specialities"
    ],
    "regionalOrigin": "Chettinad Heritage",
    "heritageClassification": "Documented Heritage",
    "description": "Bone-in chicken slow-simmered in stone-ground Karaikudi black pepper, kalpasi (stone flower), star anise, shallots, and roasted coconut.",
    "culturalNote": "Known across Karaikudi kitchens for fresh whole spices roasted dry before wet-grinding—never relying on pre-packaged curry powders.",
    "prepMethod": "Dry-roasted whole spices ground on ammikkal and simmered in heavy-bottomed vessel with gingelly oil.",
    "servingSuggestion": "Pairs wonderfully with Kal Dosai, Idiyappam, or steamed Ponni rice.",
    "ingredients": [
      "Chicken",
      "Black Peppercorns",
      "Kalpasi",
      "Marathi Mokku",
      "Shallots",
      "Curry Leaves",
      "Gingelly Oil"
    ],
    "allergens": [],
    "portion": "Serves 2 (420g)",
    "price": 385,
    "isVeg": false,
    "spiceLevel": "Fiery",
    "prepTime": 22,
    "available": true,
    "rating": 4.9,
    "bestseller": true,
    "recommended": true,
    "image": "/images/menu/chettinad-chicken.png",
    "chefPairingIds": [
      "kal-dosai",
      "brass-filter-coffee"
    ],
    "customizations": [
      {
        "id": "spice",
        "label": "Spice Level",
        "options": [
          "Regular Karaikudi",
          "Medium Roast",
          "Extra Peppery"
        ]
      },
      {
        "id": "gravy",
        "label": "Gravy & Side",
        "options": [
          "Standard Portion",
          "Extra Kuzhambu (+₹45)",
          "With 2 Kal Dosai (+₹95)"
        ]
      }
    ],
    "video": "/videos/menu/chettinad-chicken.mp4"
  },
  {
    "id": "chicken-chukka",
    "tamilName": "கோழி சுக்கா",
    "name": "Milagu Kozhi Chukka",
    "categories": [
      "Chettinad Specialities",
      "Traditional Non-Vegetarian",
      "Chicken Specialities"
    ],
    "regionalOrigin": "Chettinad Heritage",
    "heritageClassification": "Regional Variation",
    "description": "Semi-dry pan-roasted chicken tossed with Tellicherry black pepper, caramelized small onions, fennel, and crisp curry leaves.",
    "culturalNote": "A favourite starter across Chettinad homes where black pepper provides warmth instead of excessive red chilli.",
    "prepMethod": "Slow pan-reduction until spices cling evenly to tender morsels.",
    "servingSuggestion": "Enjoy as a starter or beside Paruppu Rasam & steamed rice.",
    "ingredients": [
      "Boneless Chicken",
      "Tellicherry Pepper",
      "Shallots",
      "Fennel",
      "Curry Leaves"
    ],
    "allergens": [],
    "portion": "280g",
    "price": 345,
    "isVeg": false,
    "spiceLevel": "Fiery",
    "prepTime": 18,
    "available": true,
    "rating": 4.8,
    "bestseller": true,
    "recommended": true,
    "image": "/images/menu/chicken-chukka.png",
    "chefPairingIds": [
      "nattu-kozhi-rasam",
      "kavuni-arisi"
    ],
    "customizations": [
      {
        "id": "spice",
        "label": "Pepper Roast",
        "options": [
          "Traditional Pepper",
          "Mild Roast",
          "Extra Cracked Pepper"
        ]
      }
    ],
    "video": "/videos/menu/chicken-chukka.mp4"
  },
  {
    "id": "nattu-kozhi-kuzhambu",
    "tamilName": "நாட்டுக் கோழி குழம்பு",
    "name": "Nattu Kozhi Kuzhambu & Rasam",
    "categories": [
      "Traditional Non-Vegetarian",
      "Forgotten Flavours",
      "Chicken Specialities"
    ],
    "regionalOrigin": "Tamil Nadu Regional",
    "heritageClassification": "Documented Heritage",
    "description": "Country-style free-range chicken simmered in rustic cumin, turmeric, garlic, shallots, and restorative pepper-coriander broth.",
    "culturalNote": "Valued across rural Tamil households for nourishing warmth and gentle digestion during seasonal changes.",
    "prepMethod": "Slow-simmered bone broth finished with freshly pounded pepper-cumin.",
    "servingSuggestion": "Best savoured hot with hand-pounded rice or Ragi Kali.",
    "ingredients": [
      "Country Chicken",
      "Cumin",
      "Garlic",
      "Black Pepper",
      "Coriander",
      "Turmeric"
    ],
    "allergens": [],
    "portion": "400ml",
    "price": 415,
    "isVeg": false,
    "spiceLevel": "Medium",
    "prepTime": 25,
    "available": true,
    "rating": 4.9,
    "bestseller": false,
    "recommended": true,
    "image": "/images/menu/nattu-kozhi-kuzhambu.png",
    "chefPairingIds": [
      "mappillai-samba-meal"
    ],
    "customizations": [
      {
        "id": "style",
        "label": "Preparation",
        "options": [
          "Country Kuzhambu",
          "Clear Nattu Kozhi Rasam"
        ]
      }
    ],
    "video": "/videos/menu/nattu-kozhi-kuzhambu.mp4"
  },
  {
    "id": "mutton-chukka",
    "tamilName": "மட்டன் சுக்கா",
    "name": "Mutton Chukka",
    "categories": [
      "Chettinad Specialities",
      "Traditional Non-Vegetarian",
      "Mutton Specialities"
    ],
    "regionalOrigin": "Chettinad Heritage",
    "heritageClassification": "Documented Heritage",
    "description": "Tender diced goat seared in cast-iron with hand-pounded pepper, garlic pods, ginger, and gingelly oil.",
    "culturalNote": "One of the hallmark celebratory dishes of Karaikudi hospitality.",
    "prepMethod": "Slow-braised in spiced stock then dry-roasted over iron tawa.",
    "servingSuggestion": "Pair with Seeraga Samba Biryani or Rasam Sadam.",
    "ingredients": [
      "Tender Goat",
      "Black Pepper",
      "Garlic",
      "Shallots",
      "Gingelly Oil",
      "Curry Leaves"
    ],
    "allergens": [],
    "portion": "300g",
    "price": 465,
    "isVeg": false,
    "spiceLevel": "Fiery",
    "prepTime": 26,
    "available": true,
    "rating": 4.9,
    "bestseller": true,
    "recommended": true,
    "image": "/images/menu/mutton-chukka.png",
    "chefPairingIds": [
      "seeraga-samba-biryani",
      "neer-mor"
    ],
    "customizations": [
      {
        "id": "style",
        "label": "Roast Style",
        "options": [
          "Dry Pan-Roasted",
          "Semi-Gravy Chukka",
          "Extra Mutton Portion (+₹140)"
        ]
      }
    ],
    "video": "/videos/menu/mutton-chukka.mp4"
  },
  {
    "id": "mutton-uppu-kari",
    "tamilName": "மட்டன் உப்புக்கறி",
    "name": "Mutton Uppu Kari (Old Country Recipe)",
    "categories": [
      "Forgotten Flavours",
      "Traditional Non-Vegetarian",
      "Mutton Specialities"
    ],
    "regionalOrigin": "Tamil Nadu Regional",
    "heritageClassification": "Documented Heritage",
    "description": "Minimalist ancestral preparation using only sun-dried red chillies, rock salt, turmeric, shallots, and cold-pressed gingelly oil—zero masala powders.",
    "culturalNote": "Preserved from older Tamil village kitchens where clarity of meat flavour and sun-dried chillies defined culinary skill.",
    "prepMethod": "Slow-cooked in brass uruli with whole dry chillies and shallots until oil separates cleanly.",
    "servingSuggestion": "Serve alongside Mappillai Samba rice and curd.",
    "ingredients": [
      "Goat Shoulder",
      "Whole Dry Red Chillies",
      "Rock Salt",
      "Shallots",
      "Gingelly Oil"
    ],
    "allergens": [],
    "portion": "280g",
    "price": 475,
    "isVeg": false,
    "spiceLevel": "Medium",
    "prepTime": 28,
    "available": true,
    "rating": 4.9,
    "bestseller": false,
    "recommended": true,
    "image": "/images/menu/mutton-uppu-kari.png",
    "chefPairingIds": [
      "mappillai-samba-meal"
    ],
    "customizations": [
      {
        "id": "portion",
        "label": "Portion Size",
        "options": [
          "Regular (280g)",
          "Family Share (450g) (+₹220)"
        ]
      }
    ],
    "video": "/videos/menu/mutton-uppu-kari.mp4"
  },
  {
    "id": "mutton-kola-urundai",
    "tamilName": "மட்டன் கோலா உருண்டை",
    "name": "Mutton Kola Urundai (6 Pcs)",
    "categories": [
      "Chettinad Specialities",
      "Traditional Non-Vegetarian",
      "Mutton Specialities"
    ],
    "regionalOrigin": "Chettinad Heritage",
    "heritageClassification": "Documented Heritage",
    "description": "Crisp golden spiced minced-mutton dumplings bound with roasted gram, fennel, poppy seeds, and fresh mint.",
    "culturalNote": "Served traditionally at Chettinad feasts alongside Kuzhambu and steamed rice.",
    "prepMethod": "Stone-ground mince shaped by hand and fried until crisp outside and tender inside.",
    "servingSuggestion": "Enjoy hot with mint-coconut chutney or Mutton Kuzhambu.",
    "ingredients": [
      "Minced Goat",
      "Roasted Gram",
      "Fennel",
      "Poppy Seeds",
      "Curry Leaves"
    ],
    "allergens": [],
    "portion": "6 Pieces",
    "price": 395,
    "isVeg": false,
    "spiceLevel": "Medium",
    "prepTime": 20,
    "available": true,
    "rating": 4.8,
    "bestseller": true,
    "recommended": false,
    "image": "/images/menu/mutton-kola-urundai.png",
    "customizations": [
      {
        "id": "qty",
        "label": "Count",
        "options": [
          "6 Pieces",
          "10 Pieces (+₹190)"
        ]
      }
    ],
    "video": "/videos/menu/mutton-kola-urundai.mp4"
  },
  {
    "id": "chettinad-fish-curry",
    "tamilName": "செட்டிநாடு மீன் குழம்பு",
    "name": "Chettinad Fish Kuzhambu & Vanjaram Fry",
    "categories": [
      "Chettinad Specialities",
      "Traditional Non-Vegetarian",
      "Seafood"
    ],
    "regionalOrigin": "Chettinad Heritage",
    "heritageClassification": "Regional Variation",
    "description": "Seer fish simmered in tangy aged tamarind, fenugreek, garlic, and roasted spice gravy, or pan-seared Vanjaram steak.",
    "culturalNote": "Coastal catch brought inland to Karaikudi markets meets tamarind-and-fenugreek earthen-pot cooking.",
    "prepMethod": "Slow-simmered in seasoned clay vessel so the tamarind mellows harmoniously.",
    "servingSuggestion": "Traditionally tastes even richer paired with steamed Ponni rice.",
    "ingredients": [
      "Seer Fish",
      "Aged Tamarind",
      "Fenugreek",
      "Garlic",
      "Shallots",
      "Gingelly Oil"
    ],
    "allergens": [
      "Fish"
    ],
    "portion": "Serves 2 (380g)",
    "price": 440,
    "isVeg": false,
    "spiceLevel": "Medium",
    "prepTime": 22,
    "available": true,
    "rating": 4.9,
    "bestseller": true,
    "recommended": true,
    "image": "/images/menu/chettinad-fish-curry.png",
    "chefPairingIds": [
      "kavuni-arisi"
    ],
    "customizations": [
      {
        "id": "prep",
        "label": "Preparation",
        "options": [
          "Meen Kuzhambu (Curry)",
          "Vanjaram Tawa Fry",
          "Combo Platter (+₹160)"
        ]
      }
    ],
    "video": "/videos/menu/chettinad-fish-curry.mp4"
  },
  {
    "id": "nandu-kuzhambu",
    "tamilName": "நண்டு குழம்பு / இறால் தொக்கு",
    "name": "Nandu Kuzhambu & Eral Thokku",
    "categories": [
      "Traditional Non-Vegetarian",
      "Seafood"
    ],
    "regionalOrigin": "Tamil Nadu Regional",
    "heritageClassification": "Documented Heritage",
    "description": "Blue swimmer crab simmered with crushed pepper-fennel-garlic, or jumbo prawns slow-caramelized in onion-tomato thokku.",
    "culturalNote": "Prized across Tamil coastal and Chettinad homes for fragrant black-pepper warmth.",
    "prepMethod": "Crushed whole spices sautéed in gingelly oil and finished with fresh coriander.",
    "servingSuggestion": "Serve with hot rice or flaky Veechu Parotta.",
    "ingredients": [
      "Blue Crab / Prawns",
      "Black Pepper",
      "Fennel",
      "Garlic",
      "Shallots"
    ],
    "allergens": [
      "Shellfish"
    ],
    "portion": "360g",
    "price": 485,
    "isVeg": false,
    "spiceLevel": "Fiery",
    "prepTime": 24,
    "available": true,
    "rating": 4.8,
    "bestseller": false,
    "recommended": true,
    "image": "/images/menu/nandu-kuzhambu.png",
    "customizations": [
      {
        "id": "seafood",
        "label": "Seafood Choice",
        "options": [
          "Nandu (Crab) Kuzhambu",
          "Eral (Prawn) Thokku"
        ]
      }
    ],
    "video": "/videos/menu/nandu-kuzhambu.mp4"
  },
  {
    "id": "saiva-virundhu",
    "tamilName": "சைவ செட்டிநாடு விருந்து",
    "name": "Saiva Chettinad Banana-Leaf Virundhu",
    "categories": [
      "Chettinad Virundhu",
      "Traditional Vegetarian",
      "Chettinad Specialities"
    ],
    "regionalOrigin": "Chettinad Heritage",
    "heritageClassification": "Documented Heritage",
    "description": "Complete ceremonial banana-leaf meal served in authentic sequence: welcome panakam, pickle, Beans Poriyal, Kootu, Avial, Kathirikai Kara Kuzhambu, Rasam, Ponni Rice, Appalam, Payasam, and Buttermilk.",
    "culturalNote": "At Chettinad weddings and family celebrations, dishes are laid on the banana leaf in an exact left-to-right order reflecting balance of six tastes.",
    "prepMethod": "Multi-course preparation cooked fresh in brass vessels using cold-pressed oils and cow ghee.",
    "servingSuggestion": "Served course-by-course on fresh green banana leaf.",
    "ingredients": [
      "Ponni Rice",
      "Kathirikai Kuzhambu",
      "Beans Poriyal",
      "Kootu",
      "Avial",
      "Rasam",
      "Appalam",
      "Paal Payasam",
      "Neer Mor"
    ],
    "allergens": [
      "Dairy (Ghee/Curd)"
    ],
    "portion": "Full 12-Course Feast",
    "price": 425,
    "isVeg": true,
    "spiceLevel": "Mild",
    "prepTime": 18,
    "available": true,
    "rating": 4.9,
    "bestseller": true,
    "recommended": true,
    "image": "/images/menu/saiva-virundhu.png",
    "chefPairingIds": [
      "brass-filter-coffee"
    ],
    "customizations": [
      {
        "id": "meal",
        "label": "Meal Option",
        "options": [
          "Standard Virundhu",
          "Extra Rice & Kuzhambu (+₹60)",
          "Extra Appalam & Poriyal (+₹55)"
        ]
      }
    ],
    "video": "/videos/menu/saiva-virundhu.mp4"
  },
  {
    "id": "aachiyar-nonveg-virundhu",
    "tamilName": "அசைவ விருந்து",
    "name": "Grand Non-Veg Chettinad Virundhu",
    "categories": [
      "Chettinad Virundhu",
      "Traditional Non-Vegetarian",
      "Chettinad Specialities"
    ],
    "regionalOrigin": "Chettinad Heritage",
    "heritageClassification": "Documented Heritage",
    "description": "Festive banana-leaf feast uniting Chettinad Chicken Kuzhambu, Mutton Chukka, Kola Urundai (2 pcs), Seeraga Samba rice, Rasam, Appalam, and Kavuni Arisi.",
    "culturalNote": "Celebratory family hospitality tray bringing signature non-vegetarian and traditional sides together.",
    "prepMethod": "Each course cooked separately in small batches and plated together warm.",
    "servingSuggestion": "Start with Kola Urundai, move through Kuzhambu & Rasam, finish with Kavuni Arisi.",
    "ingredients": [
      "Seeraga Samba Rice",
      "Chettinad Chicken",
      "Mutton Chukka",
      "Kola Urundai",
      "Rasam",
      "Kavuni Arisi"
    ],
    "allergens": [
      "Dairy (Ghee)"
    ],
    "portion": "Grand Feast Platter",
    "price": 645,
    "isVeg": false,
    "spiceLevel": "Medium",
    "prepTime": 25,
    "available": true,
    "rating": 5.0,
    "bestseller": true,
    "recommended": true,
    "image": "/images/menu/aachiyar-nonveg-virundhu.png",
    "chefPairingIds": [
      "neer-mor"
    ],
    "customizations": [
      {
        "id": "spice",
        "label": "Overall Spice",
        "options": [
          "Balanced Festive",
          "Extra Peppery"
        ]
      }
    ],
    "video": "/videos/menu/aachiyar-nonveg-virundhu.mp4"
  },
  {
    "id": "kathirikai-kara-kuzhambu",
    "tamilName": "கத்திரிக்காய் காரக்குழம்பு & பருப்பு உசிலி",
    "name": "Kathirikai Kara Kuzhambu & Paruppu Usili",
    "categories": [
      "Traditional Vegetarian",
      "Chettinad Specialities"
    ],
    "regionalOrigin": "Tamil Nadu Regional",
    "heritageClassification": "Documented Heritage",
    "description": "Tangy tamarind-shallot brinjal gravy paired with crisp steamed-lentil crumbled Beans Paruppu Usili and hot Ponni rice.",
    "culturalNote": "An everyday cornerstone of Tamil vegetarian home dining—balancing sour tamarind warmth with protein-rich steamed lentils.",
    "prepMethod": "Tamarind simmered with roasted fenugreek & shallots; soaked toor/chana dal steamed and crumbled with beans.",
    "servingSuggestion": "Drizzle a spoon of warm gingelly oil or ghee over rice & kuzhambu.",
    "ingredients": [
      "Baby Brinjals",
      "Tamarind",
      "Shallots",
      "Toor Dal",
      "French Beans",
      "Gingelly Oil"
    ],
    "allergens": [],
    "portion": "Full Combo Meal",
    "price": 295,
    "isVeg": true,
    "spiceLevel": "Medium",
    "prepTime": 18,
    "available": true,
    "rating": 4.9,
    "bestseller": true,
    "recommended": true,
    "image": "/images/menu/kathirikai-kara-kuzhambu.png",
    "customizations": [
      {
        "id": "variety",
        "label": "Kuzhambu Choice",
        "options": [
          "Kathirikai Kara Kuzhambu",
          "Mochai Kuzhambu",
          "Vatha Kuzhambu"
        ]
      }
    ],
    "video": "/videos/menu/kathirikai-kara-kuzhambu.mp4"
  },
  {
    "id": "avial-kootu-platter",
    "tamilName": "அவியல், கூட்டு & கீரை மசியல்",
    "name": "Keerai Masiyal, Avial & Kootu Home Plate",
    "categories": [
      "Traditional Vegetarian"
    ],
    "regionalOrigin": "Tamil Nadu Regional",
    "heritageClassification": "Documented Heritage",
    "description": "Wholesome comfort trio: velvety churned greens (Keerai Masiyal), coconut-curd heirloom vegetables (Avial), and moong-dal Kootu with steamed rice.",
    "culturalNote": "Gentle, restorative home cooking showcasing seasonal Tamil greens and mild coconut tempering.",
    "prepMethod": "Hand-churned in clay chatti with wooden mathu and tempered in coconut oil.",
    "servingSuggestion": "Ideal with crispy Appalam or Urulai Roast.",
    "ingredients": [
      "Country Spinach",
      "Ash Gourd",
      "Drumstick",
      "Moong Dal",
      "Fresh Coconut",
      "Curd"
    ],
    "allergens": [
      "Dairy (Curd)"
    ],
    "portion": "Serves 1–2",
    "price": 265,
    "isVeg": true,
    "spiceLevel": "Mild",
    "prepTime": 16,
    "available": true,
    "rating": 4.8,
    "bestseller": false,
    "recommended": true,
    "image": "/images/menu/avial-kootu-platter.png",
    "customizations": [
      {
        "id": "side",
        "label": "Add Vegetable Side",
        "options": [
          "Standard Plate",
          "Add Vazhaikkai Poriyal (+₹65)",
          "Add Urulai Roast (+₹75)"
        ]
      }
    ],
    "video": "/videos/menu/avial-kootu-platter.mp4"
  },
  {
    "id": "chettinad-veg-kurma",
    "tamilName": "செட்டிநாடு காய்கறி குருமா / காளான் மசாலா",
    "name": "Chettinad Vegetable Kurma & Pepper Mushroom",
    "categories": [
      "Traditional Vegetarian",
      "Chettinad Specialities"
    ],
    "regionalOrigin": "Chettinad-Inspired Contemporary",
    "heritageClassification": "Contemporary Interpretation",
    "description": "Seasonal garden vegetables simmered in poppy-seed, cashew, and fennel coconut gravy, paired with cracked-pepper mushroom fry.",
    "culturalNote": "A contemporary Chettinad restaurant adaptation marrying classic spice pastes with tender vegetables and mushrooms.",
    "prepMethod": "Fresh coconut-cashew-fennel paste simmered gently with roasted mushrooms.",
    "servingSuggestion": "Best paired with Appam, Idiyappam, or Kal Dosai.",
    "ingredients": [
      "Button Mushrooms",
      "Carrots",
      "Beans",
      "Cashews",
      "Fennel",
      "Black Pepper"
    ],
    "allergens": [
      "Tree Nuts (Cashew)"
    ],
    "portion": "350g",
    "price": 285,
    "isVeg": true,
    "spiceLevel": "Medium",
    "prepTime": 18,
    "available": true,
    "rating": 4.7,
    "bestseller": false,
    "recommended": false,
    "image": "/images/menu/chettinad-veg-kurma.png",
    "customizations": [
      {
        "id": "item",
        "label": "Dish Focus",
        "options": [
          "Chettinad Veg Kurma",
          "Chettinad Mushroom Masala",
          "Chettinad Paneer Masala (+₹30)"
        ]
      }
    ],
    "video": "/videos/menu/chettinad-veg-kurma.mp4"
  },
  {
    "id": "mappillai-samba-meal",
    "tamilName": "மாப்பிள்ளை சம்பா & காட்டுயானம் பாரம்பரிய உணவு",
    "name": "Mappillai Samba & Kaatuyanam Heritage Rice Meal",
    "categories": [
      "Forgotten Flavours",
      "Traditional Vegetarian",
      "Rice and Biryani"
    ],
    "regionalOrigin": "Tamil Nadu Regional",
    "heritageClassification": "Documented Heritage",
    "description": "Nutty heirloom red Mappillai Samba or Kaatuyanam rice served with Manathakkali Vathal Kuzhambu, Pirandai Thuvaiyal, and Kollu Rasam.",
    "culturalNote": "Reviving indigenous Tamil paddy varieties valued for slow-release energy, mineral richness, and earthy aroma—paired with traditional medicinal greens.",
    "prepMethod": "Soaked and steamed gently to preserve bran nutrition; served with sun-dried berry kuzhambu.",
    "servingSuggestion": "Mix Pirandai Thuvaiyal with warm rice and ghee first, followed by Vathal Kuzhambu and Kollu Rasam.",
    "ingredients": [
      "Mappillai Samba Rice",
      "Manathakkali Vathal",
      "Pirandai",
      "Horse Gram (Kollu)",
      "Gingelly Oil"
    ],
    "allergens": [],
    "portion": "Full Nourishing Platter",
    "price": 345,
    "isVeg": true,
    "spiceLevel": "Mild",
    "prepTime": 20,
    "available": true,
    "rating": 4.9,
    "bestseller": true,
    "recommended": true,
    "image": "/images/menu/mappillai-samba-meal.png",
    "chefPairingIds": [
      "neer-mor",
      "ulundhu-kali"
    ],
    "customizations": [
      {
        "id": "grain",
        "label": "Heirloom Grain",
        "options": [
          "Mappillai Samba Rice",
          "Kaatuyanam Red Rice"
        ]
      }
    ],
    "video": "/videos/menu/mappillai-samba-meal.mp4"
  },
  {
    "id": "ragi-kambu-koozh",
    "tamilName": "கேழ்வரகு & கம்பு கூழ் (சின்ன வெங்காயம், மோர் மிளகாய்)",
    "name": "Traditional Ragi & Kambu Koozh with Mor Milagai",
    "categories": [
      "Forgotten Flavours",
      "Traditional Vegetarian",
      "Traditional Beverages"
    ],
    "regionalOrigin": "Tamil Nadu Regional",
    "heritageClassification": "Documented Heritage",
    "description": "Cooling stone-ground fermented finger-millet & pearl-millet porridge whisked with country buttermilk, crisp shallots, mango pickle, and sun-dried curd chillies.",
    "culturalNote": "A centuries-old rural Tamil summer staple designed for natural hydration and gut health, served in earthen/brass bowls.",
    "prepMethod": "Slow-cooked millet porridge fermented overnight and whisked smooth with fresh buttermilk.",
    "servingSuggestion": "Take a bite of raw shallot and crisp Mor Milagai with each cooling sip.",
    "ingredients": [
      "Ragi (Finger Millet)",
      "Kambu (Pearl Millet)",
      "Buttermilk",
      "Shallots",
      "Sun-Dried Curd Chilli"
    ],
    "allergens": [
      "Dairy (Buttermilk)"
    ],
    "portion": "350ml Bowl + Sides",
    "price": 155,
    "isVeg": true,
    "spiceLevel": "Mild",
    "prepTime": 10,
    "available": true,
    "rating": 4.8,
    "bestseller": false,
    "recommended": true,
    "image": "/images/menu/ragi-kambu-koozh.png",
    "customizations": [
      {
        "id": "millet",
        "label": "Millet Choice",
        "options": [
          "Ragi Koozh",
          "Kambu Koozh",
          "Kezhvaragu Kali + Kuzhambu (+₹45)"
        ]
      }
    ],
    "video": "/videos/menu/ragi-kambu-koozh.mp4"
  },
  {
    "id": "ulundhu-kali",
    "tamilName": "உளுந்து களி (நல்லெண்ணெய் & கருப்பட்டி)",
    "name": "Ulundhu Kali (Black Gram & Palm Jaggery)",
    "categories": [
      "Forgotten Flavours",
      "Heritage Sweets",
      "Traditional Vegetarian"
    ],
    "regionalOrigin": "Chettinad Heritage",
    "heritageClassification": "Documented Heritage",
    "description": "Silky, nourishing sweet pudding crafted from roasted black urad dal flour, Udangudi palm jaggery (karupatti), and generous cold-pressed gingelly oil.",
    "culturalNote": "Prepared across Chettinad and southern Tamil homes as a deeply restorative delicacy for bone strength and warmth.",
    "prepMethod": "Roasted black urad flour whisked lump-free into melted palm jaggery syrup and folded with pure gingelly oil.",
    "servingSuggestion": "Served warm with an extra drizzle of gingelly oil.",
    "ingredients": [
      "Black Urad Dal",
      "Palm Jaggery (Karupatti)",
      "Gingelly Oil",
      "Cardamom"
    ],
    "allergens": [],
    "portion": "180g",
    "price": 175,
    "isVeg": true,
    "spiceLevel": "Mild",
    "prepTime": 14,
    "available": true,
    "rating": 4.9,
    "bestseller": false,
    "recommended": true,
    "image": "/images/menu/ulundhu-kali.png",
    "customizations": [
      {
        "id": "oil",
        "label": "Finish",
        "options": [
          "Pure Gingelly Oil Classic",
          "Extra Palm Jaggery Drizzle"
        ]
      }
    ],
    "video": "/videos/menu/ulundhu-kali.mp4"
  },
  {
    "id": "kandarappam-seeyam",
    "tamilName": "கந்தரப்பம் & சீயம்",
    "name": "Chettinad Kandarappam & Seeyam Platter",
    "categories": [
      "Forgotten Flavours",
      "Traditional Snacks",
      "Heritage Sweets"
    ],
    "regionalOrigin": "Chettinad Heritage",
    "heritageClassification": "Documented Heritage",
    "description": "Lacy crispy-edged rice-jaggery-cardamom Kandarappam paired with traditional crispy chana-jaggery stuffed Seeyam spheres.",
    "culturalNote": "Signature festival and evening tiffin sweets native to Karaikudi & Kanadukathan family kitchens.",
    "prepMethod": "Fermented rice-lentil-jaggery batter fried gently in shallow cast-iron appachatti.",
    "servingSuggestion": "Serve warm alongside Sukku Malli Coffee.",
    "ingredients": [
      "Raw Rice",
      "Moong Dal",
      "Palm Jaggery",
      "Coconut",
      "Cardamom"
    ],
    "allergens": [],
    "portion": "4 Pieces (2 each)",
    "price": 165,
    "isVeg": true,
    "spiceLevel": "Mild",
    "prepTime": 15,
    "available": true,
    "rating": 4.9,
    "bestseller": false,
    "recommended": true,
    "image": "/images/menu/kandarappam-seeyam.png",
    "chefPairingIds": [
      "sukku-malli-coffee"
    ],
    "customizations": [
      {
        "id": "choice",
        "label": "Selection",
        "options": [
          "Combo (2 Kandarappam + 2 Seeyam)",
          "Kandarappam Only (4)",
          "Seeyam Only (4)"
        ]
      }
    ],
    "video": "/videos/menu/kandarappam-seeyam.mp4"
  },
  {
    "id": "kal-dosai",
    "tamilName": "கல் தோசை & காஞ்சிபுரம் இட்லி",
    "name": "Kal Dosai, Kanchipuram Idli & Kuzhi Paniyaram",
    "categories": [
      "Traditional Breakfast",
      "Traditional Vegetarian"
    ],
    "regionalOrigin": "Tamil Nadu Regional",
    "heritageClassification": "Documented Heritage",
    "description": "Soft spongy stone-griddle Kal Dosai, spiced pepper-cumin Kanchipuram Idli, or crisp-outside Kuzhi Paniyaram served with 3 chutneys & tiffin sambar.",
    "culturalNote": "Showcasing authentic fermented rice-and-lentil Tamil tiffin craftsmanship.",
    "prepMethod": "Naturally stone-ground fermented batter cooked on seasoned cast iron.",
    "servingSuggestion": "Pair with Chettinad Chicken Kuzhambu or Idli Podi & gingelly oil.",
    "ingredients": [
      "Parboiled Rice",
      "Urad Dal",
      "Black Pepper",
      "Cumin",
      "Coconut Chutney",
      "Tiffin Sambar"
    ],
    "allergens": [],
    "portion": "Full Tiffin Plate",
    "price": 165,
    "isVeg": true,
    "spiceLevel": "Mild",
    "prepTime": 14,
    "available": true,
    "rating": 4.8,
    "bestseller": true,
    "recommended": true,
    "image": "/images/menu/kal-dosai.png",
    "customizations": [
      {
        "id": "tiffin",
        "label": "Tiffin Choice",
        "options": [
          "Kal Dosai (2 Pcs)",
          "Kanchipuram Idli (2 Pcs)",
          "Kuzhi Paniyaram (6 Pcs)",
          "Appam + Coconut Milk"
        ]
      }
    ],
    "video": "/videos/menu/kal-dosai.mp4"
  },
  {
    "id": "idiyappam-ven-pongal",
    "tamilName": "இடியாப்பம் & வெண் பொங்கல்",
    "name": "Hand-Pressed Idiyappam & Ghee Ven Pongal",
    "categories": [
      "Traditional Breakfast",
      "Traditional Vegetarian"
    ],
    "regionalOrigin": "Tamil Nadu Regional",
    "heritageClassification": "Documented Heritage",
    "description": "Delicate steamed rice-noodle Idiyappam nests or comforting pepper-cumin-cashew Ven Pongal served with coconut milk & kosthu.",
    "culturalNote": "Hand-pressed through traditional wooden/brass sevazhai presses each morning.",
    "prepMethod": "Steamed fresh to order; Ven Pongal finished with cracked pepper and cow ghee.",
    "servingSuggestion": "Enjoy Idiyappam with sweetened cardamom coconut milk or spicy Chettinad curry.",
    "ingredients": [
      "Rice Flour",
      "Moong Dal",
      "Cow Ghee",
      "Cashews",
      "Cumin",
      "Black Pepper"
    ],
    "allergens": [
      "Dairy (Ghee)",
      "Tree Nuts (Cashew)"
    ],
    "portion": "320g",
    "price": 155,
    "isVeg": true,
    "spiceLevel": "Mild",
    "prepTime": 12,
    "available": true,
    "rating": 4.8,
    "bestseller": false,
    "recommended": false,
    "image": "/images/menu/idiyappam-ven-pongal.png",
    "customizations": [
      {
        "id": "dish",
        "label": "Selection",
        "options": [
          "Idiyappam (4 Nests)",
          "Ven Pongal + Sambar",
          "Puttu & Kadala Curry"
        ]
      }
    ],
    "video": "/videos/menu/idiyappam-ven-pongal.mp4"
  },
  {
    "id": "seeraga-samba-biryani",
    "tamilName": "சீரக சம்பா மட்டன் பிரியாணி",
    "name": "Seeraga Samba Mutton Biryani",
    "categories": [
      "Chettinad Specialities",
      "Traditional Non-Vegetarian",
      "Rice and Biryani",
      "Mutton Specialities"
    ],
    "regionalOrigin": "Chettinad Heritage",
    "heritageClassification": "Regional Variation",
    "description": "Aromatic short-grain Seeraga Samba rice dum-cooked with tender goat, mint, whole Chettinad spices, brinjal thokku, and raita.",
    "culturalNote": "Tamil Nadu's prized aromatic Seeraga Samba grain absorbs spice broth far more deeply than long-grain rice.",
    "prepMethod": "Sealed brass deg dum-cooking over gentle embers.",
    "servingSuggestion": "Pair with Mutton Chukka or cool onion raita.",
    "ingredients": [
      "Seeraga Samba Rice",
      "Tender Goat",
      "Mint",
      "Coriander",
      "Ghee",
      "Star Anise"
    ],
    "allergens": [
      "Dairy (Ghee/Curd)"
    ],
    "portion": "480g + Thokku & Raita",
    "price": 455,
    "isVeg": false,
    "spiceLevel": "Medium",
    "prepTime": 25,
    "available": true,
    "rating": 4.9,
    "bestseller": true,
    "recommended": true,
    "image": "/images/menu/seeraga-samba-biryani.png",
    "customizations": [
      {
        "id": "extra",
        "label": "Accompaniment",
        "options": [
          "Standard (Thokku + Raita)",
          "Add Boiled Egg (+₹25)",
          "Extra Mutton Pieces (+₹120)"
        ]
      }
    ],
    "video": "/videos/menu/seeraga-samba-biryani.mp4"
  },
  {
    "id": "variety-rice-trio",
    "tamilName": "எலுமிச்சை, புளி & எள்ளு சாதம்",
    "name": "Heritage Rice Trio (Tamarind, Lemon & Sesame)",
    "categories": [
      "Traditional Vegetarian",
      "Rice and Biryani"
    ],
    "regionalOrigin": "Tamil Nadu Regional",
    "heritageClassification": "Documented Heritage",
    "description": "Classic Tamil temple-style Puliyodarai (tamarind rice), fragrant roasted sesame Ellu Sadam, and turmeric-ginger Lemon Rice with appalam.",
    "culturalNote": "Crafted with freshly roasted sesame seeds and aged tamarind pulikachal.",
    "prepMethod": "Steamed Ponni grains folded gently by hand with roasted spice pastes.",
    "servingSuggestion": "Delicious alongside Urulai Roast or Vatha Kuzhambu.",
    "ingredients": [
      "Ponni Rice",
      "Black Sesame",
      "Aged Tamarind",
      "Peanuts",
      "Curry Leaves",
      "Gingelly Oil"
    ],
    "allergens": [
      "Peanuts",
      "Sesame"
    ],
    "portion": "380g Trio",
    "price": 225,
    "isVeg": true,
    "spiceLevel": "Mild",
    "prepTime": 12,
    "available": true,
    "rating": 4.8,
    "bestseller": false,
    "recommended": false,
    "image": "/images/menu/variety-rice-trio.png",
    "customizations": [
      {
        "id": "rice",
        "label": "Single or Trio",
        "options": [
          "Trio Sampler",
          "Puliyodarai Full",
          "Curd Rice with Pomegranate"
        ]
      }
    ],
    "video": "/videos/menu/variety-rice-trio.mp4"
  },
  {
    "id": "kai-murukku-adhirasam",
    "tamilName": "கை முறுக்கு & அதிரசம்",
    "name": "Hand-Twisted Kai Murukku & Adhirasam",
    "categories": [
      "Traditional Snacks",
      "Heritage Sweets",
      "Forgotten Flavours"
    ],
    "regionalOrigin": "Chettinad Heritage",
    "heritageClassification": "Documented Heritage",
    "description": "Artisanal 5-spiral hand-twisted Karaikudi Kai Murukku paired with soft palm-jaggery fermented Adhirasam.",
    "culturalNote": "Hand-twisted exclusively by fingers without moulds—a treasured Chettinad craft skill passed through generations.",
    "prepMethod": "Hand-spun rice-urad dough fried crisp in pure groundnut oil.",
    "servingSuggestion": "Perfect evening companion with Brass Filter Kaapi.",
    "ingredients": [
      "Raw Rice",
      "Urad Dal",
      "Cumin",
      "Palm Jaggery",
      "Cardamom"
    ],
    "allergens": [],
    "portion": "4 Murukku + 2 Adhirasam",
    "price": 185,
    "isVeg": true,
    "spiceLevel": "Mild",
    "prepTime": 10,
    "available": true,
    "rating": 4.9,
    "bestseller": true,
    "recommended": true,
    "image": "/images/menu/kai-murukku-adhirasam.png",
    "chefPairingIds": [
      "brass-filter-coffee"
    ],
    "customizations": [
      {
        "id": "pack",
        "label": "Serving",
        "options": [
          "Plated Tasting",
          "Heritage Gift Tin (+₹40)"
        ]
      }
    ],
    "video": "/videos/menu/kai-murukku-adhirasam.mp4"
  },
  {
    "id": "kavuni-arisi",
    "tamilName": "கருப்பு கவுனி அரிசி அல்வா",
    "name": "Karuppu Kavuni Arisi Sweet",
    "categories": [
      "Chettinad Specialities",
      "Heritage Sweets",
      "Forgotten Flavours"
    ],
    "regionalOrigin": "Chettinad Heritage",
    "heritageClassification": "Documented Heritage",
    "description": "Heirloom black glutinous rice slow-simmered in fresh coconut milk, palm jaggery, cardamom, and golden ghee-roasted cashews.",
    "culturalNote": "Historically brought back through Chettiar maritime trade with Burma and adopted into every auspicious Karaikudi feast.",
    "prepMethod": "Soaked overnight and simmered slowly with fresh coconut cream until glossy.",
    "servingSuggestion": "Served warm in small hammered brass bowls.",
    "ingredients": [
      "Black Kavuni Rice",
      "Coconut Milk",
      "Palm Jaggery",
      "Ghee Cashews",
      "Cardamom"
    ],
    "allergens": [
      "Dairy (Ghee)",
      "Tree Nuts (Cashew)"
    ],
    "portion": "180g",
    "price": 195,
    "isVeg": true,
    "spiceLevel": "Mild",
    "prepTime": 10,
    "available": true,
    "rating": 5.0,
    "bestseller": true,
    "recommended": true,
    "image": "/images/menu/kavuni-arisi.png",
    "customizations": [
      {
        "id": "sweet",
        "label": "Sweet Style",
        "options": [
          "Classic Coconut-Jaggery",
          "Paal Kozhukattai",
          "Therattipal"
        ]
      }
    ],
    "video": "/videos/menu/kavuni-arisi.mp4"
  },
  {
    "id": "brass-filter-coffee",
    "tamilName": "பித்தளை டவரா பில்டர் காபி",
    "name": "Brass Davara Filter Kaapi",
    "categories": [
      "Traditional Beverages",
      "Chettinad Specialities"
    ],
    "regionalOrigin": "Tamil Nadu Regional",
    "heritageClassification": "Documented Heritage",
    "description": "Freshly brewed Chikmagalur estate arabica-chicory decoction whisked frothy with farm milk and poured in traditional brass davara-tumbler.",
    "culturalNote": "Served yard-pulled ('degree kaapi') for velvety natural froth.",
    "prepMethod": "Slow-drip brass coffee filter brewed fresh every hour.",
    "servingSuggestion": "Ideal finale after a Chettinad Virundhu or with Kai Murukku.",
    "ingredients": [
      "Roasted Coffee Decoction",
      "Whole Farm Milk",
      "Unrefined Cane Sugar"
    ],
    "allergens": [
      "Dairy (Milk)"
    ],
    "portion": "200ml",
    "price": 95,
    "isVeg": true,
    "spiceLevel": "Mild",
    "prepTime": 6,
    "available": true,
    "rating": 4.9,
    "bestseller": true,
    "recommended": true,
    "image": "/images/menu/brass-filter-coffee.png",
    "customizations": [
      {
        "id": "sugar",
        "label": "Sweetness",
        "options": [
          "Classic Cane Sugar",
          "Palm Jaggery (Karupatti)",
          "No Sugar"
        ]
      }
    ],
    "video": "/videos/menu/brass-filter-coffee.mp4"
  },
  {
    "id": "sukku-malli-coffee",
    "tamilName": "சுக்கு மல்லி காபி & பானகம்",
    "name": "Sukku Malli Herbal Coffee & Jaggery Panakam",
    "categories": [
      "Traditional Beverages",
      "Forgotten Flavours"
    ],
    "regionalOrigin": "Tamil Nadu Regional",
    "heritageClassification": "Documented Heritage",
    "description": "Caffeine-free traditional dry-ginger, roasted coriander & black-pepper infusion, or chilled lemon-cardamom-tulsi Jaggery Panakam.",
    "culturalNote": "Time-honoured Tamil home digestive served warmly after heavy feasts or cooling during warm afternoons.",
    "prepMethod": "Dry-roasted coriander seeds & crushed sukku steeped with palm jaggery.",
    "servingSuggestion": "Choose warm Sukku Malli or chilled Panakam.",
    "ingredients": [
      "Dry Ginger (Sukku)",
      "Coriander Seeds",
      "Black Pepper",
      "Palm Jaggery",
      "Cardamom"
    ],
    "allergens": [],
    "portion": "220ml",
    "price": 90,
    "isVeg": true,
    "spiceLevel": "Mild",
    "prepTime": 8,
    "available": true,
    "rating": 4.8,
    "bestseller": false,
    "recommended": true,
    "image": "/images/menu/sukku-malli-coffee.png",
    "customizations": [
      {
        "id": "drink",
        "label": "Beverage",
        "options": [
          "Warm Sukku Malli Coffee",
          "Chilled Panakam",
          "Spiced Neer Mor (Buttermilk)",
          "Nannari Sarbath"
        ]
      }
    ],
    "video": "/videos/menu/sukku-malli-coffee.mp4"
  },
  {
    "id": "aadi-maavadu-special",
    "tamilName": "ஆடி மாத மாவடு & கூழ் விருந்து",
    "name": "Monsoon Aadi Koozh & Baby Mango Maavadu",
    "categories": [
      "Seasonal Specialities",
      "Forgotten Flavours"
    ],
    "regionalOrigin": "Tamil Nadu Regional",
    "heritageClassification": "Documented Heritage",
    "description": "Seasonal Aadi-month millet porridge paired with brined tender baby mangoes (Maavadu) and sundakkai vathal.",
    "culturalNote": "Prepared strictly during the Tamil Aadi monsoon season (July–August) when fresh baby mangoes and millet harvests align.",
    "prepMethod": "Traditional ceramic-jar brined baby mangoes cured in mustard and castor-gingelly oil.",
    "servingSuggestion": "Available exclusively during Aadi season.",
    "ingredients": [
      "Baby Mangoes (Maavadu)",
      "Mustard",
      "Kambu",
      "Ragi",
      "Buttermilk"
    ],
    "allergens": [
      "Dairy (Buttermilk)"
    ],
    "portion": "Seasonal Tasting",
    "price": 190,
    "isVeg": true,
    "spiceLevel": "Medium",
    "prepTime": 12,
    "available": false,
    "seasonalOnly": true,
    "rating": 4.9,
    "bestseller": false,
    "recommended": false,
    "image": "/images/menu/aadi-maavadu-special.png",
    "customizations": [],
    "video": "/videos/menu/aadi-maavadu-special.mp4"
  }
];
