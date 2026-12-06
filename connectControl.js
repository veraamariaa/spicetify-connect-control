// NAME: Connect Control
// AUTHOR: veraamariaa
// DESCRIPTION: On/off slider for "Connect to a device". When off, the button is disabled
//              and incoming playback transfers to this computer are blocked.
// Target: Spicetify 2.46.x

(function connectControl() {
  // ---------- Settings you can edit ----------
  // Leave "" to auto-detect this computer. If you have several computers on your
  // account (so auto-detect fails), put this computer's name here exactly as it
  // appears in Spotify's device list.
  const LOCAL_DEVICE_NAME = "";
  const POLL_MS = 3000; // how often to check for incoming transfers while OFF
  const LOCAL_INPUT_GRACE_MS = 10000; // mouse/keyboard use within this window counts as "you did it"
  const COOLDOWN_MS = 6000; // pause between blocks to avoid loops

  const STORAGE_KEY = "connect-control:enabled";
  const BODY_CLASS = "cc-connect-off";
  const LOG = (...a) => console.log("[ConnectControl]", ...a);

  // Selectors for the Connect button. If Spotify renames it, add the new one here.
  const CONNECT_SELECTORS = [
    'button[data-testid="device-picker-icon-button"]',
    'button[aria-label="Connect to a device"]',
    'button[aria-label="Connect to a device."]',
  ];
  const CONNECT_SELECTOR = CONNECT_SELECTORS.join(",");

  function ready() {
    return (
      window.Spicetify &&
      Spicetify.LocalStorage &&
      Spicetify.Menu &&
      Spicetify.Menu.Item &&
      Spicetify.CosmosAsync &&
      document.body
    );
  }

  function start() {
    let connectEnabled = Spicetify.LocalStorage.get(STORAGE_KEY) !== "0";

    // ---------- Styles ----------
    const style = document.createElement("style");
    style.id = "connect-control-style";
    style.textContent = `
      body.${BODY_CLASS} ${CONNECT_SELECTORS.join(`, body.${BODY_CLASS} `)} {
        pointer-events: none !important;
        opacity: 0.3 !important;
        filter: grayscale(1);
      }
      .cc-switch {
        width: 28px;
        height: 16px;
        border-radius: 8px;
        background: var(--spice-button-disabled, #535353);
        position: relative;
        cursor: pointer;
        margin: 0 8px;
        flex-shrink: 0;
        align-self: center;
        transition: background 0.15s;
      }
      .cc-switch::after {
        content: "";
        position: absolute;
        top: 2px;
        left: 2px;
        width: 12px;
        height: 12px;
        border-radius: 50%;
        background: #fff;
        transition: transform 0.15s;
      }
      .cc-switch.on { background: var(--spice-button, #1db954); }
      .cc-switch.on::after { transform: translateX(12px); }
    `;
    document.head.appendChild(style);

    // ---------- Slider element ----------
    const switchEl = document.createElement("div");
    switchEl.className = "cc-switch";
    switchEl.setAttribute("role", "switch");
    switchEl.tabIndex = 0;

    // ---------- Profile menu item (fallback toggle) ----------
    const menuItem = new Spicetify.Menu.Item(
      "Connect to a device",
      connectEnabled,
      () => setEnabled(!connectEnabled)
    );
    menuItem.register();

    // ---------- Incoming-connection blocker ----------
    let lastInput = 0;
    ["mousedown", "keydown", "touchstart"].forEach((t) =>
      document.addEventListener(t, () => (lastInput = Date.now()), true)
    );

    let pollTimer = null;
    let polling = false;
    let baselineSet = false;
    let prevActiveId = null;
    let prevActiveWasLocal = false;
    let cooldownUntil = 0;
    let warnedNoLocal = false;

    function pickLocal(devices) {
      if (LOCAL_DEVICE_NAME) {
        return devices.find((d) => d.name === LOCAL_DEVICE_NAME) || null;
      }
      const computers = devices.filter((d) => d.type === "Computer");
      return computers.length === 1 ? computers[0] : null;
    }

    async function api(method, url, body) {
      try {
        return await Spicetify.CosmosAsync[method](url, body);
      } catch (e) {
        // Some endpoints return an empty 204 response which can surface as an error; that's fine.
        LOG(method, url, "->", e && (e.message || e));
        return null;
      }
    }

    async function blockIncoming(local, restoreTo) {
      cooldownUntil = Date.now() + COOLDOWN_MS;
      if (restoreTo) {
        LOG("Blocked incoming transfer, returning playback to", restoreTo.name);
        await api("put", "https://api.spotify.com/v1/me/player", {
          device_ids: [restoreTo.id],
          play: true,
        });
        prevActiveId = restoreTo.id;
        prevActiveWasLocal = false;
      } else {
        LOG("Blocked incoming playback on this computer, pausing");
        await api("put", `https://api.spotify.com/v1/me/player/pause?device_id=${local.id}`);
        prevActiveId = local.id;
        prevActiveWasLocal = true;
      }
      Spicetify.showNotification("Connect Control: blocked an incoming connection");
    }

    async function pollOnce() {
      if (connectEnabled || polling) return;
      polling = true;
      try {
        const res = await api("get", "https://api.spotify.com/v1/me/player/devices");
        const devices = res && res.devices;
        if (!devices) return;

        const local = pickLocal(devices);
        if (!local) {
          if (!warnedNoLocal) {
            warnedNoLocal = true;
            Spicetify.showNotification(
              "Connect Control: couldn't identify this computer. Set LOCAL_DEVICE_NAME in the extension."
            );
          }
          return;
        }

        const active = devices.find((d) => d.is_active) || null;
        const activeIsLocal = !!active && active.id === local.id;

        const becameLocal =
          baselineSet &&
          activeIsLocal &&
          !prevActiveWasLocal &&
          Date.now() > cooldownUntil &&
          Date.now() - lastInput > LOCAL_INPUT_GRACE_MS;

        if (becameLocal) {
          const restoreTo = devices.find((d) => d.id === prevActiveId && d.id !== local.id) || null;
          await blockIncoming(local, restoreTo);
        } else {
          prevActiveId = active ? active.id : null;
          prevActiveWasLocal = activeIsLocal;
        }
        baselineSet = true;
      } finally {
        polling = false;
      }
    }

    function startBlocking() {
      if (pollTimer) return;
      baselineSet = false;
      prevActiveId = null;
      prevActiveWasLocal = false;
      warnedNoLocal = false;
      pollOnce();
      pollTimer = setInterval(pollOnce, POLL_MS);
    }

    function stopBlocking() {
      if (pollTimer) clearInterval(pollTimer);
      pollTimer = null;
    }

    // ---------- State ----------
    function applyState() {
      document.body.classList.toggle(BODY_CLASS, !connectEnabled);
      switchEl.classList.toggle("on", connectEnabled);
      switchEl.setAttribute("aria-checked", String(connectEnabled));
      switchEl.title = `Connect to a device: ${connectEnabled ? "ON" : "OFF"} (click to toggle)`;
      try {
        menuItem.setState(connectEnabled);
      } catch (e) {
        /* ignore API differences */
      }
      if (connectEnabled) stopBlocking();
      else startBlocking();
    }

    function setEnabled(value) {
      connectEnabled = value;
      Spicetify.LocalStorage.set(STORAGE_KEY, value ? "1" : "0");
      applyState();
    }

    switchEl.addEventListener("click", () => setEnabled(!connectEnabled));
    switchEl.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        setEnabled(!connectEnabled);
      }
    });

    // ---------- Block button activation while disabled (mouse + keyboard) ----------
    function blocker(e) {
      if (connectEnabled) return;
      const target = e.target instanceof Element ? e.target.closest(CONNECT_SELECTOR) : null;
      if (!target) return;
      if (e.type === "keydown" && e.key !== "Enter" && e.key !== " ") return;
      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation();
    }
    ["click", "mousedown", "mouseup", "keydown"].forEach((type) =>
      document.addEventListener(type, blocker, true)
    );

    // ---------- Place the slider next to the Connect button ----------
    function injectSwitch() {
      if (switchEl.isConnected) return;
      const btn = document.querySelector(CONNECT_SELECTOR);
      if (!btn) return;

      const row =
        btn.closest(".main-nowPlayingBar-extraControls") ||
        btn.closest('[data-testid="extra-controls"]') ||
        btn.parentElement;
      if (!row) return;

      let anchor = btn;
      while (anchor.parentElement && anchor.parentElement !== row) {
        anchor = anchor.parentElement;
      }
      if (anchor.parentElement === row) {
        row.insertBefore(switchEl, anchor);
      } else {
        btn.parentElement.insertBefore(switchEl, btn);
      }
    }

    new MutationObserver(injectSwitch).observe(document.body, {
      childList: true,
      subtree: true,
    });

    injectSwitch();
    applyState();
  }

  (function wait() {
    if (ready()) start();
    else setTimeout(wait, 300);
  })();
})();
