// Sets the password of the lock screen. Run it in the project folder:
//   node tools/set-password.js newpassword
// It writes only a fingerprint of the password into js/gate.js.

var fs = require("fs"), path = require("path"), crypto = require("crypto");
var word = process.argv.slice(2).join(" ").trim().toLowerCase();
if (word.length < 4) {
  console.log("Use at least 4 characters, for example:  node tools/set-password.js newpassword");
  process.exit(1);
}
var file = path.join(__dirname, "..", "js", "gate.js");
var rounds = 200000, salt = crypto.randomBytes(16);
var hash = crypto.pbkdf2Sync(word, salt, rounds, 32, "sha256").toString("hex");
var code = fs.readFileSync(file, "utf8");
var line = /var LOCK = \{[^}]*\};/;
if (!line.test(code)) { console.log("Could not find the LOCK line in js/gate.js. Nothing changed."); process.exit(1); }
fs.writeFileSync(file, code.replace(line, 'var LOCK = { salt: "' + salt.toString("hex") + '", rounds: ' + rounds + ', hash: "' + hash + '" };'));
console.log("Done. The new password works as soon as js/gate.js is online. Capitals don't matter.");
