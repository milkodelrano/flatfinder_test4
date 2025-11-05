# 🚀 Деплой бекенду на хостинг

Ця інструкція допоможе вам розгорнути бекенд на хостингу, щоб він працював 24/7 навіть коли ваш комп'ютер вимкнений.

## 📋 Варіанти хостингу

### 1. Render.com (Рекомендовано - найпростіший)

**Переваги:**
- ✅ Безкоштовний tier (призупиняється після 15 хвилин неактивності)
- ✅ Дуже простий деплой
- ✅ Автоматичний HTTPS
- ✅ Автоматичні деплої з GitHub

**Кроки:**

1. **Зареєструйтесь на [Render.com](https://render.com)** (можна через GitHub)

2. **Завантажте код на GitHub** (якщо ще не зробили):
   ```bash
   git init
   git add .
   git commit -m "Initial commit"
   git remote add origin https://github.com/YOUR_USERNAME/flatfinder.git
   git push -u origin main
   ```

3. **Створіть новий Web Service на Render:**
   - Зайдіть на https://dashboard.render.com
   - Натисніть "New +" → "Web Service"
   - Підключіть ваш GitHub репозиторій
   - Виберіть репозиторій `flatfinder`

4. **Налаштування:**
   - **Name:** `flatfinder-api` (або будь-яке ім'я)
   - **Environment:** `Node`
   - **Build Command:** `cd server && npm install`
   - **Start Command:** `cd server && npm start`
   - **Root Directory:** залиште пустим (або вкажіть `.`)

5. **Натисніть "Create Web Service"**

6. **Очікуйте завершення деплою** (зазвичай 2-3 хвилини)

7. **Отримайте URL** - Render надасть вам URL типу: `https://flatfinder-api.onrender.com`

8. **Оновіть frontend** - див. розділ "Оновлення frontend" нижче

---

### 2. Railway.app (Альтернатива)

**Переваги:**
- ✅ $5 кредит на місяць (безкоштовно для тестування)
- ✅ Не призупиняється
- ✅ Швидкий деплой

**Кроки:**

1. Зареєструйтесь на [Railway.app](https://railway.app)

2. Створіть новий проект з GitHub репозиторію

3. Додайте новий сервіс → "Deploy from GitHub repo"

4. Виберіть репозиторій та гілку

5. Railway автоматично визначить Node.js проект

6. Налаштуйте:
   - **Root Directory:** `server`
   - **Start Command:** автоматично визначиться

7. Railway надасть вам URL типу: `https://your-app.railway.app`

---

### 3. Heroku (Платно, але стабільно)

**Кроки:**

1. Встановіть Heroku CLI
2. `heroku login`
3. `cd server && heroku create your-app-name`
4. `git push heroku main`
5. Отримайте URL: `https://your-app-name.herokuapp.com`

---

## 🌐 Оновлення frontend для використання хостованого бекенду

Після деплою бекенду, оновіть `index.html` щоб використовувати хостований URL:

### Варіант 1: Автоматичне визначення (рекомендовано)

Frontend автоматично намагатиметься підключитися до хостованого бекенду, а якщо не вийде - до localhost.

### Варіант 2: Вручну через URL параметр

Відкрийте сайт з параметром:
```
http://localhost:8080?api=https://your-app.onrender.com
```

### Варіант 3: Змінити код

У файлі `index.html` замініть:
```javascript
apiUrl = 'http://localhost:3001';
```

на:
```javascript
apiUrl = 'https://your-app.onrender.com';
```

---

## ✅ Перевірка роботи

1. Відкрийте URL вашого хостованого бекенду в браузері: `https://your-app.onrender.com/api/health`
2. Має повернутися: `{"ok":true}`
3. Спробуйте пошук на frontend - має працювати!

---

## 🔧 Налаштування (опційно)

### Збільшення часу бездіяльності (Render Free tier)

Render Free tier призупиняється після 15 хвилин. Щоб уникнути цього:

1. **Використовуйте cron job** для ping бекенду кожні 10 хвилин:
   - Створіть окремий сервіс на [cron-job.org](https://cron-job.org)
   - URL: `https://your-app.onrender.com/api/health`
   - Інтервал: кожні 10 хвилин

2. **Або оновіть на платний план** ($7/місяць) - без призупинень

---

## 🐛 Troubleshooting

### Бекенд не запускається
- Перевірте логи на Render/Railway dashboard
- Переконайтеся що `package.json` має правильний `start` скрипт
- Перевірте що всі залежності вказані в `package.json`

### CORS помилки
- Бекенд вже налаштований з `cors()` - має працювати
- Якщо все одно є проблеми, перевірте що frontend відкривається з HTTPS або localhost

### Помилки при парсингу
- Перевірте логи бекенду
- Деякі сайти можуть блокувати запити з серверів хостингу
- Можливо потрібні додаткові headers або proxy

---

## 📝 Примітки

- **Безкоштовні хостинги** (Render Free) можуть призупинятися після неактивності
- **Платні хостинги** працюють 24/7 без призупинень
- Рекомендую **Railway** для стабільної роботи або **Render Paid** ($7/міс)

---

**Готово!** Тепер ваш бекенд працює 24/7! 🎉

