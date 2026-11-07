# Blueprint: Seamless Travel Portfolio Integration via iframe

**Objective:** Embed the travel portfolio (`travel.nakuljhunjhunwala.in`) into the meta-theme portfolio (`nakuljhunjhunwala.in`) via iframe, replacing duplicate travel/map content with the richer travel site, enabling cross-site communication via `postMessage`, and giving users a "deep dive" path to the full travel experience.

**Estimated Steps:** 8  
**Parallel Steps:** Steps 3a-3f run in parallel (one per theme)  
**Dependencies:** Step 1 → Step 2 → Steps 3a-3f (parallel) → Step 4 → Step 5 → Step 6 → Step 7 → Step 8

---

## Architecture Overview

```
nakuljhunjhunwala.in (meta-theme)          travel.nakuljhunjhunwala.in (travel)
┌──────────────────────────┐               ┌──────────────────────────┐
│  Any Theme Page          │               │  Next.js App             │
│  ┌────────────────────┐  │  postMessage  │  ┌────────────────────┐  │
│  │  <iframe>          │◄─┼──────────────►┼──│  /embed/map        │  │
│  │  travel site embed │  │  theme-sync   │  │  /embed/trips      │  │
│  │                    │  │  auth-bridge  │  │  /embed/trip/[slug] │  │
│  └────────────────────┘  │  navigation   │  └────────────────────┘  │
│                          │               │                          │
│  ThemeSwitcher (FAB)     │               │  ?embed=true&theme=glass │
│  "Explore Travels" CTA   │               │  Strips layout chrome    │
│                          │               │  Adapts to parent theme  │
└──────────────────────────┘               └──────────────────────────┘
```

**Same-origin advantage:** Both sites share `*.nakuljhunjhunwala.in`, so `postMessage` works without CORS issues. Cookies/localStorage can be shared if `document.domain` is set to `nakuljhunjhunwala.in` on both.

---

## The Big Ideas

### Idea 1: "Embed Mode" for Travel Portfolio
Add `/embed/*` routes to the travel portfolio that render **chrome-free, theme-aware** versions of key views. These are purpose-built for iframe embedding — no header, no footer, no cinematic intro, just the content. A `?theme=glass|retro|code|terminal|neuro|brutal` query param lets the travel site adapt its styling to match the parent theme.

### Idea 2: Replace Duplicate Maps — Single Source of Truth
The meta-theme portfolio currently maintains its **own** map components (`AdvancedGlassMap.tsx`, `RetroAdvancedMap.tsx`) and its **own** travel data (`constants/personal.ts` with 13 visited + 7 dream destinations). The travel portfolio has a **much richer** India map with real trip data from Firestore (10 states, 55+ cities, real itineraries). **Kill the duplicates.** Replace the meta-theme's map sections with iframes pointing to the travel site's interactive India map. One source of truth. Real data. Zero maintenance of fake travel data.

### Idea 3: Theme-Aware Travel Previews
Each meta-theme portfolio theme gets a **travel section that feels native to that theme**, not a generic iframe:
- **Glass:** Frosted glass frame around the India map, glass-styled trip preview cards
- **Retro:** Pixel-art border around map, "TRAVEL QUEST" header, 8-bit styled trip cards
- **Code:** `travel-explorer.tsx` file tab with embedded map, trip data as "live code preview"
- **Terminal:** `travel --explore` command that opens an inline iframe panel below the prompt
- **Neumorphism:** Soft-shadow TravelWidget with embedded map and trip cards
- **Neo-Brutalism:** Bold-bordered TRAVEL section with thick black iframe frame

### Idea 4: "Explore Full Journey" CTA
Every embedded travel view includes a prominent **"Explore Full Journey →"** button that opens `travel.nakuljhunjhunwala.in` in a new tab (or navigates the parent). This is the escape hatch from preview to full experience.

