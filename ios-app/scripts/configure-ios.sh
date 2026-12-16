#!/bin/sh
# Settings the generated Xcode project needs (run after `cap add ios`, on macOS):
# the sign-in return link, portrait only, no encryption export questions, and the Sign in with Apple entitlement.
set -e
cd "$(dirname "$0")/.."
PLIST=ios/App/App/Info.plist
PB=/usr/libexec/PlistBuddy
SCHEME=com.evravynstudios.tapguardians

$PB -c "Delete :CFBundleURLTypes" "$PLIST" 2>/dev/null || true
$PB -c "Add :CFBundleURLTypes array" "$PLIST"
$PB -c "Add :CFBundleURLTypes:0 dict" "$PLIST"
$PB -c "Add :CFBundleURLTypes:0:CFBundleURLName string $SCHEME" "$PLIST"
$PB -c "Add :CFBundleURLTypes:0:CFBundleURLSchemes array" "$PLIST"
$PB -c "Add :CFBundleURLTypes:0:CFBundleURLSchemes:0 string $SCHEME" "$PLIST"

$PB -c "Set :CFBundleDisplayName 'Tap Guardians'" "$PLIST" 2>/dev/null || $PB -c "Add :CFBundleDisplayName string 'Tap Guardians'" "$PLIST"
$PB -c "Delete :ITSAppUsesNonExemptEncryption" "$PLIST" 2>/dev/null || true
$PB -c "Add :ITSAppUsesNonExemptEncryption bool false" "$PLIST"
$PB -c "Delete :UIRequiresFullScreen" "$PLIST" 2>/dev/null || true
$PB -c "Add :UIRequiresFullScreen bool true" "$PLIST"
$PB -c "Delete :UISupportedInterfaceOrientations" "$PLIST" 2>/dev/null || true
$PB -c "Add :UISupportedInterfaceOrientations array" "$PLIST"
$PB -c "Add :UISupportedInterfaceOrientations:0 string UIInterfaceOrientationPortrait" "$PLIST"
$PB -c "Delete :UIStatusBarStyle" "$PLIST" 2>/dev/null || true
$PB -c "Add :UIStatusBarStyle string UIStatusBarStyleLightContent" "$PLIST"

cat > ios/App/App/App.entitlements <<'XML'
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
	<key>com.apple.developer.applesignin</key>
	<array>
		<string>Default</string>
	</array>
</dict>
</plist>
XML
# Point both build configurations of the app target at the entitlements file.
PBX=ios/App/App.xcodeproj/project.pbxproj
if ! grep -q "CODE_SIGN_ENTITLEMENTS" "$PBX"; then
  sed -i '' 's/\(PRODUCT_BUNDLE_IDENTIFIER = com.evravynstudios.tapguardians;\)/\1\
				CODE_SIGN_ENTITLEMENTS = App\/App.entitlements;/' "$PBX"
fi
grep -c "CODE_SIGN_ENTITLEMENTS" "$PBX"
echo "iOS project configured"
