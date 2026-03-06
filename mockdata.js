/* ============================================================
   Nadi Kota — Mock Data Generator  (mockdata.js)
   ─────────────────────────────────────────────────────────────
   Populates the Leaflet map with fake citizens, weather reports,
   real-world facility labels, and urban-issue pins so the demo
   looks alive on first load.
   Call:  generateMockData(map)  after the map is initialised.
   ============================================================ */

function generateMockData(map) {
  'use strict';

  // ── Map centre (used as origin for random offsets) ──────────
  var CENTER_LAT = 2.9252;
  var CENTER_LNG = 101.6420;

  // ── Offset multiplier — spreads markers across a wide radius
  //    covering Cyberjaya → Puchong → Putrajaya ───────────────
  var SPREAD = 0.08;   // ~8 km spread in each direction

  /** Return a random coordinate near the centre. */
  function rndLat() { return CENTER_LAT + (Math.random() - 0.5) * SPREAD; }
  function rndLng() { return CENTER_LNG + (Math.random() - 0.5) * SPREAD; }

  // ────────────────────────────────────────────────────────────
  //  SECTION 1 — Fake Active Citizens (widely scattered)
  // ────────────────────────────────────────────────────────────
  var fakeCitizens = [
    { name: 'Arif',     role: 'IoT Engineer',          emoji: '🧑‍💻' },
    { name: 'Mei Ling', role: 'Data Scientist',         emoji: '👩‍🎓' },
    { name: 'Rizal',    role: 'Marathon Runner',         emoji: '🏃‍♂️' },
    { name: 'Priya',    role: 'Civil Servant',           emoji: '👨‍💼' },
    { name: 'Siti',     role: 'Environmental Officer',   emoji: '👩‍🔬' },
    { name: 'Kai',      role: 'Ride-Hailing Driver',     emoji: '🧑‍✈️' },
    { name: 'Nurul',    role: 'University Student',      emoji: '👩‍🎓' },
    { name: 'Hafiz',    role: 'Urban Planner',           emoji: '👷' },
    { name: 'Amirah',   role: 'NGO Volunteer',           emoji: '🧕' },
    { name: 'Darren',   role: 'Logistics Coordinator',   emoji: '🧑‍💼' },
    { name: 'Zarina',   role: 'Health Inspector',        emoji: '👩‍⚕️' },
    { name: 'Kugan',    role: 'Firefighter',             emoji: '👨‍🚒' },
  ];

  /** Glassmorphism avatar icon with green online dot. */
  function mockAvatarIcon(emoji) {
    return L.divIcon({
      className: '',
      iconSize:  [48, 48],
      iconAnchor: [24, 48],
      popupAnchor: [0, -50],
      html:
        '<div class="avatar-marker">' +
          '<div class="avatar-marker__img">' + emoji + '</div>' +
          '<span class="avatar-marker__online"></span>' +
        '</div>',
    });
  }

  /** Popup card matching existing design. */
  function mockCitizenPopup(c) {
    return (
      '<div class="popup-card">' +
        '<div class="popup-card__avatar">' + c.emoji + '</div>' +
        '<div class="popup-card__info">' +
          '<span class="popup-card__name">' + c.name + '</span>' +
          '<span class="popup-card__role">' + c.role + '</span>' +
          '<span class="popup-card__status">Active Citizen</span>' +
        '</div>' +
      '</div>'
    );
  }

  fakeCitizens.forEach(function (c) {
    L.marker([rndLat(), rndLng()], { icon: mockAvatarIcon(c.emoji) })
      .addTo(map)
      .bindPopup(mockCitizenPopup(c), {
        maxWidth: 280,
        minWidth: 200,
        closeButton: true,
      });
  });

  // ────────────────────────────────────────────────────────────
  //  SECTION 2 — Fake Weather & Urban Issues (widely scattered)
  // ────────────────────────────────────────────────────────────
  var fakeEvents = [
    // Traffic
    { type: 'traffic', emoji: '🚗', label: 'Traffic Congestion',
      desc: 'Heavy traffic reported near Persiaran APEC.',            time: '8 mins ago'  },
    { type: 'traffic', emoji: '🚗', label: 'Traffic Congestion',
      desc: 'Slow-moving traffic on Lebuhraya Damansara–Puchong.',    time: '14 mins ago' },
    { type: 'traffic', emoji: '🚗', label: 'Traffic Jam',
      desc: 'Bumper-to-bumper on Persiaran Multimedia.',              time: '3 mins ago'  },

    // Floods
    { type: 'flood', emoji: '🌊', label: 'Flash Flood Warning',
      desc: 'Water level rising at Sungai Cyberjaya.',                time: '5 mins ago'  },
    { type: 'flood', emoji: '🌊', label: 'Flash Flood Warning',
      desc: 'Low-lying area near Putrajaya Wetlands at risk.',        time: '22 mins ago' },

    // Heavy Rain
    { type: 'rain', emoji: '🌧️', label: 'Heavy Rain',
      desc: 'Heavy rain detected in Putrajaya Precinct 9.',          time: '3 mins ago'  },
    { type: 'rain', emoji: '🌧️', label: 'Heavy Rain',
      desc: 'Persistent downpour near IOI City Mall, Puchong.',      time: '11 mins ago' },

    // Sunny
    { type: 'sunny', emoji: '☀️', label: 'Sunny & Clear',
      desc: 'Clear skies over Serdang. UV index moderate.',           time: '1 min ago'   },
    { type: 'sunny', emoji: '☀️', label: 'Sunny & Clear',
      desc: 'Good weather at Cyberjaya Lake Gardens.',                time: '6 mins ago'  },

    // Clear
    { type: 'clear', emoji: '✨', label: 'Clear Skies',
      desc: 'Beautiful clear sky over Alamanda, Putrajaya.',          time: '4 mins ago'  },

    // Cloudy
    { type: 'cloudy', emoji: '☁️', label: 'Cloudy',
      desc: 'Overcast conditions near Cyberjaya Convention Centre.',  time: '9 mins ago'  },

    // Windy
    { type: 'windy', emoji: '🌬️', label: 'Windy',
      desc: 'Strong gusts reported around Putrajaya Lake.',           time: '7 mins ago'  },

    // Storm
    { type: 'storm', emoji: '⛈️', label: 'Thunderstorm',
      desc: 'Lightning detected near Puchong Perdana.',               time: '2 mins ago'  },

    // Ideas
    { type: 'idea', emoji: '💡', label: 'Citizen Suggestion',
      desc: 'Add sheltered walkway from MRT to D\'Pulze Mall.',      time: '30 mins ago' },
    { type: 'idea', emoji: '💡', label: 'Citizen Suggestion',
      desc: 'Install more EV charging stations at Tamarind Square.', time: '18 mins ago' },
  ];

  // CSS class map — reuses existing incident-marker & weather-marker classes
  var eventCssMap = {
    traffic: 'incident-marker incident-marker--traffic',
    flood:   'incident-marker incident-marker--flood',
    rain:    'weather-marker weather-marker--rain',
    sunny:   'weather-marker weather-marker--sunny',
    clear:   'weather-marker weather-marker--clear',
    cloudy:  'weather-marker weather-marker--cloudy',
    windy:   'weather-marker weather-marker--windy',
    storm:   'weather-marker weather-marker--storm',
    idea:    'incident-marker incident-marker--idea',
  };

  /** Build a divIcon matching the existing white-circle + drop-shadow style. */
  function mockEventIcon(evt) {
    var cssClasses = eventCssMap[evt.type] || 'incident-marker';
    return L.divIcon({
      className: '',
      iconSize:  [40, 40],
      iconAnchor: [20, 40],
      popupAnchor: [0, -44],
      html: '<div class="' + cssClasses + '">' + evt.emoji + '</div>',
    });
  }

  /** Build the popup HTML — consistent with incident-popup styling. */
  function mockEventPopup(evt) {
    return (
      '<div class="incident-popup">' +
        '<span class="incident-popup__emoji">' + evt.emoji + '</span>' +
        '<div class="incident-popup__text">' +
          '<span class="incident-popup__title">' + evt.label + '</span>' +
          '<span class="incident-popup__time">' + evt.desc + '</span>' +
          '<span class="incident-popup__time" style="margin-top:2px;opacity:.6;">⏱ ' + evt.time + '</span>' +
        '</div>' +
      '</div>'
    );
  }

  // Advice map for weather/incident markers (shown on click)
  var clickAdvice = {
    sunny:   { icon: '\u2600\ufe0f', advice: 'Perfect weather to hang your laundry outside! \ud83d\udc55\u2600\ufe0f' },
    clear:   { icon: '\u2728', advice: 'Clear skies! A perfect time for a nice relaxing stroll. \ud83d\udeb6\u200d\u2642\ufe0f\u2728' },
    cloudy:  { icon: '\u2601\ufe0f', advice: 'Looking gloomy. Might want to pack an umbrella just in case! \u2601\ufe0f\ud83c\udf02' },
    windy:   { icon: '\ud83c\udf2c\ufe0f', advice: 'Getting breezy! Secure loose items and bring laundry inside. \ud83c\udf2c\ufe0f\ud83d\udc55' },
    rain:    { icon: '\ud83c\udf27\ufe0f', advice: 'Heavy rain! Drive safely and avoid flood-prone areas. \ud83c\udf27\ufe0f\ud83d\ude97' },
    storm:   { icon: '\u26c8\ufe0f', advice: 'Thunderstorm warning! Please stay indoors. \u26c8\ufe0f\u26a1' },
    flood:   { icon: '\ud83c\udf0a', advice: 'Flood alert! Avoid low-lying areas and stay safe. \ud83c\udf0a\u26a0\ufe0f' },
    traffic: { icon: '\ud83d\ude97', advice: 'Heavy traffic ahead! Consider an alternate route. \ud83d\ude97\ud83d\udea6' },
    idea:    { icon: '\ud83d\udca1', advice: 'A citizen idea to make our city smarter! \ud83d\udca1\ud83c\udfe2' },
  };

  fakeEvents.forEach(function (evt) {
    // Scatter each event randomly across the wider area
    var lat = rndLat();
    var lng = rndLng();

    var marker = L.marker([lat, lng], { icon: mockEventIcon(evt) })
      .addTo(map)
      .bindPopup(mockEventPopup(evt), {
        maxWidth: 280,
        minWidth: 180,
        closeButton: true,
      });

    // Show advice toast when clicking any mock marker
    marker.on('click', function () {
      if (window.NadiMap && typeof window.NadiMap.showWeatherToast === 'function' && clickAdvice[evt.type]) {
        window.NadiMap.showWeatherToast(evt.type);
      }
    });

    // Seed this event into the heatmap (flood, traffic, rain, storm = higher weight)
    if (window.NadiHeat && typeof window.NadiHeat.addHeatPoint === 'function') {
      var weight = (evt.type === 'flood' || evt.type === 'traffic' || evt.type === 'storm') ? 0.8
                 : (evt.type === 'rain') ? 0.7
                 : 0.4;
      window.NadiHeat.addHeatPoint(lat, lng, weight);
    }
  });

  // ────────────────────────────────────────────────────────────
  //  SECTION 3 — Real-World Facility Labels (lightweight)
  // ────────────────────────────────────────────────────────────
  var localFacilities = [
    { name: 'Multimedia University (MMU)',    lat: 2.9272, lng: 101.6388 },
    { name: 'Tamarind Square',               lat: 2.9233, lng: 101.6555 },
    { name: 'DPULZE Shopping Centre',        lat: 2.9314, lng: 101.6552 },
    { name: 'Cyberjaya Hospital',            lat: 2.9190, lng: 101.6473 },
    { name: 'Putrajaya Sentral',             lat: 2.9340, lng: 101.6660 },
    { name: 'Saba Restaurant Cyberjaya',     lat: 2.9260, lng: 101.6495 },
    { name: 'IOI City Mall',                 lat: 2.9700, lng: 101.6630 },
    { name: 'Taman Tasik Cyberjaya',         lat: 2.9207, lng: 101.6347 },
    { name: 'Masjid Putra, Putrajaya',       lat: 2.9375, lng: 101.6930 },
  ];

  /** Invisible divIcon — no dot, just an anchor for the tooltip. */
  var invisibleIcon = L.divIcon({
    className: 'facility-dot',
    iconSize:  [6, 6],
    iconAnchor: [3, 3],
  });

  localFacilities.forEach(function (f) {
    L.marker([f.lat, f.lng], { icon: invisibleIcon, interactive: false })
      .addTo(map)
      .bindTooltip(f.name, {
        permanent: true,
        direction: 'center',
        className: 'facility-label',
      });
  });

  console.log(
    '[MockData] Populated map with ' +
    fakeCitizens.length + ' citizens, ' +
    fakeEvents.length + ' events, ' +
    localFacilities.length + ' facility labels.'
  );
}
