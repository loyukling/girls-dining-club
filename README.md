# Girls' Dining Club 🍽️

A group dining planner for discovering Singapore restaurants, voting together and coordinating dinner dates.

## Scope
- Create a dining session with date, time, preferred area, budget, cuisine and attendees.
- Shortlist exactly three restaurant candidates for each planning round.
- Collect participant votes and let the organiser confirm the restaurant.
- Export an `.ics` invitation compatible with Apple Calendar, Google Calendar and Outlook.
- Track restaurant source links and last-verified dates. Mark uncertain closures as **Needs verification**, never as confirmed open.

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
The frontend is a demo until connected to an API. Use a dedicated Cloudflare Worker and D1 database; do not reuse or mutate unrelated production Workers. Keep Notion tokens, signing keys and all other credentials in Cloudflare Worker secrets/bindings. Never commit secrets to this repository.

Before enabling group use, implement server-side session authorization, opaque invite tokens, one active vote per participant/session, transactional writes, input validation, rate limiting, restrictive CORS, minimal personal-data collection and a retention policy.

## Initial data model
- **Dining session:** title, date/time, area, budget, cuisine, organiser and status.
- **Participant:** session membership, display name and invite-token hash.
- **Restaurant:** name, address, cuisine, price band, source URLs, status and last-verified date.
- **Vote:** session, restaurant, participant and updated timestamp.

## Calendar
The initial calendar flow downloads an `.ics` file. Each member adds it to their own calendar; no Apple ID or iCloud access is needed.

## Licence
MIT. See [LICENSE](LICENSE).
