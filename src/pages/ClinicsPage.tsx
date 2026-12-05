import { useCallback, useEffect, useMemo, useState } from 'react'
import { api, ApiError } from '../api'
import BackButton from '../components/BackButton'
import Button from '../components/Button'
import Card from '../components/Card'
import ClinicStatusBadge, {
  clinicBorderClass,
} from '../components/ClinicStatusBadge'
import EmptyState from '../components/EmptyState'
import LoadingState from '../components/LoadingState'
import { useTickingNow } from '../hooks/useTickingNow'
import type { Clinic, ClinicsResponse } from '../types'
import {
  getClinicStatus,
  getIstanbulParts,
  getWeeklyHoursRows,
  isClinicOpenNow,
} from '../utils/clinicStatus'

function phoneHref(phone: string): string {
  return `tel:${phone.replaceAll(/\s+/g, '')}`
}

export default function ClinicsPage() {
  const now = useTickingNow()
  const [clinics, setClinics] = useState<Clinic[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [locationNote, setLocationNote] = useState(
    'konum kullanmadan varsayılan sıra gösteriliyor.',
  )
  const [locating, setLocating] = useState(false)
  const [onlyOpen, setOnlyOpen] = useState(false)
  const [openHoursId, setOpenHoursId] = useState<number | null>(null)

  const load = useCallback(async (lat?: number, lng?: number) => {
    setLoading(true)
    setError('')
    try {
      const query =
        lat !== undefined && lng !== undefined
          ? `?lat=${encodeURIComponent(String(lat))}&lng=${encodeURIComponent(String(lng))}`
          : ''
      const data = await api<ClinicsResponse>(`/api/clinics${query}`)
      setClinics(data.clinics)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Klinikler alınamadı.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const requestLocation = () => {
    if (!navigator.geolocation) {
      setLocationNote(
        'Tarayıcın konum desteklemiyor, klinikleri varsayılan sırayla gösteriyoruz.',
      )
      void load()
      return
    }
    setLocating(true)
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocationNote('klinikler sana yakınlığa göre sıralandı.')
        setLocating(false)
        void load(pos.coords.latitude, pos.coords.longitude)
      },
      () => {
        setLocationNote(
          'Konum izni verilmedi, klinikleri varsayılan sırayla gösteriyoruz.',
        )
        setLocating(false)
        void load()
      },
      { enableHighAccuracy: false, timeout: 8000 },
    )
  }

  const todayKey = getIstanbulParts(now).dayKey

  const rows = useMemo(
    () =>
      clinics.map((clinic) => ({
        clinic,
        status: getClinicStatus(clinic.open_hours, clinic.is_24h, now),
      })),
    [clinics, now],
  )

  const visible = onlyOpen
    ? rows.filter((row) => isClinicOpenNow(row.status))
    : rows

  return (
    <section className="mx-auto max-w-6xl px-4 py-10">
      <BackButton />
      <div className="head mb-4">
        <h2>Klinikler</h2>
      </div>

      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <p className="text-night/70">{locationNote}</p>
        <div className="flex flex-wrap items-center gap-3">
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-2xl border-3 border-night bg-white px-3 py-2 text-sm font-bold shadow-sticker-sm">
            <input
              type="checkbox"
              className="h-4 w-4 accent-mint"
              checked={onlyOpen}
              onChange={(e) => setOnlyOpen(e.target.checked)}
            />
            sadece açık olanlar
          </label>
          <Button
            variant="sky"
            onClick={requestLocation}
            disabled={locating || loading}
          >
            {locating ? 'konum alınıyor…' : 'konumumu kullan'}
          </Button>
        </div>
      </div>

      {loading && <LoadingState label="klinikler yükleniyor…" />}
      {!loading && error && (
        <div
          className="rounded-2xl border-3 border-night bg-blush/20 px-4 py-4"
          role="alert"
        >
          <p className="font-semibold">{error}</p>
          <Button variant="night" className="mt-3" onClick={() => void load()}>
            tekrar dene
          </Button>
        </div>
      )}
      {!loading && !error && visible.length === 0 && (
        <EmptyState
          message={
            onlyOpen
              ? 'şu an açık klinik yok. filtreyi kapatıp tümünü görebilirsin.'
              : 'Henüz klinik yok.'
          }
        />
      )}

      <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {visible.map(({ clinic, status }) => {
          const hoursOpen = openHoursId === clinic.id
          const weekly = getWeeklyHoursRows(clinic.open_hours, todayKey)
          return (
            <Card
              key={clinic.id}
              hover
              className={clinicBorderClass[status.state]}
            >
              <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
                <h3 className="font-display text-2xl">{clinic.name}</h3>
                <ClinicStatusBadge status={status} size="md" />
              </div>

              <p className="mt-3 text-night/80">{clinic.address}</p>
              <p className="mt-1 font-semibold">{clinic.phone}</p>
              {clinic.distance_km !== null && clinic.distance_km !== undefined && (
                <p className="mt-2 text-sm font-semibold text-night/60">
                  yaklaşık {clinic.distance_km.toLocaleString('tr-TR')} km
                </p>
              )}

              <div className="mt-4 flex flex-wrap gap-2">
                <a href={phoneHref(clinic.phone)}>
                  <Button
                    variant={status.state === '24h' ? 'blush' : 'mint'}
                    className="!px-4 !py-2 text-sm"
                  >
                    ara
                  </Button>
                </a>
                <Button
                  variant="white"
                  className="!px-4 !py-2 text-sm"
                  aria-expanded={hoursOpen}
                  onClick={() =>
                    setOpenHoursId(hoursOpen ? null : clinic.id)
                  }
                >
                  {hoursOpen ? 'saatleri gizle' : 'çalışma saatleri'}
                </Button>
              </div>

              {hoursOpen && (
                <ul className="mt-4 space-y-1 rounded-2xl border-3 border-night/15 bg-lilac/60 p-3 text-sm">
                  {clinic.is_24h ? (
                    <li className="font-bold">her gün · 7/24 açık</li>
                  ) : (
                    weekly.map((row) => (
                      <li
                        key={row.key}
                        className={[
                          'flex justify-between gap-3 rounded-lg px-2 py-1',
                          row.isToday
                            ? 'bg-sunny/60 font-bold ring-2 ring-night'
                            : '',
                        ]
                          .filter(Boolean)
                          .join(' ')}
                      >
                        <span>{row.label}</span>
                        <span>{row.hoursText}</span>
                      </li>
                    ))
                  )}
                </ul>
              )}
            </Card>
          )
        })}
      </div>
    </section>
  )
}
