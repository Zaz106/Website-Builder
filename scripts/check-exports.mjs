import { spawnSync } from "node:child_process";
import path from "node:path";

function npm(args, cwd = process.cwd(), env = process.env) {
  const result =
    process.platform === "win32"
      ? spawnSync(process.env.ComSpec || "cmd.exe", ["/d", "/s", "/c", `npm ${args.join(" ")}`], {
          cwd,
          env,
          stdio: "inherit",
        })
      : spawnSync("npm", args, { cwd, env, stdio: "inherit" });
  if (result.status !== 0) process.exit(result.status ?? 1);
}
npm(["exec", "vitest", "run", "src/export/generated-builds.test.ts"], process.cwd(), {
  ...process.env,
  WRITE_EXPORT_FIXTURES: "1",
});
for (const target of ["next", "vite"]) {
  const cwd = path.resolve(".tmp/exports", `starter-${target}`);
  npm(["install", "--no-audit", "--no-fund"], cwd);
  npm(["run", "build"], cwd);
}
const navigation = spawnSync(process.execPath, ["scripts/check-export-navigation.mjs"], {
  stdio: "inherit",
});
if (navigation.status !== 0) process.exit(navigation.status ?? 1);
