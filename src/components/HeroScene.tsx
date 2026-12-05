import { useEffect, useRef, useState } from 'react'
import './HeroScene.css'

const BG_INNER = `
<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#241552"/><stop offset=".6" stop-color="#6A2F9E"/><stop offset="1" stop-color="#C2508F"/></linearGradient></defs>
<rect width="400" height="300" fill="url(#sky)"/>
<path d="M340 28a22 22 0 1 0 22 28a18 18 0 1 1-22-28z" fill="#FFE98A"/>
<g transform="translate(30 70)"><path class="tw" style="animation-delay:0s" d="M0-6 1.5-1.5 6 0 1.5 1.5 0 6-1.5 1.5-6 0-1.5-1.5z" fill="#FFE98A"/></g><g transform="translate(95 95)"><path class="tw" style="animation-delay:0.7s" d="M0-6 1.5-1.5 6 0 1.5 1.5 0 6-1.5 1.5-6 0-1.5-1.5z" fill="#FFE98A"/></g><g transform="translate(160 60)"><path class="tw" style="animation-delay:1.4s" d="M0-6 1.5-1.5 6 0 1.5 1.5 0 6-1.5 1.5-6 0-1.5-1.5z" fill="#FFE98A"/></g><g transform="translate(250 85)"><path class="tw" style="animation-delay:0.3s" d="M0-6 1.5-1.5 6 0 1.5 1.5 0 6-1.5 1.5-6 0-1.5-1.5z" fill="#FFE98A"/></g><g transform="translate(300 120)"><path class="tw" style="animation-delay:1.1s" d="M0-6 1.5-1.5 6 0 1.5 1.5 0 6-1.5 1.5-6 0-1.5-1.5z" fill="#FFE98A"/></g><g transform="translate(370 100)"><path class="tw" style="animation-delay:0.5s" d="M0-6 1.5-1.5 6 0 1.5 1.5 0 6-1.5 1.5-6 0-1.5-1.5z" fill="#FFE98A"/></g><g transform="translate(60 140)"><path class="tw" style="animation-delay:1.8s" d="M0-6 1.5-1.5 6 0 1.5 1.5 0 6-1.5 1.5-6 0-1.5-1.5z" fill="#FFE98A"/></g><g transform="translate(340 170)"><path class="tw" style="animation-delay:0.9s" d="M0-6 1.5-1.5 6 0 1.5 1.5 0 6-1.5 1.5-6 0-1.5-1.5z" fill="#FFE98A"/></g>
<path d="M0 232Q70 200 150 226T300 214T400 220V300H0z" fill="#5A2F8C"/>
<path d="M0 258Q90 236 190 256T400 248V300H0z" fill="#3B1D66"/>
<g transform="translate(40 230)"><g class="fl" style="animation-delay:0s" fill="#FF9DB5"><ellipse cx="0" cy="4" rx="8" ry="6.5"/><circle cx="-9" cy="-4" r="3.6"/><circle cx="-3" cy="-9" r="3.6"/><circle cx="4" cy="-9" r="3.6"/><circle cx="10" cy="-3" r="3.6"/></g></g><g transform="translate(355 215)"><g class="fl" style="animation-delay:2s" fill="#8FE9CF"><ellipse cx="0" cy="4" rx="8" ry="6.5"/><circle cx="-9" cy="-4" r="3.6"/><circle cx="-3" cy="-9" r="3.6"/><circle cx="4" cy="-9" r="3.6"/><circle cx="10" cy="-3" r="3.6"/></g></g><g transform="translate(200 60)"><g class="fl" style="animation-delay:4s" fill="#FFE98A"><ellipse cx="0" cy="4" rx="8" ry="6.5"/><circle cx="-9" cy="-4" r="3.6"/><circle cx="-3" cy="-9" r="3.6"/><circle cx="4" cy="-9" r="3.6"/><circle cx="10" cy="-3" r="3.6"/></g></g><g transform="translate(130 200)"><g class="fl" style="animation-delay:6s" fill="#6FB7FF"><ellipse cx="0" cy="4" rx="8" ry="6.5"/><circle cx="-9" cy="-4" r="3.6"/><circle cx="-3" cy="-9" r="3.6"/><circle cx="4" cy="-9" r="3.6"/><circle cx="10" cy="-3" r="3.6"/></g></g>
<path d="M0 10Q100 70 200 10Q300 70 400 10" fill="none" stroke="#2A1B3D" stroke-width="3"/>
<path d="M10 13.4h20l-10 20z" fill="#FFD23F" stroke="#2A1B3D" stroke-width="2" stroke-linejoin="round"/><path d="M50 20.6h20l-10 20z" fill="#FF6B8A" stroke="#2A1B3D" stroke-width="2" stroke-linejoin="round"/><path d="M90 23.0h20l-10 20z" fill="#3DDBB0" stroke="#2A1B3D" stroke-width="2" stroke-linejoin="round"/><path d="M130 20.6h20l-10 20z" fill="#6FB7FF" stroke="#2A1B3D" stroke-width="2" stroke-linejoin="round"/><path d="M170 13.4h20l-10 20z" fill="#FFD23F" stroke="#2A1B3D" stroke-width="2" stroke-linejoin="round"/><path d="M210 13.4h20l-10 20z" fill="#FF6B8A" stroke="#2A1B3D" stroke-width="2" stroke-linejoin="round"/><path d="M250 20.6h20l-10 20z" fill="#3DDBB0" stroke="#2A1B3D" stroke-width="2" stroke-linejoin="round"/><path d="M290 23.0h20l-10 20z" fill="#6FB7FF" stroke="#2A1B3D" stroke-width="2" stroke-linejoin="round"/><path d="M330 20.6h20l-10 20z" fill="#FFD23F" stroke="#2A1B3D" stroke-width="2" stroke-linejoin="round"/><path d="M370 13.4h20l-10 20z" fill="#FF6B8A" stroke="#2A1B3D" stroke-width="2" stroke-linejoin="round"/>
`.trim()

