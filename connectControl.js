// NAME: Connect Control
// AUTHOR: veraamariaa
// DESCRIPTION: Adds an on/off slider to enable or disable the "Connect to a device" button.
// Tested target: Spicetify 2.46.x (Spotify 1.2.x / 1.3.x UI)

(function connectControl() {
  const STORAGE_KEY = "connect-control:enabled";
  const BODY_CLASS = "cc-connect-off";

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

    function applyState() {
      document.body.classList.toggle(BODY_CLASS, !connectEnabled);
      switchEl.classList.toggle("on", connectEnabled);
      switchEl.setAttribute("aria-checked", String(connectEnabled));
      switchEl.title = `Connect to a device: ${connectEnabled ? "ON" : "OFF"} (click to toggle)`;
      try {
        menuItem.setState(connectEnabled);
      } catch (e) {
        /* older/newer API differences, ignore */
      }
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

    // ---------- Block activation while disabled (mouse + keyboard) ----------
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

      // Prefer inserting as a sibling inside the playbar's extra controls row
      const row =
        btn.closest(".main-nowPlayingBar-extraControls") ||
        btn.closest('[data-testid="extra-controls"]') ||
        btn.parentElement;
      if (!row) return;

      // Find the direct child of the row that contains the button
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

  // Wait until Spicetify and the DOM are ready
  (function wait() {
    if (ready()) start();
    else setTimeout(wait, 300);
  })();
})();
