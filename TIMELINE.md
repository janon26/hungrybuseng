# HungryBuseng Roadmap

**January 2027.** One small improvement a day, so the app gets steadily better without any big rewrites.

```mermaid
gantt
    dateFormat YYYY-MM-DD
    axisFormat %d %b
    tickInterval 1week
    weekday friday
    section Phase 1
    Testing and data        :2027-01-01, 7d
    Listings checked        :milestone, 2027-01-08, 0d
    section Phase 2
    Choosing a place        :2027-01-08, 7d
    Better picks            :milestone, 2027-01-15, 0d
    section Phase 3
    Voting and sharing      :2027-01-15, 7d
    Easy to share           :milestone, 2027-01-22, 0d
    section Phase 4
    Speed and reliability   :2027-01-22, 7d
    Works offline           :milestone, 2027-01-29, 0d
    section Phase 5
    Wrap-up                 :2027-01-29, 3d
    February plan ready     :milestone, 2027-02-01, 0d
```

| Phase | Dates | Goal | Status |
| --- | --- | --- | --- |
| 1. Testing and data | 1–7 Jan | The app works on real phones and the listings are right | Planned |
| 2. Choosing a place | 8–14 Jan | Fewer bad suggestions | Planned |
| 3. Voting and sharing | 15–21 Jan | Smoother rounds, easy to share | Planned |
| 4. Speed and reliability | 22–28 Jan | Faster, safer to change, works offline | Planned |
| 5. Wrap-up | 29–31 Jan | Clean project and a plan for February | Planned |

Change ☐ to ☑ when a task is finished. Task sizes: **S** is quick, **M** takes a sitting, **L** may run into the next day.

---

## Phase 1: Testing and data

