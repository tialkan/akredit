# Geliştirme kılavuzu

## Gereksinimler

- Node.js 22.18 ya da üstü (CI 22 ve 24 ile sınar)
- pnpm (sürüm kök `package.json` içindeki `packageManager` alanında; `corepack enable` yeterli)
- Docker ve Docker Compose (yerel veritabanı, nesne deposu, e-posta için)

## Kurulum

```bash
corepack enable
pnpm install
pnpm verify                     # biçim + tip + test; temiz olmalı
cp .env.ornek .env
docker compose -f infra/gelistirme/docker-compose.yml --env-file .env up -d
```

Compose şunları kaldırır:

| Hizmet | Ne | Adres |
|---|---|---|
| `vt` | PostgreSQL 17 + pgvector | `localhost:5432` |
| `goc` | `packages/vt` göçlerini uygular, çıkar | — |
| `depo` | MinIO (S3 uyumlu) | API `localhost:9000`, konsol `localhost:9001` |
| `depo-kova` | Kanıt kovasını nesne kilidiyle açar, çıkar | — |
| `posta` | Mailpit | SMTP `localhost:1025`, arayüz `localhost:8025` |

`goc` hizmeti depoyu salt okunur bağlar ve yerelde kurulu bağımlılıkları kullanır; bu yüzden önce `pnpm install` çalıştırılmalıdır. Göçleri elle uygulamak için: `node --env-file=.env infra/gelistirme/goc.ts`.

Değerler yalnız yereldir; gerçek anahtar ve parola `.env.ornek` dosyasına ya da depoya yazılmaz (`.env` git dışındadır).

## Komutlar

```bash
pnpm verify                          # birleştirmeden önce (bütün depo)
pnpm verify:canli                    # yalnız yayındaki ürün: web, açık MCP ve gömdükleri paketler
pnpm check | pnpm format             # Biome denetimi | düzeltme
pnpm typecheck
pnpm test
pnpm --filter <paket> test           # tek paket
pnpm --filter @akredit/baglayicilar test:tarayici   # Chromium isteyen uçtan uca test (varsayılan testin dışında; CI'da koşar)
pnpm --filter @akredit/web dev       # web paneli, http://localhost:3000
pnpm --filter @akredit/web e2e       # Playwright (önce: pnpm --filter @akredit/web exec playwright install chromium)
node --env-file=.env infra/gelistirme/vt-sinama.ts   # gerçek PostgreSQL'de eşzamanlı göç ve günlük sınaması
```

## İmajlar

```bash
docker build -f infra/gelistirme/web.Dockerfile -t akredit-web .
docker build -f infra/gelistirme/isci.Dockerfile -t akredit-isci .
```

İkisi de çok aşamalıdır, son aşama `node` (kök olmayan) kullanıcıyla çalışır ve sağlık denetimi içerir. Yapı bağlamından `.env`, anahtar dosyaları ve `node_modules` çıkarılır (`*.Dockerfile.dockerignore`). Yayındaki Coolify dağıtımı (`infra/coolify/docker-compose.yml`) web için bu `web.Dockerfile`'ı, işçi ve göç için `infra/uretim/isci.Dockerfile`'ı kullanır; kendi sunucumuzdaki üretim düzeni İP-26'nındır (askıda).

## Sürekli entegrasyon

`.github/workflows/ci.yml`:

- **Doğrula**: Node 22 ve 24 ile `pnpm check`, `pnpm typecheck`, `pnpm test` (bütün depo; `verify:canli` CI'da kullanılmaz), Bologna yazma bağlayıcısının tarayıcılı testi (`test:tarayici`) ve web yolları değiştiyse web derlemesi.
- **Uçtan uca**: Playwright (`apps/web/e2e`). Yalnız web yolları (`apps/web`, `apps/acik-mcp`, `packages`, kök yapılandırma) değişince çalışır.
- **Gerçek PostgreSQL** (yalnız `apps/isci`, `packages`, `infra` ya da kök yapılandırma değişince): pgvector'lü PostgreSQL 17 hizmetiyle göçler ve `vt-sinama.ts` (PGlite tek bağlantılı olduğu için birim testlerinde sınanamayan eşzamanlı günlük yazımı ve eşzamanlı göç).
- **Docker imajları**: yolu değişen imaj (`infra/gelistirme/web.Dockerfile`, `infra/gelistirme/isci.Dockerfile`) derlenir, dosya sistemi gitleaks ile taranır, kullanıcının `node` olduğu denetlenir.
- **Gizli bilgi taraması**: bütün git geçmişi gitleaks ile.
- **Bağımlılık incelemesi**: çekme isteklerinde yüksek önemli açık ya da uyumsuz lisans (GPL/AGPL) varsa kalır.

`codeql.yml` haftalık ve her değişiklikte CodeQL çalıştırır. `dependabot.yml` npm bağımlılıklarını, GitHub Actions'ı ve `infra/gelistirme` altındaki Docker imajlarını haftalık, gruplanmış günceller.

Öteki iş akışları:

- `yayin.yml`: main'e her push'ta web imajını (işçiyi yalnız ilgili yollar değişince) GHCR'ye yollar; hazırlık ve üretim sunucusu değişkenleri tanımlıysa dağıtır (İP-26, askıda). Yayındaki site bu imajları kullanmaz, Coolify kaynaktan derler.
- `npm-yayin.yml`: `apps/acik-mcp/package.json` sürümü npm'dekinden farklıysa main'e gelen push'ta açık MCP'yi test eder, paketler, temiz klasörde dener ve anahtarsız (npm trusted publishing) yayınlar. Sürüm yükseltmek yayın demektir.

## Sorun giderme

- **`pnpm` bulunamadı**: `corepack enable`.
- **Node sürümü hatası / `.ts` dosyası çalışmıyor**: `node --version` 22.18 ya da üstü olmalı.
- **5432 portu dolu**: `.env` içinde `POSTGRES_PORT` ve `DATABASE_URL` portunu değiştirin.
- **`goc` hizmeti `Cannot find package` ile kalıyor**: depo kökünde `pnpm install` çalıştırın, sonra `docker compose ... up goc`.
- **"Uygulanmış göç değiştirilmiş"**: uygulanmış bir göç dosyası değiştirilmiştir. Göçler yalnız eklenir; yeni bir göç yazın. Yerel veriyi sıfırlamak için: `docker compose -f infra/gelistirme/docker-compose.yml down -v`.
- **Playwright tarayıcısı yok**: `pnpm --filter @akredit/web exec playwright install --with-deps chromium`.
