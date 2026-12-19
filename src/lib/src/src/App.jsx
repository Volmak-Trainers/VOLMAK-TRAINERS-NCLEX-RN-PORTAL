import { useEffect, useState } from 'react'
import { supabase } from './lib/supabase'

export default function App() {
  const [questions, setQuestions] = useState([])
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [answers, setAnswers] = useState({})
  const [index, setIndex] = useState(0)
  const [started, setStarted] = useState(false)
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    async function loadQuestions() {
      const { data, error } = await supabase
        .from('exam_questions')
        .select('question_id, display_order, category, question_text, options')
        .order('display_order', { ascending: true })

      if (error) setError(error.message)
      else setQuestions(data || [])
    }
    loadQuestions()
  }, [])

  async function submitExam() {
    if (Object.keys(answers).length !== questions.length) {
      setError('Please answer every question before submitting.')
      return
    }

    if (!window.confirm('Are you sure you want to submit your examination?')) return

    setLoading(true)
    setError('')

    const { data, error } = await supabase.rpc('submit_volmak_exam', {
      p_student_name: name.trim(),
      p_student_email: email.trim(),
      p_answers: answers
    })

    setLoading(false)

    if (error) {
      setError(error.message)
      return
    }

    const response = Array.isArray(data) ? data[0] : data
    setResult(response)
  }

  const current = questions[index]

  if (result) {
    return (
      <main className="shell">
        <section className="panel">
          <h1>Volmak Trainers</h1>
          <h2>Examination submitted</h2>
          <div className="score">{result.percentage}%</div>
          <p>Your score: {result.score} out of {result.total_questions}</p>
          <p>Thank you, {name}. Your results have been recorded.</p>
        </section>
      </main>
    )
  }

  if (!questions.length) {
    return (
      <main className="shell">
        <section className="panel">
          <h1>Volmak Trainers</h1>
          <p>{error || 'Loading your examination questions...'}</p>
        </section>
      </main>
    )
  }

  if (!started) {
    return (
      <main className="shell">
        <section className="panel">
          <p className="eyebrow">NCLEX-RN PREPARATION</p>
          <h1>Volmak Trainers</h1>
          <h2>150-Question Medical-Surgical Assessment</h2>
          <p>Enter your details to begin the examination.</p>

          <label>Student full name</label>
          <input value={name} onChange={e => setName(e.target.value)} />

          <label>Email address</label>
          <input type="email" value={email} onChange={e => setEmail(e.target.value)} />

          <button
            disabled={!name.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)}
            onClick={() => setStarted(true)}
          >
            Start examination
          </button>
          {error && <p className="error">{error}</p>}
        </section>
      </main>
    )
  }

  const options = Array.isArray(current.options)
    ? current.options
    : Object.entries(current.options || {}).map(([key, value]) => ({ key, text: value }))

  return (
    <main className="shell">
      <header className="topbar">
        <div>
          <strong>VOLMAK TRAINERS</strong>
          <small>NCLEX-RN ASSESSMENT</small>
        </div>
        <span>{index + 1} / {questions.length}</span>
      </header>

      <section className="panel exam-panel">
        <div className="progress">
          <div style={{ width: `${((index + 1) / questions.length) * 100}%` }} />
        </div>

        <p className="eyebrow">{current.category || 'MEDICAL-SURGICAL NURSING'}</p>
        <h2>Question {index + 1}</h2>
        <p className="question">{current.question_text}</p>

        <div className="options">
          {options.map((option, i) => {
            const key = option.key || option.id || String.fromCharCode(65 + i)
            const label = option.text || option.label || option.value || option
            return (
              <button
                className={`option ${answers[current.question_id] === key ? 'selected' : ''}`}
                key={key}
                onClick={() => setAnswers(prev => ({ ...prev, [current.question_id]: key }))}
              >
                <strong>{key}.</strong> {label}
              </button>
            )
          })}
        </div>

        {error && <p className="error">{error}</p>}

        <div className="navigation">
          <button className="secondary" disabled={index === 0} onClick={() => setIndex(i => i - 1)}>
            Previous
          </button>
          {index < questions.length - 1 ? (
            <button onClick={() => setIndex(i => i + 1)}>Next question</button>
          ) : (
            <button disabled={loading} onClick={submitExam}>
              {loading ? 'Submitting...' : 'Submit examination'}
            </button>
          )}
        </div>

        <div className="question-grid">
          {questions.map((q, i) => (
            <button
              key={q.question_id}
              className={`${i === index ? 'active' : ''} ${answers[q.question_id] ? 'answered' : ''}`}
              onClick={() => setIndex(i)}
            >
              {i + 1}
            </button>
          ))}
        </div>
        <p className="muted">Answered: {Object.keys(answers).length} of {questions.length}</p>
      </section>
    </main>
  )
}
