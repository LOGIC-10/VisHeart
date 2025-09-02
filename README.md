# Heart Community - Polyglot Microservices MVP

This repository contains a Docker-based microservices MVP for a global community where users can upload heart sound recordings and visualize/analyze them (waveform, spectrum, mel), and post to a community feed.

Stack highlights:
- Frontend: Next.js 14 (app router)
- APIs: Node.js (Auth, Users, Media, Community)
- Analysis: Python FastAPI + librosa
- Event bus: NATS (reserved for future use)
- Reverse proxy: Traefik (routing, CORS)
- Datastores: Postgres per service (isolation)
- Encrypted media-at-rest using NaCl secretbox with per-record nonce

## Quick start

1) Prereqs: Docker Desktop (on macOS), enable Apple Silicon emulation.
2) Start:
```bash
./scripts/dev-up.sh
```
Visit `http://localhost` (Traefik dashboard at `http://localhost:8080`).

3) Stop:
```bash
./scripts/dev-down.sh
```

The first run creates `.env` from `.env.example` and generates `ENCRYPTION_MASTER_KEY_BASE64`.

## Services and routes
- Frontend: `/`
- Auth API: `/api/auth/*` (register, login)
- Users API: `/api/users/*` (profiles)
- Media API: `/api/media/*` (upload, stream)
- Analysis API: `/api/analysis/*` (analyze)
- Community API: `/api/community/*` (posts, likes, comments)

## Dev notes
- Each service owns its Postgres DB and schema.
- JWT secret shared across services via `.env`.
- Media is encrypted before persisting in Postgres (`BYTEA`), decrypted on read.
- Analysis endpoint returns downsampled waveform and mel for lightweight transport.

## Roadmap
- Replace placeholder HR/SNR calculations with vetted cardiophonetics algorithms.
- Add spectrogram endpoints and server-side pre-computation.
- Add internationalization and GDPR/CCPA controls in UI.
- Add background jobs via NATS JetStream.

# VisHeart
