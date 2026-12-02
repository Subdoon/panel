# Production panel

GitHub Actions runs the locked pnpm install, ESLint, the Node tests and the Vite build on pull requests and pushes to main. Production receives the exact static artifact built by that run. A manual dispatch on main retries deployment.

The VPS serves the SPA with Caddy. Install panel.caddy under /etc/caddy/sites.d/ and import /etc/caddy/sites.d/*.caddy from the host Caddyfile. The panel uses same-origin /api/ requests. The proxy sends these and /storage/ through /etc/caddy/subdoon-api-proxy, the shared upstream installed by the API deployment. The API and panel switch to the verified release together.

Create a dedicated unprivileged panel-deploy user. Give it ownership of /srv/subdoon-panel and its releases directory. Keep release.py and check.sh root-owned and executable under /usr/local/lib/subdoon-panel. Authorize the dedicated CI public key with the following prefix:

```text
restrict,command="/usr/local/lib/subdoon-panel/release.py"
```

In the GitHub production environment, allow deployments from the main branch only. Set the PANEL_HOST variable, the PANEL_DEPLOY_KEY secret and a pinned PANEL_KNOWN_HOST secret for that host. The release command verifies the archive checksum and current main commit, activates the bundle by replacing a symlink, and checks the login page, a real JavaScript asset, API settings and the protected profile route. A failed activation restores the preceding release. The previous successful bundle remains available for open tabs. Revert the frontend commit on main for a deliberate rollback.
