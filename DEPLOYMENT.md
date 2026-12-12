# FamilyPoints deployment

## Current release

Verified activity log in parent settings, Posy Laurel UI tokens, bottom navigation polish, and SQLite WAL optimization on 2026-12-12.

- **Frontend**: Added persistent `S.logs` (up to 100 entries, with fallback from existing child ledger entries) under Parent Settings → 操作日志 (placed next to 名字和头像 on a single 4-column tab row) and merged manual star adjustments into it. Adjusted bottom navigation height (`48px` buttons, `10px` bottom padding) and removed focus outlines on tap. Public homepage SHA256: `d4409b8c61114a7ec0de972d0d4081300b0b0afe6a1692330ffbb05a8b692393` (backup `/opt/familypoints/backups/nav-height-20261212-095928/index.html`).
- **Backend**: Enabled SQLite WAL mode (`PRAGMA journal_mode=WAL`, `PRAGMA synchronous=NORMAL`, `PRAGMA busy_timeout=10000`) and capped `history` snapshots at the latest 100 versions in `server.py` (backup `/opt/familypoints/backups/server-wal-20261212-101031/server.py`). Isolated VPS stress test: 200 concurrent reads at 156.9 RPS (+65%), sequential writes at 408.5 RPS (+57%, avg 2.4ms), 20-way optimistic-lock conflict test 1×200 / 19×409.

## Child tabs and swapped settings

Verified child tabs in extra points and the swapped profile and gift settings on 2026-12-07. The public homepage matched the local build (SHA256 `6675ec847a0feddb12694b6bfcfa592e7b95fee71f360d02eb4eb4782663790c`) after excluding the Cloudflare analytics script. Browser fixtures verified child switching, profile edits, and separate gift lists. The previous homepage is at `/opt/familypoints/backups/child-tabs-20261207-154807/index.html`.

## In-place project settings

Verified modal deletion confirmation and in-place project updates on 2026-12-07. The public homepage matched the local build (SHA256 `e4cc911e13fe1e9574dc9d04a253124b178670f4c3e39feccb5b5f6eaacf25eb`) after excluding the Cloudflare analytics script. Browser fixtures verified that cancellation leaves the item in place and confirmed deletions and edits stay in the current settings section. The previous homepage is at `/opt/familypoints/backups/parent-position-20261207-153706/index.html`.

## Larger and adjustable avatars

Verified larger home avatars and portrait positioning on 2026-12-07. The public homepage matched the local build (SHA256 `b6e4694fb0253c020ab11e59893d425351a6b88e7c4f4b66606693df493a0785`) after excluding the Cloudflare analytics script. Browser fixtures checked photo upload, positioning, persistent zoom and position, the 80 px avatar size, and the original border thickness. The previous homepage is at `/opt/familypoints/backups/avatar-edit-20261207-152921/index.html`.

## Compact project rows

Verified compact project rows on 2026-12-07. The public homepage matches the local build (SHA256 `9096f88144fd49a802ee65d60f2787a3739e92aa845ec3c3827c33fcd3d3ad18`) after excluding the Cloudflare analytics script. Browser fixtures verified single-line names, compact phone and tablet widths, touch sorting, and redemption. The previous homepage is at `/opt/familypoints/backups/compact-20261207-152322/index.html`.

## Stay in project settings when adding

Verified that adding an extra-points or penalty project keeps the current child settings list and leaves its cleared add form open. The public homepage matched the generated page (SHA256 `e3ec074d0629a2f039cef58f4db559fb86846c195f60ea7601fb4d2a23e2add8`) after excluding the Cloudflare analytics script. The previous homepage is at `/opt/familypoints/backups/add-project-20261207-151714/index.html`.

## Project sorting and penalties

Verified penalties, deletion confirmation, project sorting, and smaller button corners on 2026-12-07. The public homepage matched the generated page (SHA256 `a09855fd2af632f7e958138404ca99552cf0d2974d3f78e79aa8ddbce93581b1`) after excluding the Cloudflare analytics script. Browser fixtures verified touch drag, keyboard ordering, negative awards, cancellation, and deletion confirmation. The previous homepage is at `/opt/familypoints/backups/projects-20261207-151327/index.html`.

