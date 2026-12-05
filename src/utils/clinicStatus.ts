/** Klinik açık/kapalı durumu — Europe/Istanbul saat diliminde. */

export const CLINIC_TZ = 'Europe/Istanbul'

export type ClinicStatusState = 'open' | 'closing-soon' | 'closed' | '24h'

export interface ClinicStatus {
  state: ClinicStatusState
  label: string
  detail: string
}

export type DayKey =
  | 'pazartesi'
  | 'sali'
  | 'carsamba'
  | 'persembe'
  | 'cuma'
  | 'cumartesi'
  | 'pazar'

export interface DaySchedule {
  closed: boolean
  /** Dakika (0–1439), kapalıysa null */
  openMin: number | null
  closeMin: number | null
  /** Gösterim için "09:00" */
  openLabel: string | null
  closeLabel: string | null
}

export type OpenHoursInput = Record<string, string> | string[] | null | undefined

export const DAY_KEYS: DayKey[] = [
  'pazartesi',
  'sali',
  'carsamba',
  'persembe',
  'cuma',
  'cumartesi',
  'pazar',
]

export const DAY_LABELS: Record<DayKey, string> = {
  pazartesi: 'pazartesi',
  sali: 'salı',
  carsamba: 'çarşamba',
  persembe: 'perşembe',
  cuma: 'cuma',
  cumartesi: 'cumartesi',
  pazar: 'pazar',
}

const WEEKDAY_TO_KEY: Record<string, DayKey> = {
  Mon: 'pazartesi',
  Tue: 'sali',
  Wed: 'carsamba',
  Thu: 'persembe',
  Fri: 'cuma',
  Sat: 'cumartesi',
  Sun: 'pazar',
}

const LEGACY_EXPAND: Record<string, DayKey[]> = {
  her_gun: [...DAY_KEYS],
  hergun: [...DAY_KEYS],
  hafta_ici: ['pazartesi', 'sali', 'carsamba', 'persembe', 'cuma'],
  haftaici: ['pazartesi', 'sali', 'carsamba', 'persembe', 'cuma'],
  pazartesi_cuma: ['pazartesi', 'sali', 'carsamba', 'persembe', 'cuma'],
  hafta_sonu: ['cumartesi', 'pazar'],
  cumartesi: ['cumartesi'],
  pazar: ['pazar'],
  pazartesi: ['pazartesi'],
  sali: ['sali'],
  carsamba: ['carsamba'],
  persembe: ['persembe'],
  cuma: ['cuma'],
}

interface IstanbulParts {
  year: number
  month: number
  day: number
  hour: number
  minute: number
  dayKey: DayKey
  minutes: number
}

function parseHm(value: string): number | null {
  const m = /^(\d{1,2}):(\d{2})$/.exec(value.trim())
  if (!m) return null
  const h = Number(m[1])
  const min = Number(m[2])
  if (!Number.isFinite(h) || !Number.isFinite(min)) return null
  if (h < 0 || h > 24 || min < 0 || min > 59) return null
  if (h === 24 && min !== 0) return null
  return h * 60 + min
}

function formatHm(totalMin: number): string {
  const normalized = ((totalMin % 1440) + 1440) % 1440
  const h = Math.floor(normalized / 60)
  const m = normalized % 60
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
}

function parseDayValue(raw: string): DaySchedule {
  const value = raw.trim().toLocaleLowerCase('tr')
  if (
    value === '' ||
    value === 'kapalı' ||
    value === 'kapali' ||
    value === 'closed' ||
    value === '-'
  ) {
    return {
      closed: true,
      openMin: null,
      closeMin: null,
      openLabel: null,
      closeLabel: null,
    }
  }

  const range = raw.trim().match(/^(\d{1,2}:\d{2})\s*[-–—]\s*(\d{1,2}:\d{2})$/)
  if (!range) {
    return {
      closed: true,
      openMin: null,
      closeMin: null,
      openLabel: null,
      closeLabel: null,
    }
  }

  const openMin = parseHm(range[1] ?? '')
  let closeMin = parseHm(range[2] ?? '')
  if (openMin === null || closeMin === null) {
    return {
      closed: true,
      openMin: null,
      closeMin: null,
      openLabel: null,
      closeLabel: null,
    }
  }

  // 00:00-24:00 → tam gün
  if (closeMin === 24 * 60) closeMin = 0

  if (openMin === closeMin) {
    // 00:00-00:00 veya aynı saat → kapalı sayma; 24h için is_24h kullanılır
    return {
      closed: true,
      openMin: null,
      closeMin: null,
      openLabel: null,
      closeLabel: null,
    }
  }

  return {
    closed: false,
    openMin,
    closeMin,
    openLabel: formatHm(openMin),
    closeLabel: closeMin === 0 && openMin > 0 ? '24:00' : formatHm(closeMin),
  }
}

