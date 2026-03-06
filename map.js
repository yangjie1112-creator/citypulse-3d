/* ============================================================
   Nadi Kota — 2D Leaflet Map Logic  (map.js)
   Initialises the map, places avatar markers, handles toggle
   ============================================================ */

(function () {
  'use strict';

  // If Leaflet CDN fails, skip map init so nav menus stay interactive.
  if (typeof window.L === 'undefined') {
    console.warn('[Nadi Kota] Leaflet library missing; skipping map init but keeping UI responsive.');
    if (!window.NadiHeat) {
      window.NadiHeat = { addHeatPoint: function () {} };
    }
    if (!window.NadiMap) {
      window.NadiMap = {
        dropIncident: function () {},
        dropWeather: function () {},
        showWeatherToast: function () {}
      };
    }
    return;
  }

  // ── Map centre & zoom ────────────────────────────────────────
  const MAP_CENTER = [2.9252, 101.6420];   // Putrajaya / Cyberjaya area
  const MAP_ZOOM   = 15;

  // ── Tile layer (CartoDB Positron — clean, light theme) ───────
  const TILE_URL =
    'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png';
  const TILE_ATTR =
    '&copy; <a href="https://carto.com/">CARTO</a> · ' +
    '&copy; <a href="https://www.openstreetmap.org/copyright">OSM</a>';

  // ── Mock citizen data ────────────────────────────────────────
  const citizens = [
    { name: 'Aisyah',   role: 'Urban Planner',     emoji: '👩‍💼', lat: 2.9262, lng: 101.6410 },
    { name: 'Danial',   role: 'Traffic Analyst',    emoji: '👨‍💻', lat: 2.9245, lng: 101.6435 },
    { name: 'Farah',    role: 'Flood Responder',    emoji: '👩‍🚒', lat: 2.9238, lng: 101.6405 },
    { name: 'Hafiz',    role: 'Community Leader',   emoji: '🧑‍🤝‍🧑', lat: 2.9270, lng: 101.6428 },
    { name: 'Liyana',   role: 'Sustainability Lead', emoji: '🌿', lat: 2.9255, lng: 101.6450 },
  ];

  // ── Helper: build the HTML for one avatar marker ─────────────
  function avatarIcon(emoji) {
    return L.divIcon({
      className: '',                       // disable Leaflet's default styling
      iconSize:  [48, 48],
      iconAnchor: [24, 48],
      popupAnchor: [0, -50],
      html: `
        <div class="avatar-marker">
          <div class="avatar-marker__img">${emoji}</div>
          <span class="avatar-marker__online"></span>
        </div>`
    });
  }

  // ── Helper: build popup content ──────────────────────────────
  function popupContent(citizen) {
    return `
      <div class="popup-card">
        <div class="popup-card__avatar">${citizen.emoji}</div>
        <div class="popup-card__info">
          <span class="popup-card__name">${citizen.name}</span>
          <span class="popup-card__role">${citizen.role}</span>
          <span class="popup-card__status">Active Citizen</span>
        </div>
      </div>`;
  }

  // ── Initialise the map ───────────────────────────────────────
  const map = L.map('nadi-map', {
    center: MAP_CENTER,
    zoom: MAP_ZOOM,
    zoomControl: true,
    attributionControl: true,
  });

  // Add the tile layer
  L.tileLayer(TILE_URL, {
    attribution: TILE_ATTR,
    maxZoom: 19,
    subdomains: 'abcd',
  }).addTo(map);

  // ── Place citizen markers ────────────────────────────────────
  citizens.forEach(function (c) {
    L.marker([c.lat, c.lng], { icon: avatarIcon(c.emoji) })
      .addTo(map)
      .bindPopup(popupContent(c), {
        maxWidth: 280,
        minWidth: 200,
        closeButton: true,
      });
  });

  // ── Populate mock demo data (deferred until after heatmap init) ──
  // (called below after heatmap layer is set up)

  // ── "You Are Here" red pin ──────────────────────────────────────
  var playerPinIcon = L.divIcon({
    className: '',
    iconSize:  [20, 20],
    iconAnchor: [10, 10],
    popupAnchor: [0, -14],
    html:
      '<div class="player-pin">' +
        '<span class="player-pin__pulse"></span>' +
        '<span class="player-pin__dot"></span>' +
      '</div>',
  });

  var playerPinMarker = L.marker(MAP_CENTER, { icon: playerPinIcon, zIndexOffset: 1000 })
    .addTo(map)
    .bindPopup(
      '<div class="incident-popup">' +
        '<span class="incident-popup__emoji">📍</span>' +
        '<div class="incident-popup__text">' +
          '<span class="incident-popup__title">You Are Here</span>' +
          '<span class="incident-popup__time">Your current location</span>' +
        '</div>' +
      '</div>',
      { maxWidth: 220, minWidth: 140, closeButton: true }
    );

  // Keep popup open by default so user can see it right away
  playerPinMarker.openPopup();
  // ── Toggle button logic ──────────────────────────────────────
  const mapEl     = document.getElementById('nadi-map');
  const toggleBtn = document.getElementById('btn-map-toggle');
  const sceneEl   = document.getElementById('scene-container');
  const bottomNav = document.getElementById('bottom-nav');
  const camPanel  = document.querySelector('.camera-panel');
  let   mapVisible = false;

  function showMap() {
    mapVisible = true;
    mapEl.style.display = 'block';
    // Force the opacity transition on next frame
    requestAnimationFrame(function () {
      mapEl.classList.add('visible');
    });
    // Hide the 3D overlays so they don't cover the map
    if (sceneEl)   sceneEl.style.display   = 'none';
    if (camPanel)  camPanel.style.display   = 'none';
    // Keep bottomNav visible so users can report/weather from the 2D map
    toggleBtn.innerHTML = '<span class="map-icon">🏙️</span> 3D View';
    // Leaflet needs a resize nudge when its container is un-hidden
    setTimeout(function () { map.invalidateSize(); }, 120);
  }

  function hideMap() {
    mapVisible = false;
    mapEl.classList.remove('visible');
    // Wait for fade-out transition then hide
    setTimeout(function () {
      mapEl.style.display = 'none';
    }, 460);
    if (sceneEl)   sceneEl.style.display   = '';
    if (camPanel)  camPanel.style.display   = '';
    toggleBtn.innerHTML = '<span class="map-icon">🗺️</span> 2D Map';
  }

  if (toggleBtn) {
    toggleBtn.addEventListener('click', function () {
      mapVisible ? hideMap() : showMap();
    });
  }

  // ══════════════════════════════════════════════════════════════
  //  INCIDENT REPORT MARKERS — Drop pins on the map
  // ══════════════════════════════════════════════════════════════

  // Current player location (will be updated if avatar moves)
  var currentPlayerLocation = [2.9252, 101.6420];

  // ══════════════════════════════════════════════════════════════
  //  SMART CITY HEATMAP — Density visualisation of urban issues
  // ══════════════════════════════════════════════════════════════

  // Global array to hold heatmap coordinates [lat, lng, intensity]
  var heatMapData = [
    // Pre-seeded hotspots around Cyberjaya / Putrajaya
    [2.9252, 101.6420, 0.8],   // Centre Cyberjaya
    [2.9280, 101.6450, 0.9],   // Fake traffic hotspot
    [2.9210, 101.6390, 0.6],   // Fake flood zone
    [2.9300, 101.6400, 0.9],   // Another traffic cluster
    [2.9190, 101.6470, 0.7],   // Rain-affected area
    [2.9340, 101.6360, 0.5],   // Moderate activity
    [2.9260, 101.6500, 0.8],   // Residential congestion
    [2.9150, 101.6420, 0.6],   // Flood-prone low area
    [2.9320, 101.6520, 0.7],   // Weather event cluster
    [2.9230, 101.6350, 0.9],   // High-density reports
  ];

  // Create the heat layer (NOT added to map yet — user toggles it)
  var heatLayer;
  try {
    heatLayer = L.heatLayer(heatMapData, {
      radius:  50,
      blur:    30,
      maxZoom: 17,
      gradient: {
        0.4: 'blue',
        0.6: 'cyan',
        0.7: 'lime',
        0.8: 'yellow',
        1.0: 'red',
      },
    });
  } catch (err) {
    console.warn('[Nadi Kota] Heatmap plugin not loaded:', err);
  }

  var heatmapActive = false;
  var heatmapToggleBtn = document.getElementById('toggle-heatmap-btn');

  if (heatmapToggleBtn) {
    heatmapToggleBtn.addEventListener('click', function () {
      if (!heatLayer) return;
      if (heatmapActive) {
        map.removeLayer(heatLayer);
        heatmapToggleBtn.classList.remove('btn-heatmap-toggle--active');
      } else {
        heatLayer.addTo(map);
        heatmapToggleBtn.classList.add('btn-heatmap-toggle--active');
      }
      heatmapActive = !heatmapActive;
    });
  }

  /**
   * Push a coordinate into the heatmap data and refresh the layer.
   * intensity defaults to 0.6; flood/storm/rain get a higher weight.
   */
  function addHeatPoint(lat, lng, intensity) {
    if (!heatLayer) return;
    heatMapData.push([lat, lng, intensity || 0.6]);
    heatLayer.setLatLngs(heatMapData);
  }

  // Expose so mockdata.js can seed points
  window.NadiHeat = { addHeatPoint: addHeatPoint };

  // ── NOW populate mock demo data (heatmap is ready) ───────────
  try {
    if (typeof generateMockData === 'function') {
      generateMockData(map);
    }
  } catch (err) {
    console.warn('[Nadi Kota] MockData error (non-fatal):', err);
  }

  // ══════════════════════════════════════════════════════════════
  //  INCIDENT REPORT MARKERS
  // ══════════════════════════════════════════════════════════════
  var incidentTypes = {
    flood: {
      emoji: '🌊',
      label: 'Flood Reported!',
      cssClass: 'incident-marker--flood',
    },
    traffic: {
      emoji: '🚗',
      label: 'Traffic Reported!',
      cssClass: 'incident-marker--traffic',
    },
    idea: {
      emoji: '💡',
      label: 'Idea Submitted!',
      cssClass: 'incident-marker--idea',
    },
  };

  /**
   * Create a custom divIcon for an incident type.
   */
  function incidentIcon(type) {
    var info = incidentTypes[type];
    return L.divIcon({
      className: '',
      iconSize:  [40, 40],
      iconAnchor: [20, 40],
      popupAnchor: [0, -44],
      html:
        '<div class="incident-marker ' + info.cssClass + '">' +
          info.emoji +
        '</div>',
    });
  }

  /**
   * Build the popup HTML for a dropped incident.
   */
  function incidentPopup(type) {
    var info = incidentTypes[type];
    var now  = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    return (
      '<div class="incident-popup">' +
        '<span class="incident-popup__emoji">' + info.emoji + '</span>' +
        '<div class="incident-popup__text">' +
          '<span class="incident-popup__title">' + info.label + '</span>' +
          '<span class="incident-popup__time">Reported at ' + now + '</span>' +
        '</div>' +
      '</div>'
    );
  }

  /**
   * Drop an incident marker at the player's current location.
   * Adds a small random offset so multiple reports don't stack.
   */
  function dropIncident(type) {
    var jitter = 0.0004;   // ~40 m offset so pins don't overlap
    var lat = currentPlayerLocation[0] + (Math.random() - 0.5) * jitter;
    var lng = currentPlayerLocation[1] + (Math.random() - 0.5) * jitter;

    var marker = L.marker([lat, lng], { icon: incidentIcon(type) })
      .addTo(map)
      .bindPopup(incidentPopup(type), {
        maxWidth: 260,
        minWidth: 180,
        closeButton: true,
      });

    // Auto-open the popup immediately
    marker.openPopup();

    // If the map isn't visible yet, switch to it
    if (!mapVisible) showMap();

    // Feed this report into the heatmap (flood/traffic = higher intensity)
    var intensity = (type === 'flood' || type === 'traffic') ? 0.8 : 0.5;
    addHeatPoint(lat, lng, intensity);

    // Broadcast to the live ticker
    var labels = { flood: '🌊 NEW: Flash Flood reported!', traffic: '🚨 NEW: Heavy Traffic spotted!', idea: '💡 NEW: A citizen just shared an idea!' };
    if (window.pushTickerMessage) window.pushTickerMessage(labels[type] || '📢 NEW: Incident reported!');
  }

  // ── Wire up the HTML buttons ─────────────────────────────────
  var floodBtn   = document.getElementById('report-flood-btn');
  var trafficBtn = document.getElementById('report-traffic-btn');

  if (floodBtn)   floodBtn.addEventListener('click',   function () { dropIncident('flood');   });
  // Traffic button now opens the Traffic Congestion modal (see below).
  // Idea button opens the suggestion modal (inline JS in index.html).
  // The Leaflet pin is dropped AFTER submission via window.NadiMap.dropIncident.

  // ══════════════════════════════════════════════════════════════
  //  WEATHER MARKERS + SMART ADVICE TOAST
  // ══════════════════════════════════════════════════════════════

  var weatherTypes = {
    sunny:  { emoji: '☀️',  label: 'Sunny',      cssClass: 'weather-marker--sunny'  },
    clear:  { emoji: '✨',  label: 'Clear',      cssClass: 'weather-marker--clear'  },
    cloudy: { emoji: '☁️',  label: 'Cloudy',     cssClass: 'weather-marker--cloudy' },
    windy:  { emoji: '🌬️',  label: 'Windy',      cssClass: 'weather-marker--windy'  },
    rain:   { emoji: '🌧️', label: 'Heavy Rain', cssClass: 'weather-marker--rain'   },
    storm:  { emoji: '⛈️',  label: 'Storm',      cssClass: 'weather-marker--storm'  },
  };

  // ── Weather advice dictionary ──
  var weatherAdvice = {
    sunny:   { icon: '☀️', advice: 'Perfect weather to hang your laundry outside! 👕☀️' },
    clear:   { icon: '✨', advice: 'Clear skies! A perfect time for a nice relaxing stroll. 🚶‍♂️✨' },
    cloudy:  { icon: '☁️', advice: 'Looking gloomy. Might want to pack an umbrella just in case! ☁️🌂' },
    windy:   { icon: '🌬️', advice: 'Getting breezy! Secure loose items and bring laundry inside. 🌬️👕' },
    rain:    { icon: '🌧️', advice: 'Heavy rain! Drive safely and avoid flood-prone areas. 🌧️🚗' },
    storm:   { icon: '⛈️', advice: 'Thunderstorm warning! Please stay indoors. ⛈️⚡' },
    flood:   { icon: '🌊', advice: 'Flood alert! Avoid low-lying areas and stay safe. 🌊⚠️' },
    traffic: { icon: '🚗', advice: 'Heavy traffic ahead! Consider an alternate route. 🚗🚦' },
    idea:    { icon: '💡', advice: 'A citizen idea to make our city smarter! 💡🏢' },
  };

  // ── Weather toast notification ──
  var weatherToastEl   = document.getElementById('weather-toast');
  var weatherToastIcon = document.getElementById('weather-toast-icon');
  var weatherToastMsg  = document.getElementById('weather-toast-msg');
  var weatherToastTimer = null;

  function showWeatherToast(type) {
    var info = weatherAdvice[type];
    if (!info || !weatherToastEl) return;

    // Clear any existing auto-hide timer
    if (weatherToastTimer) clearTimeout(weatherToastTimer);

    weatherToastIcon.textContent = info.icon;
    weatherToastMsg.textContent  = info.advice;

    // Force re-trigger animation if already visible
    weatherToastEl.classList.remove('weather-toast--visible');
    void weatherToastEl.offsetWidth;   // reflow
    weatherToastEl.classList.add('weather-toast--visible');

    // Auto-hide after 4 seconds
    weatherToastTimer = setTimeout(function () {
      weatherToastEl.classList.remove('weather-toast--visible');
    }, 4000);
  }

  function weatherIcon(type) {
    var info = weatherTypes[type];
    return L.divIcon({
      className: '',
      iconSize:  [40, 40],
      iconAnchor: [20, 40],
      popupAnchor: [0, -44],
      html:
        '<div class="weather-marker ' + info.cssClass + '">' +
          info.emoji +
        '</div>',
    });
  }

  function weatherPopup(type) {
    var info = weatherTypes[type];
    var now  = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    return (
      '<div class="incident-popup">' +
        '<span class="incident-popup__emoji">' + info.emoji + '</span>' +
        '<div class="incident-popup__text">' +
          '<span class="incident-popup__title">Weather updated: ' + info.label + '!</span>' +
          '<span class="incident-popup__time">Reported at ' + now + '</span>' +
        '</div>' +
      '</div>'
    );
  }

  function dropWeather(type) {
    var jitter = 0.0004;
    var lat = currentPlayerLocation[0] + (Math.random() - 0.5) * jitter;
    var lng = currentPlayerLocation[1] + (Math.random() - 0.5) * jitter;

    var marker = L.marker([lat, lng], { icon: weatherIcon(type) })
      .addTo(map)
      .bindPopup(weatherPopup(type), {
        maxWidth: 260,
        minWidth: 180,
        closeButton: true,
      });

    marker.openPopup();
    if (!mapVisible) showMap();

    // Show the smart advice toast
    showWeatherToast(type);

    // Feed rain/storm weather into heatmap
    if (type === 'rain' || type === 'storm') {
      addHeatPoint(lat, lng, type === 'storm' ? 0.9 : 0.7);
    }

    // Broadcast to the live ticker
    var wLabels = {
      sunny: '☀️ NEW: Sunny skies reported!',
      clear: '✨ NEW: Clear weather spotted!',
      cloudy: '☁️ NEW: Cloudy conditions reported!',
      windy: '🌬️ NEW: Strong winds detected!',
      rain: '🌧️ NEW: Heavy Rain reported — stay safe!',
      storm: '⛈️ NEW: Thunderstorm alert issued!',
    };
    if (window.pushTickerMessage) window.pushTickerMessage(wLabels[type] || '🌤️ NEW: Weather update!');
  }

  // ── Wire up all 6 weather buttons via data-weather attribute ──
  var weatherSubmenu = document.getElementById('weather-submenu');
  if (weatherSubmenu) {
    weatherSubmenu.querySelectorAll('[data-weather]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        dropWeather(btn.getAttribute('data-weather'));
      });
    });
  }

  // ══════════════════════════════════════════════════════════════
  //  CARPOOL — Modal, Map Pin, Toast & Ticker
  // ══════════════════════════════════════════════════════════════

  var carpoolModal   = document.getElementById('carpool-modal');
  var carpoolRole    = document.getElementById('carpool-role');
  var carpoolDest    = document.getElementById('carpool-destination');
  var carpoolSubmit  = document.getElementById('carpool-submit-btn');
  var carpoolCancel  = document.getElementById('carpool-cancel-btn');
  var carpoolBtn     = document.getElementById('carpool-btn');

  /** Open the carpool modal and close any open nav sub-menus. */
  function openCarpoolModal() {
    if (!carpoolModal) return;
    // Close sub-menus so the modal has a clean backdrop
    document.querySelectorAll('.nav-submenu').forEach(function (m) { m.style.display = 'none'; });
    document.querySelectorAll('.nav-btn').forEach(function (b) { b.classList.remove('nav-btn--active'); });
    carpoolModal.style.display = 'flex';
    requestAnimationFrame(function () { carpoolModal.classList.add('modal--visible'); });
    if (carpoolDest) carpoolDest.focus();
  }

  /** Close the carpool modal with the same fade-out as the idea modal. */
  function closeCarpoolModal() {
    if (!carpoolModal) return;
    carpoolModal.classList.remove('modal--visible');
    setTimeout(function () { carpoolModal.style.display = 'none'; }, 350);
  }

  // Wire open trigger — the existing carpool-btn in the Community sub-menu
  if (carpoolBtn) {
    carpoolBtn.addEventListener('click', function () {
      openCarpoolModal();
    });
  }

  // Wire cancel button
  if (carpoolCancel) {
    carpoolCancel.addEventListener('click', closeCarpoolModal);
  }

  // Close on backdrop click
  if (carpoolModal) {
    carpoolModal.addEventListener('click', function (e) {
      if (e.target === carpoolModal) closeCarpoolModal();
    });
  }

  // Close on Escape
  window.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && carpoolModal && carpoolModal.style.display === 'flex') {
      closeCarpoolModal();
    }
  });

  /**
   * Build a custom Leaflet divIcon for the carpool pin.
   * Uses a green gradient circle with a car emoji to stand out.
   */
  function carpoolIcon() {
    return L.divIcon({
      className: '',
      iconSize:  [44, 44],
      iconAnchor: [22, 44],
      popupAnchor: [0, -48],
      html: '<div class="carpool-marker">🚙</div>',
    });
  }

  /**
   * Build the popup HTML for a carpool pin.
   */
  function carpoolPopupHTML(role, destination) {
    var now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    return (
      '<div class="incident-popup">' +
        '<span class="incident-popup__emoji">🚙</span>' +
        '<div class="incident-popup__text">' +
          '<span class="incident-popup__title">' + role + ' to ' + destination + '!</span>' +
          '<span class="incident-popup__time">Posted at ' + now + '</span>' +
        '</div>' +
      '</div>'
    );
  }

  /**
   * Drop a carpool marker on the map near the player's location.
   */
  function dropCarpoolPin(role, destination) {
    var jitter = 0.0006;
    var lat = currentPlayerLocation[0] + (Math.random() - 0.5) * jitter;
    var lng = currentPlayerLocation[1] + (Math.random() - 0.5) * jitter;

    var marker = L.marker([lat, lng], { icon: carpoolIcon() })
      .addTo(map)
      .bindPopup(carpoolPopupHTML(role, destination), {
        maxWidth: 280,
        minWidth: 180,
        closeButton: true,
      });

    marker.openPopup();

    // Switch to 2D map if not already visible
    if (!mapVisible) showMap();
  }

  // ── Handle "Broadcast Route" submit ──
  if (carpoolSubmit) {
    carpoolSubmit.addEventListener('click', function (e) {
      e.preventDefault();

      var role = carpoolRole ? carpoolRole.value : 'Offering a Ride';
      var dest = carpoolDest ? carpoolDest.value.trim() : '';

      // Validate destination
      if (!dest) {
        if (carpoolDest) carpoolDest.focus();
        return;
      }

      // 1. Drop the carpool pin on the Leaflet map
      dropCarpoolPin(role, dest);

      // 2. Show a toast notification
      if (typeof window.showToast === 'function') {
        window.showToast('Carpool broadcasted to the network! 🚙');
      }

      // 3. Push to the live community ticker
      if (typeof window.pushTickerMessage === 'function') {
        window.pushTickerMessage('🚙 NEW: A user is ' + role + ' to ' + dest + '!');
      }

      // 4. Clear the form and close the modal
      if (carpoolDest) carpoolDest.value = '';
      closeCarpoolModal();
    });
  }

  // ══════════════════════════════════════════════════════════════
  //  RATE FACILITIES — Civic Feedback Modal, Toast & Ticker
  // ══════════════════════════════════════════════════════════════

  var rateModal   = document.getElementById('rate-facility-modal');
  var rateFacSel  = document.getElementById('rate-facility-select');
  var rateStars   = document.getElementById('rate-facility-stars');
  var rateComment = document.getElementById('rate-facility-comment');
  var rateSubmit  = document.getElementById('rate-facility-submit-btn');
  var rateCancel  = document.getElementById('rate-facility-cancel-btn');
  var rateBtn     = document.getElementById('rate-facilities-btn');

  /** Build a star string like "⭐⭐⭐⭐⭐" from a number 1–5. */
  function starString(n) {
    var s = '';
    for (var i = 0; i < n; i++) s += '⭐';
    return s;
  }

  /** Open the Rate Facility modal and close any open nav sub-menus. */
  function openRateModal() {
    if (!rateModal) return;
    // Close sub-menus for clean backdrop
    document.querySelectorAll('.nav-submenu').forEach(function (m) { m.style.display = 'none'; });
    document.querySelectorAll('.nav-btn').forEach(function (b) { b.classList.remove('nav-btn--active'); });
    rateModal.style.display = 'flex';
    requestAnimationFrame(function () { rateModal.classList.add('modal--visible'); });
  }

  /** Close the Rate Facility modal with fade-out. */
  function closeRateModal() {
    if (!rateModal) return;
    rateModal.classList.remove('modal--visible');
    setTimeout(function () { rateModal.style.display = 'none'; }, 350);
  }

  // Wire open trigger — the existing rate-facilities-btn in the Community sub-menu
  if (rateBtn) {
    rateBtn.addEventListener('click', function () {
      openRateModal();
    });
  }

  // Wire cancel button
  if (rateCancel) {
    rateCancel.addEventListener('click', closeRateModal);
  }

  // Close on backdrop click
  if (rateModal) {
    rateModal.addEventListener('click', function (e) {
      if (e.target === rateModal) closeRateModal();
    });
  }

  // Close on Escape
  window.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && rateModal && rateModal.style.display === 'flex') {
      closeRateModal();
    }
  });

  // ── Handle "Submit Review" ──
  if (rateSubmit) {
    rateSubmit.addEventListener('click', function (e) {
      e.preventDefault();

      var facility = rateFacSel ? rateFacSel.value : 'Unknown Facility';
      var rating   = rateStars  ? parseInt(rateStars.value, 10) : 5;
      var comment  = rateComment ? rateComment.value.trim() : '';
      var stars    = starString(rating);

      // 1. Show a toast notification confirming the review
      if (typeof window.showToast === 'function') {
        window.showToast('⭐ Review submitted for ' + facility + '!');
      }

      // 2. Push to the live community ticker so the whole city sees it
      if (typeof window.pushTickerMessage === 'function') {
        var tickerMsg = '⭐ NEW: A citizen just rated ' + facility + ' ' + rating + ' Stars ' + stars + '!';
        if (comment) tickerMsg = '⭐ NEW: ' + facility + ' rated ' + stars + ' — "' + comment + '"';
        window.pushTickerMessage(tickerMsg);
      }

      // 3. Log to console for debugging
      console.log('[Nadi Kota] Facility review:', facility, rating, 'stars', comment);

      // 4. Clear the form and close the modal
      if (rateComment) rateComment.value = '';
      closeRateModal();
    });
  }

  // ══════════════════════════════════════════════════════════════
  //  PUBLIC TRANSPORT — Smart Transit ETA Modal, Pin, Toast & Ticker
  // ══════════════════════════════════════════════════════════════

  var transportModal  = document.getElementById('transport-modal');
  var transportHub    = document.getElementById('transport-hub-select');
  var transportSubmit = document.getElementById('transport-submit-btn');
  var transportCancel = document.getElementById('transport-cancel-btn');
  var transportBtn    = document.getElementById('transport-btn');

  /** Open the Transport modal and close any open nav sub-menus. */
  function openTransportModal() {
    if (!transportModal) return;
    // Close sub-menus for clean backdrop
    document.querySelectorAll('.nav-submenu').forEach(function (m) { m.style.display = 'none'; });
    document.querySelectorAll('.nav-btn').forEach(function (b) { b.classList.remove('nav-btn--active'); });
    transportModal.style.display = 'flex';
    requestAnimationFrame(function () { transportModal.classList.add('modal--visible'); });
  }

  /** Close the Transport modal with fade-out. */
  function closeTransportModal() {
    if (!transportModal) return;
    transportModal.classList.remove('modal--visible');
    setTimeout(function () { transportModal.style.display = 'none'; }, 350);
  }

  // Wire open trigger — the existing transport-btn in the Community sub-menu
  if (transportBtn) {
    transportBtn.addEventListener('click', function () {
      openTransportModal();
    });
  }

  // Wire cancel button
  if (transportCancel) {
    transportCancel.addEventListener('click', closeTransportModal);
  }

  // Close on backdrop click
  if (transportModal) {
    transportModal.addEventListener('click', function (e) {
      if (e.target === transportModal) closeTransportModal();
    });
  }

  // Close on Escape
  window.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && transportModal && transportModal.style.display === 'flex') {
      closeTransportModal();
    }
  });

  /**
   * Build a custom Leaflet divIcon for the transit pin.
   * Uses an indigo-blue gradient circle with a bus emoji.
   */
  function transitIcon() {
    return L.divIcon({
      className: '',
      iconSize:  [44, 44],
      iconAnchor: [22, 44],
      popupAnchor: [0, -48],
      html: '<div class="transit-marker">🚊</div>',
    });
  }

  // ── Hub metadata: bus numbers, fake destination coords, route colours ──
  var hubData = {
    'MRT Cyberjaya Utara': {
      buses: ['T504', 'T521'],
      destCoord: [2.9340, 101.6360],
      color: '#ef4444'   // red
    },
    'MRT Cyberjaya City Centre': {
      buses: ['T504', 'T505'],
      destCoord: [2.9190, 101.6470],
      color: '#34d399'   // green
    },
    'Putrajaya Sentral': {
      buses: ['T505', 'T530', 'Nadi Putra'],
      destCoord: [2.9375, 101.6930],
      color: '#818cf8'   // indigo
    },
    'MMU Cyberjaya Bus Stop': {
      buses: ['T504', 'T505'],
      destCoord: [2.9272, 101.6388],
      color: '#facc15'   // yellow
    },
    'DPULZE Transit Hub': {
      buses: ['T521', 'T530'],
      destCoord: [2.9314, 101.6552],
      color: '#38bdf8'   // sky-blue
    }
  };

  // Keep track of route polylines so we can clear old ones
  var activeRouteLines = [];

  /**
   * Build the popup HTML for a transit pin (now includes bus numbers).
   */
  function transitPopupHTML(hubName, eta, busNum) {
    var now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    return (
      '<div class="incident-popup">' +
        '<span class="incident-popup__emoji">🚊</span>' +
        '<div class="incident-popup__text">' +
          '<span class="incident-popup__title">' + hubName + '</span>' +
          '<span class="incident-popup__time">🚌 Bus ' + busNum + ' · ETA: ' + eta + ' mins</span>' +
          '<span class="incident-popup__time" style="margin-top:2px;opacity:.6;">Checked at ' + now + '</span>' +
        '</div>' +
      '</div>'
    );
  }

  /**
   * Generate a curved fake route as an array of [lat, lng] waypoints
   * between two points, with some intermediate bends for realism.
   */
  function fakeRoute(startLL, endLL) {
    var pts = [];
    var steps = 6;
    for (var i = 0; i <= steps; i++) {
      var t = i / steps;
      // Linear interpolation + a sideways wobble for a curved look
      var wobble = Math.sin(t * Math.PI) * (0.004 + Math.random() * 0.003);
      var lat = startLL[0] + (endLL[0] - startLL[0]) * t + wobble;
      var lng = startLL[1] + (endLL[1] - startLL[1]) * t - wobble * 0.5;
      pts.push([lat, lng]);
    }
    pts.push(endLL); // ensure it ends exactly at destination
    return pts;
  }

  /**
   * Drop a transit marker + draw a coloured route line on the map.
   */
  function dropTransitPin(hubName, eta) {
    var info = hubData[hubName] || { buses: ['T504'], destCoord: [2.930, 101.650], color: '#818cf8' };

    // Pick a random bus from this hub's list
    var busNum = info.buses[Math.floor(Math.random() * info.buses.length)];

    // Pin location (near current player with small jitter)
    var jitter = 0.0006;
    var pinLat = currentPlayerLocation[0] + (Math.random() - 0.5) * jitter;
    var pinLng = currentPlayerLocation[1] + (Math.random() - 0.5) * jitter;

    // Place the transit marker
    var marker = L.marker([pinLat, pinLng], { icon: transitIcon() })
      .addTo(map)
      .bindPopup(transitPopupHTML(hubName, eta, busNum), {
        maxWidth: 300,
        minWidth: 200,
        closeButton: true,
      });

    marker.openPopup();

    // Switch to 2D map if not already visible
    if (!mapVisible) showMap();

    // ── Draw the coloured route line ──
    var routeCoords = fakeRoute([pinLat, pinLng], info.destCoord);
    var routeLine = L.polyline(routeCoords, {
      color: info.color,
      weight: 4,
      opacity: 0.85,
      dashArray: '10 6',
      lineCap: 'round',
      lineJoin: 'round'
    }).addTo(map);

    // Also drop a small destination marker at the end of the route
    var destIcon = L.divIcon({
      className: '',
      iconSize: [28, 28],
      iconAnchor: [14, 28],
      popupAnchor: [0, -30],
      html: '<div style="width:28px;height:28px;border-radius:50%;' +
            'background:' + info.color + ';display:flex;align-items:center;' +
            'justify-content:center;font-size:0.85rem;box-shadow:0 2px 8px ' +
            info.color + '80;">🏁</div>'
    });
    var destMarker = L.marker(info.destCoord, { icon: destIcon })
      .addTo(map)
      .bindPopup(
        '<div class="incident-popup">' +
          '<span class="incident-popup__emoji">🏁</span>' +
          '<div class="incident-popup__text">' +
            '<span class="incident-popup__title">' + hubName + '</span>' +
            '<span class="incident-popup__time">Bus ' + busNum + ' destination</span>' +
          '</div>' +
        '</div>',
        { maxWidth: 220, minWidth: 140, closeButton: true }
      );

    // Track so we can clear them on the next check
    activeRouteLines.push(routeLine, marker, destMarker);

    // Fit the map view to show entire route
    try {
      var bounds = L.latLngBounds([pinLat, pinLng], info.destCoord).pad(0.15);
      map.fitBounds(bounds);
    } catch (_) {}

    return busNum; // return picked bus number for toast/ticker
  }

  // ── Handle "Check Arrivals" submit ──
  if (transportSubmit) {
    transportSubmit.addEventListener('click', function (e) {
      e.preventDefault();

      var hub = transportHub ? transportHub.value : 'Unknown Hub';

      // Generate a random mock ETA between 2 and 15 minutes
      var eta = Math.floor(Math.random() * 14) + 2;

      // Clear previous route lines / markers before drawing a new one
      activeRouteLines.forEach(function (layer) {
        try { map.removeLayer(layer); } catch (_) {}
      });
      activeRouteLines = [];

      // 1. Drop a transit pin + route line on the Leaflet map
      var busNum = dropTransitPin(hub, eta);

      // 2. Show a toast notification with bus number & ETA
      if (typeof window.showToast === 'function') {
        window.showToast('Bus ' + busNum + ' at ' + hub + ' arriving in ' + eta + ' mins! 🚊');
      }

      // 3. Push to the live community ticker
      if (typeof window.pushTickerMessage === 'function') {
        window.pushTickerMessage('🚊 UPDATE: Bus ' + busNum + ' at ' + hub + ' in ' + eta + ' mins!');
      }

      // 4. Log to console for debugging
      console.log('[Nadi Kota] Transit check:', hub, 'Bus', busNum, 'ETA', eta, 'mins');

      // 5. Reset and close the modal
      closeTransportModal();
    });
  }

  // Expose APIs (all features)
  window.NadiMap = {
    dropIncident: dropIncident,
    dropWeather: dropWeather,
    showWeatherToast: showWeatherToast,
    dropCarpoolPin: dropCarpoolPin,
    dropTransitPin: dropTransitPin,
    leafletMap: map
  };

  // ══════════════════════════════════════════════════════════════
  //  TRAFFIC CONGESTION — Modal + Pin + Quick Tags
  // ══════════════════════════════════════════════════════════════

  var trafModal   = document.getElementById('traffic-modal');
  var trafText    = document.getElementById('traffic-text');
  var trafSubmit  = document.getElementById('traffic-submit-btn');
  var trafCancel  = document.getElementById('traffic-cancel-btn');

  /** Open the Traffic Congestion modal and close any open nav sub-menus. */
  function openTrafficModal() {
    if (!trafModal) return;
    document.querySelectorAll('.nav-submenu').forEach(function (m) { m.style.display = 'none'; });
    document.querySelectorAll('.nav-btn').forEach(function (b) { b.classList.remove('nav-btn--active'); });
    trafModal.style.display = 'flex';
    requestAnimationFrame(function () { trafModal.classList.add('modal--visible'); });
    if (trafText) trafText.focus();
  }

  /** Close the Traffic Congestion modal with fade-out. */
  function closeTrafficModal() {
    if (!trafModal) return;
    trafModal.classList.remove('modal--visible');
    setTimeout(function () { trafModal.style.display = 'none'; }, 350);
  }

  // Wire open trigger — the Report sub-menu "Traffic Congestion" button
  if (trafficBtn) {
    trafficBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      openTrafficModal();
    });
  }

  // Wire cancel
  if (trafCancel) {
    trafCancel.addEventListener('click', closeTrafficModal);
  }

  // Close on backdrop click
  if (trafModal) {
    trafModal.addEventListener('click', function (e) {
      if (e.target === trafModal) closeTrafficModal();
    });
  }

  // Close on Escape
  window.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && trafModal && trafModal.style.display === 'flex') {
      closeTrafficModal();
    }
  });

  // ── Quick Tag buttons: append tag text into textarea ──
  if (trafModal) {
    trafModal.querySelectorAll('.qtag').forEach(function (tagBtn) {
      tagBtn.addEventListener('click', function () {
        if (!trafText) return;
        var tag = tagBtn.getAttribute('data-tag');
        var current = trafText.value;
        trafText.value = current + (current ? ' ' : '') + '[' + tag + ']';
        tagBtn.classList.add('qtag--selected');
        trafText.focus();
      });
    });
  }

  /**
   * Build a Traffic Congestion map marker icon.
   */
  function trafficReportIcon() {
    return L.divIcon({
      className: '',
      iconSize:  [44, 44],
      iconAnchor: [22, 44],
      popupAnchor: [0, -48],
      html: '<div class="traffic-report-marker">🚗</div>',
    });
  }

  /**
   * Drop a Traffic Congestion marker on the map.
   */
  function dropTrafficReportPin(text) {
    var jitter = 0.0006;
    var lat = currentPlayerLocation[0] + (Math.random() - 0.5) * jitter;
    var lng = currentPlayerLocation[1] + (Math.random() - 0.5) * jitter;
    var now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    var marker = L.marker([lat, lng], { icon: trafficReportIcon() })
      .addTo(map)
      .bindPopup(
        '<div class="incident-popup">' +
          '<span class="incident-popup__emoji">🚗</span>' +
          '<div class="incident-popup__text">' +
            '<span class="incident-popup__title">Traffic Congestion</span>' +
            '<span class="incident-popup__time">' + text + '</span>' +
            '<span class="incident-popup__time" style="margin-top:2px;opacity:.6;">Reported at ' + now + '</span>' +
          '</div>' +
        '</div>',
        { maxWidth: 300, minWidth: 200, closeButton: true }
      );

    marker.openPopup();
    if (!mapVisible) showMap();
    addHeatPoint(lat, lng, 0.8);
  }

  // ── Handle "Broadcast Alert" submit ──
  if (trafSubmit) {
    trafSubmit.addEventListener('click', function (e) {
      e.preventDefault();

      var text = trafText ? trafText.value.trim() : '';
      if (!text) {
        if (trafText) trafText.focus();
        return;
      }

      // 1. Drop the traffic marker on the map
      dropTrafficReportPin(text);

      // 2. Show a toast notification
      if (typeof window.showToast === 'function') {
        window.showToast('Traffic alert broadcasted! 🚗');
      }

      // 3. Push to the live community ticker
      if (typeof window.pushTickerMessage === 'function') {
        var snippet = text.length > 50 ? text.substring(0, 50) + '…' : text;
        window.pushTickerMessage('🚗 TRAFFIC ALERT: ' + snippet);
      }

      // 4. Log to console
      console.log('[Nadi Kota] Traffic report:', text);

      // 5. Clear form, remove tag selections, close modal
      if (trafText) trafText.value = '';
      trafModal.querySelectorAll('.qtag--selected').forEach(function (t) { t.classList.remove('qtag--selected'); });
      closeTrafficModal();
    });
  }

  // ══════════════════════════════════════════════════════════════
  //  CITY WATCH — Holistic City Report (Fix + Praise)
  // ══════════════════════════════════════════════════════════════

  var cwModal   = document.getElementById('city-watch-modal');
  var cwText    = document.getElementById('city-watch-text');
  var cwSubmit  = document.getElementById('city-watch-submit-btn');
  var cwCancel  = document.getElementById('city-watch-cancel-btn');
  var cwOpenBtn = document.getElementById('city-watch-btn');

  // Praise keywords used for sentiment detection
  var praiseKeywords = ['pedestrian', 'park', 'beautiful', 'friendly', 'clean', 'praise', 'love', 'great'];

  /** Open the City Watch modal and close any open nav sub-menus. */
  function openCityWatchModal() {
    if (!cwModal) return;
    document.querySelectorAll('.nav-submenu').forEach(function (m) { m.style.display = 'none'; });
    document.querySelectorAll('.nav-btn').forEach(function (b) { b.classList.remove('nav-btn--active'); });
    cwModal.style.display = 'flex';
    requestAnimationFrame(function () { cwModal.classList.add('modal--visible'); });
    if (cwText) cwText.focus();
  }

  /** Close the City Watch modal with fade-out. */
  function closeCityWatchModal() {
    if (!cwModal) return;
    cwModal.classList.remove('modal--visible');
    setTimeout(function () { cwModal.style.display = 'none'; }, 350);
  }

  // Wire open trigger
  if (cwOpenBtn) {
    cwOpenBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      openCityWatchModal();
    });
  }

  // Wire cancel
  if (cwCancel) {
    cwCancel.addEventListener('click', closeCityWatchModal);
  }

  // Close on backdrop click
  if (cwModal) {
    cwModal.addEventListener('click', function (e) {
      if (e.target === cwModal) closeCityWatchModal();
    });
  }

  // Close on Escape
  window.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && cwModal && cwModal.style.display === 'flex') {
      closeCityWatchModal();
    }
  });

  // ── Quick Tag buttons: append tag text into textarea ──
  if (cwModal) {
    cwModal.querySelectorAll('.qtag').forEach(function (tagBtn) {
      tagBtn.addEventListener('click', function () {
        if (!cwText) return;
        var tag = tagBtn.getAttribute('data-tag');
        // Append [Tag] to the textarea content
        var current = cwText.value;
        cwText.value = current + (current ? ' ' : '') + '[' + tag + ']';
        // Visual feedback — mark tag as selected
        tagBtn.classList.add('qtag--selected');
        cwText.focus();
      });
    });
  }

  /**
   * Detect sentiment: returns 'praise' if any praise keyword is found,
   * otherwise 'fix'.
   */
  function detectSentiment(text) {
    var lower = text.toLowerCase();
    for (var i = 0; i < praiseKeywords.length; i++) {
      if (lower.indexOf(praiseKeywords[i]) !== -1) return 'praise';
    }
    return 'fix';
  }

  /**
   * Build a City Watch map marker icon based on sentiment.
   */
  function cityWatchIcon(sentiment) {
    var emoji = sentiment === 'praise' ? '💖' : '🚧';
    var cls   = sentiment === 'praise' ? 'citywatch-marker--praise' : 'citywatch-marker--fix';
    return L.divIcon({
      className: '',
      iconSize:  [44, 44],
      iconAnchor: [22, 44],
      popupAnchor: [0, -48],
      html: '<div class="citywatch-marker ' + cls + '">' + emoji + '</div>',
    });
  }

  /**
   * Drop a City Watch marker on the map.
   */
  function dropCityWatchPin(text, sentiment) {
    var jitter = 0.0006;
    var lat = currentPlayerLocation[0] + (Math.random() - 0.5) * jitter;
    var lng = currentPlayerLocation[1] + (Math.random() - 0.5) * jitter;
    var emoji = sentiment === 'praise' ? '💖' : '🚧';
    var label = sentiment === 'praise' ? 'City Praise' : 'Issue Report';
    var now   = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    var marker = L.marker([lat, lng], { icon: cityWatchIcon(sentiment) })
      .addTo(map)
      .bindPopup(
        '<div class="incident-popup">' +
          '<span class="incident-popup__emoji">' + emoji + '</span>' +
          '<div class="incident-popup__text">' +
            '<span class="incident-popup__title">' + label + '</span>' +
            '<span class="incident-popup__time">' + text + '</span>' +
            '<span class="incident-popup__time" style="margin-top:2px;opacity:.6;">Reported at ' + now + '</span>' +
          '</div>' +
        '</div>',
        { maxWidth: 300, minWidth: 200, closeButton: true }
      );

    marker.openPopup();
    if (!mapVisible) showMap();

    // Feed into heatmap (issues = higher intensity)
    var intensity = sentiment === 'fix' ? 0.7 : 0.4;
    addHeatPoint(lat, lng, intensity);
  }

  // ── Handle "Submit Report" ──
  if (cwSubmit) {
    cwSubmit.addEventListener('click', function (e) {
      e.preventDefault();

      var text = cwText ? cwText.value.trim() : '';
      if (!text) {
        if (cwText) cwText.focus();
        return;
      }

      // Detect sentiment from text content
      var sentiment = detectSentiment(text);
      var emoji = sentiment === 'praise' ? '💖' : '🚧';

      // 1. Drop the appropriate marker on the map
      dropCityWatchPin(text, sentiment);

      // 2. Show a toast notification
      if (typeof window.showToast === 'function') {
        window.showToast('Report submitted to City Watch! ' + emoji);
      }

      // 3. Push to the live community ticker
      if (typeof window.pushTickerMessage === 'function') {
        var snippet = text.length > 50 ? text.substring(0, 50) + '…' : text;
        window.pushTickerMessage(emoji + ' CITY WATCH: ' + snippet);
      }

      // 4. Log to console
      console.log('[Nadi Kota] City Watch report:', sentiment, text);

      // 5. Clear form, remove tag selections, close modal
      if (cwText) cwText.value = '';
      cwModal.querySelectorAll('.qtag--selected').forEach(function (t) { t.classList.remove('qtag--selected'); });
      closeCityWatchModal();
    });
  }

})();