## Per-child gifts and prices

Verified per-child gift lists and prices on 2026-12-07. Public homepage SHA256 after excluding the Cloudflare analytics script is `55f5742167af88094bef0cd570b6519023994e4b3060674187e915fa0dd91d41`, matching the generated page. Browser fixtures verified distinct lists and prices on two devices, balance checks, checkout, and preservation of old receipts. The previous homepage is at `/opt/familypoints/backups/child-gifts-20261207-143946/index.html`.

## Direct task and bonus awards

Verified direct task and bonus awards on 2026-12-07. The public homepage matched the local build (SHA256 `4faffd83ad7434aa8bcccd85ffe52144d0f40e2312617aec4eb554b87c3a4eb1`) after excluding the Cloudflare analytics script. Browser fixtures verified immediate awards, undo, cross-device sync, weekly reset, and redemption. Legacy pending submissions count on their original date without rewriting stored history. The previous homepage is at `/opt/familypoints/backups/direct-credit-20261207-143706/index.html`.

## Parent verification window

Verified the 30-minute parent verification window on 2026-12-07. The public homepage matched the local build (SHA256 `8903aafe107733ec15a198a684f95484dbeee85a170ead3077238ef52cf2d7b6`) after excluding the Cloudflare analytics script. The browser fixture verified reuse after reload and the return of the password prompt at expiration. The previous homepage is at `/opt/familypoints/backups/auth-window-20261207-143212/index.html`.

## Weekly star reset

Verified the weekly redeemable-star reset on 2026-12-07. The public homepage matched the local build after excluding the Cloudflare analytics script (SHA256 `c9984234f7b9d3a08467e6d70902c683bbfb10788c4f604e9815a7ab88b6c5d0`). Simulated Sunday-to-Monday rollover confirmed zero balance at midnight Beijing time with no data deletion. Review and redemption fixtures passed. The previous homepage is at `/opt/familypoints/backups/weekly-stars-20261207-142715/index.html`.

## Manual star adjustments

Verified manual star adjustments on 2026-12-07. The public build matched the generated homepage after excluding the Cloudflare analytics script (SHA256 `34be996b7fc1484be33a4fc142b05929f9be0426c4d5fed1a795b1f8401d0a8f`). The browser fixture verified adding and removing a star, zero-balance protection, and adjustment history. The previous homepage is at `/opt/familypoints/backups/adjust-stars-20261207-142332/index.html`.

## Parent settings layout

Verified the condensed parent settings layout on 2026-12-05. Public homepage SHA256 after excluding the Cloudflare analytics script is `0ca6c04334f38f09e45c7c19dd8d1d1949ed2e5d733fbe43fd1cf00fc57fae02`, matching the local build. Phone and iPad fixtures passed settings category switching, task editing, review and bonus changes. The previous homepage is at `/opt/familypoints/backups/parent-layout-20261205-131615/index.html`.

## Child task switching and temporary stars

Verified child task switching and temporary stars on 2026-12-05. The public homepage matched the local build after excluding the Cloudflare analytics script (SHA256 `10d798198e335825a488512a39c432be892bb9d190b403127486f85535c7e3d9`). Browser fixtures confirmed child switching, immediate provisional stars, withdrawal and expiry on the next day. Provisional stars do not contribute to the redemption balance. The previous homepage is at `/opt/familypoints/backups/stars-20261205-125532/index.html`.

## Fixed navigation and review tab

Verified the fixed navigation, separate parent review tab, and modal password prompt on 2026-12-05. Public homepage SHA256 after excluding the Cloudflare analytics script is `12951ab35116de6cb2c1843a139bc4ba1f97f9c8ed43320c95f6da9ec835cfbd`, matching the local build. Phone and tablet browser fixtures passed the password prompt, review, and checkout flow. The previous homepage is at `/opt/familypoints/backups/fixed-nav-20261205-120333/index.html`.

