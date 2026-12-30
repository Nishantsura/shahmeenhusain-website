"""Put the client's own photographs on the products that have a Drive folder.

The import took its pictures from the old store's CDN, because that was the
only source for the 26 outfits with no folder. For the 19 keepers whose Drive
folder holds more frames than the old product page did, the client's set is
the fuller one — Anvi Lehenga Set has 15 against 4.

The lead image is chosen by eye, not by filename: the folders are camera
sequence numbers (IMG_4351, DSC04944) and carry no view in the name, so
FRONT below records which frame is the full-length front view. The doc asks
for that frame first and alt text of "<product name>, <view>".

New media go on before the old come off, so a failure leaves the product with
too many photographs rather than none.

    set -a && . ./.env.local && set +a
    python3 -I scripts/swap-drive-photos.py [--dry-run] [--only SH-096]
"""
import argparse, json, os, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from shopify_admin import gql

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, "scripts", "data")
WORK = os.environ.get("CATALOGUE_WORK", "/tmp/shahmeen-catalogue")

# Drive serves a link-shared file here. w2048 is a web master at ~0.5 MB
# rather than the 8 MB original, and still large enough for Shopify's zoom.
DRIVE_IMG = "https://lh3.googleusercontent.com/d/{id}=w2048"

# 1-based index of the full-length front view in each folder, read off a
# contact sheet of that folder. 1 where the shoot already opens on it.
FRONT = {"SH-033": 1, "SH-050": 1, "SH-052": 1, "SH-053": 3, "SH-057": 3,
         "SH-058": 1, "SH-060": 2, "SH-061": 1, "SH-065": 10, "SH-066": 3,
         "SH-068": 5, "SH-069": 1, "SH-073": 4, "SH-076": 4, "SH-091": 6,
         "SH-096": 5, "SH-097": 10, "SH-098": 2, "SH-099": 1}

M_CREATE = """mutation($id:ID!,$media:[CreateMediaInput!]!){
  productCreateMedia(productId:$id, media:$media){
    media{... on MediaImage{id status}} mediaUserErrors{field message} }}"""
M_DELETE = """mutation($id:ID!,$ids:[ID!]!){
  productDeleteMedia(productId:$id, mediaIds:$ids){
    deletedMediaIds mediaUserErrors{field message} }}"""
Q_MEDIA = """query($id:ID!){ product(id:$id){ title
  media(first:60){ nodes{ ... on MediaImage{ id status alt image{url} } } } } }"""


def media_of(pid):
    return gql(Q_MEDIA, {"id": pid})["product"]["media"]["nodes"]


def ready(pid, want, tries=40):
    """Shopify processes an uploaded image asynchronously; deleting the old
    ones before the new are READY would leave the product briefly bare."""
    for _ in range(tries):
        got = [m for m in media_of(pid) if m["id"] in want]
        if all(m["status"] == "READY" for m in got) and len(got) == len(want):
            return True
        if any(m["status"] == "FAILED" for m in got):
            raise RuntimeError(f"{pid}: Shopify failed to process an image")
        time.sleep(3)
    return False


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--dry-run", action="store_true")
    ap.add_argument("--only", action="append", default=[])
    a = ap.parse_args()

    plan = json.load(open(os.path.join(WORK, "plan.json")))
    files = json.load(open(os.path.join(DATA, "drive-files.json")))
    codes = [c for c in sorted(FRONT) if not a.only or c in a.only]

    for code in codes:
        k = plan["keep"][code]
        pid, title = k["id"], k["title"]
        shots = list(files[code])
        i = FRONT[code] - 1
        shots = [shots[i]] + shots[:i] + shots[i + 1:]
        before = media_of(pid)
        payload = [{"originalSource": DRIVE_IMG.format(id=s["id"]),
                    "mediaContentType": "IMAGE",
                    "alt": f"{title}, {'front view' if n == 0 else f'view {n + 1}'}"}
                   for n, s in enumerate(shots)]
        print(f"{code} {title[:42]:42} {len(before):2} old -> {len(payload):2} from Drive"
              f"  (front = frame {FRONT[code]})")
        # Already swapped: the alt text is this script's own and the count
        # matches. Without this a second run re-uploads every frame.
        if ([m["alt"] for m in before] == [m["alt"] for m in payload]):
            print("   already on Drive photographs, nothing to do"); continue
        if a.dry_run:
            continue
        d = gql(M_CREATE, {"id": pid, "media": payload})["productCreateMedia"]
        if d["mediaUserErrors"]:
            raise RuntimeError(json.dumps(d["mediaUserErrors"]))
        new = {m["id"] for m in d["media"]}
        if not ready(pid, new):
            print("   !! still processing, old images left in place"); continue
        old = [m["id"] for m in before]
        if old:
            d = gql(M_DELETE, {"id": pid, "ids": old})["productDeleteMedia"]
            if d["mediaUserErrors"]:
                raise RuntimeError(json.dumps(d["mediaUserErrors"]))
        print(f"   {len(new)} ready, {len(old)} old removed")


main()
