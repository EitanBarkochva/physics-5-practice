import express from "express";
import cors from "cors";
import nodemailer from "nodemailer";
import fs from "node:fs/promises";
import path from "node:path";

const app = express();
const port = process.env.PORT || 3001;
const teacherEmail = process.env.TEACHER_EMAIL || "eitanbarkochva@gmail.com";
const reportsFile = path.join(process.cwd(), "reports.json");

app.use(cors());
app.use(express.json({ limit: "1mb" }));

async function readReports() {
  try {
    return JSON.parse(await fs.readFile(reportsFile, "utf8"));
  } catch {
    return [];
  }
}

async function saveReport(report) {
  const reports = await readReports();
  reports.push(report);
  await fs.writeFile(reportsFile, JSON.stringify(reports, null, 2), "utf8");
}

function buildEmailBody(report) {
  return [
    `שם התלמיד: ${report.studentName}`,
    `מייל התלמיד: ${report.studentEmail}`,
    "דפי תרגול שהתלמיד עשה:",
    `נושא: ${report.topic}`,
    `רמת קושי: ${report.level}`,
    `ציון: ${report.score}`,
    `מספר תשובות נכונות: ${report.correctCount}`,
    `מספר תשובות שגויות: ${report.wrongCount}`,
    `תאריך ביצוע: ${new Date(report.date).toLocaleString("he-IL")}`
  ].join("\n");
}

async function sendReportEmail(report) {
  const body = buildEmailBody(report);

  if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
    console.log("פרטי מייל לא הוגדרו. תוכן המייל:");
    console.log(body);
    return { sent: false, mode: "console" };
  }

  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS
    }
  });

  await transporter.sendMail({
    from: process.env.EMAIL_USER,
    to: teacherEmail,
    subject: report.studentName,
    text: body
  });

  return { sent: true, mode: "email" };
}

app.post("/api/reports", async (req, res) => {
  try {
    const report = { ...req.body, savedAt: new Date().toISOString() };
    await saveReport(report);
    const email = await sendReportEmail(report);
    res.json({ ok: true, email });
  } catch (error) {
    console.error(error);
    res.status(500).json({ ok: false, error: "לא ניתן לשמור או לשלוח את הדוח" });
  }
});

app.get("/api/health", (_req, res) => {
  res.json({ ok: true });
});

app.listen(port, () => {
  console.log(`Physics practice server is running on http://localhost:${port}`);
});
