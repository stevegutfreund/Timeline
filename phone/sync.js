// Read-only phone copy of the Timeline, hosted as a Google Apps Script web app
// (script.google.com passes the phone's filter; nothing else we tried does).
//
//   node phone/sync.js          build phone/gas/ and push it if anything changed
//   node phone/sync.js --setup  first run: create the Apps Script project + deployment
//
// The page is services/events.html untouched, with the events baked in and
// fetch('/events') answered from them; saving is disabled. Data goes only to the
// user's own Apps Script project (web app access: only the owner). phone/gas/,
// phone/.clasp.json and phone/state.json are git-ignored.
// Needs `npm i -g @google/clasp` + `clasp login`, and the Apps Script API turned on
// at https://script.google.com/home/usersettings.

const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { execFileSync } = require("child_process");

const ROOT = path.resolve(__dirname, "..");
require("dotenv").config({ path: path.join(ROOT, ".env") });

const GAS = path.join(__dirname, "gas");
const STATE = path.join(__dirname, "state.json");
const CLASP_JSON = path.join(__dirname, ".clasp.json");
const DATA_FILE = path.resolve(ROOT, process.env.DATA_FILE || "events.json");

function clasp(args) {
  // clasp is an npm .cmd shim on Windows, so it needs a shell.
  const out = execFileSync("clasp", args, { cwd: __dirname, encoding: "utf8", shell: true });
  return out.trim();
}

function readState() {
  try { return JSON.parse(fs.readFileSync(STATE, "utf8")); } catch { return {}; }
}

function build() {
  let events = [];
  try { events = JSON.parse(fs.readFileSync(DATA_FILE, "utf8")); } catch (e) { if (e.code !== "ENOENT") throw e; }
  events = events.slice().sort((a, b) => a.year - b.year);

  // Inline JSON safely inside <script>.
  const json = JSON.stringify({ count: events.length, data: events })
    .replace(new RegExp("[<" + String.fromCharCode(0x2028, 0x2029) + "]", "g"), c => String.fromCharCode(92) + "u" + c.charCodeAt(0).toString(16).padStart(4, "0"));

  const shim = `<style>#addBtn{display:none!important}</style>
<script>
  // Phone copy: data baked in at sync time, read-only.
  window.__TIMELINE__ = ${json};
  (function () {
    const realFetch = window.fetch;
    const reply = (status, body) => Promise.resolve(new Response(JSON.stringify(body),
      { status, headers: { 'Content-Type': 'application/json' } }));
    window.fetch = function (url, opts) {
      if (/\\/events(\\?|$)/.test(String(url))) {
        const method = ((opts && opts.method) || 'GET').toUpperCase();
        return method === 'GET' ? reply(200, window.__TIMELINE__) : reply(403, { message: 'בטלפון אפשר רק לצפות' });
      }
      return realFetch.apply(this, arguments);
    };
  })();
</script>
`;

  let html = fs.readFileSync(path.join(ROOT, "services", "events.html"), "utf8");
  // Icons are served by the Node app; Apps Script sets its own.
  html = html.replace(/^.*<link rel="(icon|apple-touch-icon)"[^>]*>\s*$/gm, "");
  const at = html.indexOf("<script>");
  if (at < 0) throw new Error("events.html: no <script> found");
  html = html.slice(0, at) + shim + html.slice(at);

  const code = `function doGet() {
  return HtmlService.createHtmlOutputFromFile('index')
    .setTitle('ציר זמן')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1, viewport-fit=cover');
}
`;
  const manifest = {
    timeZone: "Asia/Jerusalem",
    runtimeVersion: "V8",
    exceptionLogging: "STACKDRIVER",
    webapp: { access: "MYSELF", executeAs: "USER_DEPLOYING" },
  };

  fs.mkdirSync(GAS, { recursive: true });
  const files = { "index.html": html, "Code.js": code, "appsscript.json": JSON.stringify(manifest, null, 2) + "\n" };
  for (const [name, body] of Object.entries(files)) fs.writeFileSync(path.join(GAS, name), body, "utf8");

  const hash = crypto.createHash("sha256");
  for (const name of Object.keys(files).sort()) hash.update(name).update(files[name]);
  return { hash: hash.digest("hex"), count: events.length };
}

// The phone opens the @HEAD ("test") deployment's /dev URL: it always serves the
// latest push, so a sync is just `clasp push` — no new version per save (Apps
// Script caps a project at 200 versions). /dev only opens for the script's owner.
function setup() {
  if (!fs.existsSync(CLASP_JSON)) {
    clasp(["create-script", "--type", "standalone", "--title", '"Timeline (phone)"', "--rootDir", "gas"]);
  }
  const { hash } = build(); // create-script may have written its own appsscript.json
  clasp(["push", "--force"]);
  const out = clasp(["list-deployments"]);
  const m = out.match(/(AKfy[\w-]+)\s+@HEAD/);
  if (!m) throw new Error("could not find the @HEAD deployment in: " + out);
  const url = "https://script.google.com/macros/s/" + m[1] + "/dev";
  fs.writeFileSync(STATE, JSON.stringify({ url, hash, syncedAt: new Date().toISOString() }, null, 2));
  console.log("Phone URL: " + url);
}

function sync() {
  const state = readState();
  if (!state.url) {
    console.log("phone sync: not set up (run: node phone/sync.js --setup)");
    return;
  }
  const { hash, count } = build();
  if (hash === state.hash) {
    console.log("phone sync: no changes");
    return;
  }
  clasp(["push", "--force"]);
  fs.writeFileSync(STATE, JSON.stringify({ ...state, hash, syncedAt: new Date().toISOString() }, null, 2));
  console.log(`phone sync: pushed ${count} events`);
}

if (require.main === module) {
  try {
    if (process.argv.includes("--setup")) { build(); setup(); } else sync();
  } catch (e) {
    console.error("phone sync failed:", (e.stderr || e.message || e).toString().trim());
    process.exit(1);
  }
}

module.exports = { build };
