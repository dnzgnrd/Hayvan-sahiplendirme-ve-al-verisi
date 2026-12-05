import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api, ApiError } from '../api'
import Button from '../components/Button'
import Card from '../components/Card'
import HeroScene from '../components/HeroScene'
import OpenClinicsBox from '../components/OpenClinicsBox'
import type {
  Bundle,
  BundlesResponse,
  Pet,
  PetsResponse,
  Question,
  QuestionsResponse,
  StatsResponse,
} from '../types'
import { useListScrollRestore } from '../hooks/useListScrollRestore'
import { formatKurus } from '../utils/money'
import {
  emojiForType,
  petPhotoUrl,
  placeholderColor,
} from '../utils/petMedia'

function useCountUp(target: number, active: boolean): number {
  const [value, setValue] = useState(0)

  useEffect(() => {
    if (!active) return
    if (target <= 0) {
      setValue(0)
      return
    }

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduce) {
      setValue(target)
      return
    }

    let frame = 0
    const duration = 900
    const start = performance.now()
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration)
      const eased = 1 - (1 - progress) ** 3
      setValue(Math.round(target * eased))
      if (progress < 1) {
        frame = window.requestAnimationFrame(tick)
      }
    }
    frame = window.requestAnimationFrame(tick)
    return () => window.cancelAnimationFrame(frame)
  }, [target, active])

  return value
}

function StatCard({
  label,
  value,
  emptyHint,
  active,
}: {
  label: string
  value: number
  emptyHint: string
  active: boolean
}) {
  const shown = useCountUp(value, active)
  return (
    <Card className="text-center">
      <p className="font-display text-4xl text-night">
        {value === 0 ? '—' : shown}
      </p>
      <p className="mt-2 font-semibold">{label}</p>
      {value === 0 && (
        <p className="mt-2 text-sm text-night/70">{emptyHint}</p>
      )}
    </Card>
  )
}

