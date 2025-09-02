#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."

if [ ! -f .env ]; then
  cp .env.example .env
  echo "Created .env from .env.example"
fi

# Generate a random 32-byte key in base64 if missing
if ! grep -q "^ENCRYPTION_MASTER_KEY_BASE64=" .env || [ -z "$(grep "^ENCRYPTION_MASTER_KEY_BASE64=" .env | cut -d'=' -f2-)" ]; then
  KEY=$(openssl rand -base64 32)
  # macOS sed vs GNU sed compatibility
  if sed --version >/dev/null 2>&1; then
    # GNU sed
    sed -i -e "s#^ENCRYPTION_MASTER_KEY_BASE64=.*#ENCRYPTION_MASTER_KEY_BASE64=${KEY}#" .env || echo "ENCRYPTION_MASTER_KEY_BASE64=${KEY}" >> .env
  else
    # BSD sed (macOS)
    sed -i '' -e "s#^ENCRYPTION_MASTER_KEY_BASE64=.*#ENCRYPTION_MASTER_KEY_BASE64=${KEY}#" .env || echo "ENCRYPTION_MASTER_KEY_BASE64=${KEY}" >> .env
  fi
  echo "Generated ENCRYPTION_MASTER_KEY_BASE64"
fi

docker compose up -d --build
echo "\nStack is starting. Visit: http://localhost"
echo "Traefik dashboard: http://localhost:8080"

