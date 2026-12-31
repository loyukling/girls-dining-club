# Girls' Dining Club 🍽️

A simple public group dining poll: choose an MRT station, automatically generate three verified nearby restaurant options, share one dinner poll and vote together.

## Scope
- Anyone can create a dining session with date, time, preferred **Singapore MRT station**, budget, cuisine and attendees. No account or organiser key is required; the first participant invite is the organiser credential.
- Discover restaurants from OpenStreetMap around the selected MRT station (1 km radius), optionally filter by cuisine, and prepare three options for voting. Listings are community-maintained and opening status is not guaranteed.
- Collect participant votes and let the organiser confirm the restaurant.
- Export an `.ics` invitation compatible with Apple Calendar, Google Calendar and Outlook.
- Track restaurant source links and last-verified dates. Mark uncertain closures as **Needs verification**, never as confirmed open.

## MRT-based location convention
The preferred area field uses Singapore MRT station names (for example, Bugis, Orchard, City Hall, Tanjong Pagar and Paya Lebar) rather than broad neighbourhood labels. Restaurant directory entries should store the nearest MRT station in the existing `area` field. This keeps the existing API and D1 schema compatible; it does not yet calculate walking distance or station exits.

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
- Restaurant directory: `GET /api/restaurants?q=&area=&cuisine=`
- Add restaurant suggestion: `POST /api/restaurants` (public; saved as `needs_verification`)
- Create session: `POST /api/sessions` (public; first participant receives the organiser invite)
- Read session: `GET /api/sessions/:id` with `Authorization: Bearer <member-invite-token>`
- Cast/update vote: `POST /api/sessions/:id/votes` with a member bearer token
- The frontend automatically sets exactly three verified venues from the directory after session creation: `POST /api/sessions/:id/shortlist` with the organiser bearer token
- Confirm the unique highest-voted restaurant and close voting: `POST /api/sessions/:id/confirm` with the organiser bearer token and an empty JSON body. The Worker calculates the vote totals and requires every participant to vote first; it rejects incomplete, zero-vote and tied results.

The Worker stores only SHA-256 hashes of participant invite tokens. No organiser key is required. Session creation is public. The first participant supplied when creating a session is assigned the organiser role; their private invite token authorises shortlist management and dinner confirmation. Invite links are shown once at session creation; distribute them privately.

### Restaurant verification

Restaurant discovery is an internal workflow, not a public directory page. The Worker uses fixed Singapore MRT station coordinates (from public URA/LTA station data distributed under the Singapore Open Data Licence) and the public Overpass API to find `amenity=restaurant` records within 1 km. Results are sorted by distance and cached at the Worker edge where supported. Three candidates are imported into the existing D1 restaurant table for the voting shortlist, with OpenStreetMap object links retained as sources. OSM listings are community-maintained and do not guarantee current opening status or booking availability. The UI provides OpenStreetMap attribution under the ODbL. No Google Places API, Google Cloud billing, API key or paid restaurant-data API is used. The existing monthly Cloudflare Cron Trigger is unchanged.

### Security boundaries

The browser stores a participant invite token in session storage for the current tab. Anyone possessing a participant link can act as that participant, so links must be shared privately. Anyone can create sessions and submit restaurant suggestions. Public restaurant submissions are always stored as `needs_verification`; only a trusted review process should mark them verified. Keep the experience low-friction; consider lightweight rate limiting and publish a clear privacy/retention notice before wider promotion. Do not require accounts or membership.


### OpenStreetMap discovery API

- `GET /api/discovery/restaurants?station=Bugis&cuisine=Japanese` discovers up to 40 nearby OSM restaurant candidates within 1 km.
- `POST /api/discovery/import` imports exactly three selected candidates into the existing D1 restaurant table for session shortlisting.
- Cache freshness: five minutes in browser/shared HTTP cache headers; Worker Cache API attempts a four-hour edge cache.
- Attribution: Restaurant data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), licensed under the [ODbL](https://opendatacommons.org/licenses/odbl/).
- Public Overpass services may throttle or become unavailable; discovery fails gracefully.
