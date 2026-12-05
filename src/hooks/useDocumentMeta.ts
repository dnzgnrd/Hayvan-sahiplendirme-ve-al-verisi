import { useEffect } from 'react'

interface DocumentMetaOptions {
  title: string
  description?: string
  image?: string | null
}

function ensureMeta(attr: 'name' | 'property', key: string): HTMLMetaElement {
  const selector = `meta[${attr}="${key}"]`
  let el = document.head.querySelector<HTMLMetaElement>(selector)
  if (!el) {
    el = document.createElement('meta')
    el.setAttribute(attr, key)
    document.head.appendChild(el)
  }
  return el
}

/** Sekme başlığı + description + Open Graph alanlarını günceller. */
export function useDocumentMeta({
  title,
  description,
  image,
}: DocumentMetaOptions): void {
  useEffect(() => {
    const prevTitle = document.title
    document.title = title

    const descMeta = ensureMeta('name', 'description')
    const prevDesc = descMeta.content
    if (description) descMeta.content = description

    const ogTitle = ensureMeta('property', 'og:title')
    const prevOgTitle = ogTitle.content
    ogTitle.content = title

    const ogDesc = ensureMeta('property', 'og:description')
    const prevOgDesc = ogDesc.content
    if (description) ogDesc.content = description

    const ogImage = ensureMeta('property', 'og:image')
    const prevOgImage = ogImage.content
    if (image) {
      const abs = image.startsWith('http')
        ? image
        : `${window.location.origin}${image}`
      ogImage.content = abs
    }

    return () => {
      document.title = prevTitle
      descMeta.content = prevDesc
      ogTitle.content = prevOgTitle
      ogDesc.content = prevOgDesc
      ogImage.content = prevOgImage
    }
  }, [title, description, image])
}
