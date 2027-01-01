# Girls' Dining Club 🍽️

A simple public group dining poll: choose an MRT station, automatically discover three nearby restaurant options, share one dinner poll and vote together.

## Scope
- Anyone can create a dining session with date, time, preferred **Singapore MRT station**, budget and organiser name. No account or organiser key is required. The organiser gets a private browser session; everyone else joins through the same shareable dinner link.
- Search OpenStreetMap around the selected MRT station, expanding from 1.5 km to 3 km and 5 km when needed. Apply optional cuisine filtering and rank candidates using available price tags and proximity; supplement with verified D1 directory entries mapped to nearby MRT stations within 5 km if OSM returns fewer than three. If fewer than three suitable options exist across both sources, explain how many were found rather than inventing recommendations.
- Share one session join link with the whole group. Each person enters their name once, receives a browser-scoped participant credential, and votes independently. No individual invite links or accounts are needed.
- Collect participant votes and let the organiser confirm the restaurant.
- Export an `.ics` invitation compatible with Apple Calendar, Google Calendar and Outlook.
- Track restaurant source links and last-verified dates. Mark uncertain closures as **Needs verification**, never as confirmed open.

## MRT-based location convention

The station catalogue covers all **149 unique operational heavy-rail MRT stations** across Singapore's six MRT lines; LRT stations are intentionally excluded. Station names and operational status are checked against the [LTA MRT station lists](https://www.lta.gov.sg/content/ltagov/en/map/train.html), the [LTA rail network](https://www.lta.gov.sg/content/ltagov/en/getting_around/public_transport/rail_network.html), and current line station lists. The six stations added for the 2026 network extensions are **Bedok South, Sungei Bedok, Xilin, Keppel, Cantonment and Prince Edward Road**. Coordinates are station-centre approximations for proximity searches, not station-exit or walking-route coordinates. The catalogue should be refreshed when LTA announces further station openings.
The preferred area field uses Singapore MRT station names (for example, Bugis, Orchard, City Hall, Tanjong Pagar and Paya Lebar) rather than broad neighbourhood labels. Restaurant directory entries should store the nearest MRT station in the existing `area` field. This keeps the existing API and D1 schema compatible; it does not yet calculate walking distance or station exits.


## Automated discovery validation

- `node --test tests/worker.test.mjs` validates all **149 operational Singapore MRT stations** in the selector against the Worker coordinate catalogue and checks that each generates an Overpass query using its own coordinates.
- Unit tests also cover the 1.5 km → 3 km → 5 km radius expansion, optional cuisine filtering, budget ranking, D1 fallback, the three-option response contract, and preservation of each fallback restaurant's actual MRT area.
- GitHub Actions runs syntax checks, the full mocked test suite and one live Bugis discovery smoke test on pushes and pull requests.
- A weekly live smoke test checks Bugis, Boon Keng, Jurong East and Tuas Link. It accepts either valid live results or a clear graceful Overpass-unavailable response; it does not require every station to have three restaurants at all times.

## Architecture
| Layer | Responsibility |
|---|---|
| GitHub Pages | Static web application |
| Cloudflare Worker | API, authentication and validation |
| Cloudflare D1 | Sessions, participants, restaurants and votes |
| Notion | Optional operational/admin reference |
| iCalendar | Downloadable group invitation |

All event times use `Asia/Singapore`.

## Preview
Open `index.html` directly, or run `python -m http.server 8000` and visit http://localhost:8000.

## GitHub Pages
Go to **Settings → Pages**, select **Deploy from a branch**, choose `main` and `/ (root)`, then save.

## Backend safety
Use the dedicated Cloudflare Worker and D1 database. Keep Notion tokens, signing keys and all other credentials in Cloudflare Worker secrets/bindings. Never commit secrets to this repository.

## Initial data model
- **Dining session:** title, date/time, area (nearest MRT station), budget, cuisine, organiser, status and (when confirmed) the selected restaurant ID.
- **Participant:** session membership, display name and invite-token hash.
- **Restaurant:** name, address, nearest MRT station, cuisine, price band, source URLs, status and last-verified date.
- **Vote:** session, restaurant, participant and updated timestamp.

## Calendar
The initial calendar flow downloads an `.ics` file. Each member adds it to their own calendar; no Apple ID or iCloud access is needed.

## Licence
MIT. See [LICENSE](LICENSE).

## Cloudflare deployment

