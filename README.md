# Timeline

A local web app for a Hebrew/Gregorian timeline of events, linked to family-tree members. Node.js + Express, data in a single JSON file.

## Setup

```bash
npm install
cp .env.example .env      # optional: port, API token, data location
npm start                 # http://127.0.0.1:5002
```

It is also started by `..\dashboard\start-all.bat` together with the other apps.

## Data (never committed)

| Setting       | Default        | Notes |
| ------------- | -------------- | ----- |
| `DATA_FILE`   | `events.json` | Created on the first save; a missing file just means "start empty". |
| `BACKUP_DIR`  | `backups/`     | Timestamped backups (on startup and periodically). |
| `API_TOKEN`   | random per run | Sent by the UI on writes; the page receives it from the server, so it never lives in the source. |

All of these are git-ignored, as is `.env`. Shape of `events.json`:

```json
[{ "uuid": "…", "year": 1950, "text": "…", "eventType": "birth", "memberUuid": "…", "references": [] }]
```

Files ending in `.depr` are no longer used and will be deleted; they are git-ignored.

## Phone copy (Google Apps Script)

The phone's filter only lets Google sites through, so a read-only copy of the page is hosted as an Apps Script web app in the owner's Google account (`/dev` URL, opens only for the owner). `phone/sync.js` bakes `events.json` into `services/events.html` and pushes it with [clasp](https://github.com/google/clasp); the server runs it ~15 s after each save and on startup, and skips the push when nothing changed.

One-time setup: `npm i -g @google/clasp`, `clasp login`, turn on the Apps Script API at https://script.google.com/home/usersettings, then `node phone/sync.js --setup` (prints the phone URL). `phone/gas/`, `phone/.clasp.json` and `phone/state.json` hold data/ids and are git-ignored.
