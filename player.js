/* ============================================================
   Nadi Kota — Player & Camera Controller  (player.js)
   ─────────────────────────────────────────────────────────────
   All Spline 3D logic lives here:
     • Scene loading via @splinetool/runtime on <canvas>
     • PlayerAvatar_1 discovery & smooth lerp movement
     • Keyboard controls (WASD / Arrows) with capture-phase
     • Camera-switch buttons
     • AlertPin / AlertPin2 placement
     • Position broadcasting to Flask backend
   ============================================================ */

import { Application } from '@splinetool/runtime';

// ── Config ─────────────────────────────────────────────────────
const SCENE_URL  = 'https://prod.spline.design/K9K0sMjYl2jsfrPe/scene.splinecode';
const API_BASE   = 'http://localhost:5000';
const MOVE_SPEED = 5;            // units per normalised frame
const LERP_ALPHA = 0.15;         // lower = smoother interpolation

// ── State ──────────────────────────────────────────────────────
let splineApp    = null;
let playerAvatar = null;
let alertPin     = null;         // flood pin
let alertPin2    = null;         // traffic pin
let targetX      = 0;
let targetZ      = 0;
let lastFrame    = performance.now();
const keysDown   = new Set();
const PLAYER_ID  = 'player_' + Math.random().toString(36).slice(2, 8);

// ── Spawn / respawn ────────────────────────────────────────────
let spawnX = 0;
let spawnY = 0;
let spawnZ = 0;
let lastRespawnTime  = 0;        // timestamp of last respawn (ms)
let sceneReadyTime   = 0;        // when the avatar was first found
let playerHasMoved   = false;    // only check bounds after the player moves
const RESPAWN_COOLDOWN = 3000;   // minimum ms between respawns
const FALL_DROP      = 300;      // how far BELOW spawn-Y counts as "fallen"
const MAP_BOUNDARY   = 3000;     // absolute X/Z beyond which the player is out of bounds
const STARTUP_GRACE  = 5000;     // ignore bounds checks for 5 s after scene loads

// ── Toast helper (uses the global defined in index.html) ───────
function toast(msg) {
  if (typeof window.showToast === 'function') {
    window.showToast(msg);
  } else {
    console.log('[Toast]', msg);
  }
}

// ════════════════════════════════════════════════════════════════
//  CANVAS INIT & SCENE LOADING
// ════════════════════════════════════════════════════════════════
const canvas = document.getElementById('canvas3d');

if (!canvas) {
  console.error('[Player] <canvas id="canvas3d"> not found in DOM.');
} else {
  splineApp = new Application(canvas);

  splineApp.load(SCENE_URL)
    .then(() => {
      console.log('[Spline] Scene loaded successfully.');

      // ── Find scene objects ──
      playerAvatar = splineApp.findObjectByName('PlayerAvatar_1');
      alertPin     = splineApp.findObjectByName('AlertPin');
      alertPin2    = splineApp.findObjectByName('AlertPin2');

      if (playerAvatar) {
        // Save the original spawn point
        spawnX  = playerAvatar.position.x;
        spawnY  = playerAvatar.position.y;
        spawnZ  = playerAvatar.position.z;
        targetX = spawnX;
        targetZ = spawnZ;
        sceneReadyTime = performance.now();
        console.log(`[Spline] ✅ PlayerAvatar_1 spawn at x=${spawnX}, y=${spawnY}, z=${spawnZ}`);
        toast('🎮 Avatar loaded — WASD to move · drag to orbit camera');
        setInterval(broadcastPosition, 500);
      } else {
        console.warn('[Spline] ❌ PlayerAvatar_1 not found in scene.');
        toast('⚠️ PlayerAvatar_1 not found — check Spline object names');
      }

      // Hide alert pins until a report is filed
      if (alertPin)  { alertPin.visible  = false; console.log('[Spline] AlertPin ready (hidden)'); }
      if (alertPin2) { alertPin2.visible = false; console.log('[Spline] AlertPin2 ready (hidden)'); }

      // ── Expose API for other scripts (map.js, inline UI) ──
      window.NadiPlayer = {
        getAvatar   : () => playerAvatar,
        getAlertPin : () => alertPin,
        getAlertPin2: () => alertPin2,
        placeAlertPin,
        respawnPlayer,
        splineApp,
      };

      // Fire a custom event so other modules know the scene is ready
      window.dispatchEvent(new Event('nadi-player-ready'));

      // Do NOT force a camera switch on load — let the Spline scene
      // use its own built-in default camera angle.
    })
    .catch((err) => {
      console.error('[Spline] Failed to load scene:', err);
      toast('❌ Failed to load 3D scene — check console');
    });
}