The dedicated backend is deployed as `girls-dining-club-api` and uses the dedicated D1 database `girls-dining-club-db` in APAC.

- API base: `https://girls-dining-club-api.krystaloyukling.workers.dev`
- Health check: `GET /health`
- Live restaurant discovery: `GET /api/discovery/restaurants?station=Bugis&cuisine=` returns nearby OSM candidates; `POST /api/discovery/import` with `{station, budget}` selects three options and supplements with verified D1 entries when needed. Search radius expands from 1.5 km to 3 km and 5 km.
- OSM data is cached at the Worker edge where supported and includes visible attribution in the website footer. No Google Places API or paid restaurant-data API is used.
- Restaurant directory fallback: `GET /api/restaurants?q=&area=&cuisine=`
- Add restaurant suggestion: `POST /api/restaurants` (public; saved as `needs_verification`)
- Create session: `POST /api/sessions` (public; first/organiser name receives an organiser token and the response includes one shared `join_token`)
- Join session: `POST /api/sessions/:id/join` with `{display_name, join_token}` (public shared-link capability; returns a participant-specific token for this browser)
- Read session: `GET /api/sessions/:id` with `Authorization: Bearer <member-invite-token>`
- Cast/update vote: `POST /api/sessions/:id/votes` with a member bearer token
- The Worker imports selected OSM venues into D1, combines them with verified D1 fallback entries mapped within 5 km of the selected station when needed, preserves each fallback venue's actual MRT area, then the frontend sets exactly three shortlist IDs with `POST /api/sessions/:id/shortlist` using the organiser bearer token. OSM-sourced rows remain marked `needs_verification`; the shortlist endpoint permits them only when their source URL is an OpenStreetMap object URL.
- Confirm the unique highest-voted restaurant and close voting: `POST /api/sessions/:id/confirm` with the organiser bearer token and an empty JSON body. The Worker calculates the vote totals and requires every participant to vote first; it rejects incomplete, zero-vote and tied results.

The Worker stores only SHA-256 hashes of participant tokens and the session join token. No organiser key is required. Session creation is public. The organiser token is not included in the shared URL; it remains in the organiser's browser session. The shared join token has participant-creation scope only and cannot manage the shortlist or confirm the winner. Each person opens the same link, enters a display name and receives a separate participant token stored in that browser's session storage. Shared links should still be sent to the intended group; anyone who obtains one can join while voting remains open. Sessions are limited to 12 participants.

### Restaurant verification

The directory is an internal source for automatic shortlist generation, not a public website section. OpenStreetMap is the primary live discovery source. The Worker searches 1.5 km, 3 km and 5 km around the selected MRT station, optionally filters by cuisine, ranks candidates by available Singapore-dollar price information and proximity, and selects three. OSM does not provide reliable standardised prices or live opening-status verification; unknown prices are retained but not treated as confirmed budget matches. The Worker supplements fewer than three OSM candidates with verified D1 entries mapped to nearby MRT stations within 5 km, including when OSM is unavailable. Each D1 venue retains its actual mapped MRT area; it is never relabelled as the selected station. It returns a clear found-count error if the combined sources still contain fewer than three. OSM-derived rows are stored in D1 with `needs_verification` status and a source link; this status is not changed to verified. OpenStreetMap attribution is shown in the website footer: Restaurant data © OpenStreetMap contributors, available under the Open Database License (ODbL). The Worker fails over across three public Overpass instances (`overpass.private.coffee`, `overpass-api.de` and `overpass.kumi.systems`). Public Overpass infrastructure may throttle or become unavailable; when all configured services fail, the API returns a clear temporary-unavailability response and the import endpoint continues to the verified D1 fallback. A monthly Cloudflare Cron Trigger (09:00 Singapore time on the first day of each month) continues to demote stale independently verified entries.

### Security boundaries

The browser stores its participant token in session storage for the current tab. One shared join link is used by all participants; the join token is stored only as a SHA-256 hash in D1 and cannot be used for organiser actions. OpenStreetMap data is community-maintained and may be incomplete or out of date; check the linked source and current opening status before visiting. Anyone possessing a participant link can act as that participant, so links must be shared privately. Anyone can create sessions and submit restaurant suggestions. Public restaurant submissions are always stored as `needs_verification`; only a trusted review process should mark them verified. Keep the experience low-friction; consider lightweight rate limiting and publish a clear privacy/retention notice before wider promotion. Do not require accounts or membership.
