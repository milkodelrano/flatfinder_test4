#!/bin/bash

echo "🔧 Встановлення Node.js..."
echo ""

# Check if Homebrew is installed
if ! command -v brew &> /dev/null; then
    echo "📦 Встановлюю Homebrew (потрібен для встановлення Node.js)..."
    echo ""
    echo "⚠️  Встановлення Homebrew потребує пароль адміністратора"
    echo "    Введи пароль, коли система попросить"
    echo ""
    
    # Install Homebrew
    /bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
    
    # Add Homebrew to PATH for Apple Silicon Macs
    if [[ -f "/opt/homebrew/bin/brew" ]]; then
        echo 'eval "$(/opt/homebrew/bin/brew shellenv)"' >> ~/.zprofile
        eval "$(/opt/homebrew/bin/brew shellenv)"
    fi
    
    echo ""
    echo "✅ Homebrew встановлено!"
    echo ""
else
    echo "✅ Homebrew вже встановлений"
    echo ""
fi

# Check if Node.js is already installed
if command -v node &> /dev/null; then
    echo "✅ Node.js вже встановлений: $(node --version)"
    echo "✅ npm встановлений: $(npm --version)"
    echo ""
    read -p "Перевстановити Node.js? (y/N): " -n 1 -r
    echo ""
    if [[ ! $REPLY =~ ^[Yy]$ ]]; then
        echo "Скасовано."
        exit 0
    fi
fi

# Install Node.js
echo "📦 Встановлюю Node.js через Homebrew..."
brew install node

echo ""
echo "✅ Node.js встановлено!"
echo ""
echo "Перевірка версій:"
node --version
npm --version
echo ""
echo "🎉 Готово! Тепер можеш запустити бекенд."
echo ""
echo "Наступний крок:"
echo "  cd server && npm install && npm run start"







