import { ArrowRight, BookOpen, CircleHelp, Handshake } from "lucide-react";
import { Link } from "react-router-dom";
import Container from "../../components/shared/Container";
import { browseCardClass } from "../../features/public/components/BrowseCard.styles";
import PublicPageMeta from "../../features/public/seo/PublicPageMeta";
import { ROUTER_URL } from "../../routes/router.const";

const routes = ROUTER_URL.PUBLIC;
const container = "mx-auto max-w-wide";
const linkClass = "inline-flex min-h-11 items-center gap-2 rounded-sm text-sm font-semibold underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink";

const audiences = [
  {
    title: "Cần người hỗ trợ",
    description: "Giao một kiện hàng, mua đồ theo danh sách hoặc phụ chuyển trọ khi bạn cần thêm người.",
    to: routes.EMPLOYERS,
  },
  {
    title: "Trở thành bạn đồng hành",
    description: "Tìm việc ngắn phù hợp với lịch học, khu vực và kỹ năng của bạn.",
    to: routes.WORKERS,
  },
] as const;

const values = [
  ["Hỗ trợ đúng lúc", "Giúp cá nhân và chủ shop mô tả việc cần người ngay, từ địa điểm, giờ hẹn đến cách bàn giao."],
  ["Cơ hội việc làm linh hoạt", "Tạo thêm lựa chọn cho sinh viên và những người muốn tận dụng thời gian rảnh để làm việc và có thêm thu nhập."],
  ["Rõ ràng cho cả hai bên", "Thống nhất nhiệm vụ, tiền công và cách xác nhận kết quả trước khi bắt đầu để hai bên dễ phối hợp."],
] as const;

const resources = [
  { icon: BookOpen, title: "Bài viết & sự kiện", description: "Hướng dẫn thực tế và cập nhật từ JobFree.", to: routes.BLOG },
  { icon: CircleHelp, title: "Câu hỏi thường gặp", description: "Tìm hiểu những điều cần biết trước khi nhờ hỗ trợ hoặc nhận việc.", to: routes.FAQ },
  { icon: Handshake, title: "Hợp tác với JobFree", description: "Tìm hiểu cơ hội hợp tác để mở rộng việc làm linh hoạt trong cộng đồng.", to: routes.PARTNERS },
] as const;

export default function AboutPage() {
  return (
    <>
      <PublicPageMeta
        title="Sứ mệnh JobFree"
        description="JobFree ra đời để giúp cộng đồng tìm người hỗ trợ đúng lúc và mở thêm cơ hội việc làm linh hoạt cho sinh viên, người có thời gian rảnh."
        canonicalPath={routes.ABOUT}
      />
      <section className="border-b border-ink/10 bg-surface-cream pt-nav-h">
        <Container className={`${container} py-12 sm:py-16`}>
          <p className="text-sm font-semibold text-ink-amber">Sứ mệnh JobFree</p>
          <h1 className="mt-3 max-w-[24ch] text-balance text-title-section font-bold leading-[1.12]">
            Có người hỗ trợ khi cần, có việc phù hợp khi rảnh
          </h1>
          <p className="mt-5 max-w-[64ch] text-pretty text-body text-ink-soft">
            JobFree ra đời từ một nhu cầu rất đời thường: có những việc cần thêm người ngay, trong khi nhiều sinh viên và người muốn làm thêm có vài giờ rảnh nhưng khó tìm việc phù hợp. Chúng tôi kết nối hai bên để người cần hỗ trợ chủ động hơn và người nhận việc có thêm cơ hội kiếm thu nhập theo lịch của mình.
          </p>
        </Container>
      </section>

      <section aria-labelledby="mission-values" className="bg-white">
        <Container className={`${container} grid items-center gap-7 py-10 sm:py-14 lg:grid-cols-[1fr_1fr] lg:gap-14`}>
          <div>
            <h2 id="mission-values" className="text-balance text-title-sub font-semibold">JobFree muốn mang lại điều gì?</h2>
            <ul className="mt-4 divide-y divide-ink/10 border-y border-ink/10">
              {values.map(([title, description]) => (
                <li key={title} className="py-4">
                  <h3 className="font-semibold">{title}</h3>
                  <p className="mt-1 max-w-[55ch] text-pretty text-body-sm text-ink-soft">{description}</p>
                </li>
              ))}
            </ul>
            <Link to={routes.HOW_IT_WORKS} className={`mt-3 ${linkClass}`}>Xem cách JobFree hoạt động <ArrowRight size={17} aria-hidden="true" /></Link>
          </div>
          <figure>
            <img
              src="/images/jobfree-community-team-960.webp"
              srcSet="/images/jobfree-community-team-480.webp 480w, /images/jobfree-community-team-960.webp 960w"
              sizes="(min-width: 1024px) 46vw, 92vw"
              width={960}
              height={640}
              alt="Một nhóm bạn đồng hành mặc áo gile vàng JobFree cùng chuẩn bị đơn hàng"
              loading="lazy"
              decoding="async"
              className="aspect-3/2 w-full rounded-xl border border-ink/10 object-cover"
            />
            <figcaption className="mt-2 text-body-xs text-ink-soft">Ảnh minh họa bạn đồng hành JobFree.</figcaption>
          </figure>
        </Container>
      </section>

      <section aria-labelledby="mission-start" className="border-y border-ink/10 bg-surface-sand">
        <Container className={`${container} py-10 sm:py-14`}>
          <h2 id="mission-start" className="text-title-sub font-semibold">Bắt đầu với JobFree</h2>
          <ul className="mt-5 grid gap-4 md:grid-cols-2">
            {audiences.map(({ title, description, to }) => (
              <li key={to}>
                <Link to={to} className={`${browseCardClass} block h-full p-5 sm:p-6`}>
                  <h3 className="text-lg font-semibold group-hover:underline group-hover:underline-offset-4">{title}</h3>
                  <p className="mt-2 text-pretty text-body-sm text-ink-soft">{description}</p>
                </Link>
              </li>
            ))}
          </ul>
        </Container>
      </section>

      <section aria-labelledby="mission-more" className="bg-white">
        <Container className={`${container} py-10 sm:py-14`}>
          <h2 id="mission-more" className="text-title-sub font-semibold">Tìm hiểu thêm về JobFree</h2>
          <ul className="mt-4 grid gap-x-8 md:grid-cols-3">
            {resources.map(({ icon: Icon, title, description, to }) => (
              <li key={to} className="border-t border-ink/15 py-4">
                <Link to={to} className="group flex min-h-11 gap-3 rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink">
                  <Icon size={20} className="mt-0.5 shrink-0 text-ink-amber" aria-hidden="true" />
                  <div>
                    <h3 className="font-semibold group-hover:underline group-hover:underline-offset-4">{title}</h3>
                    <p className="mt-1 text-body-sm text-ink-soft">{description}</p>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
          <Link to={routes.CONTACT} className={`mt-2 ${linkClass}`}>Liên hệ JobFree <ArrowRight size={17} aria-hidden="true" /></Link>
        </Container>
      </section>
    </>
  );
}
