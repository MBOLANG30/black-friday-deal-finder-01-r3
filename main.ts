// Black Friday Deal Finder — entrypoint (main.ts).
// Hands the site in: copies app/ and screenshots/ from this repository into
// the output directory and writes dossier.json there with buildDossier from
// vendor/makefun-frontend.ts. Outside the grader, MAKEFUN_OUTPUT_DIR stands
// in for /output. Node 22, standard library only; no network, no secrets.
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-frontend.ts";

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outDir = resolve(process.env.MAKEFUN_OUTPUT_DIR || "/output");

function clearDirContents(dir: string): void {
  if (!existsSync(dir)) return;
  for (const entry of readdirSync(dir)) {
    rmSync(join(dir, entry), { recursive: true, force: true });
  }
}

function main(): void {
  // Never remove the output folder itself (the grader mounts it); only its
  // contents, then rebuild it from this repository.
  mkdirSync(outDir, { recursive: true });
  clearDirContents(outDir);

  const appSrc = join(repoRoot, "app");
  const shotsSrc = join(repoRoot, "screenshots");
  if (!existsSync(appSrc)) throw new Error("app/ is missing from the repository");
  if (!existsSync(shotsSrc)) throw new Error("screenshots/ is missing from the repository");

  cpSync(appSrc, join(outDir, "app"), { recursive: true });
  cpSync(shotsSrc, join(outDir, "screenshots"), { recursive: true });

  const dossier = buildDossier(outDir, {
    text_max_bytes: 1572864,
    screenshots: { max: 4, max_bytes: 262144 },
    app_max_files: 993,
    app_max_bytes: 16777216,
    app_path_max_bytes: 1000,
  });
  writeFileSync(join(outDir, "dossier.json"), dossier);

  // Fail loudly instead of handing in an over-cap dossier: the gate refuses
  // a dossier past 1.5 MiB, and screenshots must number 3 or 4.
  const shotFiles = readdirSync(join(outDir, "screenshots")).filter((f) => !f.startsWith("."));
  if (dossier.length > 1572864) {
    throw new Error(`dossier.json is ${dossier.length} bytes, past the 1.5 MiB cap`);
  }
  if (shotFiles.length < 3 || shotFiles.length > 4) {
    throw new Error(`expected 3-4 screenshots, found ${shotFiles.length}`);
  }

  const appFiles = readdirSync(join(outDir, "app"));
  console.log(
    `dossier written: ${dossier.length} bytes (cap 1572864); app files: ${appFiles.join(", ")}; screenshots: ${shotFiles.join(", ")}`
  );
}

main();