### Idea 5: Shared Auth Bridge
If a user logs in on the travel site (Google Sign-In for content gating), relay the auth state to the meta-theme via `postMessage`. Conversely, if the meta-theme ever adds auth, it can pass tokens to the travel iframe to auto-unlock gated content.

### Idea 6: Cross-Site Analytics
Relay iframe interaction events (map clicks, trip views, time spent) from the travel iframe to the meta-theme's Zustand store, feeding into the unified visit analytics.

---

## Step-by-Step Plan

---

### Step 1: Add Embed Routes to Travel Portfolio

**Project:** `travel-portfolio`  
**Branch:** `feat/embed-mode`  
**Model:** default  
**Depends on:** nothing  

#### Context Brief
The travel portfolio currently has three page types: homepage (`/`), trip detail (`/trips/[slug]`), and admin (`/admin`). We need lightweight embed variants that strip the layout chrome (no header, no cinematic intro, no footer) and accept a `theme` query param to adapt colors.

#### Tasks
1. **Create `/embed/map/page.tsx`** — Server component that renders `IndiaMapWrapper` directly (no `HomeContent` cinematic intro). Accepts `?theme=` searchParam. Passes `embedMode=true` to skip intro animation phases.
2. **Create `/embed/trips/page.tsx`** — Renders a compact grid of `TripCard` components (no intro, no map). Just the trip cards in a scrollable grid.
3. **Create `/embed/trip/[slug]/page.tsx`** — Renders `TripDetailContent` in a compact layout (no back button header, no share FAB). Just the itinerary + map.
4. **Create `/embed/layout.tsx`** — Minimal layout: no `AuthProvider` wrapping (optional), no `<header>`, no PWA manifest link, just `<html><body>{children}</body></html>` with font classes.
5. **Add `useEmbedTheme` hook** — Reads `?theme=` param, injects CSS variables that override the travel portfolio's default theme to match the parent portfolio's aesthetic:
   - `glass` → purple/slate dark palette, backdrop-blur feel
   - `retro` → green-on-black, pixel borders
   - `code` → #1e1e1e bg, #007acc accent, monospace
   - `terminal` → #1a1b26 bg, #00ff00 text
   - `neuro` → #dde1e7 bg, soft shadows
   - `brutal` → white bg, black borders, bold colors
6. **Add `postMessage` bridge** — `src/lib/embed-messenger.ts`:
   - On mount: send `{ type: 'TRAVEL_EMBED_READY' }` to parent
   - On map state click: send `{ type: 'TRAVEL_STATE_SELECTED', state: 'Rajasthan' }`
   - On trip card click: send `{ type: 'TRAVEL_TRIP_CLICKED', slug: 'spiti-valley' }`
   - Listen for `{ type: 'PARENT_THEME_CHANGED', theme: 'glass' }` from parent
   - Listen for `{ type: 'PARENT_AUTH_TOKEN', token: '...' }` for auth bridge

#### Verification
```bash
cd travel-portfolio && pnpm build && pnpm dev
# Visit http://localhost:3000/embed/map?theme=glass — should show India map with no chrome
# Visit http://localhost:3000/embed/trips — should show trip grid with no intro
# Visit http://localhost:3000/embed/trip/spiti-valley — should show itinerary
```

#### Exit Criteria
- All 3 embed routes render without layout chrome
- `?theme=` param changes visual styling
- `postMessage` events fire on interactions
- No console errors, no hydration mismatches

#### Rollback
Delete `src/app/embed/` directory. No other files affected.

---

### Step 2: Create Shared iframe Wrapper in Meta-Theme

**Project:** `meta-theme-portfolio`  
**Branch:** `feat/travel-iframe`  
**Model:** default  
**Depends on:** Step 1  

#### Context Brief
We need a reusable `TravelEmbed` component that all 6 themes can use. It handles iframe loading state, postMessage communication, responsive sizing, and the "Explore Full Journey" CTA.

