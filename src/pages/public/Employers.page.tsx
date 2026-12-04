import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import Container from "../../components/shared/Container";
import { browseCardClass } from "../../features/public/components/BrowseCard.styles";
import { priorityJobCategories } from "../../features/public/job-categories/jobCategories.data";
import PublicPageMeta from "../../features/public/seo/PublicPageMeta";
import { ROUTER_URL } from "../../routes/router.const";

const routes = ROUTER_URL.PUBLIC;
const container = "mx-auto max-w-wide";
const textLink = "inline-flex min-h-11 items-center gap-2 rounded-sm text-sm font-semibold underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink";
const primaryLink = "inline-flex min-h-12 items-center justify-center gap-2 rounded-pill bg-brand-yellow px-5 py-3 text-sm font-semibold text-ink hover:bg-brand-yellow-soft focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink";
const requestFields = [
  ["Việc cần làm", "Nhận 3 kiện hàng tại shop và bàn giao tại một địa chỉ."],
  ["Giờ và địa điểm", "Nhận hàng lúc 15:00. Ghi rõ địa chỉ lấy và giao khi tạo yêu cầu."],
  ["Yêu cầu bàn giao", "Báo shop khi đã giao. Ghi rõ kích thước kiện và mức trả trước khi xác nhận."],
] as const;

export default function EmployersPage() {
  return (
    <>
      <PublicPageMeta
        title="Cần người hỗ trợ | JobFree"
        description="Tìm hiểu cách nhờ người hỗ trợ giao hàng, mua hàng hoặc phụ chuyển trọ dành cho cá nhân và chủ shop."
        canonicalPath={routes.EMPLOYERS}
      />
      <section className="border-b border-ink/10 bg-surface-cream pt-nav-h">
        <Container className={`${container} grid items-center gap-8 py-10 sm:py-14 lg:grid-cols-[0.95fr_1.05fr] lg:gap-14 lg:py-18`}>
          <div>
            <p className="text-sm font-semibold text-ink-amber">Cần người hỗ trợ</p>
            <h1 className="mt-3 max-w-[17ch] text-balance text-title-section font-bold leading-[1.12]">
              Bạn cần người phụ việc gì?
            </h1>
            <p className="mt-5 max-w-[52ch] text-pretty text-body text-ink-soft">
              Bạn có thể nhờ giao một kiện hàng, mua đồ theo danh sách hoặc phụ chuyển trọ. Hãy ghi rõ việc cần làm, địa điểm và thời gian hẹn.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2">
              <Link to="#nhom-viec" className={primaryLink}>
                Xem việc có thể nhờ <ArrowRight size={17} aria-hidden="true" />
              </Link>
              <Link to={routes.CONTACT} className={textLink}>Liên hệ JobFree</Link>
            </div>
          </div>
          <img
            src="/images/jobfree-grocery-helper-960.webp"
            srcSet="/images/jobfree-grocery-helper-480.webp 480w, /images/jobfree-grocery-helper-960.webp 960w"
            sizes="(min-width: 1024px) 48vw, 92vw"
            width={960}
            height={640}
            alt="Nhân vật minh họa mặc áo JobFree chọn rau để mua hộ tại siêu thị"
            fetchPriority="high"
            decoding="async"
            className="aspect-3/2 w-full rounded-xl border border-ink/10 object-cover"
          />
        </Container>
      </section>

      <section id="nhom-viec" aria-labelledby="employer-jobs-heading" className="scroll-mt-nav-h bg-white">
        <Container className={`${container} py-10 sm:py-14`}>
          <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
            <h2 id="employer-jobs-heading" className="text-title-sub font-semibold">Việc bạn có thể nhờ hỗ trợ</h2>
            <Link to={routes.JOB_CATEGORIES} className={textLink}>Xem tất cả nhóm việc <ArrowRight size={17} aria-hidden="true" /></Link>
          </div>
          <ul className="mt-5 grid gap-4 md:grid-cols-3">
            {priorityJobCategories.map(({ slug, title, description, icon: Icon }) => (
              <li key={slug}>
                <Link
                  to={`${routes.EXPLORE}/${slug}`}
                  className={`${browseCardClass} grid h-full grid-cols-[auto_1fr_auto] items-start gap-3 p-4 sm:p-5`}
                >
                  <span className="grid size-10 place-items-center rounded-lg bg-brand-yellow-muted" aria-hidden="true">
                    <Icon size={21} />
                  </span>
                  <div>
                    <h3 className="font-semibold group-hover:underline group-hover:underline-offset-4">{title}</h3>
                    <p className="mt-2 text-pretty text-body-sm text-ink-soft">{description}</p>
                  </div>
                  <ArrowRight size={17} className="mt-1 text-ink-soft" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        </Container>
      </section>

      <section aria-labelledby="request-heading" className="border-y border-ink/10 bg-surface-sand">
        <Container className={`${container} grid gap-8 py-10 sm:py-14 lg:grid-cols-[0.85fr_1.15fr] lg:items-start lg:gap-16`}>
          <div>
            <h2 id="request-heading" className="max-w-[19ch] text-balance text-title-section font-bold leading-[1.12]">
              Một yêu cầu rõ ràng cần gì?
            </h2>
            <p className="mt-4 max-w-[46ch] text-pretty text-body text-ink-soft">
              Ghi cụ thể việc cần làm, giờ hẹn, địa điểm và mức trả để người nhận biết họ cần chuẩn bị gì.
            </p>
            <Link to={routes.HOW_IT_WORKS} className={`mt-4 ${textLink}`}>Xem cách JobFree hoạt động <ArrowRight size={17} aria-hidden="true" /></Link>
          </div>
          <article className="rounded-xl border border-ink/15 bg-white p-5 sm:p-6">
            <p className="text-body-xs font-semibold text-ink-amber">Ví dụ yêu cầu</p>
            <h3 className="mt-2 text-title-sub font-semibold">Giao hàng hộ cho shop</h3>
            <dl className="mt-4 divide-y divide-ink/10 border-t border-ink/10">
              {requestFields.map(([label, value]) => (
                <div key={label} className="grid gap-1 py-3 text-body-sm sm:grid-cols-[8.5rem_1fr] sm:gap-4">
                  <dt className="font-semibold">{label}</dt>
                  <dd className="text-ink-soft">{value}</dd>
                </div>
              ))}
            </dl>
          </article>
        </Container>
      </section>
    </>
  );
}
