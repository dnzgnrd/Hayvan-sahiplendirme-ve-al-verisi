import { useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { api, ApiError } from '../api'
import AuthModal from '../components/AuthModal'
import BackButton from '../components/BackButton'
import Button from '../components/Button'
import Card from '../components/Card'
import EmptyState from '../components/EmptyState'
import LoadingState from '../components/LoadingState'
import Modal from '../components/Modal'
import { useAuth } from '../context/AuthContext'
import { useListScrollRestore } from '../hooks/useListScrollRestore'
import type { Pet, PetsResponse } from '../types'
import {
  emojiForType,
  petPhotoUrl,
  placeholderColor,
} from '../utils/petMedia'

export default function PetsPage() {
  useListScrollRestore('pets')
  const { user } = useAuth()
  const [pets, setPets] = useState<Pet[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [favorites, setFavorites] = useState<number[]>(() => {
    try {
      const raw = localStorage.getItem('patili-favs')
      return raw ? (JSON.parse(raw) as number[]) : []
    } catch {
      return []
    }
  })

  const [applyPet, setApplyPet] = useState<Pet | null>(null)
  const [authOpen, setAuthOpen] = useState(false)
  const [phone, setPhone] = useState('')
  const [note, setNote] = useState('')
  const [formError, setFormError] = useState('')
  const [busy, setBusy] = useState(false)

  const [showCreate, setShowCreate] = useState(false)
  const [newName, setNewName] = useState('')
  const [newType, setNewType] = useState('kedi')
  const [newAge, setNewAge] = useState(1)
  const [newAbout, setNewAbout] = useState('')
  const [newPhoto, setNewPhoto] = useState<File | null>(null)
  const [photoPreview, setPhotoPreview] = useState<string | null>(null)

  const load = async () => {
    setLoading(true)
    setError('')
    try {
      const data = await api<PetsResponse>('/api/pets')
      setPets(data.pets)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Liste alınamadı.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void load()
  }, [user])

  useEffect(() => {
    localStorage.setItem('patili-favs', JSON.stringify(favorites))
  }, [favorites])

  const toggleFav = (id: number) => {
    setFavorites((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    )
  }

  const submitApply = async (event: FormEvent) => {
    event.preventDefault()
    if (!applyPet) return
    setBusy(true)
    setFormError('')
    try {
      await api(`/api/pets/${applyPet.id}/apply`, {
        method: 'POST',
        body: JSON.stringify({ phone, note }),
      })
      setApplyPet(null)
      setPhone('')
      setNote('')
      await load()
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : 'Başvuru gönderilemedi.')
    } finally {
      setBusy(false)
    }
  }

  const onPhotoChange = (file: File | null) => {
    if (photoPreview) {
      URL.revokeObjectURL(photoPreview)
    }
    setNewPhoto(file)
    setPhotoPreview(file ? URL.createObjectURL(file) : null)
  }

  const resetCreateForm = () => {
    setNewName('')
    setNewType('kedi')
    setNewAbout('')
    setNewAge(1)
    onPhotoChange(null)
  }

  const submitCreate = async (event: FormEvent) => {
    event.preventDefault()
    setBusy(true)
    setFormError('')
    try {
      const form = new FormData()
      form.append('name', newName)
      form.append('type', newType)
      form.append('age', String(newAge))
      form.append('about', newAbout)
      if (newPhoto) {
        form.append('photo', newPhoto)
      }
      await api('/api/pets', {
        method: 'POST',
        body: form,
      })
      setShowCreate(false)
      resetCreateForm()
      await load()
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : 'İlan eklenemedi.')
    } finally {
      setBusy(false)
    }
  }

  const deletePet = async (pet: Pet) => {
    if (!window.confirm(`${pet.name} ilanını kaldırmak istediğine emin misin?`)) {
      return
    }
    setBusy(true)
    setError('')
    try {
      await api(`/api/pets/${pet.id}`, { method: 'DELETE' })
      await load()
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'İlan silinemedi.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="mx-auto max-w-6xl px-4 py-10">
      <BackButton />
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="head">
          <h2>Dostunu bul</h2>
          <p className="mt-3 text-night/70">
            yuva arayan patili arkadaşlar burada.
          </p>
        </div>
        {user ? (
          <Button variant="sky" onClick={() => { setFormError(''); setShowCreate(true) }}>
            ilan ekle
          </Button>
        ) : (
          <Link to="/giris">
            <Button variant="white">ilan eklemek için giriş yap</Button>
          </Link>
        )}
      </div>

      {loading && <LoadingState label="dostlar yükleniyor…" />}
      {!loading && error && (
        <p className="rounded-2xl border-3 border-night bg-blush/20 px-4 py-3" role="alert">
          {error}
        </p>
      )}
      {!loading && !error && pets.length === 0 && (
        <EmptyState message="Henüz ilan yok. İlk dostu sen ekle!" />
      )}

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {pets.map((pet) => {
          const fav = favorites.includes(pet.id)
          const src = petPhotoUrl(pet.photo)
          return (
            <Card
              key={pet.id}
              hover
              className="relative flex flex-col overflow-hidden !p-0"
            >
              <div className="relative aspect-[4/3] w-full border-b-3 border-night">
                {src ? (
                  <img
                    src={src}
                    alt=""
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div
                    className="flex h-full w-full items-center justify-center text-6xl"
                    style={{ background: placeholderColor(pet.type) }}
                    aria-hidden
                  >
                    {emojiForType(pet.type)}
                  </div>
                )}
                <button
                  type="button"
                  aria-label={fav ? 'Favoriden çıkar' : 'Favoriye ekle'}
                  className={[
                    'absolute right-3 top-3 z-10 rounded-xl border-3 border-night bg-white px-2 py-1 text-xl shadow-sticker-sm',
                    'active:translate-y-[3px] active:shadow-none',
                    fav ? 'scale-110 motion-reduce:scale-100' : '',
                  ].join(' ')}
                  onClick={() => toggleFav(pet.id)}
                >
                  {fav ? '❤️' : '🤍'}
                </button>
              </div>
              <div className="flex flex-1 flex-col p-5">
                <h2 className="font-display text-2xl">
                  <Link
                    to={`/dostlar/${pet.id}`}
                    className="stretched-link"
                    aria-label={`${pet.name} ilanını aç`}
                  >
                    {pet.name}
                  </Link>
                </h2>
                <p className="text-sm font-semibold text-night/60">
                  {pet.type} · {pet.age} yaş
                </p>
                <p className="mb-4 mt-2 flex-1 text-night/80 line-clamp-3">
                  {pet.about}
                </p>
                <div className="relative z-10 flex flex-wrap gap-2">
                  {user ? (
                    pet.applied ? (
                      <Button variant="white" disabled>
                        başvurdun
                      </Button>
                    ) : pet.mine ? null : (
                      <Button
                        variant="blush"
                        onClick={() => {
                          setFormError('')
                          setApplyPet(pet)
                        }}
                      >
                        sahiplen
                      </Button>
                    )
                  ) : (
                    <Button variant="white" onClick={() => setAuthOpen(true)}>
                      sahiplenmek için giriş yap
                    </Button>
                  )}
                  {pet.mine && (
                    <Button
                      variant="white"
                      disabled={busy}
                      onClick={() => void deletePet(pet)}
                    >
                      ilanı kaldır
                    </Button>
                  )}
                </div>
              </div>
            </Card>
          )
        })}
      </div>

      <AuthModal
        open={authOpen}
        onClose={() => setAuthOpen(false)}
        title="sahiplenmek için giriş yap"
      />

      <Modal
        open={applyPet !== null}
        title={applyPet ? `${applyPet.name} için başvuru` : 'Başvuru'}
        onClose={() => setApplyPet(null)}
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

      <Modal
        open={showCreate}
        title="Yeni ilan"
        onClose={() => {
          setShowCreate(false)
          resetCreateForm()
        }}
      >
        <form className="space-y-4" onSubmit={(e) => void submitCreate(e)}>
          <label className="block space-y-1">
            <span className="font-semibold">ad</span>
            <input
              className="w-full rounded-2xl border-3 border-night bg-white px-4 py-3"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              required
              maxLength={100}
            />
          </label>
          <label className="block space-y-1">
            <span className="font-semibold">tür</span>
            <select
              className="w-full rounded-2xl border-3 border-night bg-white px-4 py-3"
              value={newType}
              onChange={(e) => setNewType(e.target.value)}
            >
              <option value="kedi">kedi</option>
              <option value="köpek">köpek</option>
              <option value="tavşan">tavşan</option>
              <option value="kuş">kuş</option>
            </select>
          </label>
          <label className="block space-y-1">
            <span className="font-semibold">yaş</span>
            <input
              type="number"
              min={0}
              max={40}
              className="w-full rounded-2xl border-3 border-night bg-white px-4 py-3"
              value={newAge}
              onChange={(e) => setNewAge(Number(e.target.value))}
              required
            />
          </label>
          <label className="block space-y-1">
            <span className="font-semibold">hakkında</span>
            <textarea
              className="min-h-24 w-full rounded-2xl border-3 border-night bg-white px-4 py-3"
              value={newAbout}
              onChange={(e) => setNewAbout(e.target.value)}
              required
              maxLength={500}
            />
          </label>
          <label className="block space-y-1">
            <span className="font-semibold">fotoğraf (isteğe bağlı)</span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="w-full rounded-2xl border-3 border-night bg-white px-4 py-3"
              onChange={(e) => onPhotoChange(e.target.files?.[0] ?? null)}
            />
          </label>
          {photoPreview && (
            <img
              src={photoPreview}
              alt="Seçilen fotoğraf önizlemesi"
              className="max-h-40 w-full rounded-2xl border-3 border-night object-cover"
            />
          )}
          {formError && (
            <p className="text-sm font-semibold text-blush" role="alert">
              {formError}
            </p>
          )}
          <Button type="submit" variant="sky" fullWidth disabled={busy}>
            {busy ? 'kaydediliyor…' : 'ilanı yayınla'}
          </Button>
        </form>
      </Modal>
    </section>
  )
}