const ANIMALS_INNER = `
<g class="an" data-m="4" data-say="Hav hav!|Gülümse!">
<ellipse class="ear dl" cx="37" cy="129" rx="20" ry="38" transform="rotate(20 37 129)" fill="#3A2618" stroke="#2A1B3D" stroke-width="4"/>
<ellipse class="ear dr" cx="153" cy="129" rx="20" ry="38" transform="rotate(-20 153 129)" fill="#3A2618" stroke="#2A1B3D" stroke-width="4"/>
<ellipse cx="95" cy="135" rx="62" ry="55" fill="#5B4030" stroke="#2A1B3D" stroke-width="5"/>
<ellipse cx="95" cy="157" rx="36" ry="26" fill="#8A6A52" stroke="#2A1B3D" stroke-width="3"/>
<path d="M67 159Q95 195 123 159Q95 167 67 159Z" fill="#5A1623" stroke="#2A1B3D" stroke-width="3" stroke-linejoin="round"/>
<ellipse cx="95" cy="174" rx="10" ry="4.5" fill="#FF6B8A"/>
<path d="M71 161Q95 169 119 161L117 171Q95 177 73 171Z" fill="#fff" stroke="#2A1B3D" stroke-width="2.5" stroke-linejoin="round"/>
<ellipse cx="95" cy="141" rx="13" ry="9" fill="#2A1B3D"/><ellipse cx="91" cy="138" rx="4" ry="2" fill="#fff" opacity=".6"/>
<g class="blink"><circle cx="71" cy="121" r="10" fill="#fff" stroke="#2A1B3D" stroke-width="3"/><circle class="pupil" cx="71" cy="121" r="5.5" fill="#2A1B3D"/></g>
<g class="blink"><circle cx="119" cy="121" r="10" fill="#fff" stroke="#2A1B3D" stroke-width="3"/><circle class="pupil" cx="119" cy="121" r="5.5" fill="#2A1B3D"/></g>
</g>
<g class="an" data-m="4" data-say="Hav!|Beni gezdir!">
<ellipse class="ear dl" cx="147" cy="144" rx="20" ry="38" transform="rotate(20 147 144)" fill="#B87F3E" stroke="#2A1B3D" stroke-width="4"/>
<ellipse class="ear dr" cx="263" cy="144" rx="20" ry="38" transform="rotate(-20 263 144)" fill="#B87F3E" stroke="#2A1B3D" stroke-width="4"/>
<ellipse cx="205" cy="150" rx="62" ry="55" fill="#D9A25F" stroke="#2A1B3D" stroke-width="5"/>
<ellipse cx="205" cy="172" rx="36" ry="26" fill="#F3D9AE" stroke="#2A1B3D" stroke-width="3"/>
<path d="M177 174Q205 210 233 174Q205 182 177 174Z" fill="#5A1623" stroke="#2A1B3D" stroke-width="3" stroke-linejoin="round"/>
<ellipse cx="205" cy="189" rx="10" ry="4.5" fill="#FF6B8A"/>
<path d="M181 176Q205 184 229 176L227 186Q205 192 183 186Z" fill="#fff" stroke="#2A1B3D" stroke-width="2.5" stroke-linejoin="round"/>
<ellipse cx="205" cy="156" rx="13" ry="9" fill="#2A1B3D"/><ellipse cx="201" cy="153" rx="4" ry="2" fill="#fff" opacity=".6"/>
<g class="blink"><circle cx="181" cy="136" r="10" fill="#fff" stroke="#2A1B3D" stroke-width="3"/><circle class="pupil" cx="181" cy="136" r="5.5" fill="#2A1B3D"/></g>
<g class="blink"><circle cx="229" cy="136" r="10" fill="#fff" stroke="#2A1B3D" stroke-width="3"/><circle class="pupil" cx="229" cy="136" r="5.5" fill="#2A1B3D"/></g>
</g>
<g class="an" data-m="2" data-say="Cik cik!|Cıvıl cıvıl!"><g class="tilt">
<circle cx="215" cy="76" r="15" fill="#FFD23F" stroke="#2A1B3D" stroke-width="4"/>
<path d="M228 74l11 4-11 4z" fill="#FF8A3D" stroke="#2A1B3D" stroke-width="2.5" stroke-linejoin="round"/>
<g class="blink"><circle cx="221" cy="72" r="5" fill="#fff" stroke="#2A1B3D" stroke-width="2"/><circle class="pupil" cx="221" cy="72" r="2.5" fill="#2A1B3D"/></g>
</g></g>
<g class="an" data-m="5" data-say="Miyav.|Selfie çekelim!">
<path d="M248 192L252 138L292 162ZM352 192L348 138L308 162Z" fill="#E8A04F" stroke="#2A1B3D" stroke-width="5" stroke-linejoin="round"/>
<path d="M258 174L259 152L276 162ZM342 174L341 152L324 162Z" fill="#FF6B8A"/>
<ellipse cx="300" cy="200" rx="56" ry="48" fill="#E8A04F" stroke="#2A1B3D" stroke-width="5"/>
<path d="M300 154v16M286 156l3 14M314 156l-3 14" stroke="#B8702A" stroke-width="5" stroke-linecap="round"/>
<ellipse cx="300" cy="218" rx="30" ry="22" fill="#FFF3E3"/>
<g class="blink"><ellipse cx="275" cy="194" rx="14" ry="16" fill="#fff" stroke="#2A1B3D" stroke-width="4"/><g class="pupil"><circle cx="275" cy="194" r="9" fill="#9BD05A"/><circle cx="275" cy="194" r="5" fill="#2A1B3D"/></g></g>
<g class="blink"><ellipse cx="325" cy="194" rx="14" ry="16" fill="#fff" stroke="#2A1B3D" stroke-width="4"/><g class="pupil"><circle cx="325" cy="194" r="9" fill="#9BD05A"/><circle cx="325" cy="194" r="5" fill="#2A1B3D"/></g></g>
<circle cx="268" cy="210" r="8" fill="#FF6B8A" opacity=".45"/><circle cx="332" cy="210" r="8" fill="#FF6B8A" opacity=".45"/><path d="M293 209h14l-7 8z" fill="#FF6B8A" stroke="#2A1B3D" stroke-width="3" stroke-linejoin="round"/>
<path d="M300 217q-2 11 -15 8M300 217q2 11 15 8" fill="none" stroke="#2A1B3D" stroke-width="3" stroke-linecap="round"/>
<path d="M266 214L238 208M266 222L238 228M334 214L362 208M334 222L362 228" stroke="#2A1B3D" stroke-width="3" stroke-linecap="round"/>
</g>
`.trim()

