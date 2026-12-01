#!/bin/sh
# Minest offline · the "core" pack goes into the app (DOCS/offline-v1.md): every file listed in offline-core.txt
# (url path <TAB> repository file, written by tools/offline/build_manifest.py) is copied from the repository into the
# app bundle at its URL path, so minest://app serves it with no network from the first start.
# Called at the end of copy_badges.sh (the "Copy Badge Resources" build phase). A file already in the bundle (the
# badge resources, the app's own pages) is left as it is.
set -e
DEST="${TARGET_BUILD_DIR}/${UNLOCALIZED_RESOURCES_FOLDER_PATH}"
REPO="${PROJECT_DIR}/../.."
LIST="${PROJECT_DIR}/offline-core.txt"
if [ ! -f "$LIST" ]; then echo "⚠️ [copy_offline_core.sh] no $LIST — run tools/offline/build_manifest.py"; exit 0; fi
n=0; missing=0
TAB="$(printf '\t')"
while IFS="$TAB" read -r url src; do
    [ -z "$url" ] && continue
    case "$url" in *..*|/*) continue ;; esac
    dst="$DEST/$url"
    # already there and not older than the repository's copy: left as it is. (It used to skip anything already there,
    # so an incremental build kept an old offline-manifest.json — one still listing a file the site does not have.)
    [ -e "$dst" ] && ! [ "$REPO/$src" -nt "$dst" ] && continue
    if [ -f "$REPO/$src" ]; then
        mkdir -p "$(dirname "$dst")"
        cp "$REPO/$src" "$dst"
        n=$((n + 1))
    else
        missing=$((missing + 1))
    fi
done < "$LIST"
echo "✅ [copy_offline_core.sh] $n core files copied into the app ($missing listed but not in the repository)"

# The app's own pages stay on file:// (their localStorage is too big to move to a new origin, DOCS/offline-v1.md), so
# their site URLs go through minest://app instead: https://minest-app.vercel.app/<path> → minest://app/<path> in the
# bundled top-level pages, for <path> empty, ending in "/" or in a file extension — files and the "file: → Vercel"
# prefixes — never api/, and not page links people share (/iphone, /web?from=app). Only the copy in the app changes.
r=0
for page in "$DEST"/*.html; do
    [ -f "$page" ] || continue
    grep -q 'https://minest-app\.vercel\.app/' "$page" || continue
    perl -pi -e 's{https://minest-app\.vercel\.app/([^\x27"\s)<>\x60\\]*)}{ my $p = $1; ($p !~ m{^api/} && ($p eq "" || $p =~ m{/$} || $p =~ m{\.\w{2,5}([?#].*)?$})) ? "minest://app/$p" : "https://minest-app.vercel.app/$p" }ge' "$page"
    r=$((r + 1))
done
echo "✅ [copy_offline_core.sh] site URLs → minest://app in $r bundled pages"
