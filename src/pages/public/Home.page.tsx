import { ArrowRight, CalendarDays, ClipboardCheck, Users } from "lucide-react";
import { Link } from "react-router-dom";
import Container from "../../components/shared/Container";
import ArticleCard from "../../features/public/components/ArticleCard";
import { browseCardClass } from "../../features/public/components/BrowseCard.styles";
import { blogArticles } from "../../features/public/blog/blog.data";
import PublicPageMeta from "../../features/public/seo/PublicPageMeta";
import { ROUTER_URL } from "../../routes/router.const";

const publicRoutes = ROUTER_URL.PUBLIC;
const container = "mx-auto max-w-wide";
const sectionHeading = "max-w-[23ch] text-[clamp(1.85rem,4vw,3.5rem)] font-semibold leading-[1.12] tracking-tight";

const serviceGroups = [
  { title: "Phụ shop & livestream", image: "shop-livestream", to: `${publicRoutes.EXPLORE}/shop-livestream` },
  { title: "Phụ kho", image: "warehouse", to: `${publicRoutes.EXPLORE}/warehouse` },
  { title: "Làm hộ & hỗ trợ đời sống", image: "everyday-help", to: publicRoutes.EMPLOYERS },
];

const homepageArticles = [
  ...blogArticles.filter((article) => article.topic === "events").slice(0, 1),
  ...blogArticles.filter((article) => article.topic !== "events").slice(0, 2),
].slice(0, 2);

const steps = [
  {
    icon: CalendarDays,
    title: "Mô tả ca cần người",
    description: "Ghi rõ giờ làm, địa điểm, yêu cầu và mức trả để người lao động dễ cân nhắc.",
  },
  {
    icon: Users,
    title: "Xác nhận người phù hợp",
    description: "Theo dõi người quan tâm và xác nhận ai sẽ có mặt trong ca.",
  },
  {
    icon: ClipboardCheck,
    title: "Theo dõi và hoàn tất ca",
    description: "Kiểm tra thông tin điểm danh và xác nhận công việc đã hoàn tất.",
  },
];

export default function HomePage() {
  return (
    <>
      <PublicPageMeta
        title="JobFree | Điều phối nhân sự theo ca"
        description="JobFree giúp doanh nghiệp chuẩn bị ca ngắn, xác nhận nhân sự và theo dõi điểm danh. Tìm hiểu quy trình dành cho doanh nghiệp và người tìm việc."
        canonicalPath="/"
      />
      <section id="top" className="bg-ink pt-nav-h text-white">
        <div className="relative isolate lg:grid lg:min-h-[clamp(30rem,70svh,46rem)] lg:items-center">
          <img
            src="/images/jobfree-packing-shift-960.webp"
            srcSet="/images/jobfree-packing-shift-480.webp 480w, /images/jobfree-packing-shift-960.webp 960w, /images/jobfree-packing-shift-1536.webp 1536w"
            sizes="100vw"
            width={960}
            height={640}
            alt="Hai người cùng đóng gói hàng tại bàn làm việc"
            fetchPriority="high"
            className="block aspect-3/2 w-full object-cover object-[center_42%] lg:absolute lg:inset-0 lg:h-full lg:object-[center_28%]"
          />
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 hidden bg-black/60 lg:block" />
          <Container className={`${container} relative py-9 sm:py-12 lg:py-16`}>
            <h1 className="max-w-[15ch] text-balance text-[clamp(2.35rem,5vw,4.9rem)] font-bold leading-[1.08]">
              Nhân sự cho từng ca làm
            </h1>
            <p className="mt-4 max-w-[46ch] text-pretty text-body">
              JobFree giúp doanh nghiệp đăng ca, xác nhận người phù hợp và theo dõi điểm danh.
            </p>
          </Container>
        </div>
      </section>

      <section id="audience" aria-labelledby="category-heading" className="scroll-mt-nav-h border-b border-ink/10 bg-white">
        <Container className={`${container} py-10 sm:py-14`}>
          <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-2">
            <h2 id="category-heading" className="text-title-sub font-semibold">Nhóm việc theo ca</h2>
            <Link to={publicRoutes.JOB_CATEGORIES} className="inline-flex min-h-11 items-center gap-2 rounded-sm text-sm font-semibold underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4">
              Xem tất cả nhóm việc <ArrowRight size={17} aria-hidden="true" />
            </Link>
          </div>
          <ul className="mt-6 grid gap-4 lg:grid-cols-3">
            {serviceGroups.map(({ title, image, to }) => (
              <li key={image}>
                <Link
                  to={to}
                  className={`${browseCardClass} grid h-full min-h-28 grid-cols-[auto_1fr_auto] items-center gap-3 p-4 sm:gap-4 sm:p-5`}
                >
                  <img
                    src={`/images/service-groups/${image}.webp`}
                    width={224}
                    height={224}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    className="size-16 object-contain sm:size-20"
                  />
                  <span className="text-balance text-lg font-bold leading-snug sm:text-xl">{title}</span>
                  <ArrowRight size={18} className="text-ink-soft" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        </Container>
      </section>

      <section id="how-it-works" aria-labelledby="workflow-heading" className="scroll-mt-nav-h bg-surface-sand">
        <Container className={`${container} py-section-y`}>
          <div id="solutions" className="scroll-mt-nav-h">
            <h2 id="workflow-heading" className={sectionHeading}>Quy trình từ đăng ca đến hoàn tất</h2>
          </div>
          <ol id="process" className="mt-8 grid scroll-mt-nav-h gap-6 md:grid-cols-3 md:gap-9">
            {steps.map(({ icon: Icon, title, description }) => (
              <li key={title} className="border-t border-ink/15 pt-5">
                <Icon size={24} className="text-ink-amber" aria-hidden="true" />
                <h3 className="mt-4 text-lg font-semibold">{title}</h3>
                <p className="mt-2 max-w-[40ch] text-body-sm text-ink-soft">{description}</p>
              </li>
            ))}
          </ol>
          <Link to={publicRoutes.HOW_IT_WORKS} className="mt-7 inline-flex min-h-11 items-center gap-2 rounded-sm text-sm font-semibold underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4">
            Xem quy trình chi tiết <ArrowRight size={17} aria-hidden="true" />
          </Link>
        </Container>
      </section>

      <section id="news" aria-labelledby="news-heading" className="scroll-mt-nav-h border-b border-ink/10 bg-white">
        <Container className={`${container} py-10 sm:py-14`}>
          <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-2">
            <h2 id="news-heading" className="text-title-sub font-semibold">Bài viết &amp; sự kiện</h2>
            <Link to={publicRoutes.BLOG} className="inline-flex min-h-11 items-center gap-2 rounded-sm text-sm font-semibold underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink">
              Xem tất cả <ArrowRight size={17} aria-hidden="true" />
            </Link>
          </div>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            {homepageArticles.map((article) => <ArticleCard key={article.slug} article={article} />)}
          </div>
        </Container>
      </section>
      <section aria-labelledby="android-heading" className="border-t border-ink/10 bg-white">
        <Container className={`${container} flex flex-wrap items-center justify-between gap-4 py-8`}>
          <div>
            <h2 id="android-heading" className="text-title-sub font-semibold">JobFree trên Android</h2>
          </div>
          <Link to={publicRoutes.DOWNLOAD} className="inline-flex min-h-11 items-center gap-2 rounded-sm text-sm font-semibold underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink">
            <img src="/icons/google-play.svg" alt="" width={22} height={22} />
            Xem trang tải ứng dụng <ArrowRight size={17} aria-hidden="true" />
          </Link>
        </Container>
      </section>
    </>
  );
}
