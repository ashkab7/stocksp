import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import Navbar from "../components/Navbar";
import API from "../services/api";
import { MODULES, GLOSSARY } from "../data/lessons";

const ALL_LESSONS = MODULES.flatMap((m) => m.lessons.map((l) => ({ ...l, module: m })));

function Block({ b }) {
  if (b.type === "h") return <h3 className="text-xl font-bold mt-6 mb-2">{b.text}</h3>;
  if (b.type === "list") return (
    <ul className="list-disc pl-6 space-y-1.5 text-slate-300 mb-4">{b.items.map((it, i) => <li key={i}>{it}</li>)}</ul>
  );
  if (b.type === "tip") return <div className="bg-green-500/10 border border-green-500/30 text-green-200 rounded-xl p-4 mb-4"><b>Tip:</b> {b.text}</div>;
  if (b.type === "warn") return <div className="bg-yellow-500/10 border border-yellow-500/30 text-yellow-200 rounded-xl p-4 mb-4"><b>Careful:</b> {b.text}</div>;
  if (b.type === "example") return <div className="bg-blue-500/10 border border-blue-500/30 text-blue-200 rounded-xl p-4 mb-4"><b>Example:</b> {b.text}</div>;
  return <p className="text-slate-300 leading-relaxed mb-4">{b.text}</p>;
}

function Quiz({ lesson, onDone, best }) {
  const [answers, setAnswers] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const score = lesson.quiz.reduce((s, q, i) => s + (answers[i] === q.answer ? 1 : 0), 0);


  const submit = () => {
    if (Object.keys(answers).length < lesson.quiz.length) return toast.error("Answer every question first");
    setSubmitted(true);
    onDone(score, lesson.quiz.length);
  };

  return (
    <div className="bg-slate-800 rounded-lg p-6 border border-slate-700 mt-8">
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-xl font-bold">Quick quiz</h3>
        {best && <span className="text-sm text-slate-400">Best: {best.quiz_score}/{best.quiz_total}</span>}
      </div>
      {lesson.quiz.map((q, i) => (
        <div key={i} className="mb-5">
          <p className="font-semibold mb-2">{i + 1}. {q.q}</p>
          <div className="grid sm:grid-cols-2 gap-2">
            {q.options.map((opt, j) => {
              const picked = answers[i] === j;
              const correct = submitted && j === q.answer;
              const wrong = submitted && picked && j !== q.answer;
              return (
                <button key={j} disabled={submitted} onClick={() => setAnswers({ ...answers, [i]: j })}
                  className={`text-left px-4 py-2 rounded-xl border transition ${correct ? "border-green-400 bg-green-500/20" : wrong ? "border-red-400 bg-red-500/20" : picked ? "border-blue-400 bg-blue-500/10" : "border-slate-600 hover:border-slate-400"}`}>
                  {opt}
                </button>
              );
            })}
          </div>
          {submitted && <p className={`text-sm mt-2 ${answers[i] === q.answer ? "text-green-400" : "text-red-300"}`}>{answers[i] === q.answer ? "✓ Correct. " : "✗ "}{q.explain}</p>}
        </div>
      ))}
      {!submitted ? (
        <button onClick={submit} className="bg-green-500 hover:bg-green-600 px-6 py-2 rounded-xl font-bold">Check answers</button>
      ) : (
        <div className="flex items-center gap-4">
          <p className="text-lg font-bold">You scored {score}/{lesson.quiz.length} {score === lesson.quiz.length ? "🎉" : ""}</p>
          <button onClick={() => { setAnswers({}); setSubmitted(false); }} className="bg-slate-700 px-4 py-2 rounded-xl">Try again</button>
        </div>
      )}
    </div>
  );
}

