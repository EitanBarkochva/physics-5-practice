import React, { useEffect, useState } from "react";
import { getDurationSeconds, loadQuestions } from "./questions.js";

const STORAGE_KEYS = {
  student: "physics5_student",
  reports: "physics5_reports"
};

const practices = [
  ["קינמטיקה", "קל"],
  ["קינמטיקה", "בינוני"],
  ["קינמטיקה", "קשה"],
  ["דינמיקה", "קל"],
  ["דינמיקה", "בינוני"],
  ["דינמיקה", "קשה"]
];

function readJson(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}

function checkAnswer(studentAnswer, correctAnswer, tolerance) {
  const numericAnswer = Number(studentAnswer);
  if (!Number.isFinite(numericAnswer)) return false;
  return Math.abs(numericAnswer - correctAnswer) <= tolerance;
}

function calculateScore(results) {
  return results.filter((result) => result.isCorrect).length * 10;
}

async function sendReportEmail(report) {
  try {
    const response = await fetch("http://localhost:3001/api/reports", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(report)
    });
    return response.ok;
  } catch {
    console.log("שרת המייל לא פעיל. תוכן הדוח המוכן:", report);
    return false;
  }
}

function formatTime(totalSeconds) {
  const minutes = Math.floor(totalSeconds / 60).toString().padStart(2, "0");
  const seconds = (totalSeconds % 60).toString().padStart(2, "0");
  return `${minutes}:${seconds}`;
}

function App() {
  const [student, setStudent] = useState(() => readJson(STORAGE_KEYS.student, null));
  const [screen, setScreen] = useState(student ? "dashboard" : "register");
  const [practice, setPractice] = useState(null);
  const [lastReport, setLastReport] = useState(null);
  const [reports, setReports] = useState(() => readJson(STORAGE_KEYS.reports, []));

  function registerStudent(studentData) {
    localStorage.setItem(STORAGE_KEYS.student, JSON.stringify(studentData));
    setStudent(studentData);
    setScreen("dashboard");
  }

  function startPractice(topic, level) {
    setPractice({ topic, level, questions: loadQuestions(topic, level) });
    setScreen("practice");
  }

  function saveReport(report) {
    const nextReports = [report, ...reports];
    setReports(nextReports);
    localStorage.setItem(STORAGE_KEYS.reports, JSON.stringify(nextReports));
  }

  async function finishPractice(answers, timedOut = false) {
    const results = practice.questions.map((question) => {
      const studentAnswer = answers[question.id] ?? "";
      const isCorrect = checkAnswer(studentAnswer, question.correctAnswer, question.tolerance);
      return { question, studentAnswer, isCorrect };
    });
    const correctCount = results.filter((result) => result.isCorrect).length;
    const wrongCount = results.length - correctCount;
    const report = {
      id: crypto.randomUUID(),
      studentName: student.name,
      studentEmail: student.email,
      topic: practice.topic,
      level: practice.level,
      score: calculateScore(results),
      correctCount,
      wrongCount,
      date: new Date().toISOString(),
      timedOut,
      results
    };

    saveReport(report);
    setLastReport(report);
    setScreen("results");
    await sendReportEmail(report);
  }

  return (
    <main className="app-shell">
      {screen !== "register" && (
        <Header
          student={student}
          onHome={() => setScreen("dashboard")}
          onReports={() => setScreen("reports")}
        />
      )}

      {screen === "register" && <RegisterForm onRegister={registerStudent} />}
      {screen === "dashboard" && <Dashboard onStart={startPractice} reportsCount={reports.length} />}
      {screen === "practice" && <PracticePage practice={practice} onFinish={finishPractice} />}
      {screen === "results" && (
        <ResultsPage report={lastReport} onHome={() => setScreen("dashboard")} onReports={() => setScreen("reports")} />
      )}
      {screen === "reports" && <ReportsPage reports={reports} />}
    </main>
  );
}

function Header({ student, onHome, onReports }) {
  return (
    <header className="topbar">
      <div>
        <p className="eyebrow">פיזיקה 5 יחידות</p>
        <h1>תרגול קינמטיקה ודינמיקה</h1>
      </div>
      <div className="topbar-actions">
        <span>{student?.name}</span>
        <button type="button" className="ghost-button" onClick={onReports}>הדוחות שלי</button>
        <button type="button" className="ghost-button" onClick={onHome}>דף ראשי</button>
      </div>
    </header>
  );
}