#### Tasks
1. **Create `components/portfolio/TravelEmbed.tsx`** — Reusable iframe wrapper:
   ```tsx
   interface TravelEmbedProps {
     view: 'map' | 'trips' | `trip/${string}`;
     className?: string;
     height?: string;        // default: '500px'
     showExploreButton?: boolean; // default: true
     onTripClick?: (slug: string) => void;
     onStateSelect?: (state: string) => void;
   }
   ```
   - Constructs iframe src: `https://travel.nakuljhunjhunwala.in/embed/${view}?theme=${currentTheme}`
   - Shows themed loading skeleton while iframe loads
   - Listens for `TRAVEL_EMBED_READY` to hide skeleton
   - Relays `TRAVEL_TRIP_CLICKED` to `onTripClick` prop
   - Relays `TRAVEL_STATE_SELECTED` to `onStateSelect` prop
   - Sends `PARENT_THEME_CHANGED` when Zustand theme changes
   - Renders "Explore Full Journey" button below iframe (links to `travel.nakuljhunjhunwala.in`)

2. **Create `lib/travel-bridge.ts`** — postMessage utilities:
   - `sendToTravelEmbed(iframe, message)` — typed message sender
   - `useTravelMessages(handlers)` — hook to listen for iframe messages with origin validation (`travel.nakuljhunjhunwala.in`)
   - Type definitions for all message types

3. **Create `components/portfolio/TravelEmbedSkeleton.tsx`** — Theme-aware loading skeleton:
   - Glass: Frosted glass shimmer
   - Retro: Pixel loading bar
   - Code: "Compiling travel data..." text
   - Terminal: Blinking cursor with "Loading..."
   - Neuro: Soft pulsing placeholder
   - Brutal: Bold bordered loading box

#### Verification
```bash
cd meta-theme-portfolio && pnpm build
# Storybook or manual: Render <TravelEmbed view="map" /> — should show loading then iframe
```

#### Exit Criteria
- `TravelEmbed` component renders iframe with correct src
- Loading skeleton appears and disappears on ready message
- postMessage bridge works bidirectionally
- "Explore Full Journey" button links to travel site

#### Rollback
Delete `components/portfolio/TravelEmbed.tsx`, `lib/travel-bridge.ts`, `components/portfolio/TravelEmbedSkeleton.tsx`.

---

### Steps 3a–3f: Theme-Specific Integrations (PARALLEL)

These 6 steps run **in parallel** — each modifies only its own theme file.

---

### Step 3a: Glass Theme — Replace AdvancedGlassMap with Travel iframe

**File:** `components/portfolio/themes/GlassPortfolio.tsx`  
**Depends on:** Step 2  

