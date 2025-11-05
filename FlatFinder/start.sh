#!/bin/bash

echo "🚀 FlatFinder - Starting servers..."
echo ""

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "❌ Node.js не встановлений!"
    echo ""
    echo "Встанови Node.js:"
    echo "1. Відкрий https://nodejs.org/"
    echo "2. Завантаж LTS версію"
    echo "3. Встанови та перезапусти Terminal"
    echo ""
    exit 1
fi

echo "✅ Node.js встановлений: $(node --version)"
echo "✅ npm встановлений: $(npm --version)"
echo ""

# Check if backend dependencies are installed
if [ ! -d "server/node_modules" ]; then
    echo "📦 Встановлюю залежності бекенду..."
    cd server
    npm install
    cd ..
    echo ""
fi

# Start backend
echo "🔧 Запускаю бекенд на порту 3001..."
cd server
npm run start &
BACKEND_PID=$!
cd ..

# Wait a bit for backend to start
sleep 3

# Check if backend is running
if curl -s http://localhost:3001/api/health > /dev/null; then
    echo "✅ Бекенд запущено!"
else
    echo "⚠️  Бекенд може не запуститися. Перевір термінал."
fi

echo ""
echo "🌐 Запускаю фронтенд на порту 8080..."
echo ""
echo "✅ Сервери запущені!"
echo ""
echo "📱 Відкрий браузер: http://localhost:8080"
echo ""
echo "Натисни Ctrl+C, щоб зупинити сервери"

# Start frontend
python3 -m http.server 8080

# Cleanup on exit
kill $BACKEND_PID 2>/dev/null







