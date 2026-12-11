import type { Activity, DayPlan, TripData } from "@/context/TripContext";

export type FallbackHistoryMessage = {
  content: string;
  sender: "me" | "other";
};

export type FallbackProfile = {
  name?: string;
  nationality?: string;
  mealPreference?: string;
  accessibilityNeeds?: string;
  seatPreference?: string;
  budgetTier?: string;
  autonomyLevel?: string;
};

type DestinationTemplate = {
  match: RegExp;
  destination: string;
  airportCode: string;
  airportName: string;
  airportLat: number;
  airportLng: number;
  centerLat: number;
  centerLng: number;
  defaultCurrencySymbol: string;
  defaultCurrencyCode: string;
  weatherSummary: string;
  tempC: number;
  hotel: {
    name: string;
    description: string;
    lat: number;
    lng: number;
    nightlyCostUsd: number;
    rating: number;
  };
  days: {
    label: string;
    weather: string;
    activities: Array<{
      time: string;
      name: string;
      description: string;
      type: Activity["type"];
      locationQuery: string;
      lat: number;
      lng: number;
      costUsd: number;
      rating: number;
    }>;
  }[];
};

const DESTINATION_TEMPLATES: DestinationTemplate[] = [
  {
    match: /\b(japan|tokyo|kyoto|osaka)\b/i,
    destination: "Tokyo, Kyoto & Osaka, Japan",
    airportCode: "HND",
    airportName: "Tokyo Haneda Airport",
    airportLat: 35.5494,
    airportLng: 139.7798,
    centerLat: 35.6762,
    centerLng: 139.6503,
    defaultCurrencySymbol: "$",
    defaultCurrencyCode: "USD",
    weatherSummary: "Crisp autumn skies · 19°C",
    tempC: 19,
    hotel: {
      name: "TRUNK(HOTEL) Yoyogi Park",
      description: "Boutique design hotel overlooking Yoyogi Park with spacious step-free suites and rapid metro connections.",
      lat: 35.6675,
      lng: 139.6914,
      nightlyCostUsd: 340,
      rating: 4.8,
    },
    days: [
      {
        label: "Shibuya & Meiji",
        weather: "Clear & crisp",
        activities: [
          {
            time: "17:30",
            name: "Meiji Jingu & Harajuku Walk",
            description: "Serene forested shrine path followed by Omotesando architectural cafés.",
            type: "attraction",
            locationQuery: "Meiji Jingu, Tokyo",
            lat: 35.6764,
            lng: 139.6993,
            costUsd: 15,
            rating: 4.9,
          },
          {
            time: "19:45",
            name: "Shibuya Crossing & Izakaya Tasting",
            description: "Evening skyline overlook at Shibuya Sky followed by seasonal charcoal grill dining.",
            type: "restaurant",
            locationQuery: "Shibuya Sky, Tokyo",
            lat: 35.6585,
            lng: 139.7022,
            costUsd: 90,
            rating: 4.8,
          },
        ],
      },
      {
        label: "Tsukiji & Asakusa",
        weather: "Partly sunny",
        activities: [
          {
            time: "08:30",
            name: "Tsukiji Outer Market Food Tour",
            description: "Morning market walk featuring fresh sashimi, matcha sweets, and artisan knives.",
            type: "restaurant",
            locationQuery: "Tsukiji Outer Market, Tokyo",
            lat: 35.6655,
            lng: 139.7707,
            costUsd: 65,
            rating: 4.8,
          },
          {
            time: "11:15",
            name: "Senso-ji Temple & Nakamise",
            description: "Tokyo's oldest Buddhist temple with lantern gates and traditional craft shops.",
            type: "attraction",
            locationQuery: "Senso-ji Temple, Tokyo",
            lat: 35.7148,
            lng: 139.7967,
            costUsd: 20,
            rating: 4.9,
          },
          {
            time: "17:00",
            name: "teamLab Planets TOKYO",
            description: "Immersive digital art installations with mirrored rooms and floating flower gardens.",
            type: "attraction",
            locationQuery: "teamLab Planets TOKYO",
            lat: 35.6491,
            lng: 139.7897,
            costUsd: 55,
            rating: 4.8,
          },
        ],
      },
      {
        label: "Shinkansen to Kyoto",
        weather: "Bright sunshine",
        activities: [
          {
            time: "09:00",
            name: "Nozomi Bullet Train to Kyoto",
            description: "High-speed rail from Tokyo Station to Kyoto with Mt. Fuji views and luggage forwarding.",
            type: "transport",
            locationQuery: "Kyoto Station, Japan",
            lat: 34.9858,
            lng: 135.7588,
            costUsd: 195,
            rating: 4.9,
          },
          {
            time: "13:30",
            name: "Fushimi Inari Taisha",
            description: "Walk beneath thousands of vermilion torii gates winding up wooded Mount Inari.",
            type: "attraction",
            locationQuery: "Fushimi Inari Taisha, Kyoto",
            lat: 34.9671,
            lng: 135.7727,
            costUsd: 0,
            rating: 4.9,
          },
          {
            time: "19:00",
            name: "Gion Machiya Kaiseki Dinner",
            description: "Multi-course Kyoto seasonal tasting menu in a quiet lantern-lit wooden townhouse.",
            type: "restaurant",
            locationQuery: "Gion Corner, Kyoto",
            lat: 35.0037,
            lng: 135.7756,
            costUsd: 150,
            rating: 4.8,
          },
        ],
      },
      {
        label: "Arashiyama & Nishiki",
        weather: "Mild autumn breeze",
        activities: [
          {
            time: "08:00",
            name: "Arashiyama Bamboo Grove",
            description: "Early-morning stroll through towering bamboo stalks and Tenryu-ji Zen gardens.",
            type: "attraction",
            locationQuery: "Arashiyama Bamboo Grove, Kyoto",
            lat: 35.0168,
            lng: 135.6713,
            costUsd: 18,
            rating: 4.9,
          },
          {
            time: "12:30",
            name: "Nishiki Market Food Crawl",
            description: "Kyoto's covered culinary street for yuba, sesame treats, and Uji matcha.",
            type: "restaurant",
            locationQuery: "Nishiki Market, Kyoto",
            lat: 35.005,
            lng: 135.7649,
            costUsd: 55,
            rating: 4.7,
          },
          {
            time: "16:30",
            name: "Kiyomizu-dera Sunset Terrace",
            description: "Historic hillside temple overlooking Kyoto rooftops and maple foliage.",
            type: "attraction",
            locationQuery: "Kiyomizu-dera, Kyoto",
            lat: 34.9949,
            lng: 135.785,
            costUsd: 15,
            rating: 4.9,
          },
        ],
      },
      {
        label: "Osaka Street Food",
        weather: "Clear evening",
        activities: [
          {
            time: "10:00",
            name: "Osaka Castle Park",
            description: "Moat-ringed stone ramparts and museum inside the reconstructed 16th-century keep.",
            type: "attraction",
            locationQuery: "Osaka Castle, Osaka",
            lat: 34.6873,
            lng: 135.5262,
            costUsd: 20,
            rating: 4.7,
          },
          {
            time: "14:00",
            name: "Kuromon Ichiba Market",
            description: "Osaka's lively kitchen market with grilled scallops, wagyu skewers, and fruit stands.",
            type: "restaurant",
            locationQuery: "Kuromon Market, Osaka",
            lat: 34.6654,
            lng: 135.5063,
            costUsd: 60,
            rating: 4.7,
          },
          {
            time: "19:00",
            name: "Dotonbori Canal & Okonomiyaki",
            description: "Neon canal promenade and sizzling Osaka-style savory pancakes.",
            type: "restaurant",
            locationQuery: "Dotonbori, Osaka",
            lat: 34.6687,
            lng: 135.5013,
            costUsd: 70,
            rating: 4.8,
          },
        ],
      },
    ],
  },
  {
    match: /\b(paris|france|loire)\b/i,
    destination: "Paris & Loire Valley, France",
    airportCode: "CDG",
    airportName: "Paris Charles de Gaulle Airport",
    airportLat: 49.0097,
    airportLng: 2.5479,
    centerLat: 48.8566,
    centerLng: 2.3522,
    defaultCurrencySymbol: "$",
    defaultCurrencyCode: "USD",
    weatherSummary: "Mild & bright · 21°C",
    tempC: 21,
    hotel: {
      name: "Hôtel Madame Rêve",
      description: "Restored landmark building with panoramic rooftop terrace, connecting family rooms, and lift access near the Louvre.",
      lat: 48.8647,
      lng: 2.3442,
      nightlyCostUsd: 380,
      rating: 4.8,
    },
    days: [
      {
        label: "Seine & Eiffel",
        weather: "Golden afternoon",
        activities: [
          {
            time: "16:30",
            name: "Jardin des Tuileries & Palais-Royal",
            description: "Gentle arrival walk through shaded chestnut avenues and café gardens.",
            type: "attraction",
            locationQuery: "Tuileries Garden, Paris",
            lat: 48.8635,
            lng: 2.3275,
            costUsd: 0,
            rating: 4.8,
          },
          {
            time: "19:00",
            name: "Seine Twilight River Cruise",
            description: "Open-deck boat ride past Notre-Dame, Musée d'Orsay, and the sparkling Eiffel Tower.",
            type: "attraction",
            locationQuery: "Eiffel Tower, Paris",
            lat: 48.8584,
            lng: 2.2945,
            costUsd: 55,
            rating: 4.8,
          },
        ],
      },
      {
        label: "Louvre & Le Marais",
        weather: "Sunny & mild",
        activities: [
          {
            time: "09:00",
            name: "Louvre Museum Timed Highlights",
            description: "Curated 2.5-hour route with step-free elevator access through the Denon wing.",
            type: "attraction",
            locationQuery: "Louvre Museum, Paris",
            lat: 48.8606,
            lng: 2.3376,
            costUsd: 60,
            rating: 4.9,
          },
          {
            time: "13:00",
            name: "Place des Vosges & Le Marais",
            description: "Picnic or café lunch under historic brick arcades with boutique pastry stops.",
            type: "restaurant",
            locationQuery: "Place des Vosges, Paris",
            lat: 48.8556,
            lng: 2.3655,
            costUsd: 85,
            rating: 4.8,
          },
          {
            time: "19:30",
            name: "Bistro Paul Bert",
            description: "Neighborhood French bistro dinner with seasonal classics and warm service.",
            type: "restaurant",
            locationQuery: "Bistro Paul Bert, Paris",
            lat: 48.8519,
            lng: 2.3852,
            costUsd: 135,
            rating: 4.8,
          },
        ],
      },
      {
        label: "Loire Châteaux",
        weather: "Partly cloudy",
        activities: [
          {
            time: "08:30",
            name: "TGV Rail to Loire Valley",
            description: "Direct high-speed train from Montparnasse to Tours with private transfer.",
            type: "transport",
            locationQuery: "Chateau de Chambord, France",
            lat: 47.6161,
            lng: 1.5172,
            costUsd: 160,
            rating: 4.8,
          },
          {
            time: "11:00",
            name: "Château de Chambord & Gardens",
            description: "Renaissance double-helix staircase, expansive park grounds, and riverside picnic.",
            type: "attraction",
            locationQuery: "Chateau de Chambord, France",
            lat: 47.6161,
            lng: 1.5172,
            costUsd: 55,
            rating: 4.9,
          },
          {
            time: "15:30",
            name: "Château de Chenonceau",
            description: "Iconic arched château spanning the River Cher with manicured labyrinth gardens.",
            type: "attraction",
            locationQuery: "Chateau de Chenonceau, France",
            lat: 47.3249,
            lng: 1.0703,
            costUsd: 50,
            rating: 4.9,
          },
        ],
      },
      {
        label: "Orsay & Montmartre",
        weather: "Warm sunshine",
        activities: [
          {
            time: "09:30",
            name: "Musée d'Orsay & Covered Passages",
            description: "Impressionist collection inside the Beaux-Arts station, plus rainy-day 19th-century arcades.",
            type: "attraction",
            locationQuery: "Musee d'Orsay, Paris",
            lat: 48.86,
            lng: 2.3266,
            costUsd: 45,
            rating: 4.9,
          },
          {
            time: "15:30",
            name: "Montmartre & Sacré-Cœur",
            description: "Funicular ride up the hill, Place du Tertre artists, and sunset views over Paris.",
            type: "attraction",
            locationQuery: "Sacre-Coeur, Paris",
            lat: 48.8867,
            lng: 2.3431,
            costUsd: 35,
            rating: 4.8,
          },
        ],
      },
    ],
  },
  {
    match: /\b(dubai|uae|abu dhabi)\b/i,
    destination: "Dubai, UAE",
    airportCode: "DXB",
    airportName: "Dubai International Airport",
    airportLat: 25.2532,
    airportLng: 55.3657,
    centerLat: 25.2048,
    centerLng: 55.2708,
    defaultCurrencySymbol: "AED ",
    defaultCurrencyCode: "AED",
    weatherSummary: "Warm desert sun · 26°C",
    tempC: 26,
    hotel: {
      name: "25hours Hotel One Central",
      description: "Design-rich stay facing the Museum of the Future with rooftop pool and seamless metro access.",
      lat: 25.2219,
      lng: 55.2848,
      nightlyCostUsd: 290,
      rating: 4.8,
    },
    days: [
      {
        label: "Downtown & Fountain",
        weather: "Warm & clear",
        activities: [
          {
            time: "17:00",
            name: "Burj Khalifa At The Top",
            description: "Sunset ascent to Level 124/125 overlooking Downtown Dubai and the Arabian Gulf.",
            type: "attraction",
            locationQuery: "Burj Khalifa, Dubai",
            lat: 25.1972,
            lng: 55.2744,
            costUsd: 65,
            rating: 4.8,
          },
          {
            time: "20:00",
            name: "Orfali Bros Bistro",
            description: "Award-winning contemporary Middle Eastern tasting menu in Jumeirah.",
            type: "restaurant",
            locationQuery: "Orfali Bros Bistro, Dubai",
            lat: 25.1886,
            lng: 55.2392,
            costUsd: 140,
            rating: 4.9,
          },
        ],
      },
      {
        label: "Old Dubai & Creek",
        weather: "Bright skies",
        activities: [
          {
            time: "09:00",
            name: "Al Fahidi Historical Neighbourhood",
            description: "Wind-tower courtyards, Emirati coffee tasting, and wooden abra boat across Dubai Creek.",
            type: "attraction",
            locationQuery: "Al Fahidi Historical Neighbourhood, Dubai",
            lat: 25.2636,
            lng: 55.2972,
            costUsd: 35,
            rating: 4.8,
          },
          {
            time: "13:30",
            name: "Museum of the Future",
            description: "Calligraphy-clad architectural landmark with climate-controlled interactive exhibits.",
            type: "attraction",
            locationQuery: "Museum of the Future, Dubai",
            lat: 25.2192,
            lng: 55.2819,
            costUsd: 45,
            rating: 4.8,
          },
          {
            time: "19:30",
            name: "Arabian Tea House & Creekside",
            description: "Courtyard dinner featuring saffron rice, grilled halloumi, and mint lemonade.",
            type: "restaurant",
            locationQuery: "Arabian Tea House, Al Fahidi, Dubai",
            lat: 25.2631,
            lng: 55.2994,
            costUsd: 55,
            rating: 4.7,
          },
        ],
      },
      {
        label: "Desert Conservation",
        weather: "Golden dusk",
        activities: [
          {
            time: "10:30",
            name: "Alserkal Avenue Art District",
            description: "Air-conditioned contemporary galleries, indie roasters, and design studios.",
            type: "attraction",
            locationQuery: "Alserkal Avenue, Dubai",
            lat: 25.1404,
            lng: 55.2259,
            costUsd: 25,
            rating: 4.7,
          },
          {
            time: "15:30",
            name: "Dubai Desert Conservation Sunset",
            description: "Late-afternoon dune drive in vintage Land Rovers followed by stargazing dinner.",
            type: "attraction",
            locationQuery: "Dubai Desert Conservation Reserve",
            lat: 24.8261,
            lng: 55.6683,
            costUsd: 165,
            rating: 4.9,
          },
        ],
      },
    ],
  },
  {
    match: /\b(london|uk|england)\b/i,
    destination: "London, United Kingdom",
    airportCode: "LHR",
    airportName: "London Heathrow Airport",
    airportLat: 51.47,
    airportLng: -0.4543,
    centerLat: 51.5074,
    centerLng: -0.1278,
    defaultCurrencySymbol: "£",
    defaultCurrencyCode: "GBP",
    weatherSummary: "Crisp & bright · 16°C",
    tempC: 16,
    hotel: {
      name: "The Hoxton, Southwark",
      description: "Stylish river-adjacent hotel with step-free lifts and easy Tube access to the West End and Borough.",
      lat: 51.5061,
      lng: -0.1045,
      nightlyCostUsd: 295,
      rating: 4.7,
    },
    days: [
      {
        label: "South Bank & Borough",
        weather: "Partly cloudy",
        activities: [
          {
            time: "15:30",
            name: "Borough Market & South Bank Walk",
            description: "Artisan food stalls beneath Victorian railway arches and Thames riverside views.",
            type: "restaurant",
            locationQuery: "Borough Market, London",
            lat: 51.5055,
            lng: -0.091,
            costUsd: 45,
            rating: 4.8,
          },
          {
            time: "18:30",
            name: "Tate Modern & Millennium Bridge",
            description: "Modern art galleries in the former Bankside power station overlooking St. Paul's.",
            type: "attraction",
            locationQuery: "Tate Modern, London",
            lat: 51.5076,
            lng: -0.0994,
            costUsd: 0,
            rating: 4.8,
          },
        ],
      },
      {
        label: "Westminster & Soho",
        weather: "Crisp sunshine",
        activities: [
          {
            time: "09:30",
            name: "Westminster Abbey & St. James's Park",
            description: "Gothic royal church followed by lakeside walk toward Buckingham Palace.",
            type: "attraction",
            locationQuery: "Westminster Abbey, London",
            lat: 51.4994,
            lng: -0.1273,
            costUsd: 40,
            rating: 4.8,
          },
          {
            time: "13:30",
            name: "British Museum Great Court",
            description: "World history highlights under Norman Foster's glass roof.",
            type: "attraction",
            locationQuery: "British Museum, London",
            lat: 51.5194,
            lng: -0.127,
            costUsd: 0,
            rating: 4.9,
          },
          {
            time: "19:30",
            name: "Dishoom Covent Garden",
            description: "Bombay-inspired brasserie dinner in the heart of the West End.",
            type: "restaurant",
            locationQuery: "Dishoom Covent Garden, London",
            lat: 51.5123,
            lng: -0.1268,
            costUsd: 70,
            rating: 4.8,
          },
        ],
      },
      {
        label: "Notting Hill & Tower",
        weather: "Mild breeze",
        activities: [
          {
            time: "09:30",
            name: "Tower of London & Tower Bridge",
            description: "Crown Jewels and riverside fortress walls at morning opening.",
            type: "attraction",
            locationQuery: "Tower of London, London",
            lat: 51.5081,
            lng: -0.0759,
            costUsd: 45,
            rating: 4.8,
          },
          {
            time: "15:00",
            name: "Kensington Gardens & Portobello",
            description: "Pastel townhouses, bookshops, and tranquil royal park paths.",
            type: "attraction",
            locationQuery: "Portobello Road, London",
            lat: 51.5159,
            lng: -0.2055,
            costUsd: 35,
            rating: 4.7,
          },
        ],
      },
    ],
  },
  {
    match: /\b(new york|nyc|manhattan|brooklyn)\b/i,
    destination: "New York City, USA",
    airportCode: "JFK",
    airportName: "John F. Kennedy International Airport",
    airportLat: 40.6413,
    airportLng: -73.7781,
    centerLat: 40.7128,
    centerLng: -74.006,
    defaultCurrencySymbol: "$",
    defaultCurrencyCode: "USD",
    weatherSummary: "Crisp skies · 64°F",
    tempC: 18,
    hotel: {
      name: "The Crosby Street Hotel",
      description: "Quiet cobblestone SoHo boutique hotel with elevator access and sunlit garden courtyard.",
      lat: 40.7229,
      lng: -73.9977,
      nightlyCostUsd: 410,
      rating: 4.8,
    },
    days: [
      {
        label: "SoHo & High Line",
        weather: "Clear & breezy",
        activities: [
          {
            time: "16:00",
            name: "The High Line & Little Island",
            description: "Elevated greenway walk above Chelsea galleries down to the Hudson River pier.",
            type: "attraction",
            locationQuery: "The High Line, New York",
            lat: 40.748,
            lng: -74.0048,
            costUsd: 0,
            rating: 4.8,
          },
          {
            time: "19:30",
            name: "Via Carota West Village",
            description: "Classic West Village trattoria famous for seasonal plates and warm ambiance.",
            type: "restaurant",
            locationQuery: "Via Carota, New York",
            lat: 40.7332,
            lng: -74.0036,
            costUsd: 110,
            rating: 4.8,
          },
        ],
      },
      {
        label: "Central Park & Met",
        weather: "Sunny",
        activities: [
          {
            time: "09:30",
            name: "Central Park Bethesda Terrace",
            description: "Morning stroll through the Mall, Bow Bridge, and reservoir loop.",
            type: "attraction",
            locationQuery: "Bethesda Terrace, Central Park, New York",
            lat: 40.7744,
            lng: -73.9708,
            costUsd: 0,
            rating: 4.9,
          },
          {
            time: "11:30",
            name: "The Metropolitan Museum of Art",
            description: "Two-hour curated museum visit including the Temple of Dendur and rooftop garden.",
            type: "attraction",
            locationQuery: "Metropolitan Museum of Art, New York",
            lat: 40.7794,
            lng: -73.9632,
            costUsd: 60,
            rating: 4.9,
          },
          {
            time: "19:30",
            name: "Top of the Rock & Midtown",
            description: "Panoramas of the Empire State Building and illuminated Manhattan skyline.",
            type: "attraction",
            locationQuery: "Top of the Rock, New York",
            lat: 40.7593,
            lng: -73.9794,
            costUsd: 88,
            rating: 4.8,
          },
        ],
      },
      {
        label: "DUMBO & Brooklyn",
        weather: "Mild sun",
        activities: [
          {
            time: "09:30",
            name: "Brooklyn Bridge & DUMBO",
            description: "Walk across the iconic suspension bridge into Brooklyn Bridge Park waterfront.",
            type: "attraction",
            locationQuery: "Brooklyn Bridge Park, New York",
            lat: 40.7024,
            lng: -73.9958,
            costUsd: 0,
            rating: 4.9,
          },
          {
            time: "13:00",
            name: "Time Out Market & Cobble Hill",
            description: "Waterfront tasting hall followed by tree-lined brownstone neighborhood stroll.",
            type: "restaurant",
            locationQuery: "Time Out Market New York, Brooklyn",
            lat: 40.7034,
            lng: -73.9921,
            costUsd: 65,
            rating: 4.7,
          },
        ],
      },
    ],
  },
  {
    match: /\b(rome|italy|florence|venice|amalfi|milan)\b/i,
    destination: "Rome & Florence, Italy",
    airportCode: "FCO",
    airportName: "Rome Fiumicino Airport",
    airportLat: 41.8003,
    airportLng: 12.2389,
    centerLat: 41.9028,
    centerLng: 12.4964,
    defaultCurrencySymbol: "€",
    defaultCurrencyCode: "EUR",
    weatherSummary: "Warm Mediterranean · 22°C",
    tempC: 22,
    hotel: {
      name: "Chapter Roma",
      description: "Boutique townhouse hotel in Regola near Campo de' Fiori with elevator and artisan breakfast.",
      lat: 41.8942,
      lng: 12.4748,
      nightlyCostUsd: 280,
      rating: 4.8,
    },
    days: [
      {
        label: "Centro Storico",
        weather: "Golden evening",
        activities: [
          {
            time: "16:30",
            name: "Pantheon & Piazza Navona",
            description: "Architectural stroll from the Roman oculus to Bernini's Fountain of the Four Rivers.",
            type: "attraction",
            locationQuery: "Pantheon, Rome",
            lat: 41.8986,
            lng: 12.4769,
            costUsd: 15,
            rating: 4.9,
          },
          {
            time: "19:30",
            name: "Trastevere Trattoria Dinner",
            description: "Handmade cacio e pepe and seasonal Roman artichokes in ivy-draped alleys.",
            type: "restaurant",
            locationQuery: "Trastevere, Rome",
            lat: 41.8894,
            lng: 12.4706,
            costUsd: 80,
            rating: 4.8,
          },
        ],
      },
      {
        label: "Colosseum & Forum",
        weather: "Sunny skies",
        activities: [
          {
            time: "09:00",
            name: "Colosseum & Roman Forum",
            description: "Morning timed arena entry with shaded Palatine Hill garden walk.",
            type: "attraction",
            locationQuery: "Colosseum, Rome",
            lat: 41.8902,
            lng: 12.4922,
            costUsd: 55,
            rating: 4.9,
          },
          {
            time: "16:30",
            name: "Villa Borghese & Pincio Terrace",
            description: "Pine-shaded hilltop park overlooking Piazza del Popolo at sunset.",
            type: "attraction",
            locationQuery: "Villa Borghese, Rome",
            lat: 41.9129,
            lng: 12.4852,
            costUsd: 35,
            rating: 4.8,
          },
        ],
      },
      {
        label: "Vatican & Trevi",
        weather: "Warm sun",
        activities: [
          {
            time: "08:30",
            name: "Vatican Museums & Sistine Chapel",
            description: "Early-entry gallery route through Raphael Rooms and St. Peter's Square.",
            type: "attraction",
            locationQuery: "Vatican Museums, Rome",
            lat: 41.9065,
            lng: 12.4536,
            costUsd: 65,
            rating: 4.9,
          },
          {
            time: "18:00",
            name: "Trevi Fountain & Gelato Walk",
            description: "Evening stroll past the Spanish Steps and artisanal pistachio gelato.",
            type: "restaurant",
            locationQuery: "Trevi Fountain, Rome",
            lat: 41.9009,
            lng: 12.4833,
            costUsd: 30,
            rating: 4.8,
          },
        ],
      },
    ],
  },
];

