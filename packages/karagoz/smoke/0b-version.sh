#!/bin/sh
# Step 0b: the built CLI prints the package version, a bad flag fails with JSON on stdout, help names every command and
# describes every option, and a mistyped command gets the closest one as a suggestion.
set -e
cd "$(dirname "$0")/.."
npm run --silent build

expected=$(node -p 'require("./package.json").version')
got=$(node dist/cli.js --version)
[ "$got" = "$expected" ] || { echo "FAIL: --version printed '$got', expected '$expected'"; exit 1; }

if out=$(node dist/cli.js --nope 2>/dev/null); then echo "FAIL: unknown flag exited 0"; exit 1; fi
echo "$out" | node -e 'process.exit(JSON.parse(require("fs").readFileSync(0, "utf8")).error.code ? 0 : 1)' \
  || { echo "FAIL: error output is not the JSON envelope: $out"; exit 1; }

# Every command the CLI knows has a line in help and its own page, and --help never runs the command: mcp would start a
# server, tap would look for a device.
node -e '
  const { spawnSync } = require("node:child_process");
  const run = (...args) => spawnSync(process.execPath, ["dist/cli.js", ...args], { encoding: "utf8", input: "", timeout: 10000 });
  const fail = (text) => { console.log("FAIL: " + text); process.exit(1); };
  const names = JSON.parse(run().stdout).error.message.replace(/^.*Commands: /, "").split(", ");
  const list = run("help");
  if (list.status !== 0 || list.stdout !== run("--help").stdout) fail("help: " + list.stdout + list.stderr);
  if (!names.includes("help")) fail("help is not in the command list");
  for (const name of names) {
    if (!new RegExp("^  " + name + "( .*)? {2,}\\S", "m").test(list.stdout)) fail("help has no line for " + name);
    const page = run("help", name);
    if (page.status !== 0 || !page.stdout.startsWith("Usage: karagoz " + name)) fail("help " + name + ": " + page.stdout + page.stderr);
    if (name !== "help" && run(name, "--help").stdout !== page.stdout) fail(name + " --help is not help " + name);
    for (const line of page.stdout.split("\n").filter((line) => line.startsWith("  --")))
      if (!/^  --[a-z]+( <[^>]+>)? {2,}\S/.test(line)) fail("help " + name + " does not describe " + line);
  }
  const unknown = run("help", "constructor");
  if (unknown.status === 0 || JSON.parse(unknown.stdout).error.code !== "UNKNOWN_COMMAND") fail("help constructor: " + unknown.stdout);
  // A wrong letter, swapped letters, the MCP tool spelling, and a word close to nothing.
  const lists = "karagoz help lists the commands.";
  for (const [typed, hint] of [["holp", "Did you mean help?"], ["hlep", "Did you mean help?"], ["ui_tree", "Did you mean ui-tree?"], ["nope", lists], ["xy", lists]])
    for (const args of [[typed], ["help", typed]]) {
      const { error } = JSON.parse(run(...args).stdout);
      if (error.code !== "UNKNOWN_COMMAND" || !error.message.endsWith(". " + hint)) fail(args.join(" ") + ": " + JSON.stringify(error));
    }
' || exit 1

echo "ok: karagoz $got, help, suggestions"