## Inline feature navigation

Verified inline feature navigation on 2026-12-05. Public homepage SHA256 after excluding the Cloudflare analytics script is `efd7b307e6c47844a9ccf20849c92a77c5c9bde31dc236a7da2c952bbe417ea9`, matching the locally built `index.html`. Responsive navigation, return after saving, parent validation, and concurrent redemption passed in browser fixtures. The previous homepage is at `/opt/familypoints/backups/inline-panel-20261205-115803/index.html`.

## Bonus settings update

Verified the bonus settings update on 2026-12-05. The public homepage matched the generated `index.html` (SHA256 `c25bac69e849556c145c097f9225d6a01425b17a9b4c88784258fd08d7974078`) after excluding the Cloudflare analytics script. The browser fixture verified separate bonus lists, edits to one child's projects, and preservation of submitted scores. The previous homepage is at `/opt/familypoints/backups/bonus-settings-20261205-114149/index.html`.

## Palette update

Verified the palette update on 2026-12-05. The deployed homepage SHA256 is `56df7450556c8bd62bf69fbd81c3a3c22c6c844835b261bb683eac29abe970c8`. The public homepage matched the local build after excluding the Cloudflare analytics script. Responsive layout and the phone-to-iPad workflow passed with fixture data. The previous homepage is at `/opt/familypoints/backups/palette-20261205-113506/index.html`.

## Dashboard rollout

Verified the dashboard release at https://gao.aibosc.com on 2026-12-05. GitHub main commit `ba374005b24bad836c6dad511a00d9331cf9371e` builds the homepage with SHA256 `3ac2324d05860ca66b316705dba731c8684d5dd07ae27633edd4cff4478e11bf`. The public response matches after excluding the Cloudflare analytics script. The backend is active and the state endpoint returns 401 without authentication.

The homepage now uses the draft calendar, points cards, and inline daily task lists. The deployed artifact is `/srv/gao-site/index.html`. The prior homepage is backed up at `/opt/familypoints/backups/dashboard-20261205-112326/index.html`. This deployment replaced the homepage only.

## 2026-12-04 release

Verified 2026-12-04 at https://gao.aibosc.com. The deployed homepage has SHA256 `55f17f8c6531861bfca4aa41b2521dbbd5a45ae53db180ccb5bc4863cfcfb885`. The public response matched the built homepage byte for byte after removing the single Cloudflare analytics script inserted before the closing body tag.

Run `python -B build.py` in this directory to assemble the fixed seaside scene and the calendar, bonus, shop, rank, parent and layout modules. The previous homepage is at `/opt/familypoints/backups/modules-20261204-002826/index.html`. This release changed the homepage only. The existing family database and backend continue to serve the site.

The first visit and the parent control use the existing password. Signed-in children can submit daily tasks and six bonus activities, then redeem approved points for gifts. Rank uses approved earnings for the selected month. Parent task edits preserve the submitted name and score in both the calendar and review queue.

Module checks and the combined browser flow passed with synthetic data. Two separate browser sessions at 390 × 844 and 768 × 1024 submitted, approved, redeemed and reloaded records using a temporary SQLite database. Touch layout, scrolling, rotation and dialog closing were checked at phone and tablet sizes in Chromium. Physical iOS hardware remains unverified. Live checks verified the active service, an unauthenticated 401, login and a read of saved state.

## Earlier releases and installation notes

The notes below describe the versions deployed on 2026-12-03.

- Current homepage SHA256 `b39fd6162aff61736f788056f64f7fcbc875cede83484701e51bbabfe047a4d1`. Restored the horizontally scrollable full-month calendar with a month-only label. The shop opens without a second password and lists the gifts from parent settings. This release displays gifts without spending points. Backup `/opt/familypoints/backups/shop-20261203-144512/index.html`. Verified month navigation, gift listing, and no shop password in the UI fixture, plus public HTML bytes, login and state read. Touch scrolling has not been tested on a device.