// ══════════════════════════════════════════════════════════════
//  ACCORDION SUB-MENU TOGGLE (Report + Weather + Community)
//  Completely independent of Leaflet — always runs.
//  Bulletproof style.display toggling — only ONE menu open at a time.
// ══════════════════════════════════════════════════════════════
(function () {
  'use strict';

  var reportBtn      = document.getElementById('nav-report-btn');
  var reportMenu     = document.getElementById('report-submenu');
  var weatherBtn     = document.getElementById('nav-weather-btn');
  var weatherMenu    = document.getElementById('weather-submenu');
  var communityBtn   = document.getElementById('nav-community-btn');
  var communityMenu  = document.getElementById('community-submenu');
  var cityWatchBtn   = document.getElementById('city-watch-btn');

  /** Hide a sub-menu and deactivate its button. */
  function hideMenu(menu, btn) {
    if (menu) menu.style.display = 'none';
    if (btn)  btn.classList.remove('nav-btn--active');
  }

  /** Hide ALL sub-menus. */
  function hideAllMenus() {
    hideMenu(reportMenu, reportBtn);
    hideMenu(weatherMenu, weatherBtn);
    hideMenu(communityMenu, communityBtn);
    // City Watch has no sub-menu, just deactivate its button
    if (cityWatchBtn) cityWatchBtn.classList.remove('nav-btn--active');
  }

  /** Toggle one menu; close all others first. */
  function toggleSubMenu(menu, btn) {
    var isVisible = menu && menu.style.display === 'flex';
    hideAllMenus();
    if (!isVisible && menu) {
      menu.style.display = 'flex';
      if (btn) btn.classList.add('nav-btn--active');
    }
  }

  // ── Report ──
  if (reportBtn) {
    reportBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      console.log('Report button clicked');
      toggleSubMenu(reportMenu, reportBtn);
    });
  }
  if (reportMenu) {
    reportMenu.addEventListener('click', function (e) { e.stopPropagation(); });
    reportMenu.querySelectorAll('.nav-sub-btn').forEach(function (btn) {
      btn.addEventListener('click', function () { hideMenu(reportMenu, reportBtn); });
    });
  }

  // ── Weather ──
  if (weatherBtn) {
    weatherBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      console.log('Weather button clicked');
      toggleSubMenu(weatherMenu, weatherBtn);
    });
  }
  if (weatherMenu) {
    weatherMenu.addEventListener('click', function (e) { e.stopPropagation(); });
    weatherMenu.querySelectorAll('.nav-sub-btn').forEach(function (btn) {
      btn.addEventListener('click', function () { hideMenu(weatherMenu, weatherBtn); });
    });
  }

  // ── Community ──
  if (communityBtn) {
    communityBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      console.log('Community button clicked');
      toggleSubMenu(communityMenu, communityBtn);
    });
  }
  if (communityMenu) {
    communityMenu.addEventListener('click', function (e) { e.stopPropagation(); });
    communityMenu.querySelectorAll('.nav-sub-btn').forEach(function (btn) {
      btn.addEventListener('click', function () { hideMenu(communityMenu, communityBtn); });
    });
  }

  // Close all sub-menus when clicking anywhere else on the page
  document.addEventListener('click', function () {
    hideAllMenus();
  });
})();

// ══════════════════════════════════════════════════════════════
//  WELCOME SIDE-PANEL — Close / Dashboard logic
// ══════════════════════════════════════════════════════════════
(function () {
  'use strict';

  var panel    = document.getElementById('welcome-side-panel');
  var closeBtn = document.getElementById('close-welcome-btn');
  var dashBtn  = document.getElementById('open-dashboard-btn');

  function dismissPanel() {
    if (!panel) return;
    panel.classList.add('hidden-panel');
    setTimeout(function () { panel.style.display = 'none'; }, 400);
  }

  if (closeBtn) closeBtn.addEventListener('click', dismissPanel);

  if (dashBtn) {
    dashBtn.addEventListener('click', function () {
      dismissPanel();
      // Switch to 2D map after the panel slides away
      setTimeout(function () {
        var mapToggle = document.getElementById('btn-map-toggle');
        if (mapToggle) mapToggle.click();
      }, 420);
    });
  }
})();
