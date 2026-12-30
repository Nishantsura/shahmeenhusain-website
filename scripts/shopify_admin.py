import json, os, sys, time, urllib.request, urllib.parse, urllib.error
"""Admin API transport. The Dev Dashboard app mints a 24-hour token per run
from the client id and secret in .env.local — Shopify closed admin-created
custom apps on 1 Jan 2026, so there is no durable `shpat_` token to keep.

    set -a && . ./.env.local && set +a
"""
STORE = os.environ["SHOPIFY_STORE_DOMAIN"]
VER = os.environ.get("SHOPIFY_API_VERSION", "2024-10")
ENDPOINT = f"https://{STORE}/admin/api/{VER}/graphql.json"
_tok = None
def token():
    global _tok
    if _tok: return _tok
    cache = os.path.join(os.environ.get("CATALOGUE_WORK", "/tmp/shahmeen-catalogue"),
                         ".admin-token")
    os.makedirs(os.path.dirname(cache), exist_ok=True)
    if os.path.exists(cache) and time.time() - os.path.getmtime(cache) < 20*3600:
        _tok = open(cache).read().strip(); return _tok
    body = urllib.parse.urlencode({
        "client_id": os.environ["SHOPIFY_CLIENT_ID"],
        "client_secret": os.environ["SHOPIFY_CLIENT_SECRET"],
        "grant_type": "client_credentials"}).encode()
    req = urllib.request.Request(f"https://{STORE}/admin/oauth/access_token", data=body,
        headers={"Content-Type": "application/x-www-form-urlencoded"})
    with urllib.request.urlopen(req, timeout=60) as r:
        d = json.loads(r.read().decode())
    _tok = d["access_token"]; open(cache, "w").write(_tok)
    print(f"[minted token, {d.get('expires_in','?')}s]", file=sys.stderr)
    return _tok
def gql(query, variables=None, tries=6):
    body = json.dumps({"query": query, "variables": variables or {}}).encode()
    for a in range(tries):
        req = urllib.request.Request(ENDPOINT, data=body, headers={
            "Content-Type": "application/json", "X-Shopify-Access-Token": token()})
        try:
            with urllib.request.urlopen(req, timeout=120) as r:
                d = json.loads(r.read().decode())
        except urllib.error.HTTPError as e:
            if e.code in (429, 500, 502, 503, 504) and a < tries-1:
                time.sleep(2*(a+1)); continue
            raise RuntimeError(f"HTTP {e.code}: {e.read().decode()[:600]}")
        if d.get("errors"):
            msg = json.dumps(d["errors"])
            if "Throttled" in msg and a < tries-1: time.sleep(3*(a+1)); continue
            raise RuntimeError(msg[:800])
        return d["data"]
    raise RuntimeError("retries exhausted")
