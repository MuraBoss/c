const fs = require('fs');
const path = require('path');

// Read the current package.json
const packageJsonPath = path.join(__dirname, 'package.json');
const packageJson = require(packageJsonPath);

// Update dependencies
const updatedDependencies = {
  ...packageJson.dependencies,
  // Core & Navigation
  "@react-navigation/native": "^6.1.7",
  "@react-navigation/stack": "^6.5.0",
  "react-native-gesture-handler": "~2.15.0",
  "react-native-reanimated": "~3.5.0",
  "react-native-screens": "~3.24.0",
  "react-native-safe-area-context": "^4.7.1",
  "react-native-svg": "^13.15.0",
  
  // Expo Modules
  "expo": "~49.0.0",
  "expo-av": "~14.0.0",
  "expo-haptics": "~12.0.0",
  "expo-auth-session": "~4.4.0",
  "expo-web-browser": "~12.2.0",
  "expo-image-picker": "~14.2.0",
  "expo-constants": "~15.3.0",
  
  // UI & Components
  "react-native-modal": "^14.1.1",
  "@react-native-community/slider": "~4.3.0",
  "axios": "^1.5.0",
  "react-native-keyboard-aware-scroll-view": "^0.9.6",
  
  // Feeds & Media
  "react-native-video": "^6.0.2",
  "react-native-youtube-iframe": "^2.1.1",
  "react-native-fast-image": "^9.0.0",
  
  // State & Storage
  "@react-native-async-storage/async-storage": "~1.22.0",
  "firebase": "^11.4.0",
  
  // Optional / Enhancements
  "react-native-linear-gradient": "^2.6.2",
  "react-native-reanimated-carousel": "^2.6.0"
};

// Update package.json
packageJson.dependencies = updatedDependencies;

// Write the updated package.json back to disk
fs.writeFileSync(
  packageJsonPath,
  JSON.stringify(packageJson, null, 2) + '\n',
  'utf-8'
);

console.log('✅ package.json has been updated with the latest dependencies!');
console.log('\n📝 Next steps:');
console.log('1. Run: npm install');
console.log('2. Run: npx expo prebuild');
console.log('3. Run: npx expo doctor');
console.log('4. Run: npx expo start');