// ════════════════════════════════════════════════════════════════
//  RESPAWN — teleport avatar back to its original spawn point
// ════════════════════════════════════════════════════════════════
function respawnPlayer() {
  if (!playerAvatar) return;

  // Cooldown — prevent respawn spam (runs every frame, so gate it)
  const now = performance.now();
  if (now - lastRespawnTime < RESPAWN_COOLDOWN) return;
  lastRespawnTime = now;

  playerAvatar.position.x = spawnX;
  playerAvatar.position.y = spawnY;
  playerAvatar.position.z = spawnZ;
  targetX = spawnX;
  targetZ = spawnZ;
  console.log('[Spline] 🔄 Player respawned at spawn point.');
}

/** Returns true when the avatar is outside playable bounds. */
function isOutOfBounds() {
  if (!playerAvatar) return false;
  // Don't check during the startup grace period
  if (performance.now() - sceneReadyTime < STARTUP_GRACE) return false;
  // Don't check until the player has actually pressed a movement key
  if (!playerHasMoved) return false;
  const { x, y, z } = playerAvatar.position;
  return (
    y < spawnY - FALL_DROP ||
    Math.abs(x) > MAP_BOUNDARY ||
    Math.abs(z) > MAP_BOUNDARY
  );
}

// ════════════════════════════════════════════════════════════════
//  3D ALERT PINS — teleport to player avatar's position
// ════════════════════════════════════════════════════════════════
function placeAlertPin(pinObj, label) {
  if (!pinObj || !playerAvatar) {
    console.warn(`[Spline] Cannot place ${label} — object not found.`);
    return;
  }
  pinObj.position.x = playerAvatar.position.x;
  pinObj.position.y = playerAvatar.position.y;
  pinObj.position.z = playerAvatar.position.z;
  pinObj.visible = true;
  console.log(
    `[Spline] ${label} placed at ` +
    `x=${pinObj.position.x.toFixed(1)}, ` +
    `y=${pinObj.position.y.toFixed(1)}, ` +
    `z=${pinObj.position.z.toFixed(1)}`
  );
}

// Wire the flood & traffic HTML buttons → 3D pin placement
document.getElementById('report-flood-btn')?.addEventListener('click', () => {
  placeAlertPin(alertPin, 'AlertPin (Flood)');
  toast('🌊 Flood alert pinned in the 3D city!');
});

document.getElementById('report-traffic-btn')?.addEventListener('click', () => {
  placeAlertPin(alertPin2, 'AlertPin2 (Traffic)');
  toast('🚗 Traffic alert pinned in the 3D city!');
});

// ════════════════════════════════════════════════════════════════
//  CAMERA-SWITCH BUTTONS
// ════════════════════════════════════════════════════════════════
const camButtons  = document.querySelectorAll('.btn-cam');
const cameraViews = {
  'default'  : '🏙️ City Overview',
  'birds-eye': '🦅 Bird\'s Eye',
  'street'   : '🚶 Street Level',
};
const camEventMap = {
  'default'  : 'CameraDefault',
  'birds-eye': 'CameraBirdsEye',
  'street'   : 'CameraStreet',
};
/**
 * Switch the scene camera via Spline event triggers and sync button state.
 * The emitEvent call only works when the Spline scene has matching objects;
 * if it doesn't, the call is silently ignored.
 */
function setCameraView(camName, opts) {
  const silent = opts && opts.silent;
  camButtons.forEach((btn) => {
    if (btn.dataset.cam === camName) {
      btn.classList.add('active');
    } else {
      btn.classList.remove('active');
    }
  });

  if (splineApp && camEventMap[camName]) {
    try {
      splineApp.emitEvent('mouseDown', camEventMap[camName]);
    } catch (err) {
      console.warn('[Spline] Camera event failed for', camEventMap[camName], err);
    }
  }

  if (!silent && cameraViews[camName]) {
    toast(`Camera switched to ${cameraViews[camName]} view`);
  }
}

camButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    setCameraView(btn.dataset.cam);
  });
});

// ════════════════════════════════════════════════════════════════
//  BROADCAST POSITION → POST to Flask /update_position
// ════════════════════════════════════════════════════════════════
async function broadcastPosition() {
  if (!playerAvatar) return;
  try {
    await fetch(`${API_BASE}/update_position`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        player_id: PLAYER_ID,
        x: Math.round(playerAvatar.position.x * 100) / 100,
        z: Math.round(playerAvatar.position.z * 100) / 100,
      }),
    });
  } catch (_) { /* server offline */ }
}

// ════════════════════════════════════════════════════════════════
//  KEYBOARD CONTROLS — capture-phase on document
// ════════════════════════════════════════════════════════════════
const MOVEMENT_KEYS = new Set([
  'w', 'a', 's', 'd',
  'arrowup', 'arrowdown', 'arrowleft', 'arrowright',
]);

/** Returns true when an input / textarea has focus (don't move while typing). */
function isTyping() {
  const el = document.activeElement;
  if (!el) return false;
  return (
    el.tagName === 'INPUT' ||
    el.tagName === 'TEXTAREA' ||
    el.isContentEditable
  );
}

// Use CAPTURE phase (3rd arg = true) so we receive the event
// before any shadow DOM or child element can swallow it.
document.addEventListener('keydown', (e) => {
  if (isTyping()) return;          // don't hijack text input
  const key = e.key.toLowerCase();
  if (MOVEMENT_KEYS.has(key)) {
    e.preventDefault();            // prevent page scroll
    keysDown.add(key);
  }
}, true);

document.addEventListener('keyup', (e) => {
  keysDown.delete(e.key.toLowerCase());
}, true);

// Clear stuck keys when tab/window loses focus
window.addEventListener('blur', () => keysDown.clear());

// ════════════════════════════════════════════════════════════════
//  GAME LOOP — smooth delta-time + lerp movement
// ════════════════════════════════════════════════════════════════
/**
 * Runs every frame.
 *   1. Keys push a *target* position instantly
 *   2. Actual avatar position lerps toward target each frame
 *   3. Diagonal movement is normalised (no 1.41× speed boost)
 *
 *   W / ArrowUp    → forward  (−Z)
 *   S / ArrowDown  → backward (+Z)
 *   A / ArrowLeft  → left     (−X)
 *   D / ArrowRight → right    (+X)
 */
function gameLoop() {
  const now = performance.now();
  const dt  = Math.min((now - lastFrame) / 16.67, 3);   // normalise to ~60 fps, cap
  lastFrame = now;

  if (playerAvatar) {
    let dx = 0, dz = 0;
    if (keysDown.has('w') || keysDown.has('arrowup'))    dz -= 1;
    if (keysDown.has('s') || keysDown.has('arrowdown'))  dz += 1;
    if (keysDown.has('a') || keysDown.has('arrowleft'))  dx -= 1;
    if (keysDown.has('d') || keysDown.has('arrowright')) dx += 1;

    // Mark that the player has intentionally moved
    if ((dx !== 0 || dz !== 0) && !playerHasMoved) playerHasMoved = true;

    // Normalise diagonal
    if (dx !== 0 && dz !== 0) {
      const inv = 1 / Math.SQRT2;
      dx *= inv;
      dz *= inv;
    }

    // Advance target
    targetX += dx * MOVE_SPEED * dt;
    targetZ += dz * MOVE_SPEED * dt;

    // Smooth lerp toward target
    playerAvatar.position.x += (targetX - playerAvatar.position.x) * LERP_ALPHA;
    playerAvatar.position.z += (targetZ - playerAvatar.position.z) * LERP_ALPHA;

    // ── Fall / out-of-bounds detection ──
    if (isOutOfBounds()) {
      respawnPlayer();
    }
  }

  requestAnimationFrame(gameLoop);
}
requestAnimationFrame(gameLoop);
