import BackButton from '../components/BackButton'
import Card from '../components/Card'

export default function AboutPage() {
  return (
    <section className="mx-auto max-w-3xl px-4 py-10">
      <BackButton />
      <div className="head mb-6">
        <h2>Hakkımızda</h2>
      </div>
      <Card className="space-y-3">
        <p>
          Patili Dostlar; sahiplendirme, mahalle klinikleri, topluluk soruları ve
          küçük bir mağazayı bir araya getiren oyuncu bir köşe.
        </p>
        <p className="text-night/70">
          bu sayfa yer tutucu — içerik metnini sonra dolduracağız.
        </p>
      </Card>
    </section>
  )
}
