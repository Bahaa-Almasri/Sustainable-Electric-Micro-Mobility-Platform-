# EcoMobility: Final App Design

This is the design spec for the EcoMobility mobile app (iOS and Android, Expo / React Native). It covers all 9 main screens in light and dark mode.

**Implementation refresh, November 29, 2026:** the app retains Wayfinder’s palette, fonts, transit motifs, Expo Router, and API architecture. Navigation now always shows labels; stations use bike-dock icons and availability badges, with searchable station cards. Shared controls, reservations, wallet, support, and account have been refreshed for simpler interactions and more comfortable spacing. The pictures below are the original visual references; the component descriptions reflect the updated implementation.

The final design is **Wayfinder** (Design D). Wallet, Support and Account use the layouts from **Coral Clarity** (Design A), drawn in Wayfinder's type, colours and components.

> **Status:** implemented in the Expo app on `main`. All names, prices, stations and numbers in the pictures are sample data.
>
> Some functions shown here don't work yet. Their designs stay, and they're tracked in the [Feature Agenda](FEATURE_AGENDA.md).

![All 9 screens in light and dark](screens/overview.png)

## Contents

1. [The idea](#1-the-idea)
2. [Design system](#2-design-system)
3. [Components](#3-components)
4. [Screens](#4-screens)
5. [What developers need to know](#5-what-developers-need-to-know)
6. [Not designed yet](#6-not-designed-yet)
7. [Open decisions](#7-open-decisions)
8. [Ticket to add: Support categories](#8-ticket-to-add-support-categories)

---

## 1. The idea

EcoMobility helps people move around a city, so the design borrows from transit signage: maps, route lines, stops, tickets and passes.

| Principle | What it means in practice |
|---|---|
| **Route line** | A line with stops is the recurring motif. Sign-in fields are stops on a coral line, with Login as the last stop. The active ride is shown as start, current position and end. |
| **Tickets** | Things you hold or buy look like tickets, with a dashed tear line and notches: reservations, the ride balance and packages. |
| **One signal colour** | Coral marks the one thing to act on next. It isn't used as decoration. |
| **Numbers first** | The number you care about is the largest thing on the screen: battery, ride timer, hold countdown, rides left. |
| **Lines over boxes** | Thin dividers organise information, so cards aren't stacked inside cards. |
| **Same layout in both themes** | Dark mode changes colour values only. No screen is laid out differently. |

---

## 2. Design system

### 2.1 Colour

Roughly 60% neutral background, 30% ink and 10% coral.

| Token | Use | Light | Dark |
|---|---|---|---|
| `bg` | Screen background | `#F1EFEA` | `#121211` |
| `surface` | Cards, sheets | `#FAF9F6` | `#1C1B19` |
| `text` | Main text, outlined button borders | `#121212` | `#F1EFEA` |
| `muted` | Labels, secondary text | `#5E5B55` | `#A39F97` |
| `line` | Dividers, card borders | `#D9D5CC` | `#2E2C29` |
| `accent` | Main button, active tab, selected marker | `#FF4B41` | `#FF5A4F` |
| `accentText` | Coral text on background (links, Log out) | `#B8291F` | `#FF7A70` |
| `onAccent` | Text on coral | `#121212` | `#121212` |
| `inverse` | Tab bar, Stop ride, highlighted cards | `#121212` | `#F1EFEA` |
| `inverseText` | Text on `inverse` | `#F1EFEA` | `#121211` |
| `inverseMuted` | Inactive icons on `inverse` | `#A39F97` | `#5E5B55` |
| `success` | Battery, Available, Resolved | `#2F6B3A` | `#7FD6A0` |
| `warning` | Open ticket | `#8A5A00` | `#F2C26B` |
| `accentSoft` | Avatar, payment icon tile | `#FFE1DC` | `#3A1C19` |
| `photoTile` | Light surface behind vehicle photos | `#FFE1DC` | `#E9E5DC` |
| `location` | Your location on the map | `#2F6BFF` | `#6E97FF` |

**Map colours**

| Token | Light | Dark |
|---|---|---|
| `mapLand` | `#E7E4DD` | `#181816` |
| `mapRoad` | `#FAF9F6` | `#28261F` |
| `mapPark` | `#D8E2CE` | `#1B241C` |
| `mapWater` | `#CFDCE1` | `#15202A` |

The dark Active ride map card is slightly lighter: land `#1C1B19`, road `#2A2823`.

**Coral rule:** text on coral is always near-black, never white. White on `#FF4B41` is only about 3:1, which is too low. Near-black passes at 5.7:1.

**Measured contrast**

| Pair | Light | Dark | Minimum |
|---|---|---|---|
| `text` on `bg` | 16.3:1 | 16.3:1 | 4.5:1 |
| `muted` on `bg` | 5.9:1 | 7.1:1 | 4.5:1 |
| `muted` on `surface` | 6.4:1 | 6.5:1 | 4.5:1 |
| `onAccent` on `accent` | 5.7:1 | 6.1:1 | 4.5:1 |
| `accentText` on `bg` | 5.4:1 | 7.4:1 | 4.5:1 |
| `success` on `surface` | 6.1:1 | 9.9:1 | 4.5:1 |
| `warning` on `surface` | 5.6:1 | 10.4:1 | 4.5:1 |
| `inverseMuted` on `inverse` | 7.1:1 | 5.9:1 | 3:1 (icons) |

### 2.2 Typography

Two typefaces, both free on Google Fonts:

- **Bricolage Grotesque** for headlines and large numbers.
- **Instrument Sans** for everything else.

| Style | Font | Size | Weight | Letter spacing | Used for |
|---|---|---|---|---|---|
| Hero number | Bricolage | 112 | 800 | −5 | Battery |
| Ride timer | Bricolage | 84 | 800 | 0 | Active ride, centred |
| Page hero | Bricolage | 58 | 800 | −2.5 | "Join the network." |
| Countdown | Bricolage | 52–64 | 800 | −2 | Hold timer, Wallet balance |
| Page title | Bricolage | 36–44 | 800 | −1.2 to −1.8 | Reservations, Wallet, Support, Welcome back |
| Detail title | Bricolage | 30–40 | 800 | −1 to −1.6 | Central Station, Scooter Elite |
| Section title | Bricolage | 21 | 800 | −0.5 | Ride packages, Your tickets |
| Stat value | Bricolage | 22–32 | 800 | −1 | Stats, prices |
| Input | Instrument | 17–18 | 500 | 0 | Field text |
| Button | Instrument | 15–18 | 700 | 0 | All buttons |
| Body | Instrument | 15–16 | 500–700 | 0 | List titles |
| Secondary | Instrument | 13–14 | 400–500 | 0 | Sub-lines |
| Label | Instrument | 12 | 600 | 1.2–1.4 | Uppercase labels |

Timers use tabular numbers so the digits don't jump as they count.

### 2.3 Layout

- **Base screen:** 390 × 844. All values here are in dp.
- **Spacing:** multiples of 4 (mostly 8, 12, 16, 24).
- **Screen margins:** 24 for text, 16 for cards, so cards sit slightly wider than the text.
- **Touch targets:** at least 44 × 44.
- **Tab bar clearance:** scrolling content uses `useTabBarSpace()` to clear the 64-high bar and the device’s bottom safe area.

| Radius | Used for |
|---|---|
| 13–16 | Status pills, small buttons |
| 18–20 | Main buttons, list cards |
| 22–28 | Vehicle, ticket and balance cards |
| 32 | Bottom sheet, tab bar |
| Full | Icon buttons, markers, avatar |

### 2.4 Texture and icons

- **Paper grain:** optional and not built yet. It's in the pictures as a very faint noise layer, at 7% opacity in light and 10% in dark.
- **Icons:** 2–2.2 stroke, rounded ends. Tab icons are custom: route (Map), stopwatch (Reservations), ticket (Wallet), speech bubble (Support), person (Account).

---

## 3. Components

### Tab bar

Floating navigation, 64 high with radius 24 and equal-width tabs, using the `inverse` colour. Every tab always shows an icon and label. The selected tab places both its icon and label inside a coral highlight, with a 52-high touch target. The Reservations tab uses the compact label “Reserve” with the full accessible name “Reservations”. The bar is capped at 580 wide on larger screens. In dark mode the bar is cream. Signed-in users arrive on Map.

The highlight glides between tabs in 220 ms, and screens use a subtle cross-fade. Transitions can be interrupted by another tap. Both animations are disabled when reduced motion is enabled.

### Buttons

| Type | Style | Example |
|---|---|---|
| Primary | Coral fill, near-black text | Login, Scan to Ride, Submit |
| Secondary | `surface` fill, 1 `line` border | Reserve, Cancel |
| Inverse | `inverse` fill | Stop ride |
| Text | No background, `accentText` colour | Cancel reservation |
| Icon | Circle, 44–48 | Back, close, refresh |

Only one primary button appears per area.

### Map controls

A compact surface header contains the map title, station-name search, labeled Filters control, and Refresh. A bottom rail lists matching stations, availability, and distance with estimated walking time when location is available. Stations are sorted by distance, or alphabetically without location. Search filters both the map and rail locally. Empty results have a reset action. The map camera leaves room for the header and rail.

During a ride, the map fills the screen. A compact card above the tab bar shows the live timer, vehicle, battery, estimated range and cost, and Stop ride. Full route details open from Details. Parking markers remain interactive, and camera framing leaves room for the controls. Stop ride retains its confirmation sheet.

### Photo tile

The vehicle photos are dark, so they always sit on `photoTile`, in both themes: a large circle on Sign in and Vehicle details, and a rounded tile on Map, Active ride and Reservations. This keeps them readable in dark mode.

### Inputs

Persistent 14-point labels sit above rounded inputs with at least 54 height. Inputs use `surface` fill and a `line` border that changes to `accentText` on focus. Multiline fields have at least 116 height. Buttons have generous touch targets and subtle spring feedback; new entrance animations and map camera motion respect reduced-motion settings.

### Route line

A 2-wide coral vertical line with 16 stops, 18 from the content. An empty ring is a stop not reached, a filled dot is the current one, and a solid `text` dot is the end. On Active ride the line is solid behind you and dashed ahead.

### Ticket

Card with a dashed tear line, and 24 circular notches in the screen background colour at each end of the line.

### Status pill

26 high, 1.5 border and text in the same status colour: `warning` for Open, `success` for Resolved. Coral-filled for Reserved.

### Map markers

| Marker | Style |
|---|---|
| Selected station | Coral bike-dock pin, availability badge, soft halo |
| Station | 48 rounded bike-dock pin, pointer, coral vehicle-count badge, accessible station name and availability |
| Empty station | Dashed `muted` dock pin with zero badge, shown only if Show Empty Stations is on |
| Parking station | Inverse pin with P and free-space badge during an active ride |
| You | Blue dot with soft ring |

### Step indicator

Coral pill (22 × 6) and grey dot (6 × 6). See [Open decisions](#7-open-decisions).

---

## 4. Screens

### 1. Sign in

| Light | Dark |
|---|---|
| <img src="screens/light/01-sign-in.png" width="300" alt="Sign in, light"> | <img src="screens/dark/01-sign-in.png" width="300" alt="Sign in, dark"> |

**Layout:** wordmark top-left. Scooter top-right on a soft circle with a thin ring. "Welcome back" (44) and "Sign in to your account" below. The form runs down a route line: Email, Password, Login as the end stop. Social buttons are one segmented row, followed by the Sign up link.

**Keeps:** email, password, Login, Google / Facebook / X, Sign up link, error alerts.

**Code:** `app/sign-in.tsx`

### 2. Sign up

| Light | Dark |
|---|---|
| <img src="screens/light/02-sign-up.png" width="300" alt="Sign up, light"> | <img src="screens/dark/02-sign-up.png" width="300" alt="Sign up, dark"> |

**Layout:** back button and step indicator on top. "Join the network." (58) with a coral full stop. Four fields on the route line, then Sign up as the end stop.

**Keeps:** Name, Email, Phone number, Password, Sign up, socials, Sign in link, back.

**Code:** `app/sign-up.tsx`

### 3. Map and station

| Light | Dark |
|---|---|
| <img src="screens/light/03-map.png" width="300" alt="Map, light"> | <img src="screens/dark/03-map.png" width="300" alt="Map, dark"> |

**Layout:** map fills the top. Filters and Refresh float over it, in the same two positions as the app's current controls. The station sheet starts at y = 330 and contains:

1. Distance label and station name.
2. Three stats in one divided row: vehicles, parking, walk time.
3. Filter tabs: All, Scooter, Bike, Battery 50%+.
4. Vehicle card: photo, battery bar, range, rate, Reserve and Scan to Ride.

**Keeps:** markers, station details, vehicle filters, Map Filters, Refresh map, Reserve, Scan to Ride.

**Code:** `app/(tabs)/map.tsx`, `map.web.tsx`, `components/station-details-panel.tsx`, `station-vehicle-card.tsx`, `vehicle-filters-panel.tsx`, `map-stations-filter-sheet.tsx`, `osm-leaflet-html.ts`

**Note:** the map needs dark tiles or a dark style in Leaflet for the dark theme to match.

### 4. Vehicle details

| Light | Dark |
|---|---|
| <img src="screens/light/04-vehicle.png" width="300" alt="Vehicle details, light"> | <img src="screens/dark/04-vehicle.png" width="300" alt="Vehicle details, dark"> |

**Layout:** battery is the hero at 112, with a thin bar beneath it. The vehicle photo overlaps from the right. Below are the type, the name, then a 2 × 2 grid of range, rate, vehicle ID and QR code. Unlock fee and last update sit on one line. Reserve and Scan to Ride are fixed at the bottom.

**Keeps:** status, battery, estimated range, ride rate, vehicle ID, QR code, last update, Reserve, Scan to Ride.

**Must also handle:** Reserved by you, Reserved by another rider, In use, Maintenance, Unavailable, Vehicle not found, and the low battery warning. The status pill changes, and the buttons disable where needed.

**Code:** `app/vehicle/[id].tsx`

### 5. Active ride

| Light | Dark |
|---|---|
| <img src="screens/light/05-active-ride.png" width="300" alt="Active ride, light"> | <img src="screens/dark/05-active-ride.png" width="300" alt="Active ride, dark"> |

**Layout:** small map card with an "Active ride" pill and Refresh. Centred timer at 84. Route line: start station, You are here, any station with free spots. Battery, range and cost in a divided row. Stop ride in `inverse` at the bottom, on purpose: it should be easy to find but not look like a casual action.

**Keeps:** duration, battery, estimated range, Refresh map, Stop ride.

**Adds:** start station and time, distance ridden, cost so far. See [section 5](#5-what-developers-need-to-know).

**Code:** `components/active-ride-bottom-card.tsx`, `app/(tabs)/map.tsx`

**Built differently from the picture:** the tab bar stays visible during a ride, so riders can still reach Support and their other tabs as they can today.

### 6. Reservations

| Light | Dark |
|---|---|
| <img src="screens/light/06-reservations.png" width="300" alt="Reservations, light"> | <img src="screens/dark/06-reservations.png" width="300" alt="Reservations, dark"> |

**Layout:** title and Active / Past tabs. The hold is a ticket: vehicle above the tear line, countdown below it. The 15 segments are one per minute of the default 15-minute hold (`DEFAULT_RESERVATION_TTL_MINUTES`), and used minutes turn grey. Reserve by vehicle ID sits below.

**Keeps:** Find on map, View details, Cancel reservation with confirm, Reserve by vehicle ID.

**Also handles:** the Past tab (view details only, because only active holds can be cancelled) and the empty state. The hold segments scale to the real hold length.

**Code:** `app/(tabs)/reservations.tsx`

### 7. Wallet (A's layout in D's style)

| Light | Dark |
|---|---|
| <img src="screens/light/07-wallet.png" width="300" alt="Wallet, light"> | <img src="screens/dark/07-wallet.png" width="300" alt="Wallet, dark"> |

**Layout:** coral balance card with the rides left at 76, tear line, then current package and card. Three package cards side by side, with the best one in `inverse`. Recent payments is a short list with icon tiles.

**Keeps:** available rides, packages and purchase, default card, payment history, empty states ("No packages available yet.", "No payment history.", "No purchases yet.").

**Must also handle:** the Payment methods action. Make the card name on the balance card tappable.

**Code:** `app/(tabs)/wallet.tsx`

### 8. Support (A's layout in D's style)

| Light | Dark |
|---|---|
| <img src="screens/light/08-support.png" width="300" alt="Support, light"> | <img src="screens/dark/08-support.png" width="300" alt="Support, dark"> |

**This is the design to build now.** The form has only Subject and Description. A later version with categories is in [section 8](#8-ticket-to-add-support-categories).

**Layout:** title and a short line. New ticket card on the screen, with Cancel and Submit. Your tickets list below, with a status dot and pill.

**Keeps:** Subject, Description, Submit, Cancel, ticket list, statuses, "Missing info" and "Could not create ticket" alerts.

**Code:** `app/(tabs)/support.tsx`

**Note:** the form is always shown, replacing the old New ticket button, and Cancel clears it.

### 9. Account (A's layout in D's style)

| Light | Dark |
|---|---|
| <img src="screens/light/09-account.png" width="300" alt="Account, light"> | <img src="screens/dark/09-account.png" width="300" alt="Account, dark"> |

**Layout:** avatar, name, Verified rider and Edit profile. Stats card in `inverse` with a coral stripe. Search settings underneath. Grouped Account and Preferences lists. Log out at the bottom.

**Keeps:** Edit profile, stats, search, Theme, Log out.

**The picture shows only part of the list.** The screen scrolls, and everything else stays in the same grouped-list style: Language, Security, Change password, Identity verification, Emergency contact, Promo codes, Billing history, Safety tips, Help, About, Privacy, Terms, Delete account, Quick Actions and Recent Activity.

The stats card has a second row: Total time, Ride credits and Active holds. Favorite type was removed because it was hardcoded to "E-scooter".

**Code:** `app/(tabs)/account.tsx`, `components/account/*`

---

## 5. What developers need to know

### Fonts

Loaded in `app/_layout.tsx` from `@expo-google-fonts/bricolage-grotesque` and `@expo-google-fonts/instrument-sans`. Use `FontFamily` from `constants/theme.ts`, not `fontWeight`, because custom fonts ignore it on Android.

### Theme

- Tokens live in `constants/theme.ts`. Read them with `useWayfinder()` from `hooks/use-wayfinder.ts`.
- Shared parts are in `components/wayfinder/`.
- The Theme setting in Account switches them.

### Tab bar

`components/pill-tab-bar.tsx` floats over the screens, so scrolling screens pad their content with `useTabBarSpace()`.

### Where the new data comes from

| Item | Screen | Source |
|---|---|---|
| Walk time | Map | Estimated from distance (`lib/geo-distance.ts`) |
| Cost so far | Active ride | `initial_fee + started minutes × price_per_minute`, an estimate. The final cost comes from the backend. |
| Distance ridden | Active ride | Added up on the phone (`hooks/use-ride-distance.ts`). It isn't saved and restarts if the app reloads. See the [Feature Agenda](FEATURE_AGENDA.md#1-money-and-wrong-numbers). |
| Start station name | Active ride | Nearest station to the ride's start point |
| Hold start time | Reservations | The reservation's `created_at` |

### Accessibility

- Add labels to icon-only buttons.
- Status must never rely on colour alone. Pills always include text.
- Respect the system text size. Large numbers can scale less than body text.

---

## 6. Not designed yet

These have no picture yet. They're styled in the app with the same tokens:

- Scan to Ride camera, ride receipt, Map Filters sheet
- Sign out confirmation, Language and Theme picker
- Loading skeletons, offline banner, empty and error states

---

## 7. Open decisions

| # | Decision | Why it matters |
|---|---|---|
| 1 | **Rides or minutes in the Wallet** | Rides are charged by the minute (`backend/app/services/pricing.py`), but packages sell ride credits. Nothing reduces `rides_remaining` when a ride ends, so the two aren't connected. The team needs to choose minute bundles, ride passes or a money balance. The design shows "rides" for now, matching the current code. |
| 2 | **Sign-up step indicator** | The design shows two steps, but sign-up is one form. Remove the indicator, or add a real second step such as phone verification. |

---

## 8. Ticket to add: Support categories

**Not part of the first build.** Copy the text below into a new GitHub issue so this isn't forgotten, and attach the two pictures from `docs/design/screens/future/`.

| Light | Dark |
|---|---|
| <img src="screens/future/support-categories-light.png" width="300" alt="Support with categories, light"> | <img src="screens/future/support-categories-dark.png" width="300" alt="Support with categories, dark"> |

````markdown
# Add categories and guidance to the Support ticket form

## Why
The Description field is empty and gives no guidance, so riders may leave out details
such as the vehicle or station. Support then has to ask follow-up questions.

## What to build
In the New ticket form on the Support screen, under the Description label:

1. **Category chips:** Unlock, Billing, Damage, Station.
   - Pick one at a time.
   - Selected chip: coral fill. Others: outlined.
   - 40 high, full radius, evenly spaced on one row.
2. **A prompt for each category,** shown as the placeholder:
   - Unlock: "What happened when you scanned the QR code?"
   - Billing: "Which ride or payment is wrong, and by how much?"
   - Damage: "What is damaged, and on which vehicle?"
   - Station: "Which station, and what is wrong there?"
3. **Helper line** under the box: "Add the vehicle ID or station name."

## Backend
Tickets only store `subject`, `description`, `status` and `created_at`
(`backend/app/routers/support.py`), so there is no category field yet.

- **Option A, no backend change:** add the category to the subject,
  e.g. "Unlock: Scooter won't unlock".
- **Option B, recommended:** add a `category` column with a migration,
  accept it in the create-ticket request, and show it in the ticket list.

## Done when
- [ ] A rider can pick a category before submitting
- [ ] The prompt changes with the category
- [ ] The category is saved with the ticket
- [ ] It works in light and dark mode
- [ ] Layout fits on small phones without overlapping Your tickets
- [ ] Submitting without a category still works, unless the team decides it is required

## Files
- `electric-micro-mobility/app/(tabs)/support.tsx`
- `backend/app/routers/support.py`
- `backend/app/schemas.py`
- `backend/migrations/` (Option B only)
````
