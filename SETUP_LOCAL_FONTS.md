# Setting Up Local Fonts

## Option 1: Use System Fonts (Recommended - No Downloads Needed)

The current setup uses system fonts as fallbacks, which work immediately without any font files. This is the simplest approach.

## Option 2: Download and Use Local Font Files

If you want to use specific fonts (like Inter and JetBrains Mono), follow these steps:

### Step 1: Download Fonts

1. **Inter Font** (for sans-serif):
   - Download from: https://rsms.me/inter/
   - Or use Google Fonts: https://fonts.google.com/specimen/Inter
   - Extract and convert to WOFF2 format

2. **JetBrains Mono** (for monospace):
   - Download from: https://www.jetbrains.com/lp/mono/
   - Extract and convert to WOFF2 format

### Step 2: Create Fonts Directory

```bash
mkdir -p public/fonts
```

### Step 3: Place Font Files

Place the following font files in `public/fonts/`:
- `Inter-Regular.woff2`
- `Inter-Medium.woff2`
- `Inter-SemiBold.woff2`
- `Inter-Bold.woff2`
- `JetBrainsMono-Regular.woff2`
- `JetBrainsMono-Medium.woff2`
- `JetBrainsMono-Bold.woff2`

### Step 4: Convert Fonts to WOFF2 (if needed)

If you have TTF/OTF files, convert them using:
- Online tool: https://cloudconvert.com/ttf-to-woff2
- Or use `woff2` command-line tool

## Option 3: Use System Fonts Only (Current Setup)

The current configuration will use system fonts as fallbacks, which means:
- ✅ No external requests
- ✅ Fast loading
- ✅ Works offline
- ✅ Professional appearance

The system font stack includes:
- **Sans-serif**: -apple-system, BlinkMacSystemFont, Segoe UI, Roboto, etc.
- **Monospace**: ui-monospace, SFMono-Regular, Menlo, Monaco, etc.

## Current Status

The app is now configured to use local fonts with system font fallbacks. If you don't add font files, it will automatically use the system fonts, which look great and load instantly.

