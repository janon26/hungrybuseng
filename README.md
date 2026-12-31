# HungryBuseng

Being based in the Philippines for the past few years, I've learnt that **food** is always the answer.

So I built something that gets you there quicker.

**HungryBuseng** helps a group on one phone decide where to eat. It picks ten random places nearby, everyone privately ticks the ones they'd eat at, and the most ticks wins.

## Features

- Free restaurant discovery with no API key
- Location search that forgives most typos, plus optional device location
- Search within 1, 2 or 3 km
- Our own lists for 13 popular areas, showing which places are open now
- No fast food and cuisine filters
- Ten random places, one branch per chain. Keep the good ones and swap the rest
- Pass-the-phone voting with a tie-breaker
- Shareable final receipt and Google Maps links
- Names, location and the current round are remembered on the phone
- Search results are saved for a week, so repeat searches are instant

## Getting started

```bash
npm install
npm run dev
```

Location search uses [Photon](https://photon.komoot.io) and restaurant data comes from the Overpass API, both built on OpenStreetMap. These public services have usage limits and no uptime guarantee, so respect their usage policies and attribution requirements.

Multiplayer rooms across several phones are switched off for now. `MultiplayerModal.tsx` and `services/firebase.ts` are still in the repository but not connected to the app, and need rework for voting before they are. The variables in `.env.example` are only used by it.

## Area lists

A popular area can have its own list of places, used instead of the map search. Each list is a file in `src/data/`, registered in `areaLists.ts` under the area's label. Hours are read in Manila time and written like `Mon–Sat 11AM–10PM, Sun Closed` or `Mon-Thu 10:00-22:00; Fri-Sun 18:00-02:00`. They don't account for holidays, so update the file when a place changes.

## Deploying to GitHub Pages

1. In the repository, open **Settings > Pages** and set **Source** to **GitHub Actions**.
2. Open **Actions > Deploy to GitHub Pages > Run workflow**, or push to `main`.

The site is published at `https://janon26.github.io/hungrybuseng/`, and every later push to `main` updates it. If you use a custom domain or rename the repository, update `base` in `vite.config.ts` and the link preview addresses in `index.html`.

## Tech stack

- React + TypeScript + Vite
- Tailwind CSS
- OpenStreetMap data via Photon and Overpass
- Firebase Realtime Database (multiplayer, currently off)
- Lucide React, Canvas Confetti, and qrcode.react