export default function Learn() {
  const { lessonId } = useParams();
  const navigate = useNavigate();
  const [progress, setProgress] = useState({});
  const [tab, setTab] = useState("lessons");
  const [term, setTerm] = useState("");

  useEffect(() => { API.get("/learn/progress").then((r) => setProgress(r.data || {})).catch(() => {}); }, []);
  useEffect(() => { window.scrollTo(0, 0); }, [lessonId]);

  const done = ALL_LESSONS.filter((l) => progress[l.id]).length;
  const pct = Math.round((done / ALL_LESSONS.length) * 100);

  const saveQuiz = async (lesson, score, total) => {
    try {
      await API.post("/learn/progress", { lesson_id: lesson.id, quiz_score: score, quiz_total: total });
      const r = await API.get("/learn/progress");
      setProgress(r.data || {});
    } catch { /* progress is optional */ }
  };

  const idx = ALL_LESSONS.findIndex((l) => l.id === lessonId);
  const lesson = idx >= 0 ? ALL_LESSONS[idx] : null;

  if (lesson) {
    const prev = ALL_LESSONS[idx - 1];
    const next = ALL_LESSONS[idx + 1];
    return (
      <div className="min-h-screen bg-slate-950 text-white">
        <Navbar />
        <div className="max-w-3xl mx-auto px-6 py-8">
          <Link to="/learn" className="text-slate-400 hover:text-white text-sm">← All lessons</Link>
          <p className="text-sm text-green-400 mt-4">{lesson.module.icon} {lesson.module.title} · {lesson.minutes} min read</p>
          <h1 className="text-3xl font-semibold mb-6">{lesson.title}</h1>
          {lesson.content.map((b, i) => <Block key={i} b={b} />)}
          <Quiz key={lesson.id} lesson={lesson} best={progress[lesson.id]} onDone={(s, t) => saveQuiz(lesson, s, t)} />
          <div className="flex justify-between mt-8">
            {prev ? <button onClick={() => navigate(`/learn/${prev.id}`)} className="bg-slate-800 px-4 py-2 rounded-xl">← {prev.title}</button> : <span />}
            {next ? <button onClick={() => navigate(`/learn/${next.id}`)} className="bg-green-500 hover:bg-green-600 px-4 py-2 rounded-xl font-bold">{next.title} →</button>
              : <Link to="/bot" className="bg-slate-700 px-4 py-2 rounded-xl font-bold">Finished! Challenge the AI bot →</Link>}
          </div>
        </div>
      </div>
    );
  }

  const glossary = GLOSSARY.filter(([t, d]) => !term || (t + d).toLowerCase().includes(term.toLowerCase()));
  const nextUp = ALL_LESSONS.find((l) => !progress[l.id]);

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      <Navbar />
      <div className="max-w-6xl mx-auto px-6 py-8">
        <h1 className="text-3xl font-semibold text-slate-100 mb-1">Learn to Trade</h1>
        <p className="text-slate-400 mb-6">Short lessons with quizzes, from "what is a stock" to stop-losses, chart indicators and risk management. Practise each idea right here in StockSim with virtual money.</p>

        <div className="bg-slate-800 rounded-lg p-5 border border-slate-700 mb-6 flex flex-wrap items-center gap-6">
          <div className="flex-1 min-w-[200px]">
            <div className="flex justify-between text-sm mb-1"><span>Your progress</span><span>{done}/{ALL_LESSONS.length} lessons</span></div>
            <div className="h-3 bg-slate-900 rounded-full overflow-hidden"><div className="h-full bg-green-500 transition-all" style={{ width: `${pct}%` }} /></div>
          </div>
          {nextUp && <button onClick={() => navigate(`/learn/${nextUp.id}`)} className="bg-green-500 hover:bg-green-600 px-5 py-2.5 rounded-xl font-bold">{done ? "Continue" : "Start"}: {nextUp.title} →</button>}
        </div>

        <div className="flex gap-2 mb-6">
          {[["lessons", "Lessons"], ["glossary", "Glossary"]].map(([k, l]) => (
            <button key={k} onClick={() => setTab(k)} className={`px-4 py-2 rounded-xl font-semibold ${tab === k ? "bg-green-500 text-slate-900" : "bg-slate-800 text-slate-300"}`}>{l}</button>
          ))}
        </div>

        {tab === "lessons" ? (
          <div className="grid md:grid-cols-2 gap-6">
            {MODULES.map((m) => {
              const mDone = m.lessons.filter((l) => progress[l.id]).length;
              return (
                <div key={m.id} className="bg-slate-800 rounded-lg p-5 border border-slate-700">
                  <div className="flex justify-between items-start mb-3">
                    <div>
                      <h2 className="text-xl font-bold">{m.icon} {m.title}</h2>
                      <span className="text-xs text-slate-400">{m.level} · {m.lessons.length} lessons</span>
                    </div>
                    <span className={`text-xs px-2 py-1 rounded-full ${mDone === m.lessons.length ? "bg-green-500 text-slate-900 font-bold" : "bg-slate-700 text-slate-300"}`}>{mDone}/{m.lessons.length}</span>
                  </div>
                  <div className="space-y-1">
                    {m.lessons.map((l) => {
                      const p = progress[l.id];
                      return (
                        <button key={l.id} onClick={() => navigate(`/learn/${l.id}`)} className="w-full flex justify-between items-center text-left px-3 py-2 rounded-xl hover:bg-slate-700">
                          <span>{p ? "✅" : "○"} {l.title}</span>
                          <span className="text-xs text-slate-400">{p ? `${p.quiz_score}/${p.quiz_total}` : `${l.minutes} min`}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div>
            <input value={term} onChange={(e) => setTerm(e.target.value)} placeholder="Search terms..." className="w-full md:w-80 bg-slate-800 rounded-xl px-4 py-2 mb-4 outline-none" />
            <div className="grid md:grid-cols-2 gap-3">
              {glossary.map(([t, d]) => (
                <div key={t} className="bg-slate-800 rounded-xl p-4 border border-slate-700">
                  <p className="font-bold text-green-400">{t}</p>
                  <p className="text-slate-300 text-sm">{d}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
