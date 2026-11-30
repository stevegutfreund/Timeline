// Runs phone/sync.js in the background after a save (debounced) and on startup.
// Does nothing until the phone copy has been set up (phone/state.json exists).
const fs = require("fs");
const path = require("path");
const { execFile } = require("child_process");

const DELAY_MS = 15 * 1000;
let timer = null;
let running = false;
let again = false;

function run() {
  if (!fs.existsSync(path.join(__dirname, "state.json"))) return;
  if (running) { again = true; return; }
  running = true;
  execFile(process.execPath, [path.join(__dirname, "sync.js")], { cwd: path.resolve(__dirname, "..") }, (err, stdout, stderr) => {
    running = false;
    const msg = (stdout + stderr).replace(/^\[dotenv.*\n?/gm, "").trim();
    if (err) global.logger?.warn(`[PHONE] ${msg || err.message}`);
    else global.logger?.info(`[PHONE] ${msg}`);
    if (again) { again = false; schedule(); }
  });
}

function schedule() {
  clearTimeout(timer);
  timer = setTimeout(run, DELAY_MS);
}

module.exports = { schedule };
