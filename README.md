# Board Game Score

[![Security checks](https://github.com/yioda/boardgame-score/actions/workflows/security-pages.yml/badge.svg?branch=main)](https://github.com/yioda/boardgame-score/actions/workflows/security-pages.yml)

A mobile-friendly scorekeeper for **Sea Salt & Paper** and **Flip 7**, with a
Traditional Chinese interface. Enter each player's round score and let the app
track totals and progress toward the target.

Built with plain HTML, CSS, and JavaScript. No build step, runtime dependencies,
account, or backend is required. It can be installed on an iPhone as a
Progressive Web App (PWA).

## Current features

| Feature | Sea Salt & Paper | Flip 7 |
| --- | --- | --- |
| Players | 2–4 | 2–12 |
| Default target | 40 / 35 / 30 points for 2 / 3 / 4 players | 200 points |
| Custom player names and target | Yes | Yes |
| Direct score entry and − / + buttons | Yes | Yes |
| Totals and target progress | Yes | Yes |
| Undo the latest round | Yes | Yes |
| Current-game round history display | Not yet | Yes |

- Each score button adjusts the round input by 1, with a minimum of 0.
- Round scores are calculated by the players; the app does not calculate card
  effects or validate game rules.
- Each game saves its current state separately in browser local storage.
- Tapping a score field (round score or target) selects its contents so typing
  always replaces the value; the − / + buttons keep fine adjustments.
- Each player card carries a distinct accent color by seat position.
- Player cards use two columns on screens at least 360 CSS pixels wide, falling
  back to one column on narrower screens.
- Light and dark appearances follow the device's system setting automatically.
- The home page and both games are available offline after initial preparation.
- Starting a new game requires confirmation and clears the current scores and
  round history. There is no completed-game archive yet.

## How to use

1. Select a game from the home page.
2. Set the player count, names, and target before starting.
3. After everyone finishes a round, enter each player's score directly or adjust
   it with **− / +**. Enter `0` for a bust in Flip 7.
4. Tap the button to add the round scores. Inputs reset to zero, and totals update.
5. Use **Undo** to remove the most recently recorded round if needed.

Reaching the target displays a milestone; it does not automatically archive the
game or prevent further score entry. For Flip 7, finish scoring the entire round
before comparing totals.

## Preview locally

From the project directory, with Python 3 installed:

```sh
python3 -m http.server 8765
```

Open <http://localhost:8765/> on the same computer.

Service workers require HTTPS or a trusted local origin such as `localhost`.
A plain HTTP LAN address can preview the page but will not enable the PWA's
offline service worker. On an iPhone, `localhost` refers to the phone itself,
not your computer.

## Deploy with GitHub Pages

GitHub Pages can host this project without a build step. Deployment is handled by
`.github/workflows/security-pages.yml` and requires the security job to pass
first. The following steps use a public repository and a branch named `main`.

1. Create a GitHub repository, for example `boardgame-score`.
2. Upload the project files to the repository's root, keeping this structure:

   ```text
   .github/
     codeql.yml
     scripts/
       check-codeql.cjs
     workflows/
       security-pages.yml
   index.html
   app.css
   score-input.js
   pwa.js
   sw.js
   manifest.webmanifest
   icons/
     apple-touch-icon.png
     icon-192.png
     icon-512.png
     icon.svg
   sea-salt/
     index.html
   flip7/
     index.html
   tests/
     app.test.cjs
     security.test.cjs
   README.md
   ```

   Upload the **contents** of the project folder, not an extra enclosing folder.
   Include the hidden `.github/` directory and the tests: the workflow needs
   them. Do not upload local Git metadata, credentials, `.security-tools/`,
   `.security-reports/`, or `_site/`.

3. In the repository, open **Settings → Pages**.
4. Under **Build and deployment → Source**, choose **GitHub Actions**.
   Do not use **Deploy from a branch**, which bypasses this scan-before-deploy
   workflow.
5. This workflow uses CodeQL advanced setup. If CodeQL default setup is already
   enabled, switch to advanced setup before running this workflow. Code scanning
   must be available for the repository; this configuration is intended for a
   public repository.
6. Review changes in a pull request targeting `main`. After the checks pass,
   merge the approved changes to `main`. The resulting push runs checks again
   and deploys only if they all pass. For the first setup, or to retry, use
   **Actions → Security checks → Run workflow** with the `main` branch selected.
7. Wait for the deployment to complete and open the URL shown in Pages settings.
   For a typical project repository, it is:

   ```text
   https://<username>.github.io/<repository>/
   ```

   Replace `<username>` and `<repository>` with your actual values. Enable
   **Enforce HTTPS** when available and use the HTTPS URL.

Relative asset paths and the service worker support both domain-root hosting and
project subdirectories such as `/boardgame-score/`. Other HTTPS static hosts,
including Netlify and Cloudflare Pages, can serve the same files.

The published site is accessible to others. Player names and scores stay on each
device; the app does not upload them to GitHub.

## Security checks and deployment policy

The workflow runs on pushes and pull requests to `main`, on a weekly schedule,
and when manually requested.

| Check | Deployment requirement |
| --- | --- |
| Node.js tests | All tests must pass |
| Gitleaks | No detected secrets in current files or fetched Git history |
| CodeQL JavaScript/TypeScript, including HTML scripts | No findings from the security-extended suite |
| SARIF gate | Reports must be present and valid, with no reported execution errors or findings |

CodeQL results are uploaded to **Security → Code scanning**. A successful scan
execution alone is not enough: the separate SARIF gate rejects **every finding**,
including low-severity and suppressed findings. Missing reports and scanner
failures also prevent deployment. Gitleaks output is redacted in workflow logs.
CodeQL is configured to include compact/minified JavaScript so the games'
inline scripts are not skipped because of their formatting.

- Pull requests and scheduled runs scan only; they never deploy.
- Only successful push or manual runs on `main` can deploy.
- The deploy job checks out the same revision that was scanned, and uploads
  only website assets, not tests, documentation, Git metadata, or scan reports.
- Third-party Actions are pinned to full commit SHAs. The Gitleaks release
  archive is pinned and verified against its SHA-256 checksum before execution.
- Checkout does not persist Git credentials. Pages write permission and the OIDC
  token are limited to the deploy job; scanning has no Pages write permission.
- Runs use GitHub-hosted runners and `pull_request`, not `pull_request_target`.
- New commits on the same ref are serialized to avoid an older run overtaking a
  newer deployment.

The README badge shows the latest workflow status on `main`, not a GitHub
security certification or a guarantee that the app has no vulnerabilities.
Click it to inspect the run and commit. It may show no status until the first
run, and a deployment failure also makes the workflow fail. A failed scan leaves
the previously published site in place; it does not take the site offline.

For stronger enforcement, configure a branch ruleset for `main` that requires
pull requests and the **Security checks** status check, disallows force pushes,
and restricts bypasses. In the `github-pages` environment, restrict deployments
to `main`. Repository administrators can still change workflows and settings;
the workflow cannot prevent deliberate administrative bypasses.

No runtime package dependencies are currently used, so there is no `npm audit`
step. Keep Action pins, the scanner release, and CodeQL tooling up to date.
These automated checks do not replace code review or device testing.

## Install on iPhone

1. Open the deployed **HTTPS home page in Safari**.
2. Wait for the home page to confirm that offline preparation is complete.
3. Tap **Share → Add to Home Screen**. If shown, enable **Open as Web App**,
   then tap **Add**.
4. Launch the home-screen icon while online and wait for offline readiness there
   as well.
5. Turn on airplane mode and try opening both games to verify offline use.

Installing does not require App Store submission or an Apple Developer account.
Menu labels may vary with the iOS version.

If offline preparation fails, stay online and reopen the page. Check that the
site uses HTTPS and that all files in the deployment structure are present.

## Data storage and limitations

- Scores, names, and current-game history are stored locally in each browser/app,
  not in the repository or on the hosting service.
- Do not assume Safari data transfers into the installed web app.
- There is no account, cross-device sync, completed-game archive, or export/import.
- Clearing website/app data, removing the installed app, or browser storage
  eviction may cause data loss.
- Changing the host or using a different browser can make previous scores
  unavailable. Do not rely on this app as the only record of important results.

GitHub Pages hosts the application files; it is **not a backup of your scores**.

## Updating a deployed PWA

1. Whenever a precached file changes, increment `VERSION` in `sw.js`.
2. Deploy the updated files together, keeping their paths unchanged.
3. Open the app while online so the browser can download the new service worker
   and its cached files.
4. Close all app windows and browser tabs using that installation, then reopen
   to activate the downloaded update.

The service worker waits rather than forcing a reload during a game. Cache
updates do not intentionally clear local score storage. Updating only this
README does not require a cache version change.

## Verification

With a current Node.js version that supports the built-in test runner:

```sh
node --test tests/*.test.cjs
```

The tests cover score-button behavior, page asset links, PNG icon dimensions,
service-worker caching at both root and subdirectory paths, and the CodeQL
deployment gate, including failure cases.

For a local security check, install Gitleaks and the CodeQL CLI from their
official releases, verify their checksums, then scan the current files and full
Git history. Analyze the website with the same security-extended suite and run
the gate on the resulting SARIF reports:

```sh
gitleaks dir --no-banner --redact .
gitleaks git --no-banner --redact --log-opts="--all" .
node .github/scripts/check-codeql.cjs <results-directory>/*.sarif
```

Use `actionlint` to validate `.github/workflows/security-pages.yml`. Keep local
tools and reports in the ignored `.security-tools/` and `.security-reports/`
directories, and exclude those directories from local source scans. Never
commit secret-containing reports or credentials. CodeQL's CI integration and
Pages deployment still need to be verified by a real GitHub Actions run.

Also verify touch controls, score persistence after reloading, undo, and offline
navigation in a browser. Check installation and airplane-mode behavior on an
actual iPhone: Chromium device emulation is not a substitute for iPhone Safari.

## Roadmap — not implemented

The following are planned ideas, not currently available features or delivery
commitments:

- [ ] Display current-game round history for Sea Salt & Paper.
- [ ] Add an explicit action to finish and save a game.
- [ ] Archive completed games with timestamps, player names, totals, rankings,
      and round details.
- [ ] Browse and delete archived games from the home page.
- [ ] Export and import JSON backups for recovery or moving to another device.
