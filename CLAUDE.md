# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

VaultUnlock is a React-based keypad unlock web application designed primarily for Raspberry Pi deployment but runs on any platform. It's a single-page application that simulates a vault/safe combination lock with an 8-digit code entry system.

## Development Commands

**Start dev server:**
```bash
npm run dev
```
Runs Vite dev server on port 5173 with hot module replacement.

**Build for production:**
```bash
npm run build
```
Outputs optimized production build to `dist/` directory.

**Preview production build:**
```bash
npm run preview
```

**Serve production build:**
```bash
serve -s dist -l 5173
```
Requires `serve` installed globally (`npm install -g serve`).

**Stop running server:**
```bash
pkill -f "serve -s dist"
```

## Architecture

**Tech Stack:**
- React 18 with Vite build tool
- TailwindCSS for styling (with PostCSS and Autoprefixer)
- No backend - purely client-side application
- LocalStorage for state persistence

**Single-Component Architecture:**
All components are defined in [src/App.jsx](src/App.jsx):
- `KeypadUnlockApp` - Main application component with state management
- `LogoBar` - Logo with long-press admin access
- `ResetBar` - Reset button visible after successful unlock
- `AuthModal` - Admin password authentication modal
- `AdminPanel` - Admin settings for changing combination
- `Field` - Reusable numeric input field component
- `useLongPress` - Custom hook for long-press interactions (1200ms default)

**State Management:**
- Uses React hooks (useState, useEffect, useRef, useMemo)
- Persistent storage via localStorage:
  - `secret_code` - The 8-digit unlock combination (default: "24681357")
  - `admin_password` - Admin panel password (default: "1234")

**Key Features:**
- 8-digit numeric combination lock
- Progressive masking of digits (800ms delay before masking)
- Long-press interactions for admin access and reset
- Hash-based routing (`#admin` URL fragment for admin mode)
- Audio feedback on incorrect code (`/safe-locked.mp3`)
- Visual feedback via background color changes (black → green on success, red on error)
- Auto-reset after 5 seconds on incorrect code

## File Structure

```
/
├── src/
│   ├── App.jsx         # All React components and logic
│   ├── main.jsx        # React app entry point
│   └── index.css       # Tailwind directives and global styles
├── public/
│   ├── trend.png       # Logo image
│   └── safe-locked.mp3 # Audio played on incorrect code
├── index.html          # HTML entry point
├── vite.config.js      # Vite configuration
├── tailwind.config.js  # Tailwind configuration
└── postcss.config.js   # PostCSS configuration
```

## Important Constants

In [src/App.jsx](src/App.jsx):
- `DEFAULT_CODE = "24681357"` - Default combination if none set
- `DEFAULT_ADMIN = "1234"` - Default admin password
- `MASK_DELAY_MS = 800` - Delay before masking entered digits
- `STORAGE_KEY = "secret_code"` - localStorage key for combination
- `ADMIN_KEY = "admin_password"` - localStorage key for admin password

## Raspberry Pi Deployment

The app is designed to run on Raspberry Pi 5 using the provided deployment script:
- Port 5173 is the standard port
- Uses `serve` to host the static build
- Systemd service for auto-start on boot (see [INSTALL_AND_RUN.md](INSTALL_AND_RUN.md))

## Admin Access

Two ways to access admin mode:
1. Long-press (1200ms) on the logo at the top
2. Navigate to `#admin` URL fragment

Admin panel allows changing the 8-digit combination by providing:
- Current code (must match existing)
- New code (8 digits)
- Confirm new code (must match new code)

## Testing Considerations

When testing or debugging:
- Check browser console for audio playback errors
- localStorage can be inspected/cleared via browser DevTools
- Timers and refs are cleaned up on component unmount
- All numeric inputs are validated with regex `/^[0-9]{8}$/`
