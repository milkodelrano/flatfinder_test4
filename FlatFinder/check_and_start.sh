#!/bin/bash

echo "🔍 Перевірка Node.js..."
echo ""

# Check if Node.js is installed
if command -v node &> /dev/null; then
    NODE_VERSION=$(node --version)
    NPM_VERSION=$(npm --version)
    echo "✅ Node.js встановлений: $NODE_VERSION"
    echo "✅ npm встановлений: $NPM_VERSION"
    echo ""
    
    # Check if backend dependencies are installed
    if [ ! -d "server/node_modules" ]; then
        echo "📦 Встановлюю залежності бекенду..."
        cd server
        npm install
        cd ..
        echo ""
    fi
    
    # Check if backend is already running
    if curl -s http://localhost:3001/api/health > /dev/null 2>&1; then
        echo "✅ Бекенд вже запущено на http://localhost:3001"
    else
        echo "🚀 Запускаю бекенд..."
        cd server
        npm run start &
        BACKEND_PID=$!
        cd ..
        
        # Wait for backend to start
        echo "⏳ Чекаю, поки бекенд запуститься..."
        sleep 4
        
        # Check if backend started successfully
        if curl -s http://localhost:3001/api/health > /dev/null 2>&1; then
            echo "✅ Бекенд успішно запущено!"
        else
            echo "⚠️  Бекенд може ще запускатися. Перевір термінал."
        fi
    fi
    
    echo ""
    echo "🌐 Frontend доступний на: http://localhost:8080"
    echo ""
    echo "✅ Все готово! Тепер можеш шукати квартири з реальними даними!"
    echo ""
    
else
    echo "❌ Node.js не встановлений!"
    echo ""
    echo "📖 Інструкції:"
    echo "1. Відкрий файл: INSTALL_NODE_SIMPLE.md"
    echo "2. Або перейди на: https://nodejs.org/"
    echo "3. Завантаж LTS версію та встанови"
    echo "4. Перезапусти Terminal"
    echo "5. Запусти цей скрипт знову: ./check_and_start.sh"
    echo ""
    exit 1
fi







