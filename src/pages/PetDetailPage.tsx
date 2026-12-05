import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { api, ApiError } from '../api'
import AuthModal from '../components/AuthModal'
import BackButton from '../components/BackButton'
import Button from '../components/Button'
import Card from '../components/Card'
import Modal from '../components/Modal'
import { useToast } from '../components/Toast'
import { useAuth } from '../context/AuthContext'
import { useDocumentMeta } from '../hooks/useDocumentMeta'
import { useScrollTopOnMount } from '../hooks/useListScrollRestore'
import type { Pet, PetDetailResponse } from '../types'
import { parseIdParam } from '../utils/parseIdParam'
import {
  emojiForType,
  petPhotoUrl,
  petStatusLabel,
  placeholderColor,
} from '../utils/petMedia'
import { formatRelativeTr } from '../utils/relativeTime'

export default function PetDetailPage() {
  const { id: rawId } = useParams()
  const id = parseIdParam(rawId)
  const navigate = useNavigate()
  const { user } = useAuth()
  const { showToast } = useToast()
  useScrollTopOnMount()

  const [pet, setPet] = useState<Pet | null>(null)
  const [similar, setSimilar] = useState<Pet[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notFound, setNotFound] = useState(false)
  const [authOpen, setAuthOpen] = useState(false)
  const [applyOpen, setApplyOpen] = useState(false)
  const [phone, setPhone] = useState('')
  const [note, setNote] = useState('')
  const [formError, setFormError] = useState('')
  const [busy, setBusy] = useState(false)
  const [favorites, setFavorites] = useState<number[]>(() => {
    try {
      const raw = localStorage.getItem('patili-favs')
      return raw ? (JSON.parse(raw) as number[]) : []
    } catch {
      return []
    }
  })

  const load = useCallback(async () => {
    if (id === null) {
      setNotFound(true)
      setLoading(false)
      setPet(null)
      return
    }
    setLoading(true)
    setError('')
    setNotFound(false)
    try {
      const data = await api<PetDetailResponse>(`/api/pets/${id}`)
      setPet(data.pet)
      setSimilar(data.similar)
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) {
        setNotFound(true)
        setPet(null)
      } else {
        setError(err instanceof ApiError ? err.message : 'İlan yüklenemedi.')
      }
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => {
    void load()
  }, [load, user])

  useEffect(() => {
    localStorage.setItem('patili-favs', JSON.stringify(favorites))
  }, [favorites])

  const photo = pet ? petPhotoUrl(pet.photo) : null
  useDocumentMeta({
    title: pet
      ? `${pet.name} · Patili Dostlar`
      : notFound
        ? 'İlan yok · Patili Dostlar'
        : 'İlan · Patili Dostlar',
    description: pet
      ? `${pet.name} — ${pet.type}, ${pet.age} yaş. ${pet.about.slice(0, 140)}`
      : 'Patili Dostlar ilan detayı.',
    image: photo,
  })

  const fav = pet ? favorites.includes(pet.id) : false

  const toggleFav = () => {
    if (!pet) return
    setFavorites((prev) =>
      prev.includes(pet.id)
        ? prev.filter((x) => x !== pet.id)
        : [...prev, pet.id],
    )
  }

  const onShare = async () => {
    if (!pet) return
    const url = window.location.href
    const shareData = {
      title: `${pet.name} · Patili Dostlar`,
      text: `${pet.name} yuva arıyor — Patili Dostlar`,
      url,
    }
    try {
      if (typeof navigator.share === 'function') {
        await navigator.share(shareData)
        return
      }
    } catch {
      /* kullanıcı iptal */
      return
    }
    try {
      await navigator.clipboard.writeText(url)
      showToast('Bağlantı kopyalandı')
    } catch {
      showToast('Bağlantı kopyalanamadı.')
    }
  }

  const submitApply = async (event: FormEvent) => {
    event.preventDefault()
    if (!pet) return
    setBusy(true)
    setFormError('')
    try {
      await api(`/api/pets/${pet.id}/apply`, {
        method: 'POST',
        body: JSON.stringify({ phone, note }),
      })
      setApplyOpen(false)
      setPhone('')
      setNote('')
      showToast('Başvurun alındı')
      await load()
    } catch (err) {
      setFormError(
        err instanceof ApiError ? err.message : 'Başvuru gönderilemedi.',
      )
    } finally {
      setBusy(false)
    }
  }

  const deletePet = async () => {
    if (!pet) return
    if (
      !window.confirm(
        `${pet.name} ilanını kaldırmak istediğine emin misin?`,
      )
    ) {
      return
    }
    setBusy(true)
    try {
      await api(`/api/pets/${pet.id}`, { method: 'DELETE' })
      showToast('İlan kaldırıldı')
      navigate('/dostlar')
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'İlan silinemedi.')
    } finally {
      setBusy(false)
    }
  }

  const onSahiplen = () => {
    if (!user) {
      setAuthOpen(true)
      return
    }
    setFormError('')
    setApplyOpen(true)
  }

  if (loading) {
    return (
      <section className="mx-auto max-w-6xl px-4 py-10">
        <BackButton />
        <div className="grid gap-6 md:grid-cols-2" aria-busy="true">
          <div className="aspect-[4/3] animate-pulse rounded-3xl border-3 border-night bg-night/10" />
          <div className="space-y-3">
            <div className="h-10 w-2/3 animate-pulse rounded-2xl bg-night/10" />
            <div className="h-6 w-1/2 animate-pulse rounded-2xl bg-night/10" />
            <div className="h-24 animate-pulse rounded-2xl bg-night/10" />
            <div className="h-12 animate-pulse rounded-2xl bg-night/10" />
          </div>
        </div>
        <p className="sr-only">ilan yükleniyor…</p>
      </section>
    )
  }

  if (notFound || id === null) {
    return (
      <section className="mx-auto max-w-6xl px-4 py-10">
        <BackButton />
        <Card className="space-y-4 text-center sm:text-left">
          <h1 className="font-display text-3xl">Bu ilan artık yok</h1>
          <p className="text-night/70">
            silinmiş veya geçersiz bir adrese geldin.
          </p>
          <Link to="/dostlar">
            <Button variant="sky">sahiplen sayfasına dön</Button>
          </Link>
        </Card>
      </section>
    )
  }

  if (error || !pet) {
    return (
      <section className="mx-auto max-w-6xl px-4 py-10">
        <BackButton />
        <Card role="alert" className="space-y-4">
          <p className="font-semibold text-blush">{error || 'İlan yüklenemedi.'}</p>
          <Button variant="sky" onClick={() => void load()}>
            tekrar dene
          </Button>
        </Card>
      </section>
    )
  }

  return (
    <section className="mx-auto max-w-6xl px-4 py-10 pb-[calc(6.5rem+env(safe-area-inset-bottom))] md:pb-10">
      <BackButton />

      <div className="grid items-start gap-6 md:grid-cols-2 md:gap-8">
        <div
          className="aspect-[4/3] overflow-hidden rounded-3xl border-3 border-night shadow-sticker"
          style={{ background: placeholderColor(pet.type) }}
        >
          {photo ? (
            <img
              src={photo}
              alt={`${pet.name} fotoğrafı`}
              className="h-full w-full object-cover"
            />
          ) : (
            <div
              className="flex h-full items-center justify-center text-7xl"
              aria-hidden
            >
              {emojiForType(pet.type)}
            </div>
          )}
        </div>

        <div className="min-w-0 space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full border-3 border-night bg-mint px-3 py-1 text-sm font-bold">
              {petStatusLabel(pet.status)}
            </span>
            <span className="text-sm font-semibold text-night/60">
              {formatRelativeTr(pet.created_at)}
            </span>
          </div>
          <h1 className="font-display text-4xl break-words">{pet.name}</h1>
          <p className="text-lg font-semibold">
            {pet.type} · {pet.age} yaş
          </p>
          <p className="whitespace-pre-wrap text-night/80">{pet.about}</p>
          {pet.owner_display_name && (
            <p className="text-sm font-semibold text-night/70">
              İlan sahibi: {pet.owner_display_name}
            </p>
          )}

          <div className="hidden flex-col gap-2 sm:flex-row sm:flex-wrap md:flex">
            {pet.mine ? (
              <>
                <span className="inline-flex min-h-11 items-center rounded-2xl border-3 border-night bg-white px-4 font-bold">
                  Senin ilanın
                </span>
                <Button
                  variant="white"
                  disabled={busy}
                  onClick={() => void deletePet()}
                >
                  ilanı kaldır
                </Button>
              </>
            ) : pet.applied ? (
              <Button variant="white" disabled>
                başvurdun
              </Button>
            ) : (
              <Button variant="blush" onClick={onSahiplen}>
                sahiplen
              </Button>
            )}
            <Button variant="white" onClick={toggleFav} aria-label={fav ? 'Favoriden çıkar' : 'Favoriye ekle'}>
              {fav ? '❤️ favoride' : '🤍 favori'}
            </Button>
            <Button variant="sky" onClick={() => void onShare()}>
              ilanı paylaş
            </Button>
          </div>
        </div>
      </div>

      {/* Mobil sabit CTA */}
      <div
        className="fixed inset-x-0 bottom-0 z-40 border-t-3 border-night bg-lilac/95 px-3 pt-2 shadow-[0_-3px_0_#2A1B3D] backdrop-blur md:hidden"
        style={{ paddingBottom: 'max(0.5rem, env(safe-area-inset-bottom))' }}
      >
        <div className="mx-auto flex max-w-6xl flex-col gap-2">
          {pet.mine ? (
            <div className="flex gap-2">
              <span className="inline-flex min-h-11 flex-1 items-center justify-center rounded-2xl border-3 border-night bg-white px-3 text-sm font-bold">
                Senin ilanın
              </span>
              <Button
                variant="white"
                className="!min-h-11"
                disabled={busy}
                onClick={() => void deletePet()}
              >
                kaldır
              </Button>
            </div>
          ) : pet.applied ? (
            <Button variant="white" fullWidth disabled>
              başvurdun
            </Button>
          ) : (
            <Button variant="blush" fullWidth onClick={onSahiplen}>
              sahiplen
            </Button>
          )}
          <div className="flex gap-2">
            <Button
              variant="white"
              className="!min-h-11 flex-1"
              onClick={toggleFav}
            >
              {fav ? '❤️' : '🤍'} favori
            </Button>
            <Button
              variant="sky"
              className="!min-h-11 flex-1"
              onClick={() => void onShare()}
            >
              paylaş
            </Button>
          </div>
        </div>
      </div>

      {similar.length > 0 && (
        <div className="mt-12">
          <h2 className="mb-4 font-display text-2xl">Benzer dostlar</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {similar.map((s) => {
              const src = petPhotoUrl(s.photo)
              return (
                <Card key={s.id} hover className="relative !overflow-hidden !p-0">
                  <div
                    className="aspect-[4/3] border-b-3 border-night"
                    style={{ background: placeholderColor(s.type) }}
                  >
                    {src ? (
                      <img
                        src={src}
                        alt=""
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div
                        className="flex h-full items-center justify-center text-4xl"
                        aria-hidden
                      >
                        {emojiForType(s.type)}
                      </div>
                    )}
                  </div>
                  <div className="p-3">
                    <h3 className="font-display text-lg">
                      <Link
                        to={`/dostlar/${s.id}`}
                        className="stretched-link"
                        aria-label={`${s.name} ilanını aç`}
                      >
                        {s.name}
                      </Link>
                    </h3>
                    <p className="text-sm text-night/60">
                      {s.type} · {s.age} yaş
                    </p>
                  </div>
                </Card>
              )
            })}
          </div>
        </div>
      )}

      <AuthModal
        open={authOpen}
        onClose={() => setAuthOpen(false)}
        title="sahiplenmek için giriş yap"
        onSuccess={() => {
          setFormError('')
          setApplyOpen(true)
        }}
      />

      <Modal
        open={applyOpen}
        title={`${pet.name} için başvuru`}
        onClose={() => setApplyOpen(false)}
      >
        <form className="space-y-4" onSubmit={(e) => void submitApply(e)}>
          <label className="block space-y-1">
            <span className="font-semibold">telefon</span>
            <input
              className="w-full rounded-2xl border-3 border-night bg-white px-4 py-3"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              required
              maxLength={30}
            />
          </label>
          <label className="block space-y-1">
            <span className="font-semibold">not</span>
            <textarea
              className="min-h-24 w-full rounded-2xl border-3 border-night bg-white px-4 py-3"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              maxLength={500}
            />
          </label>
          {formError && (
            <p className="text-sm font-semibold text-blush" role="alert">
              {formError}
            </p>
          )}
          <Button type="submit" variant="blush" fullWidth disabled={busy}>
            {busy ? 'gönderiliyor…' : 'başvuruyu gönder'}
          </Button>
        </form>
      </Modal>
    </section>
  )
}
