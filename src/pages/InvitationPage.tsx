import { GiftEnvelope } from '../components/GiftEnvelope'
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
    <PageLayout title="การ์ดเชิญ" contentClassName="page page--gallery page--invitation">
      <header className="hero compact gallery-hero invitation-hero">
        <p className="eyebrow">{page.eyebrow}</p>
        <h1>{page.title}</h1>
        <p className="sub">{page.subtitle}</p>
      </header>

      <div className="invitation-stack">
        <section className="gallery-sheet invitation-sheet" aria-label="การ์ดเชิญ">
          <InvitationCardStack
            frontUrl={frontUrl}
            backUrl={backUrl}
            loading={pdfLoading}
            fallbackImagePath={fallbackPath}
          />
          <a className="action gift-jump" href="#gift-envelope">
            ใส่ซองอวยพรให้บ่าวสาว
          </a>
        </section>

        <GiftEnvelope />
      </div>
    </PageLayout>
  )
}