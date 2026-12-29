// node --test infra/uretim/ci-imaj.test.ts
// Konsey 3 madde 13: CI imaj işi üretim mimarisini (arm64) ve üretim işçi imajını da sınar; npm yayını yalnız main'den.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

const kok = join(import.meta.dirname, "../..");
const oku = (yol: string) => readFileSync(join(kok, yol), "utf8");

const imajIsi = () => {
  const ci = oku(".github/workflows/ci.yml");
  return ci.slice(ci.indexOf("\n  imajlar:"), ci.indexOf("\n  gizli-bilgi:"));
};

test("ci: web imajı linux/arm64 için de derlenir", () => {
  const is = imajIsi();
  assert.match(is, /platforms: \$\{\{ matrix\.platform \}\}/);
  assert.match(is, /dosya: infra\/gelistirme\/web\.Dockerfile\s+platform: linux\/arm64/);
  assert.match(is, /dosya: infra\/gelistirme\/web\.Dockerfile\s+platform: linux\/amd64/);
});

test("ci: üretim işçi imajı matriste, tarama ve kullanıcı denetimi her öğeye uygulanır", () => {
  const is = imajIsi();
  assert.match(is, /dosya: infra\/uretim\/isci\.Dockerfile/);
  assert.match(is, /file: \$\{\{ matrix\.dosya \}\}/);
  // Tarama ve kullanıcı denetimi koşulsuz (yalnız GEREKLI) çalışır; öğeye göre atlanmaz.
  const tarama = is.slice(is.indexOf("İmajda gizli bilgi taraması"));
  assert.match(tarama, /gitleaks/);
  assert.match(tarama, /Kök olmayan kullanıcı denetimi/);
  assert.doesNotMatch(tarama, /matrix\.uygulama ==/);
});

test("npm-yayin: derle işi elle çalıştırmada da yalnız main dalında koşar", () => {
  const y = oku(".github/workflows/npm-yayin.yml");
  const kosul = y.slice(y.indexOf("  derle:"), y.indexOf("runs-on:", y.indexOf("  derle:")));
  assert.match(kosul, /github\.ref == 'refs\/heads\/main'/);
  assert.match(kosul, /\(github\.event_name == 'workflow_dispatch' && github\.ref == 'refs\/heads\/main'\)/);
});
