# פיזיקה 5 יחידות – תרגול קינמטיקה ודינמיקה

אתר React מלא לתרגול פיזיקה לתלמידי 5 יחידות, עם הרשמה, בחירת נושא ורמה, טיימר, בדיקת תשובות, פתרונות מלאים, דוחות, ושרת Express/Nodemailer לשליחת דוח למורה.

## התקנה

```bash
npm install
```

## הפעלה

בחלון ראשון מפעילים את האתר:

```bash
npm run dev
```

בחלון שני מפעילים את שרת הדוחות והמייל:

```bash
npm start
```

פותחים בדפדפן את הכתובת שמופיעה אחרי `npm run dev`, בדרך כלל:

```text
http://localhost:5173
```

## הגדרת מייל

צור קובץ `.env` או הגדר משתני סביבה:

```env
EMAIL_USER=your_email@example.com
EMAIL_PASS=your_email_app_password
TEACHER_EMAIL=eitanbarkochva@gmail.com
PORT=3001
```

אם פרטי המייל לא מוגדרים, השרת ידפיס את תוכן המייל לקונסול במקום לשלוח מייל אמיתי.

## העלאה ל-GitHub Pages

GitHub Pages לא מריץ את קובצי הפיתוח ישירות. צריך ליצור גרסת build:

```bash
npm run build
```

לאחר מכן תיווצר תיקיית `docs`. בהגדרות GitHub Pages בוחרים:

```text
Source: Deploy from a branch
Branch: main
Folder: /docs
```

אם שם ה-repository שונה מ-`physics-5-practice`, צריך לעדכן את `base` בקובץ `vite.config.js`.

## מבנה

- `src/App.jsx` – מסכי האתר והלוגיקה.
- `src/questions.js` – 60 שאלות.
- `src/styles.css` – עיצוב RTL רספונסיבי.
- `server.js` – Express + Nodemailer + שמירת דוחות לקובץ JSON.
- `vite.config.js` – הגדרת Vite לפרסום ב-GitHub Pages.
- `docs` – גרסת האתר המוכנה לפרסום ב-GitHub Pages.
