# Nimbus OS

A desktop operating system experience that runs entirely in a browser tab. Built with plain HTML, CSS, and JavaScript — no framework, no build step, no server required.

## Run it

Open `index.html` directly, or serve the folder locally:

```powershell
cd nimbus-os
python -m http.server 8123 --bind 127.0.0.1
```

Then visit <http://127.0.0.1:8123/>.

## What's inside

- **Window manager** — drag, resize, snap to edges, maximize, minimize, focus stacking, and traffic-light controls.
- **Desktop shell** — boot sequence, lock screen, shutdown screen, top bar, dock, launcher, control center, calendar, desktop icons, context menus, notifications, and dialogs.
- **Apps** — Files, Firefox, Editor, Terminal, Notes, Photos, Music, Calculator, Paint, Snake, Settings, Welcome, and About.
- **Firefox** — tabbed browser with an address/search bar, navigation, bookmarks, history, and internal pages. Pages load in an iframe; site that block embedding can be opened in a real new tab.
- **Virtual file system** — folders, files, images, Trash, rename, delete, and permanent delete, persisted in `localStorage`.
- **Personalization** — light/dark themes, five wallpapers, six accent colors, translucency, reduced motion, brightness, sound, and volume.
- **Persistence** — files, notes, browser bookmarks/history, settings, and high scores survive a reload.

## Shortcuts

| Shortcut | Action |
| --- | --- |
| `Ctrl` + `Space` | Open or close the launcher |
| `Ctrl` + `W` | Close the focused window |
| `Ctrl` + `M` | Minimize the focused window |
| `Ctrl` + `Alt` + `L` | Lock the screen |
| `Esc` | Close menus, dialogs, and the launcher |
| `Enter` | Unlock the lock screen |

Inside Firefox:

| Shortcut | Action |
| --- | --- |
| `Ctrl` + `T` | New tab |
| `Ctrl` + `Shift` + `T` | Reopen recently closed tab |
| `Ctrl` + `L` | Focus the address bar |
| `Ctrl` + `R` / `F5` | Reload the page |
| `Ctrl` + `D` | Bookmark the current page |
| `Ctrl` + `Tab` | Switch tabs |
| `Alt` + `←` / `→` | Back / forward |

## Notes

- Everything is stored locally in this browser under the `nimbus:` prefix.
- Settings → System → Reset erases all Nimbus data and reboots.
- The Music app synthesizes its lo-fi loops with the Web Audio API; no audio files are loaded.
