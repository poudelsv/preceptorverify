# Run PreceptorVerify on your always-on Mac

This version needs no ChatGPT hosting, cloud database, paid AI API, or Docker. It uses Node.js 24+, SQLite, and local file storage. Browser OCR and the existing public directory still work. Accounts have separate private workspaces; team co-editing is not implemented.

## 1. Install and start locally

On the Mac that will host it, install Node.js 24 LTS from https://nodejs.org/ and Git if needed (macOS may offer Command Line Tools when you first use Git).

In Terminal:

```sh
git clone https://github.com/poudelsv/preceptorverify.git
cd preceptorverify
npm ci
npm run build
cp .env.example .env
npm run selfhost:user -- your-email@example.com
npm start
```

Replace the example email with yours. The account command asks for a hidden password of at least 12 characters. Open http://127.0.0.1:8080, choose Applications & Sheets, and sign in. Stop the foreground server with Control-C before installing automatic startup below. There is no default password or public account registration.

## 2. Share it free with Tailscale Funnel

Tailscale's Personal plan is free for eligible personal use. Funnel provides a `https://device.tailnet.ts.net` address; website visitors do not need to join Tailscale or install it. A domain purchase is unnecessary. Check current plan eligibility if operating this for a university or organization: https://tailscale.com/pricing . Funnel has non-configurable bandwidth limits and should be evaluated against your document workload: https://tailscale.com/docs/features/tailscale-funnel .

On macOS, Funnel requires an open-source Tailscale variant. The Homebrew CLI/service variant is one option (do not install it alongside a different Tailscale variant). See https://tailscale.com/docs/concepts/macos-variants for supported variants. With Homebrew already installed:

```sh
brew install tailscale
sudo brew services start tailscale
tailscale up
```

Follow the login URL. Then enable Funnel:

```sh
tailscale funnel --bg 8080
```

Follow any displayed authorization link to enable Funnel/HTTPS. Copy the exact HTTPS website address it prints. In the project's `.env`, replace `PUBLIC_URL=http://127.0.0.1:8080` with that address, with no trailing path. Do not change PORT. The app checks the configured hostname and Origin and uses secure session cookies on HTTPS. After switching, use the HTTPS address for the website; the local HTTP address will intentionally reject a different hostname.

Start the application again with `npm start`, and test that HTTPS address in a private browser window or on a phone using cellular data. Home and licensing are public; Applications and Files require an account. Funnel terminates public HTTPS and proxies to the loopback-only app. It does not replace the application's login.

Funnel background settings persist, but Tailscale must be running and authenticated. Check with `tailscale funnel status`. Stop public sharing with `tailscale funnel --https=443 off`. Changing the machine/tailnet name may change the address; update PUBLIC_URL and restart if it does.

### Free temporary alternative

If your use is not eligible for Tailscale's free plan, Cloudflare Quick Tunnels provide a free, account-free testing link:

```sh
brew install cloudflared
cloudflared tunnel --url http://127.0.0.1:8080
```

Put its printed HTTPS URL into PUBLIC_URL and restart the app. Keep the tunnel running. This URL changes on tunnel restart and has testing limits, so it is not the persistent 24/7 recommendation. A regular Cloudflare Tunnel can use an existing domain, but buying a new domain would not be completely free. Official documentation: https://developers.cloudflare.com/cloudflare-one/networks/connectors/cloudflare-tunnel/do-more-with-tunnels/trycloudflare/ .

## 3. Start automatically on macOS

After configuring PUBLIC_URL and stopping any foreground `npm start`:

```sh
npm run selfhost:install
```

This installs a per-user LaunchAgent, restarts on failure, and keeps the Mac awake while the app is running. It starts after the hosting user signs in; it does not run before sign-in after a reboot. Keep the Mac connected to power and internet. A closed laptop lid can still sleep; leave it open or use an appropriate supported always-on setup. Tailscale's background service must also stay active. Do not move the checkout or Node executable after installing; rerun the installer if you do.

Logs: `~/Library/Logs/PreceptorVerify/`.

Stop the app:

```sh
launchctl bootout gui/$(id -u)/org.preceptorverify.server
```

Start it again: `npm run selfhost:install`. Disable future automatic startup by removing `~/Library/LaunchAgents/org.preceptorverify.server.plist` after stopping it.

## Accounts, backups, and updates

Create another account, or reset an existing account's password, from the hosting Mac:

```sh
npm run selfhost:user -- person@example.com
```

Resetting a password invalidates that account's sessions. There is no email password recovery service. Sessions expire after 12 hours; login attempts are globally limited to 10/minute on this small-host deployment.

The `data/` directory contains the database, password hashes, sessions and original uploaded documents. It is excluded from Git and never publicly served. Enable FileVault and limit access to the hosting Mac. A new self-hosted installation starts empty; existing ChatGPT-hosted accounts, records and documents are not transferred automatically. XLSX export/import transfers sheet values; originals must be downloaded and uploaded separately, and comments/evidence need a dedicated migration if required.

For a consistent backup, stop the application with the command above, copy the entire `data/` directory to a secure external backup, then restart. Keep the `.env` configuration separately. To restore, stop the app and restore that complete directory, preserving file permissions. Do not copy just the SQLite file while the app is running; its WAL may contain recent changes. Verify a restored copy before relying on a backup.

For updates: stop the app, make a backup, run `git pull --ff-only`, `npm ci`, `npm test`, `npm run build`, then `npm run selfhost:install`. SQL migrations run once on startup and preserve existing records. Keep the same DATA_DIR so records remain available.

Before relying on the public link, test sign-in/out, a synthetic PDF upload, sheet editing, file preview, and restart persistence. No automatic licensing-board verification is claimed by this deployment.
