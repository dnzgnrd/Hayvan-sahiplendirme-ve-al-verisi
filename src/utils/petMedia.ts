export const typeEmoji: Record<string, string> = {
  kedi: '🐱',
  köpek: '🐶',
  tavşan: '🐰',
  kuş: '🐦',
}

export const typePlaceholder: Record<string, string> = {
  kedi: '#FFD9E2',
  köpek: '#D6F5EA',
  tavşan: '#E6DEFF',
  kuş: '#FFF1B8',
}

export function petPhotoUrl(photo: string | null): string | null {
  if (!photo) return null
  return `/api/uploads/${photo.split('/').map(encodeURIComponent).join('/')}`
}

export function productPhotoUrl(photo: string | null): string | null {
  if (!photo) return null
  return `/api/uploads/${photo.split('/').map(encodeURIComponent).join('/')}`
}

export function placeholderColor(type: string): string {
  return typePlaceholder[type.toLocaleLowerCase('tr')] ?? '#FFE3C7'
}

export function emojiForType(type: string): string {
  return typeEmoji[type.toLocaleLowerCase('tr')] ?? '🐾'
}

export function petStatusLabel(status: string): string {
  switch (status) {
    case 'available':
      return 'yuva arıyor'
    case 'pending':
      return 'başvuru var'
    case 'adopted':
      return 'sahiplenildi'
    default:
      return status
  }
}
