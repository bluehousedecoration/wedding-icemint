import { Link } from 'react-router-dom'
import { InvitationCardStack } from '../components/InvitationCardStack'
import { PageLayout } from '../components/PageLayout'
import { siteContent } from '../config/siteContent'
import { useInvitationPdf } from '../hooks/useInvitationPdf'

export function InvitationPage() {
  const pdfPath = siteContent.invitationCardPdfUrl?.trim() ?? ''
  const fallbackPath = siteContent.invitationCardUrl?.trim() ?? ''
  const { frontUrl, backUrl, loading: pdfLoading } = useInvitationPdf(pdfPath || undefined)
  const page = siteContent.invitationPage

  return (
    <PageLayout title="การ์ดเชิญ" contentClassName="page page--gallery">
      <header className="hero compact gallery-hero">
        <p className="eyebrow">{page.eyebrow}</p>
        <h1>{page.title}</h1>
        <p className="sub">{page.subtitle}</p>
      </header>

      <section className="gallery-sheet invitation-sheet" aria-label="การ์ดเชิญ">
        <InvitationCardStack
          frontUrl={frontUrl}
          backUrl={backUrl}
          loading={pdfLoading}
          fallbackImagePath={fallbackPath}
        />
        <p className="gallery-caption invitation-flip-hint">เลื่อนนิ้วซ้าย–ขวาเพื่อพลิกการ์ด</p>
        <Link className="action gift-jump" to="/#gift-envelope">
          ใส่ซองอวยพรให้บ่าวสาว
        </Link>
      </section>
    </PageLayout>
  )
}