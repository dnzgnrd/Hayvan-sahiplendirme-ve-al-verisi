import { useState, type FormEvent } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { ApiError } from '../api'
import Button from '../components/Button'
import Card from '../components/Card'
import { useAuth } from '../context/AuthContext'

type Mode = 'login' | 'register'

export default function AuthPage() {
  const { user, login, register } = useAuth()
  const navigate = useNavigate()
  const [mode, setMode] = useState<Mode>('login')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  if (user) {
    return <Navigate to="/dostlar" replace />
  }

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setError('')
    setBusy(true)
    try {
      if (mode === 'login') {
        await login(email, password)
      } else {
        await register(name, email, password)
      }
      navigate('/dostlar')
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Bir hata oluştu.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="mx-auto max-w-md px-4 py-10">
      <Card>
        <div className="mb-6 flex gap-2 rounded-2xl border-3 border-night bg-lilac p-1">
          <button
            type="button"
            className={`flex-1 rounded-xl px-3 py-2 font-display ${mode === 'login' ? 'bg-sunny' : ''}`}
            onClick={() => setMode('login')}
          >
            giriş
          </button>
          <button
            type="button"
            className={`flex-1 rounded-xl px-3 py-2 font-display ${mode === 'register' ? 'bg-sunny' : ''}`}
            onClick={() => setMode('register')}
          >
            kayıt
          </button>
        </div>

        <h1 className="mb-4 font-display text-3xl">
          {mode === 'login' ? 'Tekrar hoş geldin' : 'Aramıza katıl'}
        </h1>

        <form className="space-y-4" onSubmit={(e) => void onSubmit(e)}>
          {mode === 'register' && (
            <label className="block space-y-1">
              <span className="font-semibold">ad</span>
              <input
                className="w-full rounded-2xl border-3 border-night bg-white px-4 py-3"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                maxLength={100}
                autoComplete="name"
              />
            </label>
          )}
          <label className="block space-y-1">
            <span className="font-semibold">e-posta</span>
            <input
              type="email"
              className="w-full rounded-2xl border-3 border-night bg-white px-4 py-3"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              maxLength={100}
              autoComplete="email"
            />
          </label>
          <label className="block space-y-1">
            <span className="font-semibold">şifre</span>
            <input
              type="password"
              className="w-full rounded-2xl border-3 border-night bg-white px-4 py-3"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={6}
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
            />
          </label>

          {error && (
            <p className="rounded-2xl border-3 border-night bg-blush/20 px-4 py-3 text-sm font-semibold" role="alert">
              {error}
            </p>
          )}

          <Button type="submit" variant="mint" fullWidth disabled={busy}>
            {busy ? 'bekleniyor…' : mode === 'login' ? 'giriş yap' : 'kayıt ol'}
          </Button>
        </form>
      </Card>
    </section>
  )
}