function emptyWeek(): Record<DayKey, DaySchedule> {
  const week = {} as Record<DayKey, DaySchedule>
  for (const key of DAY_KEYS) {
    week[key] = {
      closed: true,
      openMin: null,
      closeMin: null,
      openLabel: null,
      closeLabel: null,
    }
  }
  return week
}

/** open_hours JSON'unu haftanın 7 gününe çevirir (eski anahtarları da genişletir). */
export function normalizeOpenHours(
  openHours: OpenHoursInput,
): Record<DayKey, DaySchedule> {
  const week = emptyWeek()
  if (!openHours) return week

  const entries: [string, string][] = Array.isArray(openHours)
    ? openHours.map((v, i) => [DAY_KEYS[i] ?? `day_${i}`, String(v)])
    : Object.entries(openHours).map(([k, v]) => [k, String(v)])

  for (const [rawKey, rawValue] of entries) {
    const key = rawKey.trim().toLocaleLowerCase('tr').replaceAll(' ', '_')
    const schedule = parseDayValue(rawValue)
    const expanded =
      LEGACY_EXPAND[key] ??
      (DAY_KEYS.includes(key as DayKey) ? [key as DayKey] : null)
    if (!expanded) continue
    for (const day of expanded) {
      week[day] = schedule
    }
  }

  return week
}

export function getIstanbulParts(date: Date): IstanbulParts {
  const fmt = new Intl.DateTimeFormat('en-GB', {
    timeZone: CLINIC_TZ,
    weekday: 'short',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  })

  const parts = fmt.formatToParts(date)
  const get = (type: Intl.DateTimeFormatPartTypes): string =>
    parts.find((p) => p.type === type)?.value ?? ''

  const weekday = get('weekday')
  const dayKey = WEEKDAY_TO_KEY[weekday]
  if (!dayKey) {
    throw new Error(`Bilinmeyen haftanın günü: ${weekday}`)
  }

  const hour = Number(get('hour'))
  const minute = Number(get('minute'))

  return {
    year: Number(get('year')),
    month: Number(get('month')),
    day: Number(get('day')),
    hour,
    minute,
    dayKey,
    minutes: hour * 60 + minute,
  }
}

function dayIndex(key: DayKey): number {
  return DAY_KEYS.indexOf(key)
}

function addDaysKey(key: DayKey, delta: number): DayKey {
  const idx = (dayIndex(key) + delta + 7) % 7
  return DAY_KEYS[idx] ?? 'pazartesi'
}

/** Belirli bir gün programında `minutes` anında açık mı ve kapanışa kaç dk kaldı. */
function opennessAt(
  schedule: DaySchedule,
  minutes: number,
): { open: boolean; minutesToClose: number | null; closeLabel: string | null } {
  if (schedule.closed || schedule.openMin === null || schedule.closeMin === null) {
    return { open: false, minutesToClose: null, closeLabel: null }
  }

  const { openMin, closeMin } = schedule

  if (openMin < closeMin) {
    // Aynı gün: [open, close)
    if (minutes >= openMin && minutes < closeMin) {
      return {
        open: true,
        minutesToClose: closeMin - minutes,
        closeLabel: schedule.closeLabel,
      }
    }
    return { open: false, minutesToClose: null, closeLabel: null }
  }

  // Gece yarısını geçen: [open, 1440) U [0, close)
  if (minutes >= openMin) {
    return {
      open: true,
      minutesToClose: 1440 - minutes + closeMin,
      closeLabel: schedule.closeLabel,
    }
  }
  if (minutes < closeMin) {
    return {
      open: true,
      minutesToClose: closeMin - minutes,
      closeLabel: schedule.closeLabel,
    }
  }
  return { open: false, minutesToClose: null, closeLabel: null }
}

