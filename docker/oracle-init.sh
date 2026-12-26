#!/bin/sh
# Autor Sergio Vargas
# Prepara una VM nueva de Ubuntu 24.04 ARM64 en OCI desde cloud-init o con sudo.
# Docker publica los puertos al arrancar Compose. Se preservan las reglas de OCI.
set -eu

. /etc/os-release
if [ "$(id -u)" != 0 ] || [ "$ID" != ubuntu ] || [ "$VERSION_ID" != 24.04 ] || [ "$(dpkg --print-architecture)" != arm64 ]; then
    echo 'Se requiere root en Ubuntu 24.04 ARM64.' >&2
    exit 1
fi

export DEBIAN_FRONTEND=noninteractive
apt-get -o Acquire::Retries=3 -o APT::Update::Error-Mode=any update
apt-get -o Acquire::Retries=3 -o DPkg::Lock::Timeout=300 install -y --no-install-recommends \
    ca-certificates curl docker.io docker-buildx docker-compose-v2 openssl rsync sqlite3

systemctl enable --now docker
systemctl is-active --quiet docker
docker version --format '{{.Server.Version}} {{.Server.Arch}}'
docker compose version
docker buildx version
openssl version
sqlite3 :memory: 'PRAGMA integrity_check;'
