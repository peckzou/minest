#!/bin/sh
set -e
echo "📦 [copy_badges.sh] Copying badge resources into App Bundle..."
DEST="${TARGET_BUILD_DIR}/${UNLOCALIZED_RESOURCES_FOLDER_PATH}"
mkdir -p "$DEST"
if [ -d "${PROJECT_DIR}/BadgeResources" ]; then
    cp -R "${PROJECT_DIR}/BadgeResources/"* "$DEST/"
    echo "✅ [copy_badges.sh] Badge resources copied successfully to $DEST"
else
    echo "⚠️ [copy_badges.sh] BadgeResources directory not found at ${PROJECT_DIR}/BadgeResources"
fi

# Minest offline: the core pack (DOCS/offline-v1.md)
if [ -f "${PROJECT_DIR}/copy_offline_core.sh" ]; then sh "${PROJECT_DIR}/copy_offline_core.sh"; fi
