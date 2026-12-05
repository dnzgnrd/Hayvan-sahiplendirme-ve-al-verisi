import { useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { api, ApiError } from '../api'
import BackButton from '../components/BackButton'
import Button from '../components/Button'
import Card from '../components/Card'
import EmptyState from '../components/EmptyState'
import LoadingState from '../components/LoadingState'
import { useAuth } from '../context/AuthContext'
import type {
  Answer,
  LikeResponse,
  Question,
  QuestionsResponse,
} from '../types'

export default function QuestionsPage() {
  const { user } = useAuth()
  const [questions, setQuestions] = useState<Question[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [answerDrafts, setAnswerDrafts] = useState<Record<number, string>>({})
  const [formError, setFormError] = useState('')
  const [busy, setBusy] = useState(false)

  const load = async () => {
    setLoading(true)
    setError('')
    try {
      const data = await api<QuestionsResponse>('/api/questions')
      setQuestions(data.questions)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Sorular alınamadı.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void load()
  }, [user])

  const ask = async (event: FormEvent) => {
    event.preventDefault()
    setBusy(true)
    setFormError('')
    try {
      await api('/api/questions', {
        method: 'POST',
        body: JSON.stringify({ title, body }),
      })
      setTitle('')
      setBody('')
      await load()
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : 'Soru gönderilemedi.')
    } finally {
      setBusy(false)
    }
  }

  const reply = async (questionId: number) => {
    const text = (answerDrafts[questionId] ?? '').trim()
    if (!text) return
    setBusy(true)
    setFormError('')
    try {
      await api(`/api/questions/${questionId}/answers`, {
        method: 'POST',
        body: JSON.stringify({ body: text }),
      })
      setAnswerDrafts((prev) => ({ ...prev, [questionId]: '' }))
      await load()
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : 'Cevap gönderilemedi.')
    } finally {
      setBusy(false)
    }
  }

  const toggleLike = async (answer: Answer) => {
    if (!user) return
    try {
      const data = await api<LikeResponse>(`/api/answers/${answer.id}/like`, {
        method: 'POST',
      })
      setQuestions((prev) =>
        prev.map((q) => ({
          ...q,
          answers: q.answers.map((a) =>
            a.id === answer.id
              ? { ...a, liked_by_me: data.liked, like_count: data.like_count }
              : a,
          ),
        })),
      )
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : 'Beğeni güncellenemedi.')
    }
  }

  return (
    <section className="mx-auto max-w-3xl px-4 py-10">
      <BackButton />
      <div className="head mb-8">
        <h2>Soru-Cevap köşesi</h2>
        <p className="mt-3 text-night/70">
          tecrübeni paylaş, başka patili dostlara yardım et.
        </p>
      </div>

      {user ? (
        <form className="ask" onSubmit={(e) => void ask(e)}>
          <input
            placeholder="başlık"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
            maxLength={100}
          />
          <textarea
            placeholder="sorunu yaz…"
            value={body}
            onChange={(e) => setBody(e.target.value)}
            required
            maxLength={500}
          />
          <Button type="submit" variant="night" disabled={busy}>
            soruyu gönder
          </Button>
        </form>
      ) : (
        <Card className="mb-8">
          <p className="mb-3">soru sormak için giriş yapmalısın.</p>
          <Link to="/giris">
            <Button variant="sunny">giriş / kayıt</Button>
          </Link>
        </Card>
      )}

      {formError && (
        <p className="mb-4 rounded-2xl border-3 border-night bg-blush/20 px-4 py-3" role="alert">
          {formError}
        </p>
      )}

      {loading && <LoadingState label="sorular yükleniyor…" />}
      {!loading && error && (
        <p className="rounded-2xl border-3 border-night bg-blush/20 px-4 py-3" role="alert">
          {error}
        </p>
      )}
      {!loading && !error && questions.length === 0 && (
        <EmptyState message="Henüz soru yok. İlk soruyu sen sor!" />
      )}

      <div className="q-list">
        {questions.map((question) => (
          <article key={question.id} className="q">
            <p className="meta">{question.user_name} sordu</p>
            <h3 className="q-title">{question.title}</h3>
            <p>{question.body}</p>

            <div className="mt-2">
              {question.answers.length === 0 && (
                <p className="meta">henüz cevap yok.</p>
              )}
              {question.answers.map((answer) => (
                <div key={answer.id} className="ans">
                  <p>
                    <b>{answer.user_name}:</b> {answer.body}
                  </p>
                  <button
                    type="button"
                    disabled={!user}
                    onClick={() => void toggleLike(answer)}
                    className={[
                      'shrink-0 rounded-xl border-3 border-night bg-white px-2 py-1 text-sm font-bold shadow-sticker-sm',
                      'enabled:active:translate-y-[3px] enabled:active:shadow-none',
                      answer.liked_by_me ? '!bg-blush text-white' : '',
                    ].join(' ')}
                    aria-label="Beğen"
                  >
                    ♥ {answer.like_count}
                  </button>
                </div>
              ))}
            </div>

            {user && (
              <div className="reply">
                <input
                  placeholder="cevabını yaz…"
                  value={answerDrafts[question.id] ?? ''}
                  onChange={(e) =>
                    setAnswerDrafts((prev) => ({
                      ...prev,
                      [question.id]: e.target.value,
                    }))
                  }
                  maxLength={500}
                />
                <Button
                  variant="sky"
                  disabled={busy}
                  onClick={() => void reply(question.id)}
                >
                  cevapla
                </Button>
              </div>
            )}
          </article>
        ))}
      </div>
    </section>
  )
}
