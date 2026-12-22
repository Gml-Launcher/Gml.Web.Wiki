---
sidebar_position: 1
---

# GNU/Linux

This guide installs Gml.Backend on GNU/Linux and makes the dashboard available over HTTPS.

:::tip Best choice for beginners
For your first installation on a dedicated VPS, **we recommend `global` mode**. Gml Manager starts the services; the bundled Angie proxy configures HTTPS, obtains a Let's Encrypt certificate and renews it automatically. We recommend using a domain. Prepare its DNS records and make ports 80/443 reachable from the internet.

A fresh VPS with a public IPv4 address and no existing websites or web proxy is the simplest setup. If nginx, Caddy, Traefik or another proxy already serves websites on the server, choose `external` and connect GML to that existing configuration.
:::

## Choose a mode

Expand the relevant guide. **`global`** configures HTTPS automatically on a dedicated server; **`external`** connects GML to your existing proxy.

:::info Default mode
A new installation proposes **`external`**. For the recommended automatic HTTPS setup, explicitly select **`2` / `global`** in the menu or pass `--proxy-mode global`.
:::

<details>
<summary>global — automatic HTTPS (recommended for beginners)</summary>

```text
User → https://gml.example.com:443 → Angie → dashboard / API / skins
```

Angie binds public TCP ports **80 and 443**, obtains a Let's Encrypt certificate for the configured domain or public IP address. It redirects HTTP requests to HTTPS and uses port 80 for certificate validation and renewal.

Use this mode when GML is the main web service on a dedicated server. Other applications can use other ports, but nginx, Apache, Caddy or another container must not occupy 80/443. The standard configuration serves a single domain or public IP address.

## Requirements for `global`

### Server and access

- GNU/Linux with `root` access or `sudo`. Gml Manager supports Debian, Ubuntu, Fedora, Alpine Linux, Arch Linux and their derivatives.
- A public address that accepts incoming TCP connections. For a domain, you need an IPv4 address and an A record.
- Internet access to download the installer, packages and Docker images. Allow outbound HTTPS to GitHub, GHCR, Let's Encrypt, public IP detection services, and Google/Cloudflare public DNS-over-HTTPS services, with working DNS resolution.
- An empty or nonexistent installation directory, `/srv/gml` by default. Use **update** for an existing installation instead of installing again into an occupied directory.
- Docker Engine and the Compose plugin. Gml Manager installs Docker if needed; it also needs permission to install system packages.

For beginners, a VPS with a public IPv4 address directly assigned to the server is easiest. A server behind a router needs TCP 80/443 port forwarding; CGNAT without incoming access cannot support this setup.

<details id="domain-and-dns" className="install-address-option install-address-option--recommended">
<summary>Domain and DNS (recommended)</summary>

Prepare a domain or subdomain, such as **`gml.example.com`**, and access to its DNS records. Replace this example with your own domain throughout the guide.

For a domain installation, enter **`gml.example.com`** without `https://`, a port, a path or a trailing dot. Use a fully qualified hostname. The installer rejects `localhost`, wildcards and names containing underscores. Use the ASCII Punycode form (`xn--…`) for an internationalized domain.

Configure DNS:

1. Create an **A record** pointing to your server's public IPv4. Within the `example.com` zone, the record name is usually `gml`; some DNS panels require the full name.
2. If the name has multiple A records, every address must point to this server. Remove old or unrelated addresses: the installer rejects any A record that differs from its detected public IPv4.
3. **AAAA is optional.** Keep it only if this server has working public IPv6 with ports 80/443 reachable over IPv6. Otherwise, remove AAAA for this name. Every existing AAAA must match the server's public IPv6.
4. For Cloudflare, select **DNS only**, shown as a gray cloud. Cloudflare can remain your DNS provider, but its proxy and similar CDN proxying are unsupported by the current `global` workflow: DNS must return the server's own address.
5. Wait for public DNS to update. A local `/etc/hosts` entry does not replace public DNS; the installer queries A/AAAA through public resolvers.

