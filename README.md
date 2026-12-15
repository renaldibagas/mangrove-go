# Mangrove Go

**[Open the live guide](https://mangrove-go.pages.dev/)** · [Try station MG04](https://mangrove-go.pages.dev/?station=MG04)

<img src="public/icon192.png" alt="Biji, the seed guardian with a red scarf" width="118" align="right">

Mangrove Go is a bilingual field guide for children and families exploring the mangroves of Wonorejo, Surabaya. Biji, a small seed guardian, leads visitors through plant identification, audio stories and quizzes in Indonesian and English. The guide fits on a phone and keeps working along the trail when the signal drops.

## Try a station

1. Open the guide while connected. Wait for **Siap offline** or **Ready offline** before going offline. The first download is about 7 MB.
2. Choose **Pindai QR** or **Scan QR** and type `MG04`. You can also scan a station sign or choose a QR image.
3. Listen to the story of Tanjang Wedok (*Rhizophora apiculata*). Open its anatomy diagram and tap the roots to see how they support the tree in soft mud.
4. Scan `MG04` again. You can replay the story, but the badge counts only once per visit. Start a **New visit** from **My badges** for a fresh collection.

## What visitors can explore

| Activity | What it includes |
| --- | --- |
| Encyclopedia | 24 plant profiles, 30 credited photographs, local and scientific names, habitats, ecological roles and interactive anatomy diagrams |
| Audio stories | 48 recordings with transcripts, one per plant in each language |
| Challenges | Four topics with 31 bilingual questions each. Each round draws 10 questions and explains the answers |
| Badge collection | 24 plant badges and four challenge badges per visit |

The collection is a pilot. The diagrams illustrate identifying features. Park staff should confirm the plant names and station locations before signs are installed. Photo credits and licenses appear in each profile and in [credits.json](credits.json) and [field.json](field.json).

## Run locally

Install [Node.js 24 LTS](https://nodejs.org/) and Git, then run these commands in a terminal.

```sh
git clone https://github.com/renaldibagas/mangrove-go.git
cd mangrove-go
npm ci
npm run build
npm start
```

Open [the local guide](http://localhost:4173/) or jump to [station MG04](http://localhost:4173/?station=MG04). The server serves the production build from `dist/`. Run `npm run build` again after editing the visitor app. Camera access and offline installation require HTTPS or localhost.

The local server creates `visits.sqlite` and generates a password in `.admin-password` unless `MGO_ADMIN_PASSWORD` is set. Staff can sign in at [the local dashboard](http://localhost:4173/admin) to print station codes, publish bilingual notes and view synchronized badge counts.

## How offline visits work

React and Vite build the guide. A service worker saves the interface, photos, scanner, quizzes and audio in the browser's Cache API. An interrupted download resumes when the connection returns.

Each visit has a random ID. IndexedDB holds earned badges and pending uploads, with local storage as a fallback. Starting another visit offline keeps the earlier uploads queued. When the guide reconnects, the Hono API merges claims by visit and badge. Repeated uploads count once. Use the same browser and site address to keep your collection.

## Test and deploy

Run `npm test` for the quiz, station code and badge sync tests. After building, run `node offline.test.js` with Google Chrome installed to exercise offline scanning, quiz completion, storage upgrades and reconnects in Playwright.

The local server uses SQLite. The hosted version uses Cloudflare Pages, Pages Functions and D1. See [PUBLISHING.md](PUBLISHING.md) for local Cloudflare testing, database migrations and deployment.
