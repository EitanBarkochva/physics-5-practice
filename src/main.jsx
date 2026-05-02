import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App.jsx";
import "./styles.css";

const rootElement = document.getElementById("root");

try {
  createRoot(rootElement).render(<App />);
} catch (error) {
  console.error(error);
  rootElement.innerHTML = `
    <main style="direction:rtl;font-family:Arial,sans-serif;padding:32px;line-height:1.7">
      <h1 style="color:#0f4c81">האתר לא נטען כרגע</h1>
      <p>צריך להריץ את האתר דרך שרת הפיתוח ולא לפתוח את קובץ index.html ישירות.</p>
      <p>פתח CMD בתיקיית הפרויקט והריץ:</p>
      <pre style="background:#f1f5f9;padding:16px;border-radius:8px">npm install
npm run dev</pre>
      <p>לאחר מכן פתח את הכתובת שמופיעה ב-CMD, בדרך כלל http://localhost:5173</p>
    </main>
  `;
}
