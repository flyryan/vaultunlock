#!/usr/bin/env bash
set -e

PROJECT_DIR="$HOME/keypad-unlock"
REPO_URL="${1:-}"
PORT="${PORT:-5173}"

echo "🚀 Updating apt packages..."
sudo apt update -y

# Ensure dependencies
if ! command -v node >/dev/null 2>&1; then
  echo "📦 Installing Node and npm..."
  sudo apt install -y nodejs npm
fi

if ! command -v git >/dev/null 2>&1; then
  echo "📦 Installing git..."
  sudo apt install -y git
fi

mkdir -p "$PROJECT_DIR"

# Clone or create
if [ -n "$REPO_URL" ]; then
  echo "🔁 Cloning $REPO_URL..."
  if [ -d "$PROJECT_DIR/.git" ]; then
    cd "$PROJECT_DIR"
    git pull --rebase
  else
    git clone "$REPO_URL" "$PROJECT_DIR"
    cd "$PROJECT_DIR"
  fi
else
  echo "🆕 No repo URL provided — creating new Vite React app..."
  cd "$HOME"
  npm create vite@latest keypad-unlock -- --template react
  cd "$PROJECT_DIR"
fi

echo "⚙️ Installing project dependencies..."
npm install

# Tailwind setup (if not already configured)
if [ ! -f tailwind.config.js ]; then
  echo "🎨 Adding TailwindCSS..."
  npm install -D tailwindcss postcss autoprefixer
  npx tailwindcss init -p
  sed -i 's|"./index.html"|"./index.html", "./src/**/*.{js,jsx,ts,tsx}"|' tailwind.config.js
  echo '@tailwind base;
@tailwind components;
@tailwind utilities;' > src/index.css
fi

# Build for production
echo "🏗️ Building app..."
npm run build

# Install serve if missing
if ! command -v serve >/dev/null 2>&1; then
  echo "📦 Installing serve..."
  sudo npm install -g serve
fi

# Run app in background (or restart existing)
echo "🌐 Serving on port $PORT..."
cd "$PROJECT_DIR"
nohup serve -s dist -l "$PORT" > "$PROJECT_DIR/server.log" 2>&1 &

echo "✅ App running at: http://localhost:$PORT"
echo "To stop: pkill -f 'serve -s dist'"
