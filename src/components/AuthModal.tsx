import { useState, type FormEvent } from 'react'
import { ApiError } from '../api'
import { useAuth } from '../context/AuthContext'
import Button from './Button'
import Modal from './Modal'

type Mode = 'login' | 'register'

interface AuthModalProps {
  open: boolean
  onClose: () => void
  onSuccess?: () => void
  title?: string
}

export default function AuthModal({
  open,
  onClose,
  onSuccess,
  title = 'devam etmek için giriş yap',
}: AuthModalProps) {
  const { login, register } = useAuth()
  const [mode, setMode] = useState<Mode>('login')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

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
      onSuccess?.()
      onClose()
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Giriş yapılamadı.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal open={open} title={title} onClose={onClose}>
      <div className="mb-4 flex gap-2 rounded-2xl border-3 border-night bg-white p-1">
        <button
          type="button"
          className={`min-h-11 flex-1 rounded-xl px-3 py-2 font-display ${mode === 'login' ? 'bg-sunny' : ''}`}
          onClick={() => setMode('login')}
        >
          giriş
        </button>
        <button
          type="button"
          className={`min-h-11 flex-1 rounded-xl px-3 py-2 font-display ${mode === 'register' ? 'bg-sunny' : ''}`}
          onClick={() => setMode('register')}
        >
          kayıt
        </button>
      </div>

      <form className="space-y-3" onSubmit={(e) => void onSubmit(e)}>
        {mode === 'register' && (
          <label className="block space-y-1">
            <span className="font-semibold">ad</span>
            <input
              className="w-full rounded-2xl border-3 border-night bg-white px-4 py-3 text-base"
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
            className="w-full rounded-2xl border-3 border-night bg-white px-4 py-3 text-base"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            autoComplete="email"
          />
        </label>
        <label className="block space-y-1">
          <span className="font-semibold">şifre</span>
          <input
            type="password"
            className="w-full rounded-2xl border-3 border-night bg-white px-4 py-3 text-base"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={6}
            autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
          />
        </label>
        {error && (
          <p className="text-sm font-semibold text-blush" role="alert">
            {error}
          </p>
        )}
        <Button type="submit" variant="mint" fullWidth disabled={busy}>
          {busy ? 'bekleniyor…' : mode === 'login' ? 'giriş yap' : 'kayıt ol'}
        </Button>
      </form>
    </Modal>
  )
}
