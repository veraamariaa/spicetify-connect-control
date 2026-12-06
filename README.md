# Connect Control

A [Spicetify](https://spicetify.app) extension that adds an **on/off slider** next to Spotify's "Connect to a device" button.

When the slider is **off**:

- the Connect button is greyed out and can't be clicked or activated with the keyboard
- if another device (e.g. your phone) transfers playback to this computer while you aren't using it, the extension sends playback back to the previous device, or pauses it if there wasn't one

When it's **on**, everything works as normal. Your choice is remembered between restarts.

There's also a "Connect to a device" checkmark in the profile menu that does the same thing.

![preview](preview.png)

## Install

### Spicetify Marketplace

1. Open the **Marketplace** tab in Spotify.
2. Switch to **Extensions** and search for **Connect Control**.
3. Click **Install**.

### Manual

1. Download `connectControl.js` and put it in your Spicetify `Extensions` folder. Run `spicetify path userdata` to find the folder; `Extensions` is inside it.
2. Run:

   ```
   spicetify config extensions connectControl.js
   spicetify apply
   ```

   If you already use other extensions, add a `+` to the filename (`connectControl.js+`) so they aren't replaced.

## Notes

- Blocking works by checking your devices every few seconds, so a transfer is undone after a moment rather than prevented outright. You may hear a second or two of audio.
- Anything you do with the mouse or keyboard in the last 10 seconds counts as intentional, so playing music on this computer yourself is not blocked.
- This computer is auto-detected when it's the only "Computer" on your account. If you have several, set `LOCAL_DEVICE_NAME` at the top of `connectControl.js` to this computer's name as shown in Spotify.
- Other devices can still see this computer in their device list; the extension can't hide it.
- If Spotify changes the button and the slider stops showing up, add the new selector to `CONNECT_SELECTORS`.
- Tested with Spicetify 2.46.x.

## License

MIT