export default function HeroScene() {
  const animalsRef = useRef<SVGSVGElement>(null)
  const [bubble, setBubble] = useState('')
  const [bubbleOn, setBubbleOn] = useState(false)

  useEffect(() => {
    const root = animalsRef.current
    if (!root) return

    const animals = [...root.querySelectorAll<SVGGElement>('.an')]
    const reduceMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches

    const onMove = (event: PointerEvent) => {
      if (reduceMotion) return
      animals.forEach((animal) => {
        const rect = animal.getBoundingClientRect()
        const dx = event.clientX - (rect.left + rect.width / 2)
        const dy = event.clientY - (rect.top + rect.height / 2)
        const dist = Math.hypot(dx, dy) || 1
        const max = Number(animal.dataset.m ?? '4')
        const k = Math.min(max, dist / 25)
        animal.querySelectorAll<SVGElement>('.pupil').forEach((pupil) => {
          pupil.style.transform = `translate(${(dx / dist) * k}px, ${(dy / dist) * k}px)`
        })
      })
    }

    const cleanups = animals.map((animal) => {
      const onClick = () => {
        const phrases = (animal.dataset.say ?? '').split('|').filter(Boolean)
        if (phrases.length > 0) {
          const pick = phrases[Math.floor(Math.random() * phrases.length)] ?? ''
          setBubble(pick)
          setBubbleOn(true)
        }
        if (!reduceMotion) {
          animal.classList.remove('jump')
          void animal.getBoundingClientRect()
          animal.classList.add('jump')
        }
      }
      animal.addEventListener('click', onClick)
      return () => animal.removeEventListener('click', onClick)
    })

    window.addEventListener('pointermove', onMove)
    return () => {
      window.removeEventListener('pointermove', onMove)
      cleanups.forEach((fn) => fn())
    }
  }, [])

  return (
    <div className="hero-scene" aria-label="Patili dostların selfie sahnesi">
      <div className={`bubble${bubbleOn ? ' is-on' : ''}`} id="bubble">
        {bubble}
      </div>
      <svg
        className="bgsvg"
        viewBox="0 0 400 300"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
        dangerouslySetInnerHTML={{ __html: BG_INNER }}
      />
      <svg
        ref={animalsRef}
        className="animals"
        viewBox="0 0 400 280"
        preserveAspectRatio="xMidYMid meet"
        role="img"
        aria-label="Selfie çeken iki köpek, bir kedi ve başında bir kuş"
        dangerouslySetInnerHTML={{ __html: ANIMALS_INNER }}
      />
    </div>
  )
}