#### Context Brief
GlassPortfolio already has a dedicated "Adventures" section with two subsections: "Travel Journey" (uses `AdvancedGlassMap`, 450-700px height) and "Dreams Bucket" (uses `PhysicsDreamsBucket`). **Replace AdvancedGlassMap entirely** with `<TravelEmbed view="map" />` wrapped in a glass-styled frame. Keep `PhysicsDreamsBucket` as-is (it's a unique physics toy, not a map duplicate).

#### Tasks
1. Remove `AdvancedGlassMap` import and usage from the Adventures section
2. Add `TravelEmbed` with glass-styled wrapper:
   - `bg-black/20 backdrop-blur-xl rounded-2xl border border-white/20 overflow-hidden`
   - Height: `min-h-[500px] md:min-h-[600px]`
3. Add "Explore My Travels" glass button below the embed (links to travel site)
4. When user clicks a trip in the iframe → show a glass toast notification with trip name + "Opening in new tab..."
5. Keep `PhysicsDreamsBucket` below as the "Dreams" subsection

#### Exit Criteria
- Glass Adventures section shows real India map from travel site
- Glass styling wraps iframe seamlessly
- Trip clicks open travel site in new tab
- PhysicsDreamsBucket still works independently

---

### Step 3b: Retro Theme — Replace RetroAdvancedMap with Travel iframe

**File:** `components/portfolio/themes/RetroPortfolio.tsx`  
**Depends on:** Step 2  

#### Context Brief
RetroPortfolio has an "ADVENTURES" tab with `RetroTravelMap` (which uses `RetroAdvancedMap`). Replace with `<TravelEmbed view="map" />` in a retro-styled frame. The embed will receive `?theme=retro` and render with green-on-black styling.

#### Tasks
1. Remove `RetroAdvancedMap` / `RetroTravelMap` usage from ADVENTURES tab
2. Add `TravelEmbed` with retro wrapper:
   - Pixel-art border (4px solid #00ff00)
   - "TRAVEL QUEST" header in Press Start 2P font
   - CRT scanline overlay on top of iframe
   - Dark background (#0a0a0a)
3. Add retro-styled "START ADVENTURE" button (links to travel site)
4. Keep `RetroPhysicsBucket` as-is below the map
5. On trip click from iframe → show retro "QUEST UNLOCKED!" notification

#### Exit Criteria
- Retro ADVENTURES tab shows real travel map with retro styling
- CRT overlay and pixel borders make it feel native
- RetroPhysicsBucket still works

---

### Step 3c: Code Theme — Add travel-explorer.tsx Tab

**File:** `components/portfolio/themes/CodePortfolio.tsx`  
**Depends on:** Step 2  

#### Context Brief
CodePortfolio uses a VS Code-style file tab system. Currently has `travel.json` showing static travel data. **Replace `travel.json` with `travel-explorer.tsx`** — a new tab that shows a split pane: left side has "source code" (trip data as TypeScript), right side has a "live preview" (the travel iframe).

#### Tasks
1. Replace `travel.json` tab with `travel-explorer.tsx` tab
2. Left pane (40%): Show trip data as TypeScript code with syntax highlighting
   ```typescript
   // travel-explorer.tsx — Live Travel Dashboard
   const travelStats = await fetch('/api/trips');
   // ... rendered as code
   ```
3. Right pane (60%): `<TravelEmbed view="map" />` styled as VS Code's built-in preview panel
   - Dark header bar: "Preview: travel-explorer.tsx" with a browser icon
   - iframe fills remaining space
4. Status bar update: Show "Ln 1, Col 1 | TypeScript React | UTF-8 | Travel Explorer" when this tab is active
5. Add "Open in Browser" button (VS Code style icon) → opens travel site

#### Exit Criteria
- New `travel-explorer.tsx` tab renders split view
- Left pane shows code, right pane shows live travel map
- Feels native to the VS Code aesthetic

---

### Step 3d: Terminal Theme — Add `travel` Interactive Command

**File:** `components/portfolio/themes/TerminalPortfolio.tsx` + `useCommands.ts`  
**Depends on:** Step 2  

#### Context Brief
TerminalPortfolio has 40+ commands. The existing `travel` command outputs text-based travel stats. **Enhance it:** `travel` still shows text stats, but `travel --explore` opens an inline iframe panel below the terminal output, and `travel --open` opens the full travel site.

#### Tasks
1. Modify `travel` command in `useCommands.ts`:
   - `travel` → same text output as before (stats + visited + dreams)
   - `travel --explore` → outputs a special `EMBED_WIDGET` token that the terminal renderer interprets as an inline iframe panel (200-300px height, full width, terminal-styled border)
   - `travel --map` → same as `--explore` but specifically the map view
   - `travel --open` → `window.open('https://travel.nakuljhunjhunwala.in', '_blank')`
2. In `TerminalOutput.tsx`: detect `EMBED_WIDGET` tokens and render `<TravelEmbed>` inline
3. Style the inline iframe with terminal borders: `border: 1px solid #00ff00`, dark bg
4. Add to `help` command output: `travel --explore  Open interactive travel map`

#### Exit Criteria
- `travel` command still shows text stats
- `travel --explore` opens inline iframe in terminal
- `travel --open` opens full site in new tab
- iframe has terminal-native styling

---

### Step 3e: Neumorphism Theme — Add TravelWidget

**File:** `components/portfolio/themes/NeumorphismPortfolio.tsx`  
**Depends on:** Step 2  

#### Context Brief
NeumorphismPortfolio currently has a minimal `AdventuresWidget` showing only stats (completed/in-progress/visited counts). **Add a new `TravelWidget`** right after AdventuresWidget that contains the travel iframe with neumorphic styling.

#### Tasks
1. Create `TravelWidget` section after `AdventuresWidget` in the main content column
2. Neumorphic card wrapper:
   - `bg-[#dde1e7]` with outset shadow (`9px 9px 16px ..., -9px -9px 16px ...`)
   - Rounded corners (3xl)
   - Header: "My Travels" with a plane icon
3. Embed `<TravelEmbed view="map" height="450px" />` inside the card
4. Below iframe: "Explore All Journeys" button with neumorphic pressed-button style
5. On trip click → soft toast notification

#### Exit Criteria
- TravelWidget appears after Adventures with neumorphic styling
- Map iframe loads with neuro theme adaptation
- Button has proper neumorphic press effect

---

### Step 3f: Neo-Brutalism Theme — Add TRAVEL Section

**File:** `components/portfolio/themes/NeoBrutalistPortfolio.tsx`  
**Depends on:** Step 2  

#### Context Brief
NeoBrutalistPortfolio has sections: Hero, Stats, Skills, Projects, Experience, Adventures, Contact. **Add a "TRAVEL" section** between Adventures and Contact. Bold, loud, impossible to miss.

#### Tasks
1. Add "TRAVEL" to the fixed header navigation buttons
2. Create TRAVEL section with brutalist styling:
   - Section header: "WHERE I'VE BEEN" in all-caps, thick underline
   - `<TravelEmbed view="map" />` wrapped in: `border-[6px] border-black shadow-[8px_8px_0px_#000]`
   - Height: 500px with `bg-[#FFD600]` accent strip above
3. Below iframe: "SEE ALL TRIPS" button with brutalist offset shadow
4. On hover: iframe wrapper gets `translate(4px, 4px)` with reduced shadow (matching theme)
5. Trip click → bold notification bar at top

#### Exit Criteria
- TRAVEL section visible in navigation and page
- iframe has bold brutalist frame
- Navigation scroll-to works for TRAVEL section

---

### Step 4: Remove Duplicate Travel Data from Meta-Theme

**Project:** `meta-theme-portfolio`  
**Branch:** same as Step 2  
**Depends on:** Steps 3a-3f  

#### Context Brief
With the travel iframe now powering all 6 themes, the meta-theme portfolio no longer needs its own travel data or map components. Clean up the duplicates. **Keep** `PhysicsDreamsBucket` and bucket list data (it's a unique interactive toy, not duplicated in travel site).

#### Tasks
1. **Delete** `components/portfolio/themes/AdvancedGlassMap.tsx` — replaced by iframe
2. **Delete** `components/portfolio/themes/RetroAdvancedMap.tsx` — replaced by iframe
3. **Remove** `travelExperiences` array from `constants/personal.ts` — only keep `bucketList` and its helpers
4. **Remove** `getVisitedPlaces()`, `getDreamDestinations()`, `getTotalTravelStats()` helpers — no longer needed
5. **Keep** `bucketList`, `getCompletedBucketList()`, `getPendingBucketList()`, `getBucketListStats()` — still used by PhysicsDreamsBucket and theme adventure sections
6. **Remove** `react-simple-maps` and `d3-geo` from package.json if no longer used elsewhere (check all imports first)
7. **Update** CodePortfolio to remove old `travel.json` tab references
8. **Update** TerminalPortfolio's `useCommands.ts` to remove old hardcoded travel data (now fetched via iframe or kept as fallback text)

#### Verification
```bash
pnpm build  # No missing import errors
pnpm lint   # Clean
```

#### Exit Criteria
- No duplicate travel data in meta-theme
- `AdvancedGlassMap` and `RetroAdvancedMap` fully removed
- `bucketList` data and `PhysicsDreamsBucket` still intact
- Build passes cleanly

#### Rollback
`git revert` — all deletions are in one commit.

---

### Step 5: Add "Explore My Travels" Entry Point on Landing Page

**Project:** `meta-theme-portfolio`  
**File:** `components/landing/LandingPage.tsx`  
**Depends on:** Step 4  

#### Context Brief
The landing page at `nakuljhunjhunwala.in` shows the hero + 6 theme cards. Add a subtle but enticing entry point to the travel site — not a 7th theme card, but a **distinct "Beyond Code" section** that teases the travel portfolio.

#### Tasks
1. After the theme selector grid, add a new section:
   - Header: "Beyond Code" or "When I'm Not Coding"
   - A compact travel stats bar: "10 states | 55+ cities | 3.1L spent"
   - A mini preview: small `<TravelEmbed view="map" height="300px" showExploreButton={false} />` in a styled card
   - CTA button: "Explore My Travel Journal →" linking to `travel.nakuljhunjhunwala.in`
2. Style it distinctly from theme cards — use a muted, warm palette (earthy tones) to signal "this is personal, not professional"
3. Animate on scroll (Framer Motion `whileInView`)
4. Mobile: Stack vertically, reduce map height to 200px

#### Exit Criteria
- Landing page shows travel teaser section
- Compact map preview loads
- CTA links to travel site
- Responsive on mobile

---

### Step 6: Cross-Site Analytics Relay

**Project:** both  
**Depends on:** Step 5  

#### Context Brief
When users interact with the travel iframe inside meta-theme, we want those interactions tracked in the meta-theme's Zustand store (for visit analytics) and optionally in the travel portfolio's Firestore (for admin dashboard).

#### Tasks
1. **In meta-theme** (`lib/travel-bridge.ts`): On receiving travel iframe messages, update Zustand store:
   - `TRAVEL_STATE_SELECTED` → increment `portfolioStore.travelInteractions`
   - `TRAVEL_TRIP_CLICKED` → log trip slug to `portfolioStore.tripsExplored`
2. **In travel-portfolio** (`lib/embed-messenger.ts`): Track embedded views differently in Firestore analytics:
   - Add `source: 'embed'` field to analytics writes
   - Track which parent theme the user came from
3. Keep analytics lightweight — no PII, no heavy writes

#### Exit Criteria
- Meta-theme Zustand tracks travel interactions
- Travel Firestore analytics distinguish embedded vs direct views
- No performance impact

---

### Step 7: Auth Bridge (Optional Enhancement)

**Project:** both  
**Depends on:** Step 6  

#### Context Brief
The travel portfolio gates content behind Google Sign-In. When embedded in the meta-theme, users shouldn't need to sign in again inside the iframe. This step adds a lightweight auth token relay.

#### Tasks
1. **In travel-portfolio embed routes**: Check for auth token in `postMessage`
   - If `PARENT_AUTH_TOKEN` received with valid Firebase ID token → set auth context
   - If no token → show compact "Sign in to unlock full itinerary" button inside iframe
   - Sign-in button inside iframe → opens popup (not within iframe) for Google OAuth
2. **In meta-theme**: If meta-theme ever adds auth, send token to iframe
   - For now: just relay the "sign in" click event from iframe to open travel site auth
3. Fallback: If auth bridge fails, gracefully degrade to gated preview (Day 1 only)

#### Exit Criteria
- Auth token relay works when available
- Graceful fallback when no auth
- No security vulnerabilities (token validated server-side)

---

### Step 8: Testing, Polish, and Deploy

**Project:** both  
**Depends on:** Step 7  

#### Tasks
1. **Cross-browser testing**: Chrome, Safari, Firefox — iframe rendering, postMessage, responsive
2. **Mobile testing**: Touch interactions within iframe, scroll containment (iframe shouldn't capture parent scroll)
3. **Performance audit**:
   - Lazy-load all iframes (IntersectionObserver — don't load until section is near viewport)
   - Add `loading="lazy"` to iframe elements
   - Measure LCP impact on meta-theme with iframe
4. **Iframe sandbox attributes**: Set `sandbox="allow-scripts allow-same-origin allow-popups"` for security
5. **Fallback for iframe failure**: If travel site is down, show a static card with travel stats + link
6. **Deploy travel-portfolio** with new `/embed/*` routes
7. **Deploy meta-theme-portfolio** with iframe integrations
8. **Smoke test** both live sites

#### Exit Criteria
- All 6 themes render travel iframe correctly
- Mobile scroll works (no scroll trapping)
- iframes lazy-load
- Fallback works if travel site is unreachable
- Both sites deployed and live

---

## Files Modified Summary

### Travel Portfolio (new files)
| File | Purpose |
|------|---------|
| `src/app/embed/layout.tsx` | Chrome-free layout for embeds |
| `src/app/embed/map/page.tsx` | Embeddable India map |
| `src/app/embed/trips/page.tsx` | Embeddable trip grid |
| `src/app/embed/trip/[slug]/page.tsx` | Embeddable trip detail |
| `src/hooks/useEmbedTheme.ts` | Theme adaptation hook |
| `src/lib/embed-messenger.ts` | postMessage bridge |
| `src/styles/embed-themes.css` | Theme override CSS variables |

### Meta-Theme Portfolio (new files)
| File | Purpose |
|------|---------|
| `components/portfolio/TravelEmbed.tsx` | Reusable iframe wrapper |
| `components/portfolio/TravelEmbedSkeleton.tsx` | Themed loading states |
| `lib/travel-bridge.ts` | postMessage utilities |

### Meta-Theme Portfolio (modified files)
| File | Change |
|------|--------|
| `components/portfolio/themes/GlassPortfolio.tsx` | Replace AdvancedGlassMap with TravelEmbed |
| `components/portfolio/themes/RetroPortfolio.tsx` | Replace RetroAdvancedMap with TravelEmbed |
| `components/portfolio/themes/CodePortfolio.tsx` | Replace travel.json tab with travel-explorer.tsx |
| `components/portfolio/themes/TerminalPortfolio.tsx` | Add `travel --explore` command |
| `components/portfolio/themes/NeumorphismPortfolio.tsx` | Add TravelWidget |
| `components/portfolio/themes/NeoBrutalistPortfolio.tsx` | Add TRAVEL section |
| `components/landing/LandingPage.tsx` | Add "Beyond Code" travel teaser |
| `constants/personal.ts` | Remove travelExperiences (keep bucketList) |
| `stores/portfolioStore.ts` | Add travel interaction tracking |

### Meta-Theme Portfolio (deleted files)
| File | Reason |
|------|--------|
| `components/portfolio/themes/AdvancedGlassMap.tsx` | Replaced by iframe |
| `components/portfolio/themes/RetroAdvancedMap.tsx` | Replaced by iframe |

---

## Invariants (Verified After Every Step)

1. `pnpm build` passes on both projects
2. No TypeScript errors
3. No console errors in browser
4. `PhysicsDreamsBucket` still works in Glass and Retro themes
5. Existing theme switching still works
6. Landing page still loads correctly
7. Travel site still works standalone (non-embed routes unaffected)

---

## Risk Assessment

| Risk | Impact | Mitigation |
|------|--------|------------|
| Travel site downtime breaks meta-theme | Medium | Fallback static card with stats + link |
| iframe scroll trapping on mobile | High | `overflow: hidden` on iframe, touch-action CSS |
| Slow iframe load degrades LCP | Medium | Lazy load + skeleton + IntersectionObserver |
| postMessage origin spoofing | Low | Validate origin strictly (`travel.nakuljhunjhunwala.in`) |
| Auth token in postMessage | Medium | Short-lived tokens, server-side validation |
| Bundle size increase | Low | No new heavy deps — just iframe + postMessage |
