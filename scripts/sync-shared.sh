#!/usr/bin/env bash
# Copies the website's data code (types + lib) into src/shared, unchanged.
# The app then talks to Supabase exactly like the website does.
# Usage: bash scripts/sync-shared.sh [path-to-zivofly-website-repo]
set -euo pipefail
WEB="${1:-../zivofly}"
DEST="src/shared"
mkdir -p "$DEST/lib"
cp "$WEB/src/types.ts" "$DEST/types.ts"
for f in api clientBackend supabaseService channels hiddenInboxConversations hiddenInboxMessages knowledgeChunker fileTextExtractor; do
  cp "$WEB/src/lib/$f.ts" "$DEST/lib/$f.ts"
done
mkdir -p "$DEST/data" "$DEST/hooks"
cp "$WEB/src/data/"*.ts "$DEST/data/"
cp "$WEB/src/hooks/useGoogleSelectedResources.ts" "$DEST/hooks/"
# Google's file picker only runs in a web browser. On phones, picking opens the website instead.
sed 's/^export async function openGooglePicker(/async function openGooglePickerInBrowser(/; s/^export function loadGooglePickerApi(/function loadGooglePickerApiInBrowser(/' \
  "$WEB/src/lib/googlePicker.ts" > "$DEST/lib/googlePicker.ts"
cat >> "$DEST/lib/googlePicker.ts" <<'TS'

// --- Phone version (added by scripts/sync-shared.sh) ---
export function loadGooglePickerApi(): Promise<void> {
  return Promise.resolve();
}
export async function openGooglePicker(_params: {
  accessToken: string;
  apiKey?: string | null;
  clientId?: string | null;
  appId?: string | null;
  initialView?: GooglePickerInitialView;
}): Promise<GooglePickerOpenResult> {
  void openGooglePickerInBrowser;
  void loadGooglePickerApiInBrowser;
  const { openWebsite } = await import('../../lib/website');
  await openWebsite('/agents');
  return { cancelled: true, files: [] };
}
TS
# supabaseClient.ts is NOT copied: the app has its own (phone storage instead of browser storage).
# Phone names for two website-only things.
sed -i "s/from 'sonner'/from 'sonner-native'/" "$DEST/hooks/"*.ts "$DEST/lib/"*.ts
sed -i "s/import\.meta\.env/(process.env as any)/g" "$DEST/lib/"*.ts
echo "Synced website code into $DEST"
