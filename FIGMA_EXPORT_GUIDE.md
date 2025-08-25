# Figma Asset Export Guide for chiMMi

## 🎯 Figma Link
https://www.figma.com/design/PzC70xFwegGVJ2x4RIH8R4/chiMMi?node-id=578-5325&t=5B5xQyF56xGVRJ3s-1

## 📋 Export Checklist

### App Icons & Branding
- [ ] **App Icon** → Export as PNG (1024x1024) → Save as `assets/icon.png`
- [ ] **Splash Screen** → Export as PNG (1284x2778) → Save as `assets/splash.png`
- [ ] **Adaptive Icon** → Export as PNG (1024x1024) → Save as `assets/adaptive-icon.png`
- [ ] **Favicon** → Export as PNG (48x48) → Save as `assets/favicon.png`

### Chi-Chi Assets
- [ ] **Chi-Chi Avatar** → Export as PNG/SVG → Save as `assets/chichi/avatar.png`
- [ ] **Chi-Chi Expressions** → Export mood variations → Save as `assets/chichi/moods/`
- [ ] **Chi-Chi Animations** → Export frames if available

### UI Icons & Elements
- [ ] **Mood Icons** (chill, deep, romance, etc.) → Export as SVG → Save as `assets/icons/moods/`
- [ ] **Navigation Icons** → Export as SVG → Save as `assets/icons/nav/`
- [ ] **Social Icons** (like, comment, share) → Export as SVG → Save as `assets/icons/social/`
- [ ] **Gift Icons** (candy, flowers, dragon, etc.) → Export as PNG → Save as `assets/icons/gifts/`

### Fonts
- [ ] **Inter Regular** → Download → Save as `assets/fonts/Inter-Regular.ttf`
- [ ] **Inter Medium** → Download → Save as `assets/fonts/Inter-Medium.ttf`
- [ ] **Inter Bold** → Download → Save as `assets/fonts/Inter-Bold.ttf`

### Backgrounds & Patterns
- [ ] **Neon Gradients** → Export as PNG/SVG → Save as `assets/backgrounds/`
- [ ] **Mood Backgrounds** → Export variations → Save as `assets/backgrounds/moods/`

## 🛠 Export Instructions

### Step 1: Select Assets
1. Open the Figma file
2. Navigate to the specific frames/components
3. Select the asset you want to export

### Step 2: Export Settings
1. Look for the "Export" panel on the right sidebar
2. Choose format:
   - **PNG** for photos, complex graphics, app icons
   - **SVG** for simple icons, logos
3. Set size (use 1x, 2x, 3x for different densities)

### Step 3: Download & Organize
1. Click "Export [Asset Name]"
2. Download to your computer
3. Move to the appropriate folder in the project

## 📁 Folder Structure
```
assets/
├── icon.png
├── splash.png
├── adaptive-icon.png
├── favicon.png
├── fonts/
│   ├── Inter-Regular.ttf
│   ├── Inter-Medium.ttf
│   └── Inter-Bold.ttf
├── chichi/
│   ├── avatar.png
│   └── moods/
├── icons/
│   ├── moods/
│   ├── nav/
│   ├── social/
│   └── gifts/
└── backgrounds/
    └── moods/
```

## 🎨 Design Specifications

### Colors (from your prompts)
- Primary: #DA1F62 (Pink)
- Secondary: #8A2BE2 (Purple)
- Accent: #4ECDC4 (Teal)
- Background: #1a1a2e (Dark Blue)
- Text: #FFFFFF (White)

### Typography
- Font Family: Inter
- Body: Inter-Regular
- Usernames/IDs: Inter-Medium
- Headings: Inter-Bold

## ⚡ Quick Start After Export
1. Replace placeholder files with exported assets
2. Run `npm install` to install dependencies
3. Run `npm start` to launch the app
4. Test on iOS/Android simulator

## 🔧 Alternative: Figma Dev Mode
If you have Figma Dev Mode access:
1. Switch to Dev Mode in the file
2. Select elements to get exact CSS properties
3. Copy colors, spacing, and measurements
4. Export assets with proper naming
