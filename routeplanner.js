/* ============================================================
   AI Smart Route Planner — "AI Illusion" for Nadi Kota
   Works on BOTH the 3D scene and 2D Leaflet map.
   Result cards are always visible; polylines only draw on 2D.
   ============================================================ */

(function () {
  'use strict';

  // ── Approximate Cyberjaya coordinates ──────────────────────────
  var MMU_COORD    = [2.9272, 101.6388];   // Multimedia University
  var DPULZE_COORD = [2.9314, 101.6552];   // DPULZE Shopping Centre

  // A mid-point used to simulate a "flood zone" on the Drive route
  var FLOOD_ZONE   = [2.9298, 101.6455];

  // ── Waypoints for each mode (to make routes look realistic) ───
  var DRIVE_WAYPOINTS = [
    MMU_COORD,
    [2.9265, 101.6405],
    [2.9255, 101.6440],
    [2.9260, 101.6480],
    [2.9280, 101.6510],
    [2.9300, 101.6540],
    DPULZE_COORD
  ];

  var TRANSIT_WAYPOINTS = [
    MMU_COORD,
    [2.9278, 101.6410],
    [2.9285, 101.6450],
    [2.9295, 101.6490],
    [2.9305, 101.6520],
    DPULZE_COORD
  ];

  var WALK_WAYPOINTS = [
    MMU_COORD,
    [2.9280, 101.6395],
    [2.9290, 101.6420],
    [2.9298, 101.6458],
    [2.9305, 101.6498],
    [2.9310, 101.6530],
    DPULZE_COORD
  ];

  // ── DOM elements ───────────────────────────────────────────────
  var panel     = document.getElementById('route-planner-panel');
  var results   = document.getElementById('route-results');
  var driveBtn  = document.getElementById('rp-drive-btn');
  var transitBtn = document.getElementById('rp-transit-btn');
  var walkBtn   = document.getElementById('rp-walk-btn');

  var toggleBtn   = document.getElementById('rp-toggle-btn');
  var toggleBtn2d = document.getElementById('rp-toggle-btn-2d');

  if (!panel || !results) return;   // panel not in DOM

  // Panel starts hidden — toggled by the button
  var panelOpen = false;

  function syncToggleBtns(active) {
    [toggleBtn, toggleBtn2d].forEach(function (b) {
      if (!b) return;
      if (active) b.classList.add('btn-rp-toggle--active');
      else        b.classList.remove('btn-rp-toggle--active');
    });
  }

  function openPanel() {
    panelOpen = true;
    panel.style.display = 'block';
    syncToggleBtns(true);
  }

  function closePanel() {
    panelOpen = false;
    panel.style.display = 'none';
    syncToggleBtns(false);
  }

  function togglePanel() {
    panelOpen ? closePanel() : openPanel();
  }

  if (toggleBtn)   toggleBtn.addEventListener('click', togglePanel);
  if (toggleBtn2d) toggleBtn2d.addEventListener('click', togglePanel);

  // ── State ──────────────────────────────────────────────────────
  var activeLayers = [];
  var currentMode  = null;   // 'drive' | 'transit' | 'walk' | null

  // ── Helper: is Leaflet available? ──────────────────────────────
  var hasLeaflet = typeof window.L !== 'undefined';

  // ── Helper: get the Leaflet map instance ───────────────────────
  function getMap() {
    return (window.NadiMap && window.NadiMap.leafletMap) || null;
  }

  // ── Helper: is the 2D map currently visible? ───────────────────
  function isMapVisible() {
    var el = document.getElementById('nadi-map');
    return el && el.classList.contains('visible');
  }

  // ── Helper: remove all route layers from the map ───────────────
  function clearRoute() {
    var map = getMap();
    if (!map) return;
    activeLayers.forEach(function (layer) {
      try { map.removeLayer(layer); } catch (_) {}
    });
    activeLayers = [];
  }

  // ── Helper: mark one mode button as active ─────────────────────
  function setActiveBtn(btn) {
    [driveBtn, transitBtn, walkBtn].forEach(function (b) {
      if (b) b.classList.remove('rp-mode-btn--active');
    });
    if (btn) btn.classList.add('rp-mode-btn--active');
  }

  // ── Draw helpers (only run when Leaflet + 2D map are available) ─

  function drawDrivePolylines() {
    var map = getMap();
    if (!hasLeaflet || !map) return;
    var routeLine = L.polyline(DRIVE_WAYPOINTS, {
      color: '#3b82f6', weight: 5, opacity: 0.9,
      lineCap: 'round', lineJoin: 'round'
    }).addTo(map);
    activeLayers.push(routeLine);

    var floodCircle = L.circle(FLOOD_ZONE, {
      radius: 120, color: '#ef4444', fillColor: '#ef4444',
      fillOpacity: 0.25, weight: 2, dashArray: '4 4'
    }).addTo(map).bindPopup(
      '<div class="incident-popup">' +
        '<span class="incident-popup__emoji">🌊</span>' +
        '<div class="incident-popup__text">' +
          '<span class="incident-popup__title">Flash Flood Zone</span>' +
          '<span class="incident-popup__time">AI rerouted to avoid this area</span>' +
        '</div>' +
      '</div>'
    );
    activeLayers.push(floodCircle);
    try { map.fitBounds(routeLine.getBounds().pad(0.2)); } catch (_) {}
  }

  function drawTransitPolylines() {
    var map = getMap();
    if (!hasLeaflet || !map) return;
    var glowLine = L.polyline(TRANSIT_WAYPOINTS, {
      color: '#a78bfa', weight: 12, opacity: 0.25,
      lineCap: 'round', lineJoin: 'round'
    }).addTo(map);
    activeLayers.push(glowLine);
    var coreLine = L.polyline(TRANSIT_WAYPOINTS, {
      color: '#8b5cf6', weight: 5, opacity: 0.9,
      lineCap: 'round', lineJoin: 'round'
    }).addTo(map);
    activeLayers.push(coreLine);
    try { map.fitBounds(coreLine.getBounds().pad(0.2)); } catch (_) {}
  }

  function drawWalkPolylines() {
    var map = getMap();
    if (!hasLeaflet || !map) return;
    var walkLine = L.polyline(WALK_WAYPOINTS, {
      color: '#22c55e', weight: 4, opacity: 0.85,
      dashArray: '5, 10', lineCap: 'round', lineJoin: 'round'
    }).addTo(map);
    activeLayers.push(walkLine);
    try { map.fitBounds(walkLine.getBounds().pad(0.2)); } catch (_) {}
  }

  // ══════════════════════════════════════════════════════════════
  //  MODE 1: DRIVE 🚗
  // ══════════════════════════════════════════════════════════════
  function showDriveRoute() {
    clearRoute();
    setActiveBtn(driveBtn);
    currentMode = 'drive';

    // --- Result card (always shown) ---
    results.innerHTML =
      '<div class="rp-card">' +
        '<div class="rp-card__title">🚗 Best Route: Persiaran Multimedia</div>' +
        '<div class="rp-card__detail">ETA: <strong>8 mins</strong></div>' +
        '<div class="rp-card__detail">⚠️ Rerouted to avoid: <span class="status-suspended">Flash Flood</span></div>' +
      '</div>';

    // --- Draw polylines only if 2D map is visible ---
    if (isMapVisible()) drawDrivePolylines();
  }

  // ══════════════════════════════════════════════════════════════
  //  MODE 2: TRANSIT 🚌
  //  Thick glowing purple polyline
  // ══════════════════════════════════════════════════════════════
  function showTransitRoute() {
    clearRoute();
    setActiveBtn(transitBtn);
    currentMode = 'transit';

    results.innerHTML =
      '<div class="rp-card">' +
        '<div class="rp-card__title">🚌 Bus T520</div>' +
        '<div class="rp-card__detail">ETA: <strong>12 mins</strong></div>' +
        '<div class="rp-card__detail">Status: <span class="status-good">● On Time</span></div>' +
      '</div>';

    if (isMapVisible()) drawTransitPolylines();
  }

  // ══════════════════════════════════════════════════════════════
  //  MODE 3: WALK 🚶
  //  Dashed green polyline + crowdsourced sidewalk thumbnail
  // ══════════════════════════════════════════════════════════════
  function showWalkRoute() {
    clearRoute();
    setActiveBtn(walkBtn);
    currentMode = 'walk';

    results.innerHTML =
      '<div class="rp-card">' +
        '<div class="rp-card__title">🚶 Safest Walking Path</div>' +
        '<div class="rp-card__detail">ETA: <strong>25 mins</strong></div>' +
        '<div class="rp-card__detail">🌟 <span class="status-good">Pedestrian Friendly</span></div>' +
        '<img class="rp-card__thumb" ' +
          'src="https://images.unsplash.com/photo-1519599849474-1ea152a22d93?w=400&h=160&fit=crop&auto=format" ' +
          'alt="Crowdsourced sidewalk view" ' +
          'onerror="this.style.display=\'none\'" />' +
        '<div class="rp-card__detail" style="font-size:0.68rem;opacity:0.5;margin-top:4px;">' +
          '📸 Crowdsourced view · Submitted by a citizen' +
        '</div>' +
      '</div>';

    if (isMapVisible()) drawWalkPolylines();
  }

  // ══════════════════════════════════════════════════════════════
  //  EVENT LISTENERS
  // ══════════════════════════════════════════════════════════════

  if (driveBtn)   driveBtn.addEventListener('click', showDriveRoute);
  if (transitBtn) transitBtn.addEventListener('click', showTransitRoute);
  if (walkBtn)    walkBtn.addEventListener('click', showWalkRoute);

  // ══════════════════════════════════════════════════════════════
  //  SYNC POLYLINES WHEN SWITCHING BETWEEN 3D ↔ 2D
  //  Cards stay visible in both views. When user switches TO the
  //  2D map and a mode was already selected, auto-draw polylines.
  //  When leaving 2D → 3D, clear polylines (cards remain).
  // ══════════════════════════════════════════════════════════════

  var drawFns = {
    drive:   drawDrivePolylines,
    transit: drawTransitPolylines,
    walk:    drawWalkPolylines
  };

  var nadiMap = document.getElementById('nadi-map');
  if (nadiMap) {
    var observer = new MutationObserver(function () {
      var mapOn = isMapVisible();

      // Show / hide the 2D floating toggle button
      if (toggleBtn2d) {
        toggleBtn2d.style.display = mapOn ? 'inline-flex' : 'none';
      }

      // Reposition panel: lower in 3D (below camera panel), higher in 2D
      panel.style.top = mapOn ? '130px' : '280px';

      if (mapOn) {
        // Switched TO 2D — draw polylines for the active mode
        if (currentMode && drawFns[currentMode]) {
          clearRoute();
          drawFns[currentMode]();
        }
      } else {
        // Switched back to 3D — remove polylines, keep cards
        clearRoute();
      }
    });
    observer.observe(nadiMap, { attributes: true, attributeFilter: ['class'] });
  }

})();