function RegisterForm({ onRegister }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");

  function submit(event) {
    event.preventDefault();
    if (!name.trim() || !email.trim()) {
      setError("צריך להזין שם ומייל לפני שמתחילים.");
      return;
    }
    if (!email.includes("@")) {
      setError("כתובת המייל אינה תקינה.");
      return;
    }
    onRegister({ name: name.trim(), email: email.trim() });
  }

  return (
    <section className="register-screen">
      <div className="register-panel">
        <p className="eyebrow">ברוכים הבאים</p>
        <h1>פיזיקה 5 יחידות – תרגול קינמטיקה ודינמיקה</h1>
        <form onSubmit={submit} className="form-card">
          <label>
            שם תלמיד
            <input value={name} onChange={(event) => setName(event.target.value)} placeholder="לדוגמה: איתן" />
          </label>
          <label>
            מייל תלמיד
            <input value={email} onChange={(event) => setEmail(event.target.value)} placeholder="name@example.com" />
          </label>
          {error && <p className="error-text">{error}</p>}
          <button type="submit" className="primary-button">כניסה לאתר</button>
        </form>
      </div>
    </section>
  );
}

function Dashboard({ onStart, reportsCount }) {
  return (
    <section className="page-section">
      <div className="section-heading">
        <p className="eyebrow">בחירת תרגול</p>
        <h2>בחר נושא ורמת קושי</h2>
        <p>בכל תרגול יש 10 שאלות, וכל שאלה שווה 10 נקודות.</p>
      </div>
      <div className="practice-grid">
        {practices.map(([topic, level]) => (
          <PracticeCard key={`${topic}-${level}`} topic={topic} level={level} onStart={onStart} />
        ))}
      </div>
      <p className="reports-hint">נשמרו {reportsCount} דוחות תרגול במכשיר הזה.</p>
    </section>
  );
}

function PracticeCard({ topic, level, onStart }) {
  const minutes = getDurationSeconds(level) / 60;
  return (
    <article className="practice-card">
      <div>
        <p className="topic-label">{topic}</p>
        <h3>{level}</h3>
      </div>
      <dl>
        <div><dt>משך זמן</dt><dd>{minutes} דקות</dd></div>
        <div><dt>מספר שאלות</dt><dd>10</dd></div>
        <div><dt>ציון</dt><dd>מתוך 100</dd></div>
      </dl>
      <button type="button" className="primary-button" onClick={() => onStart(topic, level)}>
        התחל תרגול
      </button>
    </article>
  );
}