const steps = [
  {
    title: 'Dostunu bul',
    text: 'ilanlara bak, kalbine dokunanı seç.',
    color: 'bg-sunny',
    icon: (
      <svg viewBox="0 0 64 64" className="h-14 w-14" aria-hidden>
        <circle cx="32" cy="32" r="28" fill="#FFD23F" stroke="#2A1B3D" strokeWidth="3" />
        <circle cx="24" cy="28" r="4" fill="#2A1B3D" />
        <circle cx="40" cy="28" r="4" fill="#2A1B3D" />
        <path d="M22 40c4 6 16 6 20 0" fill="none" stroke="#2A1B3D" strokeWidth="3" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    title: 'Başvur',
    text: 'kısa formu doldur, barınak seni arasın.',
    color: 'bg-mint',
    icon: (
      <svg viewBox="0 0 64 64" className="h-14 w-14" aria-hidden>
        <rect x="10" y="12" width="44" height="40" rx="10" fill="#3DDBB0" stroke="#2A1B3D" strokeWidth="3" />
        <path d="M20 28h24M20 38h16" stroke="#2A1B3D" strokeWidth="3" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    title: 'Yuvana al',
    text: 'tanışma sonrası yeni hayatınız başlar.',
    color: 'bg-blush',
    icon: (
      <svg viewBox="0 0 64 64" className="h-14 w-14" aria-hidden>
        <path
          d="M12 30 32 12l20 18v22H12z"
          fill="#FF6B8A"
          stroke="#2A1B3D"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <rect x="26" y="34" width="12" height="18" fill="#FFF3E3" stroke="#2A1B3D" strokeWidth="3" />
      </svg>
    ),
  },
]

export default function HomePage() {
  useListScrollRestore('home')
  const [stats, setStats] = useState<StatsResponse | null>(null)
  const [statsVisible, setStatsVisible] = useState(false)
  const [pets, setPets] = useState<Pet[]>([])
  const [questions, setQuestions] = useState<Question[]>([])
  const [bundles, setBundles] = useState<Bundle[]>([])
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    ;(async () => {
      try {
        const [statsData, petsData, questionsData, bundlesData] =
          await Promise.all([
            api<StatsResponse>('/api/stats'),
            api<PetsResponse>('/api/pets'),
            api<QuestionsResponse>('/api/questions'),
            api<BundlesResponse>('/api/bundles'),
          ])
        if (!active) return
        setStats(statsData)
        setPets(petsData.pets.slice(0, 4))
        setQuestions(questionsData.questions.slice(0, 3))
        setBundles(bundlesData.bundles.slice(0, 3))
      } catch (err) {
        if (active) {
          setError(err instanceof ApiError ? err.message : 'Veriler alınamadı.')
        }
      }
    })()
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    const el = document.getElementById('home-stats')
    if (!el) return

    const reveal = () => setStatsVisible(true)

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          reveal()
          observer.disconnect()
        }
      },
      { threshold: 0.15, rootMargin: '0px 0px -40px 0px' },
    )
    observer.observe(el)

    const rect = el.getBoundingClientRect()
    if (rect.top < window.innerHeight * 0.9 && rect.bottom > 0) {
      reveal()
      observer.disconnect()
    }

    return () => observer.disconnect()
  }, [stats])

  return (
    <div>
      <section className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-10 lg:grid-cols-2 lg:py-16">
        <div className="order-2 space-y-6 lg:order-1">
          <p className="font-display text-4xl leading-none text-night sm:text-5xl">
            Patili Dostlar
          </p>
          <h1 className="max-w-xl font-display text-2xl leading-snug text-night sm:text-3xl">
            Seni izleyen biri var. Evde bir yer ayır.
          </h1>
          <p className="max-w-lg text-lg text-night/80">
            sahiplendirilecek dostları keşfet, mahalle kliniklerini bul,
            topluluğa soru sor — hepsi bir yerde.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link to="/dostlar">
              <Button variant="sunny">dostunu bul</Button>
            </Link>
            <Link to="/sorular">
              <Button variant="mint">soru sor</Button>
            </Link>
          </div>
        </div>
        <div className="order-1 lg:order-2">
          <HeroScene />
        </div>
      </section>

      <OpenClinicsBox />

      {error && (
        <p className="mx-auto mb-6 max-w-6xl px-4 text-sm font-semibold text-blush" role="alert">
          {error}
        </p>
      )}

      <section id="home-stats" className="mx-auto max-w-6xl px-4 py-8">
        <div className="head mb-6">
          <h2>Bugün burada</h2>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <StatCard
            label="yuvasını bekleyen dost"
            value={stats?.available_pets ?? 0}
            emptyHint="İlk ilanı sen ver!"
            active={statsVisible && stats !== null}
          />
          <StatCard
            label="topluluk sorusu"
            value={stats?.questions ?? 0}
            emptyHint="İlk soruyu sen sor!"
            active={statsVisible && stats !== null}
          />
          <StatCard
            label="başvuru"
            value={stats?.applications ?? 0}
            emptyHint="İlk başvuruyu sen yap!"
            active={statsVisible && stats !== null}
          />
        </div>
      </section>

      {bundles.length > 0 && (
        <section className="mx-auto max-w-6xl px-4 py-8">
          <div className="head mb-6 flex flex-wrap items-end justify-between gap-3">
            <h2>Avantajlı paketler</h2>
            <Link to="/magaza">
              <Button variant="sky">tüm paketler</Button>
            </Link>
          </div>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {bundles.map((bundle) => (
              <Card
                key={bundle.id}
                hover
                className="relative !border-sky min-w-0 space-y-2"
              >
                <h3 className="font-display text-xl">
                  <Link
                    to={`/paketler/${bundle.id}`}
                    className="stretched-link"
                    aria-label={`${bundle.name} paketini aç`}
                  >
                    {bundle.name}
                  </Link>
                </h3>
                <p className="text-sm text-night/70 line-clamp-2">
                  {bundle.description}
                </p>
                <div className="flex flex-wrap items-baseline gap-2">
                  <span className="text-sm text-night/50 line-through">
                    {formatKurus(bundle.list_total_kurus)}
                  </span>
                  <span className="font-bold">
                    {formatKurus(bundle.price_kurus)}
                  </span>
                </div>
                {bundle.savings_kurus > 0 && (
                  <p className="text-sm font-semibold text-blush">
                    {formatKurus(bundle.savings_kurus)} kazanç
                  </p>
                )}
              </Card>
            ))}
          </div>
        </section>
      )}

      <section className="mx-auto max-w-6xl px-4 py-8">
        <div className="head mb-6 flex flex-wrap items-end justify-between gap-3">
          <h2>Yeni gelen dostlar</h2>
          <Link to="/dostlar">
            <Button variant="sky">hepsini gör</Button>
          </Link>
        </div>
        {pets.length === 0 ? (
          <Card>
            <p>henüz ilan yok. ilk dostu sen ekle!</p>
          </Card>
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {pets.map((pet) => {
              const src = petPhotoUrl(pet.photo)
              const bg = placeholderColor(pet.type)
              return (
                <Card
                  key={pet.id}
                  hover
                  className="relative !overflow-hidden !p-0"
                >
                  <div
                    className="aspect-[4/3] border-b-3 border-night"
                    style={{ background: bg }}
                  >
                    {src ? (
                      <img
                        src={src}
                        alt=""
                        loading="lazy"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div
                        className="flex h-full items-center justify-center text-5xl"
                        aria-hidden
                      >
                        {emojiForType(pet.type)}
                      </div>
                    )}
                  </div>
                  <div className="p-4">
                    <h3 className="font-display text-xl">
                      <Link
                        to={`/dostlar/${pet.id}`}
                        className="stretched-link"
                        aria-label={`${pet.name} ilanını aç`}
                      >
                        {pet.name}
                      </Link>
                    </h3>
                    <p className="text-sm font-semibold text-night/60">
                      {pet.type} · {pet.age} yaş
                    </p>
                  </div>
                </Card>
              )
            })}
          </div>
        )}
      </section>

      <section className="mx-auto max-w-6xl px-4 py-8">
        <div className="head mb-6">
          <h2>Nasıl çalışır</h2>
        </div>
        <div className="grid gap-5 md:grid-cols-3">
          {steps.map((step) => (
            <Card key={step.title} className={`${step.color} !shadow-sticker`}>
              <div className="mb-3">{step.icon}</div>
              <h3 className="font-display text-2xl">{step.title}</h3>
              <p className="mt-2 text-night/80">{step.text}</p>
            </Card>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-8 pb-14">
        <div className="head mb-6 flex flex-wrap items-end justify-between gap-3">
          <h2>Topluluktan son sorular</h2>
          <Link to="/sorular">
            <Button variant="mint">soru sor</Button>
          </Link>
        </div>
        {questions.length === 0 ? (
          <Card>
            <p>henüz soru yok. ilk soruyu sen sor!</p>
          </Card>
        ) : (
          <div className="q-list">
            {questions.map((question) => (
              <article key={question.id} className="q">
                <p className="meta">{question.user_name} sordu</p>
                <h3 className="q-title">{question.title}</h3>
                <p>{question.body}</p>
                <p className="meta mt-2">
                  {question.answers.length} cevap
                </p>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
