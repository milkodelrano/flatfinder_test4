# 🚀 Швидкий старт

## ✅ Frontend вже запущено!
Відкрий браузер: **http://localhost:8080**

## 📦 Встановлення Node.js (для повної функціональності)

### Крок 1: Завантаж Node.js
1. Відкрий: **https://nodejs.org/**
2. Натисни **"Download Node.js (LTS)"**
3. Завантаж файл `.pkg` для macOS

### Крок 2: Встанови Node.js
1. Відкрий завантажений `.pkg` файл
2. Натисни "Continue" → "Continue" → "Agree" → "Install"
3. Введи пароль адміністратора
4. Дочекайся завершення встановлення

### Крок 3: Перезапусти Terminal
- Закрий поточний Terminal
- Відкрий новий Terminal
- Виконай: `node --version` (має показати версію, наприклад v20.x.x)

### Крок 4: Запусти бекенд

```bash
cd "/Users/orestkurilo/Downloads/безіменна папка/server"
npm install
npm run start
```

Побачиш: `FlatFinder API running on http://localhost:3001`

**Не закривай цей термінал!**

### Крок 5: Використовуй сайт

Тепер відкрий: **http://localhost:8080** і спробуй запит:
- `Warsaw, 2000-2500 PLN, apartment`
- `Kraków, 1500-2000 PLN, studio`
- `Gdańsk, rent, 3000 PLN max`

Результати будуть **реальними** з Morizon, Otodom та OLX!

---

## 🔄 Або використай автоматичний скрипт:

```bash
cd "/Users/orestkurilo/Downloads/безіменна папка"
chmod +x start.sh
./start.sh
```