- Bonus points update replaces the lottery entry and removes the game button. Current HTML SHA256 `5e06f22a498ca14828af08af893a6f7afc7fb1aaa3e92084fbecb3d9bc961fb5`. Backup `/opt/familypoints/backups/bonus-20261203-143344/index.html`. Verified public HTML bytes, live login/state read, and the bonus submit/duplicate/approve flow in the UI fixture without writing production test records.

- Current homepage SHA256 `929879693913a24a057089a4f6ee846bffbd7713106bfd57bb66ac4a8d4bccdc` matches the public response. Parent settings now use separate child and gift sections; each child's optional `avatarFrame` is stored in the existing state. Calendar avatars are 50 CSS pixels. Previous homepage backup: `/opt/familypoints/backups/parent-20261203-140626/index.html`. UI fixture verified navigation and frame persistence payload; public login/state read passed. Device layout has not been verified.

- The homepage has been restored to the Santa Monica Ferris wheel version from before scene rotation. The public HTTPS response matches the restored backup exactly, SHA256 `9479c41d8f8a1a2b6035e8cd2d63562a8c1846d0138267901770069b3c204870`. Login and data read passed after the restore. The rotation version is backed up under `/opt/familypoints/backups/rollback-20261203-135224`; its scene files are still available on the server.

- The visible heading and normal connection status are hidden. The browser tab title remains FamilyPoints. The month control sits between the child summaries. The UI check verifies the order and both names.

- Deployed HTML: `/srv/gao-site/index.html`.
- Source and service: `/opt/familypoints`; systemd `familypoints.service`, Python 3.12; runs as dedicated `familypoints` user.
- Persistent database: `/var/lib/familypoints/state.sqlite3`. Includes state, previous versions, hashed sessions and rate limits. No production test records inserted. Database was uninitialized at verification.
- Caddy routes only this site's `/api/*` to private bridge address `172.18.0.1:8766`. Docker bridge source range allowed to this destination/port in UFW and `/usr/local/sbin/prompt-firewall.sh`.
- Prior site and Caddy configuration: `/opt/familypoints/backups/20261203-114245`. Firewall backup: `/opt/familypoints/backups/prompt-firewall.before-familypoints.sh`.
- Local `index.html` is produced by `build.py` from the original uploaded HTML. `server.py` is the server source. Existing Git repository was not modified or committed.

## Validation

- `check.py` on VPS uses temporary database and loopback port 18766: password failure/success, unauthorized writes, save/read, stale-version rejection, persistence across process restart passed.
- `check-ui.cjs`: all three inline scripts parse; initial server state renders; all four protected entry handlers open password input. Uses minimal DOM fixture, not a browser layout check.
- `live-check.py`: actual public HTTPS password/session/state read and page title/order/removed calendar instructions passed. Uses browser User-Agent because Cloudflare rejected Python's default User-Agent before reaching application.
- Public state endpoint returns 401 without authentication; systemd service active. Browser visual and two-device user acceptance remain unverified.
- Initial Windows backend test hit connection reset; switched to isolated VPS test, which passed. Initial reverse-proxy test hit extra host firewall; resolved narrow internal rule, rechecked public path.

## User migration and limits

First authenticated browser seeds empty server state from its existing local state. Open the browser that holds actual records first. Old local data preserved under `kidpoints.v2.before-cloud`. Other devices subsequently load server state. Idle pages poll every five seconds, pausing during dialogs/saves. Conflicting writes are rejected and local pending state retained under timestamped unsynced keys; merge is manual, not automatic.

Login sessions last 30 days; protected feature entries require password again. Existing time-derived password retained (Asia/Shanghai, reversed HHMM, ±1 minute). This predictable password provides limited protection; it is not equivalent to a secret family password. Game and store remain existing placeholders. Lottery prototypes were not integrated.

Backups are on the same VPS and are not off-machine disaster recovery. Reverting website assets alone does not revert the database; preserve database and history before any rollback.