function findActiveWindow(
  week: Record<DayKey, DaySchedule>,
  dayKey: DayKey,
  minutes: number,
): {
  open: boolean
  minutesToClose: number | null
  closeLabel: string | null
  sourceDay: DayKey
} {
  const today = opennessAt(week[dayKey], minutes)
  if (today.open) {
    return { ...today, sourceDay: dayKey }
  }

  // Dünden sarkan gece yarısı penceresi
  const yesterdayKey = addDaysKey(dayKey, -1)
  const yesterday = week[yesterdayKey]
  if (
    yesterday &&
    !yesterday.closed &&
    yesterday.openMin !== null &&
    yesterday.closeMin !== null &&
    yesterday.openMin > yesterday.closeMin
  ) {
    const spill = opennessAt(yesterday, minutes)
    // spill sadece minutes < closeMin iken true olur (openMin tarafı bugünün schedule'ında)
    if (spill.open && minutes < (yesterday.closeMin ?? 0)) {
      return { ...spill, sourceDay: yesterdayKey }
    }
  }

  return {
    open: false,
    minutesToClose: null,
    closeLabel: null,
    sourceDay: dayKey,
  }
}

interface NextOpen {
  dayOffset: number
  dayKey: DayKey
  openLabel: string
}

function findNextOpen(
  week: Record<DayKey, DaySchedule>,
  dayKey: DayKey,
  minutes: number,
): NextOpen | null {
  for (let offset = 0; offset < 7; offset += 1) {
    const key = addDaysKey(dayKey, offset)
    const schedule = week[key]
    if (
      !schedule ||
      schedule.closed ||
      schedule.openMin === null ||
      !schedule.openLabel
    ) {
      continue
    }

    if (offset === 0) {
      const { openMin, closeMin } = schedule
      if (openMin === null || closeMin === null) continue

      if (openMin < closeMin) {
        // Bugün henüz açılmadı
        if (minutes < openMin) {
          return { dayOffset: 0, dayKey: key, openLabel: schedule.openLabel }
        }
      } else {
        // Gece yarısını geçen: öğleden sonra kapalıysa bugün openMin'de açılır
        if (minutes >= closeMin && minutes < openMin) {
          return { dayOffset: 0, dayKey: key, openLabel: schedule.openLabel }
        }
      }
      continue
    }

    return { dayOffset: offset, dayKey: key, openLabel: schedule.openLabel }
  }

  return null
}

function formatNextOpenDetail(next: NextOpen): string {
  if (next.dayOffset === 0) {
    return `bugün ${next.openLabel}'da açılıyor`
  }
  if (next.dayOffset === 1) {
    return `yarın ${next.openLabel}'da açılıyor`
  }
  return `${DAY_LABELS[next.dayKey]} ${next.openLabel}'da açılıyor`
}

/**
 * Klinik durumunu hesaplar.
 * @param now Test için enjekte edilebilir; varsayılan Date.now()
 */
export function getClinicStatus(
  openHours: OpenHoursInput,
  is24h: boolean,
  now: Date = new Date(),
): ClinicStatus {
  if (is24h) {
    return { state: '24h', label: '7/24 açık', detail: '' }
  }

  const week = normalizeOpenHours(openHours)
  const parts = getIstanbulParts(now)
  const active = findActiveWindow(week, parts.dayKey, parts.minutes)

  if (active.open && active.minutesToClose !== null) {
    if (active.minutesToClose < 60) {
      const mins = Math.max(1, Math.round(active.minutesToClose))
      return {
        state: 'closing-soon',
        label: 'Kapanmak üzere',
        detail: `${mins} dk kaldı`,
      }
    }
    const until = active.closeLabel ?? '—'
    return {
      state: 'open',
      label: 'Şimdi açık',
      detail: `${until}'a kadar`,
    }
  }

  const next = findNextOpen(week, parts.dayKey, parts.minutes)
  return {
    state: 'closed',
    label: 'Kapalı',
    detail: next ? formatNextOpenDetail(next) : 'sonraki açılış bilinmiyor',
  }
}

export function formatClinicStatusLine(status: ClinicStatus): string {
  if (!status.detail) return status.label
  return `${status.label} · ${status.detail}`
}

export function isClinicOpenNow(status: ClinicStatus): boolean {
  return (
    status.state === 'open' ||
    status.state === 'closing-soon' ||
    status.state === '24h'
  )
}

/** Haftalık satırlar (UI için). */
export function getWeeklyHoursRows(
  openHours: OpenHoursInput,
  todayKey?: DayKey,
): { key: DayKey; label: string; hoursText: string; isToday: boolean }[] {
  const week = normalizeOpenHours(openHours)
  const today = todayKey ?? getIstanbulParts(new Date()).dayKey
  return DAY_KEYS.map((key) => {
    const s = week[key]
    let hoursText = 'kapalı'
    if (!s.closed && s.openLabel && s.closeLabel) {
      hoursText = `${s.openLabel}–${s.closeLabel}`
    }
    return {
      key,
      label: DAY_LABELS[key],
      hoursText,
      isToday: key === today,
    }
  })
}