If your zone has restrictive [CAA records](https://letsencrypt.org/docs/caa/), they must permit Let's Encrypt issuance. You do not need to change CAA if no such restrictions exist.

</details>

<details id="public-ip-address-without-a-domain" className="install-address-option">
<summary>Public IP address without a domain</summary>

You can use a public IPv4 or IPv6 address in `global` mode. **We recommend using a domain** so that the dashboard URL can stay the same if the server IP changes.

Make TCP ports 80 and 443 reachable from the internet at the selected address. Angie automatically obtains and renews a short-lived Let's Encrypt certificate for that IP address.

Enter the bare address in the interactive installer or pass it to `--domain`. Replace the documentation addresses below with your server's public IP.

| Address type | Installer argument | Dashboard URL |
| --- | --- | --- |
| IPv4 | `--domain 192.0.2.10` | `https://192.0.2.10` |
| IPv6 | `--domain 2001:db8::10` | `https://[2001:db8::10]` |

Enter IPv6 without brackets in the installer and enclose it in square brackets in the URL.

</details>

### Ports and firewalls

**TCP 80 and 443 must both be free on the server and reachable from the internet.** Check the OS firewall, VPS provider firewall/security group and any router. Opening Linux firewall rules does not remove a provider-side block. The installer’s local port availability check also does not establish reachability from the internet.

Port 80 handles [Let's Encrypt HTTP-01 validation](https://letsencrypt.org/docs/challenge-types/), which requires that specific port. Keep port 80 open after installation for renewals and HTTP → HTTPS redirects, following [Let's Encrypt's recommendation](https://letsencrypt.org/docs/allow-port-80/).

Inspect listening processes:

```bash
sudo ss -ltnp '( sport = :80 or sport = :443 )'
```

Before a new `global` installation, neither port should have a listener. If Docker is already installed, also inspect published container ports:

```bash
sudo docker ps --format 'table {{.Names}}\t{{.Ports}}'
```

If an existing website needs these ports, choose `external`. On a fresh server, identify and disable any unnecessary conflicting service specifically; do not stop all containers or web servers indiscriminately.

### Recommended UFW setup for beginners

On a dedicated VPS, beginners should **configure UFW themselves** to manage the host firewall. Gml Manager checks the configured address and occupied ports but does not configure firewall rules for you.

Allow three inbound TCP ports:

- **22 — SSH:** remote access for installation, updates and administration. Allow it **before enabling UFW** to preserve access.
- **80 — HTTP:** Angie redirects visitors to HTTPS, and Let's Encrypt uses this port to validate the configured address. Keep it open after installation.
- **443 — HTTPS:** encrypted access to the GML dashboard, API and skins at the configured address.

For a **fresh VPS with the standard SSH port 22**:

```bash
sudo ufw default deny incoming
sudo ufw default allow outgoing
sudo ufw allow 22/tcp
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw enable
sudo ufw status verbose
```

The commands block unapproved inbound connections and allow outbound traffic, add SSH/HTTP/HTTPS exceptions, enable UFW and display its status. Confirm the `ufw enable` prompt after checking your SSH exception. Expect `Status: active` and `ALLOW` rules for your SSH port, 80 and 443.

**If SSH uses another port, replace `22/tcp` with your actual port before `ufw enable`.** Keep the current SSH session open and verify access through a second session after enabling the firewall. Allow any other required service ports on an existing server.

UFW does not replace your VPS provider's firewall: allow SSH and TCP 80/443 there too.

## Install `global` step by step

Gml Manager prepares the required tools and checks the configured address and occupied ports. If you use a domain, set up its DNS records with your provider first. Configure your firewall rules before starting the gml manager.

### 1. Start Gml Manager

Recommended interactive command:

```bash
curl -sSL https://raw.githubusercontent.com/Gml-Launcher/Gml.Backend/refs/heads/master/installer/gml-manager.sh | sudo sh
```

When already logged in as `root`, omit `sudo`:

```bash
curl -sSL https://raw.githubusercontent.com/Gml-Launcher/Gml.Backend/refs/heads/master/installer/gml-manager.sh | sh
```

The manager asks for language, action, directory, proxy settings and version. Choose:

1. Action **`1` — install**.
2. Directory **`/srv/gml`**, unless you need another location. It must be empty or nonexistent.
3. Mode **`2` — `global`**.
4. Your domain, such as **`gml.example.com`**, or your public IPv4 or IPv6 address, without protocol or path.
5. Read the [Let's Encrypt terms](https://letsencrypt.org/repository/) and answer **`y`** if you accept them. Acceptance is required to enable this mode.
6. The latest suggested stable version. New installations support **`v2026.2`** and newer, plus `master` and `dev`; beginners should use a stable release.

The installer checks the configured address and available ports, prepares Docker Compose and `.env`, generates a security key, downloads images and starts services. Angie requests the certificate automatically. You do not need to install Certbot, copy certificates manually or write an nginx configuration for this setup.

The installer waits for the certificate and checks it through a local HTTPS connection with validation of the configured name or IP and the certificate chain. This can take several minutes. Wait for the success message and dashboard URL; a running container alone does not establish successful certificate issuance.

### 2. Install with explicit parameters

After meeting the requirements, you can supply the installation parameters directly:

```bash
curl -sSL https://raw.githubusercontent.com/Gml-Launcher/Gml.Backend/refs/heads/master/installer/gml-manager.sh | sudo sh -s -- install --dir /srv/gml --proxy-mode global --domain gml.example.com --accept-acme-terms
```

Replace `gml.example.com` with your domain or public IP address. `--accept-acme-terms` records your acceptance of the Let's Encrypt terms. The manager selects the latest stable tag by default.

:::info Command difference
`install --dir /srv/gml` **without** `--proxy-mode global` creates an `external` installation. Automatic HTTPS requires the global parameters shown above.
:::

### 3. Open the dashboard and verify HTTPS

Open the HTTPS URL the installer reports, for example **`https://gml.example.com`**. A redirect to `/mnt` is expected until initial setup is complete. Follow the dashboard setup wizard.

From your laptop/pc or another machine outside the server, check the configured address. Replace `gml.example.com` in the examples with your domain or IP.

```bash
curl -I http://gml.example.com/
curl -I https://gml.example.com/
curl https://gml.example.com/health
```

Expected results:

- HTTP returns **308** with `Location: https://gml.example.com/`.
- HTTPS establishes a trusted TLS connection; the page may return 2xx or redirect to setup/authentication.
- `/health` returns **200** when the API is working.

## Troubleshoot `global`

### DNS mismatch or CDN proxying

For `has no DNS A record` or `DNS A ... points to ...`, compare all A records with the server's public IPv4. Remove unrelated addresses, disable Cloudflare/CDN proxying and wait for public DNS updates. For AAAA errors, fix IPv6 or remove the unused record.

`Unable to query public DNS` means the installer could not query public DNS over HTTPS. Check server egress and DNS resolution; editing `/etc/hosts` does not repair that check.

### Port 80 or 443 is occupied

`TCP port ... is already in use` indicates a listener conflict. Use the `ss` and `docker ps` commands in the requirements section. Choose `external` if an existing website needs the ports.

### Certificate issuance failed

For `Timed out waiting for a valid Let’s Encrypt certificate`, check inbound TCP 80 at the configured address, provider firewall rules and the container's outbound access to Let's Encrypt. For a domain, also check A/AAAA records. For direct IP access, verify that the address is public and the selected version supports IP certificates. Inspect logs for the certificate authority's reason:

```bash
cd /srv/gml
sudo docker compose ps -a
sudo docker compose logs --tail 200 gml-web-proxy
```

If logs report CAA restrictions or issuance limits, address that cause before retrying. Repeated reinstallations do not fix DNS or blocked ports. See [Let's Encrypt's domain validation documentation](https://letsencrypt.org/docs/challenge-types/) for validation failures.

For a failed new installation where the manager already created `/srv/gml/docker-compose.yml` and `/srv/gml/.env`, restart the created stack after correcting DNS/network issues:

```bash
cd /srv/gml
sudo docker compose up -d
sudo docker compose logs --tail 200 gml-web-proxy
```

Then repeat the external HTTP, HTTPS and `/health` checks above. `up -d` starts containers without waiting for a certificate as Gml Manager does. Do not rerun `install` into a nonempty directory or delete data to fix DNS.

### Containers run but the dashboard is unavailable

Check HTTPS at the configured address from an external machine. If `/health` fails, inspect the API:

```bash
cd /srv/gml
sudo docker compose logs --tail 100 gml-web-api
```

If the browser reports a certificate name mismatch, open the exact domain or IP configured for `global`. If the domain serves another website, check DNS and which server actually receives ports 80/443.


</details>

<details>
<summary>external — behind an existing proxy</summary>

```text
User → your HTTPS nginx / Caddy / Traefik → Angie over HTTP:5003 → GML services
```

GML exposes its HTTP entry point on `PORT_GML_FRONTEND`, **5003** by default. Your outer proxy accepts domain requests on 80/443, obtains and renews the certificate, and forwards requests to GML. Bundled Angie still routes them between the services.

Choose this mode for an existing website host, an existing HTTPS setup or custom routing. Without an outer proxy, the dashboard is available over HTTP, for example `http://SERVER_IP:5003`; this mode does not configure automatic public HTTPS.

## Configure `external`

Select **`1` — `external`** during interactive installation, or supply explicit parameters:

```bash
curl -sSL https://raw.githubusercontent.com/Gml-Launcher/Gml.Backend/refs/heads/master/installer/gml-manager.sh | sudo sh -s -- install --dir /srv/gml --proxy-mode external
```

Open `http://SERVER_IP:5003` or point your outer proxy to this HTTP entry point. A proxy on the same host typically uses `http://127.0.0.1:5003`. In a separate container, `127.0.0.1` refers to that container itself; use a host address/network reachable from it.

Configure the outer proxy to:

- serve HTTPS and renew the domain certificate;
- forward the whole site to GML's HTTP entry point, including API and skins;
- support WebSocket with `Upgrade` / `Connection` headers for `/ws*`;
- pass the original `Host`, `X-Forwarded-Proto`, `X-Real-IP` and a correct `X-Forwarded-For`.

`external` trusts metadata supplied by the outer proxy. That proxy must form trusted forwarding headers; restrict network access to GML's HTTP entry point to the outer proxy. The outer proxy manages the certificate in this mode.


</details>

## Update or change modes

Use the existing installation directory. An ordinary update preserves the current mode when `--proxy-mode` is omitted:

```bash
curl -sSL https://raw.githubusercontent.com/Gml-Launcher/Gml.Backend/refs/heads/master/installer/gml-manager.sh | sudo sh -s -- update --dir /srv/gml
```

To switch **from `external` to `global`**, first meet all global requirements, including free ports 80/443 and direct DNS if you use a domain. Then run:

```bash
curl -sSL https://raw.githubusercontent.com/Gml-Launcher/Gml.Backend/refs/heads/master/installer/gml-manager.sh | sudo sh -s -- update --dir /srv/gml --proxy-mode global --domain gml.example.com --accept-acme-terms
```

To switch **from `global` to `external`**:

```bash
curl -sSL https://raw.githubusercontent.com/Gml-Launcher/Gml.Backend/refs/heads/master/installer/gml-manager.sh | sudo sh -s -- update --dir /srv/gml --proxy-mode external
```

This transition restores the HTTP entry point to port 5003; your outer proxy must serve HTTPS after the switch. To change the domain or public IP in `global`, repeat the first `update --proxy-mode global` command with the new value for `--domain`. Prepare DNS only if the new address is a domain.

Without `--version`, update selects the latest stable release, so changing modes can also update services. Pass the current tag explicitly to retain it. The manager separately asks permission to overwrite its managed `docker-compose.yml`, even with command-line parameters; review your customizations before accepting.

Back up your data before updating. The manager downloads images before stopping the old stack, but container switching causes an interruption. If the new configuration fails to start or obtain its certificate during an update, the manager attempts to restore the previous Compose, `.env` and stack. This does not replace backups. A certificate failure during a **new installation** stops the newly created stack and reports an error.

For an installation created by the [legacy installer](https://github.com/Gml-Launcher/Gml.Backend.Installer), point Gml Manager to the existing directory when updating. `global` requires an Angie proxy image with HTTPS/ACME; the legacy YARP proxy does not support this mode.

## Other ways to run GML

If Gml Manager does not suit your system, follow [manual installation](install-source). For development on your laptop without Docker, use the [Rider/Visual Studio or script guide](development).

More information: [Gml.Backend repository](https://github.com/Gml-Launcher/Gml.Backend).
