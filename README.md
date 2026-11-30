# HungryBuseng

Being based in the Philippines for the past few years, I've learnt that **food** is always the answer.

So I built something that gets you there quicker.

**HungryBuseng** helps groups find real nearby dining spots tailored to their location, budget, vibe, and cravings, then puts them into a high-stakes, turn-based **Veto Arena** until only 1 consensus winner remains.

## Features

- Free restaurant discovery with no API key
- Location search and optional device location
- Budget, filter, and craving preferences
- Solo pass-the-phone mode
- Optional Firebase multiplayer rooms
- Five restaurant candidates with Google Maps search links
- Turn-based veto arena and shareable final receipt

## Getting started

```bash
npm install
npm run dev
```

Restaurant discovery uses OpenStreetMap Nominatim for geocoding and Overpass for nearby restaurant data. These public services have usage limits, so production deployments should respect their usage policies and attribution requirements.

Firebase environment variables in `.env.example` are optional and only needed for cross-device multiplayer sync.

## Tech stack

- React + TypeScript + Vite
- Tailwind CSS
- OpenStreetMap Nominatim + Overpass
- Firebase Realtime Database (optional)
- Web BroadcastChannel API
- Lucide React, Canvas Confetti, and qrcode.react
