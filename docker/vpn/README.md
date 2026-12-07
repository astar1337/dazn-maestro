# VPN exits

One WireGuard config per market: `de.conf`, `pl.conf`, `uk.conf` (all gitignored).
The env file picks one with `VPN_CONF=./docker/vpn/de.conf`.

**Why a VPN sidecar and not an HTTP proxy.** The emulator's `-http-proxy` only covers
HTTP(S). DNS and UDP (QUIC) can still leave through the host's real IP and leak
your location. A WireGuard container with the emulator in its network namespace
routes everything.

**Getting blocked.** DAZN, like other streaming services, blocks known VPN and
datacenter IP ranges. If the app shows a VPN/proxy error while the region gate passes,
the exit is detected. Use residential or company infrastructure in that country.

**Accounts.** An IP alone doesn't give you a market. Use a test account registered
in the same country, or EU portability gives you the home-country catalogue.

**Terms.** Getting around geo restrictions breaches DAZN's consumer terms. Use
company test accounts with approval, not personal subscriptions.
