# ⚡ Швидкий деплой на Render.com (5 хвилин)

## Крок 1: Завантажте код на GitHub

```bash
# Якщо ще не маєте git репозиторію
git init
git add .
git commit -m "Initial commit"

# Створіть новий репозиторій на GitHub.com, потім:
git remote add origin https://github.com/YOUR_USERNAME/flatfinder.git
git branch -M main
git push -u origin main
```

## Крок 2: Деплой на Render

1. Зайдіть на https://render.com і зареєструйтесь (через GitHub)

2. Натисніть **"New +"** → **"Web Service"**

3. Підключіть ваш GitHub репозиторій

4. Заповніть форму:
   - **Name:** `flatfinder-api`
   - **Environment:** `Node`
   - **Build Command:** `cd server && npm install`
   - **Start Command:** `cd server && npm start`
   - **Plan:** Free (або Starter за $7/міс)

5. Натисніть **"Create Web Service"**

6. Зачекайте 2-3 хвилини поки деплой завершиться

7. **Скопіюйте URL** - він буде виглядати як: `https://flatfinder-api.onrender.com`

## Крок 3: Оновіть frontend

Відкрийте `index.html` і знайдіть рядок:

```javascript
const HOSTED_BACKEND_URL = null;
```

Замініть на:

```javascript
const HOSTED_BACKEND_URL = 'https://flatfinder-api.onrender.com'; // Ваш URL
```

Або відкрийте сайт з параметром:
```
http://localhost:8080?api=https://flatfinder-api.onrender.com
```

## ✅ Готово!

Тепер ваш бекенд працює 24/7! 🎉

**Примітка:** Render Free tier призупиняється після 15 хвилин неактивності. Для постійної роботи:
- Використовуйте платний план ($7/міс)
- Або налаштуйте cron job для ping кожні 10 хвилин: https://cron-job.org

