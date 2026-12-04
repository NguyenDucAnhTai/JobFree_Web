import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import Container from "../../components/shared/Container";
import { browseCardClass } from "../../features/public/components/BrowseCard.styles";
import PublicPageMeta from "../../features/public/seo/PublicPageMeta";
import { ROUTER_URL } from "../../routes/router.const";

const routes = ROUTER_URL.PUBLIC;
const container = "mx-auto max-w-wide";
const textLink = "inline-flex min-h-11 items-center gap-2 rounded-sm text-sm font-semibold underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink";

const useCases = [
  {
    title: "Có đơn cần giao",
    description: "Ghi điểm lấy hàng, điểm giao, kích thước kiện và giờ người nhận có mặt.",
    image: "everyday-help",
    to: "/job-categories/delivery-help",
    status: "Đang giới thiệu",
  },
  {
    title: "Đơn dồn sau buổi live",
    description: "Chia rõ việc đối chiếu mã, dán tem và đóng gói để người phụ bắt đầu đúng khâu.",
    image: "shop-livestream",
    to: "/job-categories/shop-livestream",
    status: "Chưa mở",
  },
  {
    title: "Kho cần thêm người",
    description: "Nêu số kiện, khu vực làm và dụng cụ sẵn có để người nhận cân nhắc trước ca.",
    image: "warehouse",
    to: "/job-categories/warehouse",
    status: "Chưa mở",
  },
] as const;

const example = [
  ["Việc cần hỗ trợ", "Nhận 3 kiện nhỏ tại shop, giao tới một địa chỉ."],
  ["Giờ và địa điểm", "Lấy hàng lúc 15:00. Ghi rõ điểm lấy, điểm giao và người nhận."],
  ["Mức trả và chi phí", "Thống nhất tiền công, chi phí phát sinh và cách bàn giao trước khi giao việc."],
] as const;

export default function BusinessPage() {
  return (
    <>
      <PublicPageMeta
        title="Doanh nghiệp vừa và nhỏ | JobFree"
        description="Hướng dẫn cho chủ shop và đội vận hành nhỏ khi cần người hỗ trợ giao hàng, xử lý đơn hoặc phụ kho."
        canonicalPath={routes.BUSINESS}
      />
      <section className="border-b border-ink/10 bg-surface-cream pt-nav-h">
        <Container className={`${container} grid items-center gap-8 py-10 sm:py-14 lg:grid-cols-[0.92fr_1.08fr] lg:gap-14`}>
          <div>
            <p className="text-sm font-semibold text-ink-amber">Dành cho doanh nghiệp vừa và nhỏ</p>
            <h1 className="mt-3 max-w-[18ch] text-balance text-title-section font-bold leading-[1.12]">Đơn dồn, shop cần thêm người phụ?</h1>
            <p className="mt-5 max-w-[51ch] text-pretty text-body text-ink-soft">
              Khi đội ít người, hãy bắt đầu từ việc cần giải quyết trước: giao một đơn, xử lý hàng sau buổi live hoặc chuẩn bị cho một ca kho. Xem dịch vụ đang mở và cách mô tả công việc để người nhận biết cần làm gì.
            </p>
            <Link to={routes.EMPLOYERS} className="mt-6 inline-flex min-h-12 items-center justify-center gap-2 rounded-pill bg-brand-yellow px-5 py-3 text-sm font-semibold hover:bg-brand-yellow-soft focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink">
              Xem dịch vụ đang mở <ArrowRight size={17} aria-hidden="true" />
            </Link>
          </div>
          <img
            src="/images/jobfree-business-orders-960.webp"
            srcSet="/images/jobfree-business-orders-480.webp 480w, /images/jobfree-business-orders-960.webp 960w"
            sizes="(min-width: 1024px) 48vw, 92vw"
            width={960}
            height={640}
            alt="Chủ shop và người hỗ trợ kiểm tra đơn hàng tại bàn đóng gói"
            fetchPriority="high"
            decoding="async"
            className="aspect-3/2 w-full rounded-xl border border-ink/10 object-cover"
          />
        </Container>
      </section>

      <section aria-labelledby="business-cases" className="bg-white">
        <Container className={`${container} py-10 sm:py-14`}>
          <h2 id="business-cases" className="text-title-sub font-semibold">Shop đang cần phụ khâu nào?</h2>
          <ul className="mt-5 grid gap-4 md:grid-cols-3">
            {useCases.map(({ title, description, image, to, status }) => (
              <li key={to}>
                <Link to={to} className={`${browseCardClass} flex h-full flex-col gap-3 p-5 sm:p-6`}>
                  <div className="flex items-center justify-between gap-2">
                    <img src={`/images/service-groups/${image}.webp`} alt="" width={224} height={224} loading="lazy" className="size-16 object-contain" />
                    <span className="rounded-pill bg-surface-sand px-3 py-1 text-xs font-semibold text-ink-soft">{status}</span>
                  </div>
                  <h3 className="text-lg font-semibold group-hover:underline group-hover:underline-offset-4">{title}</h3>
                  <p className="text-pretty text-body-sm text-ink-soft">{description}</p>
                  <ArrowRight size={17} className="mt-auto text-ink-soft" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        </Container>
      </section>

      <section aria-labelledby="business-checklist" className="border-y border-ink/10 bg-surface-sand">
        <Container className={`${container} grid gap-8 py-10 sm:py-14 lg:grid-cols-[0.9fr_1.1fr] lg:gap-14`}>
          <div>
            <h2 id="business-checklist" className="max-w-[20ch] text-balance text-title-section font-bold leading-[1.12]">Thống nhất việc và chi phí trước khi giao.</h2>
            <p className="mt-4 max-w-[49ch] text-pretty text-body text-ink-soft">Nêu rõ số lượng, thời gian và mức trả từ đầu để người hỗ trợ biết họ có thể nhận việc hay cần trao đổi thêm.</p>
            <Link to={`${routes.BLOG}/mo-ta-ca-lam-ro-rang`} className={`mt-4 ${textLink}`}>Đọc hướng dẫn mô tả công việc <ArrowRight size={17} aria-hidden="true" /></Link>
          </div>
          <article className="rounded-xl border border-ink/15 bg-white p-5 sm:p-6">
            <p className="text-body-xs font-semibold text-ink-amber">Mẫu yêu cầu</p>
            <h3 className="mt-2 text-title-sub font-semibold">Giao hàng hộ cho shop</h3>
            <dl className="mt-4 divide-y divide-ink/10 border-t border-ink/10">
              {example.map(([label, value]) => (
                <div key={label} className="grid gap-1 py-3 text-body-sm sm:grid-cols-[9rem_1fr] sm:gap-4">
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
