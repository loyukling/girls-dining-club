# OpenStreetMap restaurant discovery

## Goal

Replace the planned Google Places dependency with OpenStreetMap data, without changing the existing voting/session contract or production Cloudflare Worker configuration until the implementation is reviewed and tested.

## Current production interface

The deployed Worker already serves a verified restaurant directory from D1:

- `GET /api/restaurants?q=&area=&cuisine=`
- `POST /api/restaurants` (public suggestions are saved as `needs_verification`)
- `POST /api/sessions`
- `GET /api/sessions/:id`
- `POST /api/sessions/:id/votes`
- `POST /api/sessions/:id/shortlist`
- `POST /api/sessions/:id/confirm`

The frontend currently queries the verified directory before creating a session. It creates a shortlist of exactly three venues and preserves the existing member invitation and voting flow.

## Intended discovery design

1. Use a fixed, reviewed Singapore MRT station coordinate catalogue in the Worker. Do not geocode arbitrary user input against a public geocoder on every request.
2. Add a read-only discovery endpoint, e.g. `GET /api/discovery/restaurants?station=Bugis&cuisine=`.
3. Query the public Overpass API for OSM nodes, ways and relations tagged `amenity=restaurant` (optionally `amenity=cafe` only if the product explicitly wants cafes) within a small radius around the selected station.
4. Use bounded radius, timeout, result count and response size; reject unknown stations; return a graceful retry message for upstream 429/5xx/timeouts. Do not retry aggressively or fan out across Overpass instances.
5. Normalize OSM identifiers as stable source IDs (for example `node/123`, `way/123`) and deduplicate results.
6. Map OSM tags to name, cuisine, address, opening-hours (as unverified descriptive data), website and coordinates. Do not invent missing data.
7. Cache successful station+cuisine results at the Worker edge for a conservative TTL, subject to the chosen provider's policy. Use the existing D1 database only if persistent caching/schema changes are intentionally approved.
8. Discovery results are candidates, not automatically verified venues. Keep the current rule that only trusted, verified directory rows enter a voting shortlist. Provide an organiser review/import step that records OSM source attribution and source URL before a venue can be marked verified.
9. Display OpenStreetMap attribution (© OpenStreetMap contributors) and link to the source object. Respect ODbL attribution and applicable database share-alike obligations.
10. Keep booking URLs distinct from OSM website tags. Do not fabricate booking links; allow a verified organiser-supplied booking URL.

## Cost and availability policy

- No Google Places API, Google API key, or Google billing setup.
- No paid restaurant-data API.
- Public Overpass instances are community infrastructure, not an unlimited SLA-backed service. Apply rate discipline, caching, bounded calls and graceful failure.
- Cloudflare Worker/D1 usage is separate from third-party data costs and remains subject to the user's Cloudflare plan limits.

## Compatibility and safety

- Preserve session, participant, vote, shortlist and confirmation routes and database semantics.
- Do not change existing production D1 records, schema, Worker bindings, Cron Trigger, secrets or deployment as part of the proposal.
- Do not automatically trust OSM entries as verified or open.
- Test unknown stations, empty results, malformed OSM records, duplicates, upstream timeout/rate limiting, cuisine filtering, attribution, and three-verified-restaurant shortlist behaviour.
