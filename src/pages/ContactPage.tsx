import BackButton from '../components/BackButton'
import Card from '../components/Card'

export default function ContactPage() {
  return (
    <section className="mx-auto max-w-3xl px-4 py-10">
      <BackButton />
      <div className="head mb-6">
        <h2>İletişim</h2>
      </div>
      <Card className="space-y-3">
        <p>soru, öneri veya iş birliği için bize yaz.</p>
        <p className="font-semibold">e-posta: [BURAYA YAZ]</p>
        <p className="text-night/70">
          bu sayfa yer tutucu — iletişim bilgilerini sonra dolduracağız.
        </p>
      </Card>
    </section>
  )
}