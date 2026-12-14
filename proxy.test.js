const test = require("ava");
const fs = require("fs-extra");
const path = require("path");

// Cloudflare can only proxy these record types.
// MX, NS, SRV, CAA and TXT are always DNS-only.
const proxyableRecords = ["A", "AAAA", "CNAME"];

// Root domains that must NEVER be proxied.
// space.nx.kg is hosted on deSEC, which has no Cloudflare-style proxy.
let nonProxiableDomains = ["space.nx.kg"];

const domainsPath = path.resolve("domains");
const files = fs.readdirSync(domainsPath).filter(f => f.endsWith(".json"));

test("Cloudflare Proxy Configuration Validation", (t) => {
    if (files.length === 0) {
        t.pass("No domain files found.");
        return;
    }

    files.forEach((file) => {
        const data = fs.readJsonSync(path.join(domainsPath, file));

        if (data.proxied !== true) {
            // Proxy is off (or not set): nothing to validate.
            t.pass();
            return;
        }

        // 1. The root domain must support proxying
        t.false(
            nonProxiableDomains.includes(data.domain),
            `${file}: '${data.domain}' does not support proxying (it uses deSEC). Set "proxied" to false.`
        );

        // 2. At least one proxyable record must exist
        const recordKeys = Object.keys(data.records || {});
        const hasProxyable = recordKeys.some(key => proxyableRecords.includes(key));
        t.true(
            hasProxyable,
            `${file}: Proxy is enabled but no proxyable records (A, AAAA, CNAME) were found.`
        );
    });
});
