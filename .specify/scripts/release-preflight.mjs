#!/usr/bin/env node
/**
 * Release preflight checklist.
 * Runs all validations before pushing to main (invoked by husky pre-push).
 *
 * Usage: node .specify/scripts/release-preflight.mjs
 * Exit code: 0 = all checks passed, 1 = one or more checks failed
 */

import { execSync } from "child_process";
import { dirname, join } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, "..", "..");

// ─── Helpers ─────────────────────────────────────────────────────────────────
let failures = 0;
const results = [];

function run(label, cmd, { optional = false } = {}) {
  process.stdout.write(`  ${label}... `);
  try {
    execSync(cmd, { cwd: ROOT, stdio: "pipe" });
    console.log(`\x1b[32m✓\x1b[0m`);
    results.push({ label, status: "pass" });
  } catch (e) {
    if (optional) {
      console.log(`\x1b[33m⚠ (warning — not blocking)\x1b[0m`);
      results.push({ label, status: "warn" });
    } else {
      console.log(`\x1b[31m✗ FAILED\x1b[0m`);
      console.log(
        `\x1b[31m    ${e.stderr?.toString().slice(0, 300) || e.message}\x1b[0m`,
      );
      results.push({ label, status: "fail" });
      failures++;
    }
  }
}


// Aviso (no bloquea): ejecuta el comando y, si falla, muestra su salida. El presupuesto de JS inicial es BLOQUEANTE en CI
// (OPS-003); aqui solo avisa para que la regresion se vea antes del push y no en el PR.
function runWarn(label, cmd) {
  process.stdout.write(`  ${label}... `);
  try {
    execSync(cmd, { cwd: ROOT, stdio: "pipe" });
    console.log(`\x1b[32m✓\x1b[0m`);
    results.push({ label, status: "pass" });
  } catch (e) {
    console.log(`\x1b[33m⚠ (aviso — en CI esto bloquea)\x1b[0m`);
    const out = `${e.stdout?.toString() ?? ""}${e.stderr?.toString() ?? ""}`.trim().split("\n").slice(-12).join("\n");
    if (out) console.log(`\x1b[33m${out.replace(/^/gm, "    ")}\x1b[0m`);
    results.push({ label, status: "warn" });
  }
}

/** ¿Hay cambios en apps/web respecto de origin/main? Si no se puede saber, se asume que si. */
function webChanged() {
  try {
    const files = execSync("git diff --name-only origin/main...HEAD", { cwd: ROOT, stdio: "pipe" }).toString();
    return files.split("\n").some((f) => f.startsWith("apps/web/") || f.startsWith(".specify/bundle-budget.json"));
  } catch {
    return true;
  }
}

// ─── Preflight ────────────────────────────────────────────────────────────────
console.log(`\n\x1b[36m🚀 Release Preflight — AquatechIA\x1b[0m`);
console.log(
  `   Running before push to main. See: .specify/templates/release-spec.template.md\n`,
);

console.log(`\x1b[1mCode Quality\x1b[0m`);
run("TypeScript typecheck", "pnpm typecheck");
run("ESLint lint", "pnpm lint");
run("Web tests", "pnpm --filter @ia-next/web run test");
run("API tests", "pnpm --filter @ia-next/api run test");
run("Web smoke build", "pnpm run build --filter @ia-next/web");
if (webChanged()) {
  // Usa el build de arriba: levanta `next start`, mide el JS inicial por pagina (base + 8 KB, techo 250 KB).
  runWarn("Bundle budget (aviso)", "node .specify/scripts/bundle-size.mjs --serve");
}

console.log(`\n\x1b[1mContent & Assets\x1b[0m`);
run("Content lint (articles)", "node .specify/scripts/lint-content.mjs");
run("Spec index lint", "node .specify/scripts/lint-specs.mjs");
run(
  "Image budget (changed files)",
  "node .specify/scripts/image-budget.mjs --changed-only --baseline",
);

console.log(`\n\x1b[1mSecurity\x1b[0m`);
run("Dependency audit", "pnpm audit --audit-level moderate");

// ─── Summary ─────────────────────────────────────────────────────────────────
console.log(`\n${"─".repeat(50)}`);
const passed = results.filter((r) => r.status === "pass").length;
const warned = results.filter((r) => r.status === "warn").length;
const failed = results.filter((r) => r.status === "fail").length;

console.log(`Checks: ${passed} passed, ${warned} warned, ${failed} failed\n`);

if (failures === 0) {
  console.log(`\x1b[32m✅ Preflight passed! Safe to push.\x1b[0m`);
  console.log(`   Vercel will auto-deploy to production on push to main.\n`);
} else {
  console.log(`\x1b[31m✗ Preflight FAILED — push blocked.\x1b[0m`);
  console.log(`  Fix the failing checks before pushing.`);
  console.log(
    `  See: .specify/templates/release-spec.template.md for full checklist.`,
  );
  console.log(
    `\n  ⚠️  Do NOT use --no-verify unless this is a documented hotfix.\n`,
  );
}

process.exit(failures > 0 ? 1 : 0);