| | Date | Task | Details | Done when |
| :-: | --- | --- | --- | --- |
| ☐ | Fri 1 Jan | **Phone test** (S) | Play a full round on Android and iPhone. Try Near Me, a Google Maps link and Copy for Group Chat. Holiday hours may throw off Open now today. | Problems are written down |
| ☐ | Sat 2 Jan | **Local setup** (S) | `git pull`, `npm install`, `npm run dev`. | The app runs locally and Sampaloc shows its own list |
| ☐ | Sun 3 Jan | **Watch friends use it** (S) | Hand over the phone without explaining. Note where people hesitate or tap the wrong thing. | Top three annoyances noted |
| ☐ | Mon 4 Jan | **Fix outdated wording** (S) | Popular areas now use their own lists. Update the cuisine hint and map credit in `Step1Setup.tsx` and the footer in `App.tsx`. Keep the OpenStreetMap credit. | Wording is right for popular and typed areas |
| ☐ | Tue 5 Jan | **Missing opening hours** (M) | 18 places, listed [below](#places-missing-hours). Check each restaurant's own page. Format: `Mon–Sat 11AM–10PM, Sun Closed`. | They show an Open now label |
| ☐ | Wed 6 Jan | **Recheck Kapitolyo** (M) | Confirm the [17 places left out](#places-to-recheck). Add open ones to `kapitolyo.ts`. | Each is added or confirmed closed |
| ☐ | Thu 7 Jan | **Recheck Alabang** (M) | Confirm the [13 places left out](#places-to-recheck). Add open ones to `alabang.ts`. | Each is added or confirmed closed |

## Phase 2: Choosing a place

| | Date | Task | Details | Done when |
| :-: | --- | --- | --- | --- |
| ☐ | Fri 8 Jan | **"Open now only" option** (M) | Checkbox beside No fast food. Add the setting in `types.ts` and `App.tsx`, and filter in `restaurants.ts`. Keep places with unknown hours. | No card says Closed when ticked |
| ☐ | Sat 9 Jan | **Get directions button** (S) | On the winner screen, link to `https://www.google.com/maps/dir/?api=1&destination=` plus name and address. | Directions open on a phone |
| ☐ | Sun 10 Jan | **Spot-check listings** (S) | Check hours, address and map link for 10 places in the most-used area. | All 10 are correct |
| ☐ | Mon 11 Jan | **More cuisine filters** (S) | Add Thai & Vietnamese and Buffet to `CUISINE_CHOICES`. | Each returns matching places in BGC |
| ☐ | Tue 12 Jan | **Never suggest this** (M) | Button on each card. Save hidden names with `writeJson` and skip them in `restaurants.ts`. | A hidden place stays hidden after a reload |
| ☐ | Wed 13 Jan | **Undo hidden places** (S) | On the setup screen: "3 places hidden. Show them again." | Hidden places can return |
| ☐ | Thu 14 Jan | **Missing distances** (M) | 54 places have no position. Start with the usual areas. Right-click in Google Maps to copy coordinates into `lat` and `lon`. | The two main areas show all distances |

## Phase 3: Voting and sharing

| | Date | Task | Details | Done when |
| :-: | --- | --- | --- | --- |
| ☐ | Fri 15 Jan | **Share button** (M) | Use `navigator.share` in `Step3Receipt.tsx`, with copy as the fallback. | Results send straight to Messenger or Viber |
| ☐ | Sat 16 Jan | **Copy error message** (S) | Add a `.catch`: "Couldn't copy. Take a screenshot instead." | Shows when clipboard access is blocked |
| ☐ | Sun 17 Jan | **Remember kept places** (S) | Save Keep marks with the current round. | They survive a reload |
| ☐ | Mon 18 Jan | **Area name while voting** (S) | Add "Places in Sampaloc" to the pass screen. | Visible before the first vote |
| ☐ | Tue 19 Jan | **Price levels** (L) | Add a `price` field (₱ to ₱₱₱) to the lists. Convert the spreadsheet with a script rather than typing 685 entries. | Cards show the price level |
| ☐ | Wed 20 Jan | **Save past winners** (M) | Store name and date in `finishRound`. Keep the last 20. | Still there after closing the app |
| ☐ | Thu 21 Jan | **Recently picked label** (S) | Mark places that won in the last 14 days. | Yesterday's winner is labelled |

## Phase 4: Speed and reliability

| | Date | Task | Details | Done when |
| :-: | --- | --- | --- | --- |
| ☐ | Fri 22 Jan | **Loading screen** (S) | It shows 5 placeholders for 10 places and mentions distance. Fix both. | Fits both kinds of search |
| ☐ | Sat 23 Jan | **Screen reader labels** (S) | Label the notice close button, the location box and the name box. | Each is announced properly |
| ☐ | Sun 24 Jan | **Text and tap sizes** (S) | Smallest text to 11px or more. More padding on area buttons. | No mis-taps on a phone |
| ☐ | Mon 25 Jan | **Opening hours tests** (M) | Add `tests/hours.test.ts` and `npm test` using `node --test`. Cover past-midnight, closed days and 24 hours. | Tests pass |
| ☐ | Tue 26 Jan | **Checks before publishing** (S) | Run lint and tests in `deploy.yml` before the build. | Both pass in GitHub Actions |
| ☐ | Wed 27 Jan | **Offline support** (L) | Add a service worker, for example with `vite-plugin-pwa`. Check it supports this Vite version. | Opens in airplane mode and still updates |
| ☐ | Thu 28 Jan | **Load lists on demand** (L) | Use `import()` in `areaLists.ts` so only the chosen area downloads. Keep the counts separate. | Smaller main file, all areas work |

## Phase 5: Wrap-up

| | Date | Task | Details | Done when |
| :-: | --- | --- | --- | --- |
| ☐ | Fri 29 Jan | **Multiplayer decision** (S) | Keep it for later, or remove `MultiplayerModal.tsx`, `firebase.ts`, `.env.example` and the `firebase` and `qrcode.react` packages. | Decided, and the README matches |
| ☐ | Sat 30 Jan | **README update** (S) | Add a screenshot, new features and how to update a list. | Someone new can follow it |
| ☐ | Sun 31 Jan | **Review and plan** (S) | Repeat the 1 January test. Ideas for February: budget filter, adding a place to a round, undoing a swap. | Five tasks picked |

---

## Reference

### Places missing hours

| Area | Places |
| --- | --- |
| Ortigas Center | Izakaya Mori, Hiyori, Paris Baguette, The Manila Baker, Texas Roadhouse |
| Greenhills | Sumo Niku, Vikings, Pizzulu |
| Cubao | Ramen Nagi, Hokkaido Ramen Santouka |
| Taft Avenue | Coffee Project Co-Lab, Hayashi |
| Kapitolyo | Locavore, Wabi Cafe |
| Alabang | Single Origin |
| Binondo | Manam |
| Katipunan | Fei Fei |
| Maginhawa | Big Daddy's |

### Places to recheck

| Area | Places |
| --- | --- |
| Kapitolyo | Ramen Cool, Open Kitchen, Gostoso, Nav, Bà Nôi's, Milky & Sunny, Cab Café, Red Panda Bistro, Calderon, Tomahawk Chops & Grill, Kool Kids, Greeka Kouzina, Avi, Longganisa Sorpresa, Grande Torino, Cha Dao, Edgy Veggy |
| Alabang | Fireside, Sanmaru, Nonie's, Chairman Wang's, Kessaku, Chili's, The Singing Cooks & Waiters, Yabu, 8Cuts Burgers, Mama Lou's, Toby's Estate, Yardstick Coffee, Wolfgang's Steakhouse |

### Making a change

`git pull`, edit, check it in `npm run dev`, then `npm run build` and `npm run lint` before committing. Pushing to `main` publishes the live site.
