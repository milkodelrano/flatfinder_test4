# FlatFinder

Мінімалістичний сайт для пошуку квартир з ChatGPT-подібним інтерфейсом. Пошук через OLX.pl, Otodom.pl та Morizon.pl.

## 🌐 Деплой на хостинг (24/7)

**Щоб бекенд працював навіть коли комп'ютер вимкнений**, дивіться детальні інструкції:

- **[QUICK_DEPLOY.md](QUICK_DEPLOY.md)** - Швидкий деплой на Render.com (5 хвилин)
- **[DEPLOY.md](DEPLOY.md)** - Детальні інструкції для різних хостингів (Render, Railway, Heroku)

## 🚀 Швидкий старт

### Варіант 1: Автоматичний запуск

```bash
./start.sh
```

### Варіант 2: Ручний запуск

**1. Встанови Node.js** (якщо ще не встановлений):
- Завантаж з https://nodejs.org/ (LTS версія)
- Встанови та перезапусти Terminal

**2. Запусти бекенд:**
```bash
cd server
npm install
npm run start
```

**3. Запусти фронтенд** (в новому терміналі):
```bash
python3 -m http.server 8080
```

**4. Відкрий браузер:**
```
http://localhost:8080
```

Детальні інструкції: дивись `INSTALL.md`

## ✨ Features
- Mobile-first glass UI
- Filters: price range in PLN and listing type
- Real-time results from OLX, Otodom, and Morizon
- Chat assistant with AI integration (Roma framework)
- Automatic backend detection (hosted or localhost)
- 24/7 hosted backend support
- Language: English (EN)

Run
- Easiest: open `index.html` directly in your browser.
- Or serve locally (recommended for CORS-free images):

```bash
python3 -m http.server 8080
# then visit http://localhost:8080
```

Backend API (for live Otodom/OLX)

**Важливо:** Потрібно встановити Node.js спочатку!

1. Встановіть Node.js:
   - macOS: `brew install node` або завантажте з https://nodejs.org/
   - Перевірте: `node --version` та `npm --version`

2. Запустіть бекенд:
```bash
cd server
npm install
npm run start
# API runs on http://localhost:3001
```

- Then open the site via a local server and ensure API is reachable from the same machine. The frontend calls `/api/search`.

Structure
- `index.html` — layout and components
- `styles.css` — glassmorphism theme and responsive styles
- `app.js` — filters, rendering, chat, and i18n
 - `server/` — Node backend that scrapes Otodom and OLX

## 📝 Примітки

- Backend автоматично визначає найкращий доступний сервер (hosted або localhost)
- Для постійної роботи без вашого комп'ютера - дивіться [DEPLOY.md](DEPLOY.md)
- Designed primarily for mobile screens; scales up gracefully.

## 🔗 Корисні посилання

- [Інструкції з встановлення](INSTALL.md)
- [Швидкий деплой](QUICK_DEPLOY.md)
- [Детальний деплой](DEPLOY.md)

