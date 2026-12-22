# VortexPlan

**Spatial 2D & 3D Time Management with Interactive Voice AI** — built by [Eng. Mohamed Alzarzour](https://www.moha5o.me).

## Highlights
- **Living 2D Cyclone & 3D Volumetric Helix Vortex:** Outer edge = `NOW`, upcoming days spiral inward toward the future (`1`–`30` day horizon).
- **Continuous Blocks Program:** Excalidraw-inspired AM/PM 30-minute block ribbons with cross-midnight drag selection and half-day checkboxes.
- **Interactive Voice AI (BYOK):** Speak naturally in English, Arabic, or Turkish using your own Google Gemini API key (encrypted with AES-256-GCM). Asks smart clarification questions, creates point reminders or time blocks, controls app settings/links/notes, and learns your habits.
- **Smart Conflict Detection & Parallel Lanes:** Automatically detects overlapping plans and splits multitasking sessions side-by-side.
- **First-Class Timeline Reminders:** Crisp point markers across 2D, 3D, Blocks, Calendar, and Timeline without blocking schedule slots.
- **Accounts, Email Verification, Profile & Privacy-First Admin Console:** Built-in `scrypt` auth + HTTP-only session cookies, Resend email verification, Profile page (avatar, birthdate life pulse, password), Guest mode, and `/admin` account management.
- **3 Curated Themes × Dark/Light & 3 Languages:** Noir Horology, Nordic Abyss, and Swiss Kinetic in English, Arabic (RTL), and Turkish.

## Tech Stack
- **Framework:** Next.js 16 (App Router, Turbopack), React 19, TypeScript, Tailwind CSS v4
- **3D & Shaders:** Three.js, `@react-three/fiber`, `@react-three/drei`, custom GLSL shaders
- **Database:** Neon Serverless PostgreSQL + Drizzle ORM
- **Email Delivery:** Resend API

## Quick Start (Local Development)
```bash
npm install
cp .env.example .env.local
# Fill in your values in .env.local
npm run dev
```

## Deploying on Vercel + Neon PostgreSQL
1. Create a free project in [Neon Console](https://console.neon.tech) and copy the `DATABASE_URL` connection string.
2. Push the Drizzle schema once:
   ```bash
   npm run db:push
   ```
3. Import your GitHub repository into [Vercel](https://vercel.com) and configure these Environment Variables:
   - `DATABASE_URL` — Neon PostgreSQL connection string
   - `AUTH_SECRET` — strong random 32+ char secret (used for encrypting user Gemini API keys)
   - `ADMIN_EMAIL` & `ADMIN_PASSWORD` — initial admin credentials
   - `RESEND_API_KEY` & `EMAIL_FROM` — e.g. `VortexPlan <noreply@vortexplan.moha5o.me>`
   - `NEXT_PUBLIC_APP_URL` — `https://vortexplan.moha5o.me`
   - `GEMINI_MODEL` — `gemini-3-flash-preview`
4. Attach your custom domain (`vortexplan.moha5o.me`) in Vercel + Cloudflare DNS.

## License & Usage

All Rights Reserved. This repository is published for portfolio and showcase purposes only. Copying, modifying, redistributing, or using the source code, project photos, logos, or brand assets—in whole or in part, commercially or non-commercially—is not permitted without prior written permission.
