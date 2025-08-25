#!/bin/bash

# Navigate to project root
cd "$(dirname "$0")"

echo "🚀 Starting dependency update for chiMMi app..."

echo "\n📦 Removing existing node_modules and package-lock.json..."
rm -rf node_modules/
rm -f package-lock.json

# Core & Navigation
echo "\n🔧 Installing Core & Navigation dependencies..."
npm install @react-navigation/native@^6.1.7
npm install @react-navigation/stack@^6.5.0
npm install react-native-gesture-handler@~2.15.0
npm install react-native-reanimated@~3.5.0
npm install react-native-screens@~3.24.0
npm install react-native-safe-area-context@^4.7.1
npm install react-native-svg@^13.15.0

# Expo Modules
echo "\n📱 Installing Expo modules..."
npx expo install expo@~49.0.0
expo install expo-av@~14.0.0
expo install expo-haptics@~12.0.0
expo install expo-auth-session@~4.4.0
expo install expo-web-browser@~12.2.0
expo install expo-image-picker@~14.2.0
expo install expo-constants@~15.3.0

# UI & Components
echo "\n🎨 Installing UI & Components..."
npm install react-native-modal@^14.1.1
expo install @react-native-community/slider@~4.3.0
npm install axios@^1.5.0
npm install react-native-keyboard-aware-scroll-view@^0.9.6

# Feeds & Media
echo "\n📺 Installing Feeds & Media dependencies..."
npm install react-native-video@^6.0.2
npm install react-native-youtube-iframe@^2.1.1
npm install react-native-fast-image@^9.0.0

# State & Storage
echo "\n💾 Installing State & Storage dependencies..."
expo install @react-native-async-storage/async-storage@~1.22.0
npm install firebase@^11.4.0

# Optional / Enhancements
echo "\n✨ Installing optional enhancements..."
npm install react-native-linear-gradient@^2.6.2
npm install react-native-reanimated-carousel@^2.6.0

# Clean up and verify
echo "\n🧹 Cleaning up and verifying installation..."
npx expo prebuild
npx expo doctor

echo "\n✅ Dependency update completed!"
echo "\n📝 Next steps:
1. Test the app thoroughly on both iOS and Android
2. Check for any deprecation warnings
3. Update any code affected by breaking changes
4. Run the app using: npx expo start"
