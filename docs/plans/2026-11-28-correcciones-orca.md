# Corrections from the Orca review (28 November 2026)

Status: implemented locally on `juanikitro/seabass`. Not committed or published.

Juani reviewed the local site in Orca and sent 20 notes. This file records what changed, why, how each change was checked, and what is still open.

## Visual fixes

| # | Note | Cause | Change |
|---|---|---|---|
| 1 | The tree sometimes rises after the island in the intro. | The swaying crown (`CanopyBreeze`) is a separate canvas over the island, plus a hole cut in the island under it. It could switch on during the rise. A CSS animation starts when its element appears, so the crown started its rise late. | While `data-intro` is `wait` or `play`, the canvas stays hidden and the island keeps its own still crown, with no hole cut out. The breeze starts after the intro (`done`). The canvas is no longer part of the `dawn-island` animation. |
| 2 | If the hero buttons do not fit side by side, stack them. | `flex-wrap` left the WhatsApp button alone on a second row (1024 px). | `.dawn__content` is a size container. Below 30rem the three buttons stack. |
| 3 | Mayo should appear lower and rise to the middle, so two Mayos never show at once. | The falling Mayo entered at the bottom of the screen while the hero's Mayo was still visible. | `mayo-fall` now spans the whole `--fall` range. Mayo waits below the stage, rises to the centre as the stage pins, floats there, and fades out before island 2's Mayo arrives. On phones the rise starts later (`cover 6%`), because the hero's Mayo stays on screen longer. |
| 4 | Align the "Hecho para tu negocio" card with the three cases and the recommendation card. | The card is placed in percentages of the island picture, so it has no layout link to the copy column. | `CasePicker` measures the top of the first case and the bottom of the recommendation, then sets `--align-top` and `--align-height` on the card. To make the six modules fit, the card uses tighter spacing and a width of `clamp(16rem, 21%, 19rem)`. The text has a 14 px minimum size, so a narrower card would only wrap more lines. |
| 5 | The edge between island 2 and island 3 looks harsh. | Island 2's roots were cut off at the end of its pinned stage, and island 3's sky changed from peach to blue over only 5.5rem. | `.rocks::before` adds a 5rem fade in island 3's starting colour over island 2's last rows. The noon sky blend is now 12rem. |
| 6 | On a 1024×768 laptop, the price cards must stay in one row, never two. | `auto-fit, minmax(18rem)` placed two cards per row below about 1088 px. | From 68rem up, the grid always has three columns. Below 68rem, the phone carousel is used (CSS and `PackCarousel`'s media query). The subgrid reset for the card faces moved to the same breakpoint. Before that, the call-to-action buttons stretched into large circles. |

## Copy and prices

- The "El arranque" tab in the Gestión pack is now "Puesta en marcha".
- The island 4 intro now reads: "Sumá lo que necesites y lo armamos juntos."
- Every extra now has a short description in its (?) toggletip.

| Extra | Before | Now | Other change |
|---|---|---|---|
| Página extra por servicio o zona | USD 20 | USD 5 | Price set while the meaning is being reviewed (see "Open questions"). |
| Aparecer en Google Maps | USD 35 | USD 10 | |
| Medir qué anuncios te traen clientes | USD 45 | USD 10 | Renamed to cover Google Analytics in general. "En Meta y Google, hasta 3 acciones" was removed. Mayofy only connects it. |
| Formulario a medida | USD 25 | USD 5 | "Pide solo lo necesario" was removed. It can now arrive by email or WhatsApp. |
| Presupuesto que se calcula solo | USD 60 | USD 5 | The 5-option limit was removed. |
| Cobro de señas con link de pago | USD 50 | USD 20 | |
| Cobro en tu página, con confirmación automática | USD 90 | USD 50 | |
| Catálogo de productos o servicios | USD 60 | USD 50 | The 30-item limit was removed. It is described as a simple online store (e-commerce). |
| Cada consulta guardada en una planilla | USD 20 | USD 10 | |

These prices replace the ones in `2026-11-24-isla4-extras.md`. The tests in `src/lib/extras-request.test.ts` were updated to the new prices.

## Verification

- `tsc --noEmit` passed. ESLint passed on the changed files. Vitest passed: 92/92.
- Browser measurements at 390, 1024, 1280, 1440 and 1920 px:
  - At 1024, the packs use the carousel. From 1280 up, they show three columns in one row.
  - The hero buttons stack at 390 and 1024, and stay in one row at 1280 and 1440.
  - The proposal card's top and bottom match the cases and the recommendation, with no overflow, at 1024×768, 1280×720, 1440×900 and 1920×1080.
  - Mayo positions were sampled across the fall at 1440, 1024 and 390. Only one Mayo was on screen at every sample.
  - During `play`, the breeze canvas is ready but hidden, and the island shows no hole. After `done`, the canvas is visible.
  - A screenshot of the edge between island 2 and island 3 shows the fade.
- Limitation: the shared test Chrome on port 9333 kept closing by itself. The last screenshot (packs at 1024) was taken headless.

## Open questions

- The removed limits ("hasta 5 opciones", "hasta 30 productos") used to guard low fixed prices against much larger orders (see the risks in `2026-11-24-isla4-extras.md`). With USD 5 and USD 50 and no written limit, a large order depends on the proposal.
## Second round (same day)

- **Carousel dots at laptop widths.** `PackCarousel` reads each card's `offsetLeft` to centre a card and to place the highlight over the dots. The row was not positioned, so `offsetLeft` was measured from the page shell. The resulting error equalled the shell gutter: about 16 px on a phone, which is barely visible, and 80 px on a laptop. At rest, the highlight sat stretched between two dots. `.packs__grid` is now `position: relative` in the carousel. Measured at 1024 and 390: the highlight is 19.6 px wide and centred on its dot at rest, and it moves exactly one dot per arrow click.
- **Price order.** Each extra now reads "Cada una USD 5", "Por idioma USD 10" or "Desde USD 40". The amount always ends the line, so the amounts line up down the list. `llms.txt` uses the same order.
- **"Página para una promoción"** was removed.
- **"Tu página en otro idioma"** now costs USD 10 per language. It is a closed price, because Juani asked for "por idioma USD 10" without "desde".
- **Analytics** is now titled "Cuántos te visitan, de dónde llegan y qué anuncios te funcionan". Google Analytics is named in its toggletip.