function PracticePage({ practice, onFinish }) {
  const [answers, setAnswers] = useState({});
  const [currentIndex, setCurrentIndex] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(getDurationSeconds(practice.level));
  const answeredCount = Object.values(answers).filter((answer) => answer !== "").length;
  const question = practice.questions[currentIndex];

  useEffect(() => {
    const timer = window.setInterval(() => {
      setSecondsLeft((seconds) => {
        if (seconds <= 1) {
          window.clearInterval(timer);
          onFinish(answers, true);
          return 0;
        }
        return seconds - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [answers, onFinish]);

  function updateAnswer(value) {
    setAnswers((current) => ({ ...current, [question.id]: value }));
  }

  return (
    <section className="practice-page">
      <div className="practice-status">
        <Timer secondsLeft={secondsLeft} />
        <div>
          <strong>{practice.topic} – {practice.level}</strong>
          <span>{answeredCount} מתוך 10 שאלות נענו</span>
        </div>
        <button type="button" className="primary-button" onClick={() => onFinish(answers, false)}>סיים תרגול</button>
      </div>

      <QuestionCard
        question={question}
        index={currentIndex}
        total={practice.questions.length}
        answer={answers[question.id] ?? ""}
        onAnswer={updateAnswer}
      />

      <div className="question-nav">
        <button type="button" className="ghost-button" disabled={currentIndex === 0} onClick={() => setCurrentIndex(currentIndex - 1)}>
          שאלה קודמת
        </button>
        <div className="dots">
          {practice.questions.map((item, index) => (
            <button
              key={item.id}
              type="button"
              className={index === currentIndex ? "dot active" : answers[item.id] ? "dot answered" : "dot"}
              onClick={() => setCurrentIndex(index)}
              aria-label={`עבור לשאלה ${index + 1}`}
            />
          ))}
        </div>
        {currentIndex === practice.questions.length - 1 ? (
          <button type="button" className="primary-button" onClick={() => onFinish(answers, false)}>בדוק וסיים</button>
        ) : (
          <button type="button" className="primary-button" onClick={() => setCurrentIndex(currentIndex + 1)}>שאלה הבאה</button>
        )}
      </div>
    </section>
  );
}

function Timer({ secondsLeft }) {
  return (
    <div className={secondsLeft < 60 ? "timer urgent" : "timer"}>
      <span>זמן נשאר</span>
      <strong>{formatTime(secondsLeft)}</strong>
    </div>
  );
}

function QuestionCard({ question, index, total, answer, onAnswer }) {
  return (
    <article className="question-card">
      <div className="question-copy">
        <p className="eyebrow">שאלה {index + 1} מתוך {total}</p>
        <h2>{question.questionText}</h2>
        <ul className="data-list">
          {question.data.map((item) => <li key={item}>{item}</li>)}
        </ul>
        <label className="answer-row">
          תשובה מספרית
          <span>
            <input
              type="number"
              step="any"
              value={answer}
              onChange={(event) => onAnswer(event.target.value)}
              placeholder="הקלד תשובה"
            />
            <b>{question.answerUnit}</b>
          </span>
        </label>
      </div>
      <PhysicsIllustration type={question.visual} data={question.data} />
    </article>
  );
}

function PhysicsIllustration({ type, data }) {
  const isDynamics = ["forces", "normal", "friction", "tension", "incline", "thirdLaw"].includes(type);
  return (
    <svg className="physics-illustration" viewBox="0 0 420 260" role="img" aria-label="איור פיזיקלי פשוט">
      <rect width="420" height="260" rx="18" fill="#f8fafc" />
      <line x1="40" y1="195" x2="380" y2="195" stroke="#94a3b8" strokeWidth="4" />
      {type === "incline" ? (
        <>
          <polygon points="85,200 340,200 340,80" fill="#e0f2fe" stroke="#0f4c81" strokeWidth="3" />
          <rect x="210" y="130" width="58" height="42" rx="6" transform="rotate(-25 239 151)" fill="#14b8a6" />
        </>
      ) : (
        <rect x="150" y="145" width="96" height="50" rx="8" fill="#14b8a6" />
      )}
      {isDynamics ? <ForceArrows type={type} /> : <MotionArrows type={type} />}
      <foreignObject x="24" y="18" width="180" height="95">
        <div className="svg-data" xmlns="http://www.w3.org/1999/xhtml">
          {data.slice(0, 3).map((item) => <span key={item}>{item}</span>)}
        </div>
      </foreignObject>
    </svg>
  );
}

function MotionArrows({ type }) {
  const down = type === "fall";
  return (
    <>
      <defs>
        <marker id="arrow" markerWidth="10" markerHeight="10" refX="7" refY="3" orient="auto">
          <path d="M0,0 L0,6 L8,3 z" fill="#0f4c81" />
        </marker>
      </defs>
      {down ? (
        <line x1="300" y1="70" x2="300" y2="170" stroke="#0f4c81" strokeWidth="5" markerEnd="url(#arrow)" />
      ) : (
        <line x1="250" y1="170" x2="350" y2="170" stroke="#0f4c81" strokeWidth="5" markerEnd="url(#arrow)" />
      )}
      <text x={down ? "312" : "285"} y={down ? "125" : "155"} fill="#0f4c81" fontSize="18">{down ? "g" : "v / a"}</text>
      {type === "graph" && (
        <>
          <line x1="260" y1="210" x2="360" y2="210" stroke="#1e293b" strokeWidth="2" />
          <line x1="260" y1="210" x2="260" y2="110" stroke="#1e293b" strokeWidth="2" />
          <polyline points="260,205 315,155 360,120" fill="none" stroke="#14b8a6" strokeWidth="4" />
        </>
      )}
    </>
  );
}

function ForceArrows({ type }) {
  return (
    <>
      <defs>
        <marker id="forceArrow" markerWidth="10" markerHeight="10" refX="7" refY="3" orient="auto">
          <path d="M0,0 L0,6 L8,3 z" fill="#0f4c81" />
        </marker>
      </defs>
      <line x1="198" y1="145" x2="198" y2="75" stroke="#0f4c81" strokeWidth="5" markerEnd="url(#forceArrow)" />
      <text x="210" y="92" fill="#0f4c81" fontSize="18">N</text>
      <line x1="198" y1="195" x2="198" y2="238" stroke="#0f4c81" strokeWidth="5" markerEnd="url(#forceArrow)" />
      <text x="210" y="232" fill="#0f4c81" fontSize="18">mg</text>
      <line x1="246" y1="170" x2="340" y2="170" stroke="#14b8a6" strokeWidth="5" markerEnd="url(#forceArrow)" />
      <text x="292" y="155" fill="#0f4c81" fontSize="18">{type === "tension" ? "T" : "F"}</text>
      {(type === "friction" || type === "incline") && (
        <>
          <line x1="150" y1="180" x2="72" y2="180" stroke="#ef4444" strokeWidth="5" markerEnd="url(#forceArrow)" />
          <text x="94" y="164" fill="#b91c1c" fontSize="18">f</text>
        </>
      )}
    </>
  );
}

function ResultsPage({ report, onHome, onReports }) {
  if (!report) return null;
  return (
    <section className="page-section">
      <div className="result-hero">
        <p className="eyebrow">סיכום תרגול</p>
        <h2>{report.studentName}, הציון שלך: {report.score}/100</h2>
        <div className="score-row">
          <span>נושא: {report.topic}</span>
          <span>רמה: {report.level}</span>
          <span>נכונות: {report.correctCount}</span>
          <span>שגויות: {report.wrongCount}</span>
        </div>
        {report.timedOut && <p className="error-text">הזמן הסתיים, התרגול נסגר ונבדק אוטומטית.</p>}
      </div>
      <ResultsTable results={report.results} />
      <div className="actions-row">
        <button type="button" className="primary-button" onClick={onHome}>חזור לדף הראשי</button>
        <button type="button" className="ghost-button" onClick={onReports}>צפה בדוחות שלי</button>
      </div>
    </section>
  );
}

function ResultsTable({ results }) {
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>מספר שאלה</th>
            <th>תשובת התלמיד</th>
            <th>התשובה הנכונה</th>
            <th>האם נכון</th>
            <th>פתרון מלא</th>
          </tr>
        </thead>
        <tbody>
          {results.map((result, index) => (
            <tr key={result.question.id}>
              <td>{index + 1}</td>
              <td>{result.studentAnswer || "לא נענה"}</td>
              <td>{result.question.correctAnswer} {result.question.answerUnit}</td>
              <td><span className={result.isCorrect ? "pill ok" : "pill bad"}>{result.isCorrect ? "נכון" : "שגוי"}</span></td>
              <td>
                {!result.isCorrect ? (
                  <div className="solution">
                    <strong>נוסחה: {result.question.formula}</strong>
                    {result.question.solutionSteps.map((step) => <p key={step}>{step}</p>)}
                  </div>
                ) : "כל הכבוד"}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ReportsPage({ reports }) {
  return (
    <section className="page-section">
      <div className="section-heading">
        <p className="eyebrow">הדוחות שלי</p>
        <h2>כל דפי התרגול שבוצעו</h2>
      </div>
      {reports.length === 0 ? (
        <p className="empty-state">עדיין אין דוחות שמורים.</p>
      ) : (
        <div className="reports-grid">
          {reports.map((report) => (
            <article className="report-card" key={report.id}>
              <time>{new Date(report.date).toLocaleString("he-IL")}</time>
              <h3>{report.topic} – {report.level}</h3>
              <strong>{report.score}/100</strong>
              <p>{report.correctCount} נכונות, {report.wrongCount} שגויות</p>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

export default App;
