// Checks out the pinned commit of the test/external/wpt submodule. A plain `git submodule update`
// writes all of WPT, over 160,000 files, so this one is sparse: only the directories the tests use.
//
//   node test/wpt/checkout.ts

import { execFileSync } from "node:child_process"
import fs from "node:fs"
import path from "node:path"

const SUBMODULE = "test/external/wpt"
const DIRECTORIES = ["encoding", "common"]

const root = path.join(import.meta.dirname, "../..")
const wpt = path.join(root, SUBMODULE)

function git (cwd: string, ...args: string[]) {
  return execFileSync("git", args, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "inherit"] }).trim()
}

// "160000 <commit> 0\t<path>"
const commit = git(root, "ls-files", "--stage", "--", SUBMODULE).split(" ")[1]
if (!commit) throw new Error(`${SUBMODULE} is not a submodule of this checkout`)

git(root, "submodule", "init", "--", SUBMODULE)
if (!fs.existsSync(path.join(wpt, ".git"))) {
  const url = git(root, "config", `submodule.${SUBMODULE}.url`)
  // Tests must stay byte-identical to upstream, also on Windows.
  git(root, "clone", "--quiet", "--depth", "1", "--filter=blob:none", "--no-checkout", "--config", "core.autocrlf=false", url, SUBMODULE)
  git(root, "submodule", "absorbgitdirs", "--", SUBMODULE)
}
git(wpt, "sparse-checkout", "set", ...DIRECTORIES)
git(wpt, "fetch", "--quiet", "--depth", "1", "--filter=blob:none", "origin", commit)
git(wpt, "checkout", "--quiet", "--detach", commit)
console.log(`Checked out web-platform-tests@${commit}`)