const AIRPORT_LOOKUP: Array<{ match: RegExp; code: string; name: string }> = [
  { match: /\b(newark|ewr)\b/i, code: "EWR", name: "Newark (EWR)" },
  { match: /\b(new york|nyc|jfk|manhattan|brooklyn)\b/i, code: "JFK", name: "New York (JFK)" },
  { match: /\b(boston|bos)\b/i, code: "BOS", name: "Boston (BOS)" },
  { match: /\b(london|lhr|gatwick)\b/i, code: "LHR", name: "London (LHR)" },
  { match: /\b(san francisco|sfo|bay area)\b/i, code: "SFO", name: "San Francisco (SFO)" },
  { match: /\b(los angeles|lax)\b/i, code: "LAX", name: "Los Angeles (LAX)" },
  { match: /\b(chicago|ord)\b/i, code: "ORD", name: "Chicago (ORD)" },
  { match: /\b(toronto|yyz)\b/i, code: "YYZ", name: "Toronto (YYZ)" },
  { match: /\b(mumbai|bom)\b/i, code: "BOM", name: "Mumbai (BOM)" },
  { match: /\b(delhi|del|new delhi)\b/i, code: "DEL", name: "Delhi (DEL)" },
  { match: /\b(bengaluru|bangalore|blr)\b/i, code: "BLR", name: "Bengaluru (BLR)" },
  { match: /\b(singapore|sin)\b/i, code: "SIN", name: "Singapore (SIN)" },
  { match: /\b(dubai|dxb)\b/i, code: "DXB", name: "Dubai (DXB)" },
  { match: /\b(paris|cdg)\b/i, code: "CDG", name: "Paris (CDG)" },
  { match: /\b(tokyo|hnd|nrt)\b/i, code: "HND", name: "Tokyo (HND)" },
];

