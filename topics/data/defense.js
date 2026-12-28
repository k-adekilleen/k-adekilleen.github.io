// Prices in US dollars. Drones use a typical published figure.
// Map positions are percentages of the picture, taken from approximate coordinates.
const DATA = {
  matchups: [
    {"tab": "FPV drone and tank", "big": ["T-90M tank", "$3.84M"], "small": ["FPV drone", "$500"], "count": 7680, "sent": 40, "label": "40 drones used against one tank", "source": "Defence Blog, www1.ru"},
    {"tab": "Drone boat and patrol ship", "big": ["Patrol ship", "$65M"], "small": ["Drone boat", "$250,000"], "count": 260, "sent": 5, "label": "5 boats used against one ship", "source": "The War Zone, USNI Proceedings"},
    {"tab": "Houthi drone and interceptor", "big": ["SM-2 interceptor", "$2.1M"], "small": ["Houthi drone", "$2,000"], "count": 1050, "sent": 18, "label": "18 drones launched in one attack, January 2024", "source": "Politico, US Central Command"}
  ],
  prices: [
    {"name": "FPV drone", "usd": 500, "text": "$500"},
    {"name": "Shahed drone", "usd": 35000.0, "text": "$35,000"},
    {"name": "Drone boat", "usd": 250000.0, "text": "$250,000"},
    {"name": "SM-2 interceptor", "usd": 2100000.0, "text": "$2.1M"},
    {"name": "T-90M tank", "usd": 3840000.0, "text": "$3.84M"},
    {"name": "Patrol ship", "usd": 65000000.0, "text": "$65M"},
    {"name": "Cruiser Moskva", "usd": 750000000.0, "text": "$750M"}
  ],
  // Ukraine: deliveries expected by the end of 2025, from the defense minister on December 24, 2025.
  // Russia: production target, from Ukraine's foreign intelligence service in June 2025.
  fpv: [
    {"name": "Ukraine", "value": 3000000, "text": "3 million"},
    {"name": "Russia", "value": 2000000, "text": "2 million"}
  ],
  ships: [
    {"name": "Moskva", "type": "Cruiser", "hit": "April 2022", "metres": 186.4, "by": "Missile", "x": 15.69, "y": 37.19},
    {"name": "Olenegorsky Gornyak", "type": "Landing ship", "hit": "August 2023", "metres": 112.5, "by": "Drone boat", "x": 71.71, "y": 47.27},
    {"name": "Rostov-on-Don", "type": "Submarine", "hit": "September 2023", "metres": 73.8, "length": "about 74", "by": "Missile", "x": 36.34, "y": 47.45},
    {"name": "Ivanovets", "type": "Missile boat", "hit": "January 2024", "metres": 56, "by": "Drone boat", "x": 32.36, "y": 34.66},
    {"name": "Caesar Kunikov", "type": "Landing ship", "hit": "February 2024", "metres": 112.5, "by": "Drone boat", "x": 41.06, "y": 51.91},
    {"name": "Sergei Kotov", "type": "Patrol ship", "hit": "March 2024", "metres": 94, "by": "Drone boat", "x": 60.57, "y": 41.34},
    {"name": "Tsiklon", "type": "Missile boat", "hit": "May 2024", "metres": 67, "by": "Missile", "x": 37.07, "y": 46.55}
  ],
  places: [
    {"name": "Ukraine", "x": 34.15, "y": 6.54},
    {"name": "Crimea", "x": 43.09, "y": 34.11},
    {"name": "Russia", "x": 88.62, "y": 16.74},
    {"name": "Türkiye", "x": 42.28, "y": 97.44}
  ]
};
