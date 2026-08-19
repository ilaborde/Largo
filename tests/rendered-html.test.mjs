import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";

async function renderedHome() {
  const port = 4179;
  const child = spawn(process.execPath, ["node_modules/vinext/dist/cli.js", "start", "--port", String(port)], { stdio: "ignore", windowsHide: true });
  try {
    for (let attempt = 0; attempt < 30; attempt++) {
      try { const response = await fetch(`http://127.0.0.1:${port}`); if (response.ok) return await response.text(); } catch {}
      await new Promise(resolve => setTimeout(resolve, 200));
    }
    throw new Error("Largo did not start in time");
  } finally { child.kill(); }
}

test("renderiza metadatos y estado inicial propios de Largo", async () => {
  const html = await renderedHome();
  assert.match(html, /<html lang="es">/);
  assert.match(html, /Largo — Cuaderno de guitarra/);
  assert.match(html, /manifest\.webmanifest/);
  assert.match(html, /Abriendo tu cuaderno/);
  assert.doesNotMatch(html, /codex-preview/);
});