const DISCOVERY_QUESTIONS = {
  destination: "Where would you like to go?",
  origin: "Where are you departing from? A city or airport is enough.",
  timing: "What dates are you traveling, or how many days should I plan for?",
  travelers: "How many people are traveling?",
  budget: "What's your total budget and currency? A rough range is fine. You can also say ‘flexible’.",
  preferences: [
    "What should I tailor this trip around? Share whichever details matter to you:",
    "• Meals and dietary needs: allergies, foods to avoid, or meal preferences.",
    "• Accessibility: step-free access, wheelchair access, or limited walking.",
    "• Travel style: relaxed or packed pace, preferred transport, and lodging needs.",
    "• Priorities: must-see places, activities to avoid, or concerns that need a backup plan.",
    "Say ‘no preferences’ to skip.",
  ].join("\n"),
};

const MONEY_AMOUNT = String.raw`\d[\d,.]*(?:[ \t]*(?:k|thousand)\b)?`;
const MONEY_CURRENCY = String.raw`(?:usd|eur|gbp|inr|aed|cad|aud|jpy|(?:(?:us|canadian|australian) +)?dollars?|euros?|pounds?|yen|dirhams?|rupees?)`;
const MONEY_IN_TEXT = new RegExp(
  String.raw`[$€£₹¥][ \t]*${MONEY_AMOUNT}|${MONEY_AMOUNT}[ \t]*(?:[$€£₹¥]|${MONEY_CURRENCY}\b)|\b${MONEY_CURRENCY}[ \t]*${MONEY_AMOUNT}`,
  "i",
);
const FLEXIBLE_BUDGET = /\b(?:budget (?:is )?flexible|(?:no|don['’]t have a) (?:set |fixed )?budget|no (?:spending )?limit|whatever it costs)\b/i;
const TRAVELER_COUNT = /\b(\d+)[ \t]*(?:adults?|travell?ers?|people|ppl|persons?|guests?)\b/i;
const SHORT_TRAVELER_ANSWER = /^(?:just )?(?:\d{1,2}|one|two|three|four|five|six|seven|eight|nine|ten)(?:[ \t]+(?:adults?|kids?|children|travell?ers?|people|ppl|persons?|guests?))?[.!]?$/i;
const RELATIVE_DEPARTURE = /\b(\d+)[ \t]*(days?|weeks?)[ \t]+from[ \t]+(?:now|today)\b/i;

function combineConversationText(message: string, history: FallbackHistoryMessage[]): string {
  const counts: Record<string, number> = {
    one: 1, two: 2, three: 3, four: 4, five: 5,
    six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  };
  const turns: FallbackHistoryMessage[] = [...history, { sender: "me", content: message }];
  const answers = turns.flatMap((turn, index) => {
    if (turn.sender !== "me") return [];
    const content = turn.content.trim();
    const previous = turns[index - 1];
    const question = previous?.sender === "other" ? previous.content : "";
    if (question === DISCOVERY_QUESTIONS.origin && !extractOriginSource(content) && isPlaceAnswer(content)) {
      return [`Origin: ${content}`];
    }
    if (question === DISCOVERY_QUESTIONS.destination && isPlaceAnswer(content)) {
      return [`Destination: ${content}`];
    }
    if (question === DISCOVERY_QUESTIONS.travelers && /^(?:\d{1,2}|one|two|three|four|five|six|seven|eight|nine|ten)[.!]?$/i.test(content)) {
      return [`Travelers: ${content.replace(/[.!]$/, "")} travelers`];
    }
    if (question === DISCOVERY_QUESTIONS.budget && (
      new RegExp(`^${MONEY_AMOUNT}[.!]?$`).test(content) || /^(?:flexible|undecided)[.!]?$/i.test(content) || FLEXIBLE_BUDGET.test(content)
    )) {
      return [`Budget: ${content}`];
    }
    if (question === DISCOVERY_QUESTIONS.preferences && content && !SHORT_TRAVELER_ANSWER.test(content)) {
      return [`Trip preferences: ${content}`];
    }
    return [content];
  });
  return answers.join("\n").replace(
    /\b(one|two|three|four|five|six|seven|eight|nine|ten)\b(?=[ \t-]+(?:adults?|travell?ers?|people|ppl|persons?|guests?|kids?|children|days?|nights?|weeks?)\b)/gi,
    (word) => String(counts[word.toLowerCase()]),
  );
}

function isPlaceAnswer(text: string): boolean {
  return /^[\p{L}][\p{L} \t,.&'-]{1,55}$/u.test(text) &&
    !/\b(?:yes|okay|sure|unknown|not sure|flexible|please|days?|weeks?)\b/i.test(text);
}

function extractCurrency(text: string, defaultSym = "$", defaultCode = "USD"): { symbol: string; code: string; multiplier: number } {
  if (/(\baed\b|dirham)/i.test(text)) return { symbol: "AED ", code: "AED", multiplier: 3.67 };
  if (/(\binr\b|rupee|₹)/i.test(text)) return { symbol: "₹", code: "INR", multiplier: 84 };
  if (/(\beur\b|euro|€)/i.test(text)) return { symbol: "€", code: "EUR", multiplier: 0.92 };
  if (/(\bgbp\b|pound|£)/i.test(text)) return { symbol: "£", code: "GBP", multiplier: 0.79 };
  if (/(\bjpy\b|yen|¥)/i.test(text)) return { symbol: "¥", code: "JPY", multiplier: 150 };
  if (/\bcad\b|canadian dollars?|\bca\$/i.test(text)) return { symbol: "CA$", code: "CAD", multiplier: 1.38 };
  if (/\baud\b|australian dollars?|\ba\$/i.test(text)) return { symbol: "A$", code: "AUD", multiplier: 1.52 };
  if (/(\$|usd|dollar)/i.test(text)) return { symbol: "$", code: "USD", multiplier: 1 };
  const mult = defaultCode === "AED" ? 3.67 : defaultCode === "GBP" ? 0.79 : defaultCode === "EUR" ? 0.92 : 1;
  return { symbol: defaultSym, code: defaultCode, multiplier: mult };
}

function extractDuration(text: string): number {
  const stayText = text.replace(new RegExp(RELATIVE_DEPARTURE.source, "gi"), "");
  const dayMatch = stayText.match(/(\d+)\s*[-\s]?(?:day|days|night|nights)\b/i);
  if (dayMatch) {
    const val = parseInt(dayMatch[1], 10);
    if (val >= 1 && val <= 14) return val;
    if (val > 14) return 10;
  }
  const weekMatch = stayText.match(/(\d+)\s*[-\s]?(?:week|weeks)\b/i);
  if (weekMatch) {
    return Math.min(parseInt(weekMatch[1], 10) * 7, 10);
  }
  const dateRange = text.match(/\b(?:january|february|march|april|may|june|july|august|september|october|november|december)\s+(\d{1,2})(?:st|nd|rd|th)?\s*(?:[-–—]|to)\s*(\d{1,2})(?:st|nd|rd|th)?\b/i);
  if (dateRange) {
    const firstDay = Number(dateRange[1]);
    const lastDay = Number(dateRange[2]);
    if (firstDay > 0 && lastDay >= firstDay && lastDay <= 31) return Math.min(lastDay - firstDay + 1, 14);
  }
  return 5;
}

function extractTravelers(text: string): number {
  const match = text.match(TRAVELER_COUNT);
  const labeled = text.match(/^Travelers:[ \t]*(\d+)\b/im);
  const kidMatch = text.match(/\b(\d+)[ \t]*(?:kids?|child|children)\b/i);
  const adults = match ? Number(match[1]) : labeled ? Number(labeled[1]) : /\b(?:solo|just me|by myself)\b/i.test(text) ? 1 : 2;
  const kids = kidMatch ? parseInt(kidMatch[1], 10) : 0;
  return Math.max(1, Math.min(10, adults + kids));
}

function extractOriginSource(text: string): string {
  const explicit = [...text.matchAll(/^Origin:[ \t]*(.+)$/gim)].at(-1);
  const phrased = [...text.matchAll(/\b(?:from|frm|departing(?![ \t]+(?:from|frm)\b))[ \t]+(?!(?:now|today|tomorrow)\b)([\p{L}][\p{L} .'-]{1,38}?)(?=[ \t]+(?:to|for|in|on|with|starting|budget|and)\b|[,;!?\n]|\.(?:\s|$)|$)/giu)].at(-1);
  return (explicit?.[1] || phrased?.[1] || "").trim();
}

function extractOrigin(text: string): { code: string; label: string } {
  const source = extractOriginSource(text);

  if (source) {
    for (const entry of AIRPORT_LOOKUP) {
      if (entry.match.test(source)) {
        return { code: entry.code, label: entry.name };
      }
    }
    return { code: /^[A-Z]{3}$/.test(source) ? source : "", label: source };
  }

  return { code: "JFK", label: "New York (JFK)" };
}

function extractGenericDestination(text: string): string {
  const labeled = text.match(/^Destination:[ \t]*(.+)$/im);
  if (labeled?.[1]?.trim()) return labeled[1].trim();

  const toMatch = text.match(/\b(?:to|in|visit|explore|around)\s+([\p{L}][\p{L}\s&'-]{1,45}?)(?=\s+(?:from|for|in|with|budget|during|on|starting)\b|[,;.!?\n]|$)/iu);
  if (toMatch?.[1]?.trim()) return toMatch[1].trim();

  return "";
}

function formatIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function addDaysIso(startIso: string, offset: number): string {
  const [y, m, d] = startIso.split("-").map(Number);
  const dt = new Date(y, (m || 1) - 1, (d || 1) + offset);
  return formatIsoDate(dt);
}

function inferStartDateIso(text: string): string {
  const months: Record<string, number> = {
    january: 0, february: 1, march: 2, april: 3, may: 4, june: 5,
    july: 6, august: 7, september: 8, october: 9, november: 10, december: 11,
  };
  const now = new Date();
  const toValidDate = (year: number, month: number, day: number): Date | null => {
    const date = new Date(year, month, day);
    return date.getFullYear() === year && date.getMonth() === month && date.getDate() === day
      ? date : null;
  };
  const iso = text.match(/\b(\d{4})-(\d{2})-(\d{2})\b/);
  if (iso) {
    const date = toValidDate(Number(iso[1]), Number(iso[2]) - 1, Number(iso[3]));
    if (date) return formatIsoDate(date);
  }
  const relative = text.match(RELATIVE_DEPARTURE);
  if (relative) {
    const days = Number(relative[1]) * (/^week/i.test(relative[2]) ? 7 : 1);
    if (days <= 3650) return addDaysIso(formatIsoDate(now), days);
  }
  const monthNames = Object.keys(months).join("|");
  const monthFirst = text.match(new RegExp(
    `\\b(${monthNames})\\s+(\\d{1,2})(?:st|nd|rd|th)?\\b(?:\\s*(?:[-–—]|to)\\s*\\d{1,2}(?:st|nd|rd|th)?)?(?:\\s*,?\\s*(\\d{4}))?`, "i",
  ));
  const dayFirst = text.match(new RegExp(
    `\\b(\\d{1,2})(?:st|nd|rd|th)?\\s+(${monthNames})(?:\\s*,?\\s*(\\d{4}))?`, "i",
  ));
  const namedDate = monthFirst || dayFirst;
  if (namedDate) {
    const month = months[(monthFirst ? namedDate[1] : namedDate[2]).toLowerCase()];
    const day = Number(monthFirst ? namedDate[2] : namedDate[1]);
    let year = namedDate[3] ? Number(namedDate[3]) : now.getFullYear();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const candidate = toValidDate(year, month, day);
    if (!namedDate[3] && candidate && candidate < today) year++;
    const date = toValidDate(year, month, day);
    if (date) return formatIsoDate(date);
  }
  for (const [name, monthIdx] of Object.entries(months)) {
    if (new RegExp(`\\b${name}\\b`, "i").test(text)) {
      const year = monthIdx < now.getMonth() ? now.getFullYear() + 1 : now.getFullYear();
      return formatIsoDate(new Date(year, monthIdx, 12));
    }
  }
  const upcoming = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 21);
  return formatIsoDate(upcoming);
}

function applyDietaryAndAccessibilityNotes(
  activity: Activity,
  profile: FallbackProfile
): Activity {
  const notes: string[] = [];
  if (activity.type === "restaurant" && profile.mealPreference && profile.mealPreference !== "none") {
    notes.push(`Check ${profile.mealPreference} options with the restaurant`);
  }
  if (profile.accessibilityNeeds?.trim()) {
    if (activity.type === "hotel") {
      notes.push("request step-free access and confirm elevator availability with the hotel");
    } else if (activity.type === "transport" || activity.type === "flight") {
      notes.push(`accessible transfer & ${profile.seatPreference || "preferred"} seating noted`);
    } else if (activity.type === "attraction") {
      notes.push("accessible entry path prioritized");
    }
  }
  if (notes.length === 0) return activity;
  return {
    ...activity,
    description: `${activity.description} (${notes.join("; ")})`,
  };
}

export function generateFallbackDiscoveryReply(
  message: string,
  history: FallbackHistoryMessage[],
): { reply: string; readyToBuild: boolean } {
  const fullText = combineConversationText(message, history);
  const destination = extractGenericDestination(fullText) || DESTINATION_TEMPLATES.find((t) => t.match.test(fullText))?.destination;
  const origin = extractOriginSource(fullText);
  const hasTiming = /^(?:Dates or duration):[ \t]*\S/im.test(fullText) ||
    /\b\d+\s*-?\s*(?:days?|nights?|weeks?)\b|\b\d{4}-\d{2}-\d{2}\b|\b(?:january|february|march|april|may|june|july|august|september|october|november|december)\s+\d/i.test(fullText);
  const hasTravelers = /^Travelers:[ \t]*\S/im.test(fullText) || TRAVELER_COUNT.test(fullText) ||
    /\b(?:\d+[ \t]*(?:kids?|children)|solo|just me|by myself)\b/i.test(fullText);
  const hasBudget = /^Budget:[ \t]*\S/im.test(fullText) ||
    MONEY_IN_TEXT.test(fullText) || FLEXIBLE_BUDGET.test(fullText) || /\bbudget(?: is)?[ \t]+\d/i.test(fullText);

  const nextQuestion = [
    !destination && DISCOVERY_QUESTIONS.destination,
    !origin && DISCOVERY_QUESTIONS.origin,
    !hasTiming && DISCOVERY_QUESTIONS.timing,
    !hasTravelers && DISCOVERY_QUESTIONS.travelers,
    !hasBudget && DISCOVERY_QUESTIONS.budget,
    !/^Trip preferences:[ \t]*\S/im.test(fullText) && DISCOVERY_QUESTIONS.preferences,
  ].find(Boolean);

  if (nextQuestion) return { reply: nextQuestion, readyToBuild: false };
  return {
    reply: `Your trip brief for ${destination} is ready. Select Build with estimates to see your day-by-day itinerary.`,
    readyToBuild: true,
  };
}

function buildGenericTemplate(destinationName: string): DestinationTemplate {
  return {
    match: /.*/,
    destination: destinationName,
    airportCode: "INTL",
    airportName: `${destinationName} International Airport`,
    airportLat: 41.3874,
    airportLng: 2.1686,
    centerLat: 41.3874,
    centerLng: 2.1686,
    defaultCurrencySymbol: "$",
    defaultCurrencyCode: "USD",
    weatherSummary: "Pleasant clear skies · 21°C",
    tempC: 21,
    hotel: {
      name: `Casa Boutique ${destinationName.split(",")[0]}`,
      description: "Central boutique stay within walking distance of historic squares, dining, and transit links.",
      lat: 41.3888,
      lng: 2.1699,
      nightlyCostUsd: 240,
      rating: 4.7,
    },
    days: [
      {
        label: "Historic Core",
        weather: "Clear & mild",
        activities: [
          {
            time: "16:30",
            name: `${destinationName.split(",")[0]} Old Town Walk`,
            description: "Orientation walk through landmark boulevards, shaded plazas, and local cafés.",
            type: "attraction",
            locationQuery: `${destinationName} Historic Center`,
            lat: 41.3851,
            lng: 2.1734,
            costUsd: 0,
            rating: 4.8,
          },
          {
            time: "19:30",
            name: "Regional Tasting Dinner",
            description: "Welcome dinner highlighting authentic local specialties and seasonal ingredients.",
            type: "restaurant",
            locationQuery: `${destinationName} Old Town Restaurant`,
            lat: 41.3832,
            lng: 2.1768,
            costUsd: 75,
            rating: 4.7,
          },
        ],
      },
      {
        label: "Museums & Markets",
        weather: "Sunny breeze",
        activities: [
          {
            time: "09:30",
            name: `${destinationName.split(",")[0]} Art & Heritage Museum`,
            description: "Morning timed entry to the city's flagship museum before midday crowds.",
            type: "attraction",
            locationQuery: `${destinationName} Museum`,
            lat: 41.3917,
            lng: 2.1649,
            costUsd: 32,
            rating: 4.8,
          },
          {
            time: "13:00",
            name: "Central Food Market Lunch",
            description: "Sampling local produce, artisan pastries, and espresso at the covered market.",
            type: "restaurant",
            locationQuery: `${destinationName} Market`,
            lat: 41.3818,
            lng: 2.1719,
            costUsd: 45,
            rating: 4.7,
          },
          {
            time: "17:00",
            name: "Botanical Gardens & Sunset Overlook",
            description: "Golden-hour panoramic views over the skyline and waterfront.",
            type: "attraction",
            locationQuery: `${destinationName} Overlook`,
            lat: 41.3684,
            lng: 2.1546,
            costUsd: 15,
            rating: 4.8,
          },
        ],
      },
      {
        label: "Neighborhood Gems",
        weather: "Bright skies",
        activities: [
          {
            time: "10:00",
            name: "Artisan Quarter & Architecture Tour",
            description: "Guided neighborhood loop featuring independent studios and historic courtyards.",
            type: "attraction",
            locationQuery: `${destinationName} Arts District`,
            lat: 41.3952,
            lng: 2.1619,
            costUsd: 40,
            rating: 4.7,
          },
          {
            time: "19:00",
            name: "Chef's Bistro Farewell",
            description: "Evening dinner at an acclaimed neighborhood bistro.",
            type: "restaurant",
            locationQuery: `${destinationName} Bistro`,
            lat: 41.3895,
            lng: 2.162,
            costUsd: 95,
            rating: 4.8,
          },
        ],
      },
    ],
  };
}

function extractCurrentTripFromRefinement(message: string): { trip: TripData; request: string } | null {
  const jsonMarker = "Current itinerary JSON:";
  const idx = message.indexOf(jsonMarker);
  if (idx === -1) return null;

  const jsonPart = message.slice(idx + jsonMarker.length).trim();
  const reqMatch = message.match(/Traveler request:\s*([\s\S]*?)\n\nCurrent itinerary JSON:/);
  const request = reqMatch?.[1]?.trim() || message;

  try {
    const trip = JSON.parse(jsonPart) as TripData;
    if (trip && Array.isArray(trip.itinerary)) {
      return { trip, request };
    }
  } catch {
    return null;
  }
  return null;
}

type Meal = "breakfast" | "lunch" | "dinner";
type Restaurant = {
  name: string;
  url: string;
  costUsd: number;
  vegan?: boolean;
  area?: RegExp;
};

const MEALS = {
  breakfast: { times: ["08:00"], start: 6, end: 11 },
  lunch: { times: ["12:30", "12:00", "13:00", "13:30"], start: 11, end: 16 },
  dinner: { times: ["19:00", "19:30", "18:30", "20:00"], start: 17, end: 24 },
} satisfies Record<Meal, { times: string[]; start: number; end: number }>;

const RESTAURANTS: Record<string, Restaurant[]> = {
  Tokyo: [
    { name: "Asakusa Gyukatsu", url: "https://www.gyukatsu-motomura.com/store/AsakusaGyukatsu", costUsd: 20, area: /\b(asakusa|senso-ji|nakamise)\b/i },
    { name: "Asakusa Mugitoro Main Restaurant", url: "https://www.mugitoro.co.jp/en/honten/", costUsd: 40, area: /\b(asakusa|senso-ji|nakamise)\b/i },
    { name: "AFURI Harajuku", url: "https://www.afuri.com/findus/", costUsd: 16, area: /\b(harajuku|shibuya|meiji|omotesando)\b/i },
    { name: "T's Tantan Gransta Tokyo", url: "https://ts-restaurant.jp/tantan/", costUsd: 15, vegan: true },
    { name: "AIN SOPH. Journey Shinjuku", url: "https://en.ain-soph.jp/journey-shinjuku", costUsd: 25, vegan: true },
  ],
  Kyoto: [
    { name: "AIN SOPH. Journey Kyoto", url: "https://en.ain-soph.jp/journey-kyoto", costUsd: 25, vegan: true },
    { name: "ICHIRAN Kyoto Kawaramachi", url: "https://en.ichiran.com/shop/kinki/kyoto-kawaramachi/", costUsd: 15 },
  ],
  Osaka: [
    { name: "Okonomiyaki Mizuno", url: "https://www.godotonbori.com/shop/okonomiyaki-mizuno", costUsd: 20 },
    { name: "Kushikatsu Daruma Dotonbori", url: "https://www.kushikatu-daruma.com/location/doutonbori", costUsd: 25 },
    { name: "Paprika Shokudo Vegan", url: "https://www.vegemap.org/en/list/osaka/all-vegan-certified/papurika_shokud_en/", costUsd: 22, vegan: true },
  ],
};

function addRequestedMeals(trip: TripData, request: string, profile: FallbackProfile): string | null {
  const asksForMeals = /\b(?:add|include|schedule|suggest|find|recommend|put|plan)\b[^.!?]*\b(?:restaurants?|dining|meals?|breakfast|lunch|dinner|places to eat)\b/i.test(request);
  const hasMealName = /\b(?:breakfast|lunch|dinner)\s+at\s+(?!\d|(?:a|the|each|every)\b)\p{L}/iu.test(request);
  if (!asksForMeals || hasMealName) return null;

  const explicitMeals = (Object.keys(MEALS) as Meal[]).filter(meal => new RegExp(`\\b${meal}\\b`, "i").test(request));
  const meals: Meal[] = explicitMeals.length ? explicitMeals : ["lunch", "dinner"];
  const eachDay = /\b(?:each day|every day|all (?:trip )?days|daily|throughout (?:the |my )?trip)\b/i.test(request);
  const requestedDays = [...request.matchAll(/\bdays?\s+(\d+)\b/gi)].map(match => Number(match[1]));
  const days = eachDay ? trip.itinerary : trip.itinerary.filter(day => requestedDays.includes(day.day));
  if (!eachDay && requestedDays.length === 0 && trip.itinerary[0]) days.push(trip.itinerary[0]);
  if (!days.length) return "That day is outside your current itinerary.";

  const allActivities = trip.itinerary.flatMap(day => day.activities);
  const existingNotes = allActivities.map(activity => activity.description).join(" ");
  const restrictions = [request, profile.mealPreference, existingNotes].join(" ");
  const plantBased = /\b(?:vegan|vegetarian|plant[- ]based)\b/i.test(restrictions);
  const needsMenuCheck = /\b(?:allerg(?:y|ies|ic|en|ens)|gluten[- ]free|halal|kosher|cross[- ]contact)\b/i.test(restrictions);
  const needsAccessCheck = profile.accessibilityNeeds?.trim() || /\b(?:wheelchair|step[- ]free|avoid stairs)\b/i.test(request);
  const partySize = Number(existingNotes.match(/\b(\d{1,2})-traveler fare\b/)?.[1]) || 1;
  const currency = extractCurrency(trip.currencyCode || trip.currencySymbol || "USD");
  const coveredDays: number[] = [];
  const missedDays: number[] = [];
  let added = 0;

  for (const day of days) {
    const localStops = day.activities.filter(activity => activity.type !== "flight" && activity.type !== "hotel");
    const locations = localStops.map(activity => activity.locationQuery).join(" ");
    const identifyCity = (value: string) => Object.keys(RESTAURANTS).find(name => new RegExp(`\\b${name}\\b`, "i").test(value));
    const city = localStops.map(activity => identifyCity(activity.locationQuery)).filter(Boolean).at(-1) ||
      identifyCity(day.label) || identifyCity(trip.destination);
    const catalog = (city ? RESTAURANTS[city] : []).filter(place => !plantBased || place.vegan);
    const nearby = catalog.filter(place => place.area?.test(`${day.label} ${locations}`));
    const choices = [...nearby, ...catalog.filter(place => !nearby.includes(place))];
    let dayCovered = true;

    for (const meal of meals) {
      const slot = MEALS[meal];
      const mealLabel = meal[0].toUpperCase() + meal.slice(1);
      if (day.activities.some(activity => activity.type === "restaurant" && activity.description.startsWith(`${mealLabel} suggestion.`))) continue;
      // The guest catalog covers lunch and dinner. Morning opening hours vary by venue.
      const restaurant = meal === "breakfast" ? undefined : choices.find(place =>
        !day.activities.some(activity => activity.name === place.name)) || choices[0];
      if (!restaurant) {
        dayCovered = false;
        continue;
      }

      const genericMeal = day.activities.findIndex(activity => {
        const hour = Number(activity.time.split(":")[0]);
        return activity.type === "restaurant" && hour >= slot.start && hour < slot.end &&
          /\b(?:street lunch|food crawl|izakaya tasting|kaiseki dinner|canal & okonomiyaki)\b/i.test(activity.name);
      });
      const replaced = genericMeal < 0 ? undefined : day.activities[genericMeal];
      const estimate = Math.round(restaurant.costUsd * partySize * currency.multiplier);
      const activity: Activity = {
        time: replaced?.time || slot.times.find(time => !day.activities.some(stop => stop.time === time)) || slot.times[0],
        name: restaurant.name,
        description: [
          `${mealLabel} suggestion. Cost is a planning estimate for ${partySize === 1 ? "one person" : `${partySize} travelers`}. Check opening hours and menu before visiting.`,
          needsMenuCheck && "Confirm ingredients and cross-contact directly with the restaurant.",
          needsAccessCheck && "Confirm your accessibility requirements with the venue.",
        ].filter(Boolean).join(" "),
        type: "restaurant",
        locationQuery: `${restaurant.name}, ${city}, Japan`,
        bookingUrl: restaurant.url,
        estimatedCost: estimate,
      };
      if (replaced) day.activities[genericMeal] = activity;
      else day.activities.push(activity);
      // Remove the generic card created by older versions of the editor for the same request.
      day.activities = day.activities.filter(stop => !(
        stop.type === "restaurant" && /^restaurants? for .+\b(?:lunch|dinner|breakfast)\b/i.test(stop.name) &&
        stop.description.startsWith("Added per your request: curated visit to")
      ));
      day.activities.sort((a, b) => a.time.localeCompare(b.time));
      added++;
    }
    if (dayCovered) coveredDays.push(day.day);
    else missedDays.push(day.day);
  }

  const mealNames = meals.join(" and ");
  const summary = coveredDays.length === days.length
    ? `${added ? "Scheduled" : "Already scheduled"} ${mealNames} at named restaurants on ${eachDay ? "every day" : `Day ${coveredDays.join(", ")}`}.`
    : `${added ? "Added the named restaurants available in the guest catalog. " : ""}I don’t have guest suggestions for every requested meal on ${missedDays.map(day => `Day ${day}`).join(", ")}.`;
  return summary;
}

function generateFallbackRefinement(trip: TripData, request: string, profile: FallbackProfile): string {
  const lower = request.toLowerCase();
  const updated: TripData = JSON.parse(JSON.stringify(trip));
  const changes: string[] = [];

  if (lower.includes("cheap") || lower.includes("budget") || lower.includes("lower cost") || lower.includes("save money") || lower.includes("affordable")) {
    updated.itinerary = updated.itinerary.map((day) => ({
      ...day,
      activities: day.activities.map((act) => ({
        ...act,
        estimatedCost: Math.max(0, Math.round((act.estimatedCost || 0) * 0.72)),
        description:
          act.type === "hotel"
            ? `${act.description} Adjusted to value-optimized room category.`
            : act.type === "flight"
              ? `${act.description} Updated to economy saver fare estimate.`
              : act.description,
      })),
    }));
    changes.push("optimized flights, stays, and dining to lower total trip cost by ~28%");
  }

  if (lower.includes("luxury") || lower.includes("upgrade") || lower.includes("5 star") || lower.includes("five star")) {
    updated.itinerary = updated.itinerary.map((day) => ({
      ...day,
      activities: day.activities.map((act) => ({
        ...act,
        estimatedCost: Math.round((act.estimatedCost || 40) * 1.45),
        description:
          act.type === "hotel"
            ? `${act.description} Upgraded to premier suite with private transfers.`
            : act.description,
      })),
    }));
    changes.push("upgraded stays and experiences to luxury tier");
  }

  if (lower.includes("relax") || lower.includes("slower") || lower.includes("slow the pace") || lower.includes("fewer")) {
    updated.itinerary = updated.itinerary.map((day) => ({
      ...day,
      activities: day.activities.length > 2 ? day.activities.slice(0, 2) : day.activities,
    }));
    changes.push("trimmed midday rush so each day has breathing room");
  }

  if (lower.includes("add a day") || lower.includes("extra day") || lower.includes("extend")) {
    const nextDayNum = updated.itinerary.length + 1;
    const lastDay = updated.itinerary[updated.itinerary.length - 1];
    const nextDate = lastDay?.date ? addDaysIso(lastDay.date, 1) : undefined;
    updated.itinerary.push({
      day: nextDayNum,
      label: "Leisure & Local Exploration",
      date: nextDate,
      weather: lastDay?.weather || { summary: "Partly sunny", temperatureC: 21, temperatureF: 70, precipitationChance: 10 },
      activities: [
        {
          time: "10:00",
          name: `${updated.destination.split(",")[0]} Neighborhood Market & Café`,
          description: "Unstructured morning to revisit favorite streets, pick up gifts, and enjoy slow coffee.",
          type: "restaurant",
          locationQuery: `${updated.destination} Central Market`,
          estimatedCost: 45,
          rating: 4.8,
        },
        {
          time: "15:00",
          name: "Sunset Waterfront Promenade",
          description: "Relaxed final afternoon walk with photo stops and farewell dinner.",
          type: "attraction",
          locationQuery: updated.mapQuery || updated.destination,
          estimatedCost: 60,
          rating: 4.8,
        },
      ],
    });
    updated.duration = updated.itinerary.length;
    changes.push(`added Day ${nextDayNum} for extra exploration`);
  }

  const mealSummary = addRequestedMeals(updated, request, profile);

  // Explicit place requests use the existing custom-stop path.
  const addMatch = request.match(/(?:add|include|visit|swap in|put)\s+([^,.!?]+)/i);
  if (!mealSummary && addMatch && !lower.includes("add a day")) {
    const customPlace = addMatch[1].trim();
    const targetDay = updated.itinerary[1] || updated.itinerary[0];
    if (targetDay) {
      const firstCoord = targetDay.activities.find((a) => typeof a.lat === "number" && typeof a.lng === "number");
      targetDay.activities.push(
        applyDietaryAndAccessibilityNotes(
          {
            time: "16:00",
            name: customPlace.charAt(0).toUpperCase() + customPlace.slice(1),
            description: `Added per your request: curated visit to ${customPlace} in ${updated.destination}.`,
            type: lower.includes("dinner") || lower.includes("lunch") || lower.includes("food") || lower.includes("restaurant") ? "restaurant" : "attraction",
            locationQuery: `${customPlace}, ${updated.destination}`,
            lat: firstCoord?.lat ? firstCoord.lat + 0.008 : undefined,
            lng: firstCoord?.lng ? firstCoord.lng + 0.008 : undefined,
            estimatedCost: 45,
            rating: 4.8,
          },
          profile
        )
      );
      changes.push(`added "${customPlace}" to Day ${targetDay.day}`);
    }
  }

  if (!mealSummary && changes.length === 0) {
    const targetDay = updated.itinerary[0];
    if (targetDay) {
      targetDay.activities.push({
        time: "20:30",
        name: `Evening Highlight: ${request.slice(0, 48)}`,
        description: `Tailored addition based on your request: "${request}".`,
        type: "other",
        locationQuery: updated.mapQuery || updated.destination,
        estimatedCost: 50,
        rating: 4.7,
      });
      changes.push("incorporated your custom request into Day 1");
    }
  }

  updated.totalEstimatedCost = updated.itinerary.reduce(
    (sum, day) =>
      sum + day.activities.reduce((daySum, act) => daySum + (Number(act.estimatedCost) || 0), 0),
    0
  );

  const summary = [
    mealSummary,
    changes.length && `I've updated your ${updated.destination} itinerary and ${changes.join(", ")}. Review the updated schedule and budget on the dashboard.`,
  ].filter(Boolean).join(" ");
  return `${summary}\n\n\`\`\`json\n${JSON.stringify(updated, null, 2)}\n\`\`\``;
}

export function generateFallbackItinerary(
  message: string,
  history: FallbackHistoryMessage[],
  profile: FallbackProfile
): string {
  const refinementPayload = extractCurrentTripFromRefinement(message);
  if (refinementPayload) {
    return generateFallbackRefinement(refinementPayload.trip, refinementPayload.request, profile);
  }

  const fullText = combineConversationText(message, history);
  const genericDest = extractGenericDestination(fullText);
  const matchedTemplate = DESTINATION_TEMPLATES.find((t) => t.match.test(genericDest || fullText));
  const template = matchedTemplate || buildGenericTemplate(genericDest || "Barcelona, Spain");

  const duration = extractDuration(fullText);
  const travelers = extractTravelers(fullText);
  const origin = extractOrigin(fullText);
  const statedBudget = fullText.match(/^Budget:([^\r\n]+)/im)?.[1]?.trim();
  const currency = extractCurrency(statedBudget || fullText, template.defaultCurrencySymbol, template.defaultCurrencyCode);
  const startDate = inferStartDateIso(fullText);
  const mealPreference = fullText.match(/\b(?:vegan|vegetarian|gluten[- ]free|halal|kosher)\b/i)?.[0];
  const mobilityRequested = /\b(?:wheelchair|step[- ]free|limited walking|mobility aid|avoid stairs|no stairs|accessible (?:hotel|transport|room))\b/i.test(fullText);
  const allergiesMentioned = /\b(?:allerg(?:y|ies|ic|en|ens)|cross[- ]contact|anaphylaxis)\b/i.test(fullText) &&
    !/\b(?:no (?:known )?allergies|no food allergies)\b/i.test(fullText);
  const tripProfile = {
    ...profile,
    ...(mealPreference && { mealPreference }),
    ...(mobilityRequested && { accessibilityNeeds: "Confirm step-free access before booking" }),
  };
  const relaxedPace = /\b(?:relaxed|slow|easygoing)\b/i.test(fullText);
  const lodgingPreference = fullText.match(/\b(?:hostel|ryokan|family room|connecting rooms|kitchenette|private room|boutique hotel)\b/i)?.[0];
  const localTransport = fullText.match(/\b(?:public transit|public transport|trains?|subway|metro|buses?|taxis?|rental car)\b/i)?.[0];
  const wantsRainBackup = /\b(?:rain|rainy|bad weather|weather backup)\b/i.test(fullText);
  const tierFactor =
    profile.budgetTier === "luxury" ? 1.5 : profile.budgetTier === "budget" ? 0.72 : 1;

  const flightCost = Math.round(620 * travelers * tierFactor * currency.multiplier);
  const hotelNightCost = Math.round(template.hotel.nightlyCostUsd * tierFactor * currency.multiplier);

  const itinerary: DayPlan[] = [];
  for (let i = 0; i < duration; i++) {
    const dayNum = i + 1;
    const dayDate = addDaysIso(startDate, i);
    const sourceDay = template.days[i % template.days.length];
    const tempC = template.tempC + ((i % 3) - 1);
    const tempF = Math.round((tempC * 9) / 5 + 32);

    const activities: Activity[] = [];

    if (dayNum === 1) {
      activities.push(
        applyDietaryAndAccessibilityNotes(
          {
            time: "09:30",
            name: `Flight ${origin.code || origin.label} → ${template.airportCode}`,
            description: `Estimated ${travelers}-traveler fare (${profile.seatPreference || "window"} seat preference) arriving into ${template.airportName}. Verify live fares on Google Flights.`,
            type: "flight",
            locationQuery: template.airportName,
            lat: template.airportLat,
            lng: template.airportLng,
            estimatedCost: flightCost,
            rating: 4.7,
            bookingUrl: `https://www.google.com/travel/flights/search?q=${encodeURIComponent(`flights from ${origin.code || origin.label} to ${template.airportCode} on ${startDate}`)}`,
          },
          tripProfile
        ),
        applyDietaryAndAccessibilityNotes(
          {
            time: "14:30",
            name: template.hotel.name,
            description: `${template.hotel.description} (${duration - 1 || 1} nights estimated stay).${lodgingPreference ? ` Lodging preference: ${lodgingPreference}. Confirm availability before booking.` : ""}`,
            type: "hotel",
            locationQuery: `${template.hotel.name}, ${template.destination}`,
            lat: template.hotel.lat,
            lng: template.hotel.lng,
            estimatedCost: hotelNightCost * Math.max(1, duration - 1),
            rating: template.hotel.rating,
            bookingUrl: `https://www.google.com/travel/hotels/${encodeURIComponent(template.destination)}`,
          },
          tripProfile
        )
      );
    }

    const optionalStop = relaxedPace && sourceDay.activities.filter(item => item.type === "attraction").length > 1
      ? sourceDay.activities.findLastIndex(item => item.type === "attraction") : -1;
    for (const [index, item] of sourceDay.activities.entries()) {
      if (index === optionalStop) continue;
      activities.push(
        applyDietaryAndAccessibilityNotes(
          {
            time: item.time,
            name: item.name,
            description: [
              item.description,
              item.type === "restaurant" && allergiesMentioned && "Confirm ingredients and cross-contact precautions directly with the restaurant before eating.",
              item.type === "transport" && localTransport && `Preferred transport: ${localTransport}. Check availability for this leg.`,
              item.type === "attraction" && wantsRainBackup && "Rain backup: swap this stop for an indoor attraction nearby.",
            ].filter(Boolean).join(" "),
            type: item.type,
            locationQuery: item.locationQuery,
            lat: item.lat,
            lng: item.lng,
            estimatedCost: Math.round(item.costUsd * travelers * tierFactor * currency.multiplier),
            rating: item.rating,
          },
          tripProfile
        )
      );
    }

    itinerary.push({
      day: dayNum,
      label: dayNum === 1 ? `Arrival · ${sourceDay.label}` : sourceDay.label,
      date: dayDate,
      weather: {
        summary: sourceDay.weather,
        temperatureC: tempC,
        temperatureF: tempF,
        precipitationChance: 10 + (i % 3) * 5,
      },
      activities,
    });
  }

  const totalEstimatedCost = itinerary.reduce(
    (sum, day) => sum + day.activities.reduce((dSum, act) => dSum + (act.estimatedCost || 0), 0),
    0
  );

  const tripData: TripData = {
    destination: template.destination,
    duration,
    startDate,
    originCode: origin.code || undefined,
    currencySymbol: currency.symbol,
    currencyCode: currency.code,
    totalEstimatedCost,
    weatherSummary: template.weatherSummary,
    mapQuery: template.destination,
    itinerary,
  };

  const summary = `Here is your ${duration}-day itinerary for ${template.destination} departing from ${origin.label} for ${travelers} traveler${travelers > 1 ? "s" : ""}.`;
  return `${summary}\n\n\`\`\`json\n${JSON.stringify(tripData, null, 2)}\n\`\`\``;
}
