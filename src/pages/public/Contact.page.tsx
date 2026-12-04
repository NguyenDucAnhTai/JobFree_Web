import { ArrowRight, CircleHelp, HandHelping, Handshake, MessageCircle, UserRound } from "lucide-react";
import { Link } from "react-router-dom";
import Container from "../../components/shared/Container";
import { browseCardClass } from "../../features/public/components/BrowseCard.styles";
import PublicPageMeta from "../../features/public/seo/PublicPageMeta";
import { ROUTER_URL } from "../../routes/router.const";

const routes = ROUTER_URL.PUBLIC;
const container = "mx-auto max-w-wide";

const options = [
  {
    title: "Cần người hỗ trợ",
    description: "Xem cách chuẩn bị yêu cầu giao hàng hộ, mua hàng hộ hoặc phụ chuyển trọ.",
    icon: HandHelping,
    to: routes.EMPLOYERS,
  },
  {
    title: "Trở thành bạn đồng hành",
    description: "Tìm hiểu cách đăng ký, chọn việc và chuẩn bị trước khi nhận.",
    icon: UserRound,
    to: routes.WORKERS,
  },
  {
    title: "Câu hỏi thường gặp",
    description: "Xem giải đáp về việc xác nhận, bàn giao và thanh toán.",
    icon: CircleHelp,
    to: routes.FAQ,
  },
  {
    title: "Hợp tác với JobFree",
    description: "Tìm hiểu các hướng hợp tác dành cho tổ chức và cộng đồng.",
    icon: Handshake,
    to: routes.PARTNERS,
  },
] as const;

export default function ContactPage() {
  return (
    <>
      <PublicPageMeta
        title="Liên hệ JobFree"
        description="Tìm hướng dẫn về dịch vụ, cách trở thành bạn đồng hành và cơ hội hợp tác với JobFree."
        canonicalPath={routes.CONTACT}
      />
      <section className="border-b border-ink/10 bg-surface-cream pt-nav-h">
        <Container className={`${container} py-12 sm:py-16`}>
          <h1 className="text-balance text-title-section font-bold leading-[1.12]">Liên hệ JobFree</h1>
          <p className="mt-4 max-w-[54ch] text-pretty text-body text-ink-soft">
            Bạn cần người phụ việc, muốn nhận việc hay tìm hiểu về hợp tác? Chọn nội dung phù hợp bên dưới.
          </p>
        </Container>
      </section>

      <section id="content" aria-labelledby="contact-topics" className="scroll-mt-nav-h bg-white">
        <Container className={`${container} py-10 sm:py-14`}>
          <h2 id="contact-topics" className="text-title-sub font-semibold">Bạn cần tìm hiểu điều gì?</h2>
          <ul className="mt-5 grid gap-4 md:grid-cols-2">
            {options.map(({ title, description, icon: Icon, to }) => (
              <li key={to}>
                <Link to={to} className={`${browseCardClass} grid h-full grid-cols-[auto_1fr_auto] items-start gap-3 p-4 sm:p-6`}>
                  <span className="grid size-10 place-items-center rounded-lg bg-brand-yellow-muted" aria-hidden="true"><Icon size={21} /></span>
                  <div>
                    <h3 className="text-lg font-semibold group-hover:underline group-hover:underline-offset-4">{title}</h3>
                    <p className="mt-2 text-pretty text-body-sm text-ink-soft">{description}</p>
                  </div>
                  <ArrowRight size={17} className="mt-1 text-ink-soft" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        </Container>
      </section>

      <section aria-labelledby="contact-status" className="border-y border-ink/10 bg-surface-sand">
        <Container className={`${container} flex items-start gap-3 py-7 sm:py-8`}>
          <MessageCircle size={22} className="mt-1 shrink-0 text-ink-amber" aria-hidden="true" />
          <div>
            <h2 id="contact-status" className="text-lg font-semibold">Kênh gửi trực tuyến đang được chuẩn bị</h2>
            <p className="mt-2 max-w-[60ch] text-body-sm text-ink-soft">
              Bạn có thể xem các hướng dẫn ở trên trong lúc JobFree cập nhật kênh liên hệ chính thức.
            </p>
          </div>
        </Container>
      </section>
    </>
  );
}
