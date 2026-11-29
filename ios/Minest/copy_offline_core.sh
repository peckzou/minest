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
    [ -e "$dst" ] && continue
    if [ -f "$REPO/$src" ]; then
        mkdir -p "$(dirname "$dst")"
        cp "$REPO/$src" "$dst"
        n=$((n + 1))
    else
        missing=$((missing + 1))
    fi
done < "$LIST"
echo "✅ [copy_offline_core.sh] $n core files copied into the app ($missing listed but not in the repository)"
