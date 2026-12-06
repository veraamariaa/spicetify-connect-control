# Connect Control

A [Spicetify](https://spicetify.app) extension that adds an **on/off slider** next to Spotify's "Connect to a device" button.

When the slider is **off**, the Connect button is greyed out and can't be clicked or activated with the keyboard. When it's **on**, everything works as normal. Your choice is remembered between restarts.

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

- This only blocks the button in the Spotify interface. It does not disable Spotify Connect itself, so playback that is already running on, or was started from, another device still works.
- If Spotify changes the button and the slider stops showing up, add the button's new selector to the `CONNECT_SELECTORS` list at the top of `connectControl.js`.
- Tested with Spicetify 2.46.x.

## License

MIT
