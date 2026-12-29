# Durum denetimi (konsey3 madde 9): ortak yapılandırma infra/gozlem/gatus.yml imaja kopyalanır.
# Sürüm infra/uretim/surumler.env'deki GATUS_IMAJI ile aynı tutulur.
FROM twinproduction/gatus:v5.13.1
COPY infra/gozlem/gatus.yml /config/gatus.yml
ENV GATUS_CONFIG_PATH=/config/gatus.yml
