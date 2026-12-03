import { ArrowRight, CalendarClock, ClipboardList, MapPin, WalletCards } from "lucide-react";
import { Link } from "react-router-dom";
import Container from "../../components/shared/Container";
import { browseCardClass } from "../../features/public/components/BrowseCard.styles";
import { priorityJobCategories } from "../../features/public/job-categories/jobCategories.data";
import PublicPageMeta from "../../features/public/seo/PublicPageMeta";
import { ROUTER_URL } from "../../routes/router.const";

const routes = ROUTER_URL.PUBLIC;
const container = "mx-auto max-w-wide";
const textLink = "inline-flex min-h-11 items-center gap-2 rounded-sm text-sm font-semibold underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink";

const benefits = [
  {
    title: "Chủ động chọn thời gian",
    image: "schedule",
    alt: "Một người xem lịch tuần để chọn thời gian nhận việc",
    points: [
      "Chọn việc có giờ hẹn và địa điểm phù hợp với lịch của bạn.",
      "Cân nhắc giữa giao hàng hộ, phụ chuyển trọ và mua hàng hộ theo khả năng của mình.",
    ],
  },
  {
    title: "Biết mức trả trước khi nhận",
    image: "pay",
    alt: "Người hỗ trợ kiểm tra phiếu tiền công bên cạnh một kiện hàng",
    points: [
      "Xem mức trả và hỏi rõ chi phí phát sinh trước khi xác nhận.",
      "Thống nhất cách bàn giao và thời điểm thanh toán cho từng việc.",
    ],
  },
  {
    title: "Có hướng dẫn để bắt đầu",
    image: "guidance",
    alt: "Hai người xem danh sách việc cần làm tại bàn đóng gói",
    points: [
      "Dùng danh sách kiểm tra để biết cần hỏi gì trước khi nhận.",
      "Xem hướng dẫn về xác nhận, thực hiện và bàn giao công việc.",
    ],
  },
] as const;

const jobPhotos = {
  "delivery-help": {
    small: "/images/delivery-motorbike-768.webp",
    large: "/images/delivery-motorbike-1440.webp",
    smallWidth: 768,
    largeWidth: 1440,
  },
  "moving-help": {
    small: "/images/jobfree-moving-help-480.webp",
    large: "/images/jobfree-moving-help-768.webp",
    smallWidth: 480,
    largeWidth: 768,
  },
  "shopping-help": {
    small: "/images/jobfree-grocery-helper-480.webp",
    large: "/images/jobfree-grocery-helper-960.webp",
    smallWidth: 480,
    largeWidth: 960,
  },
} as const;

const steps = [
  ["Chuẩn bị hồ sơ", "Đăng ký, xác minh thông tin và chọn các kỹ năng phù hợp."],
  ["Chọn việc phù hợp", "Xem yêu cầu, nơi làm, giờ hẹn và mức trả trước khi xác nhận."],
  ["Thực hiện và bàn giao", "Ghi nhận giờ bắt đầu, hoàn thành công việc rồi theo dõi xác nhận, thanh toán và đánh giá."],
] as const;

const checklist = [
  { icon: CalendarClock, label: "Thời gian", detail: "Giờ hẹn, thời lượng dự kiến và lịch bạn có thể nhận." },
  { icon: MapPin, label: "Địa điểm", detail: "Nơi làm việc hoặc điểm lấy và bàn giao." },
  { icon: ClipboardList, label: "Yêu cầu", detail: "Nhiệm vụ, dụng cụ hay kỹ năng cần chuẩn bị." },
  { icon: WalletCards, label: "Mức trả", detail: "Tiền công và các chi phí cần thống nhất trước." },
];

export default function WorkersPage() {
  return (
    <>
      <PublicPageMeta
        title="Trở thành bạn đồng hành JobFree"
        description="Khám phá các nhóm việc và xem những thông tin cần biết trước khi nhận việc cùng JobFree."
        canonicalPath={routes.WORKERS}
      />
      <section className="border-b border-ink/10 bg-surface-cream pt-nav-h">
        <Container className={`${container} grid items-center gap-8 py-10 sm:py-14 lg:grid-cols-[0.95fr_1.05fr] lg:gap-14`}>
          <div>
            <p className="text-sm font-semibold text-ink-amber">Nhận việc linh hoạt</p>
            <h1 className="mt-3 max-w-[18ch] text-balance text-title-section font-bold leading-[1.12]">Trở thành bạn đồng hành JobFree</h1>
            <p className="mt-5 max-w-[48ch] text-pretty text-body text-ink-soft">
              Xem trước công việc, giờ hẹn và mức trả để chọn việc phù hợp với thời gian, khu vực và kỹ năng của bạn.
            </p>
            <Link to={routes.DOWNLOAD} className="mt-6 inline-flex min-h-12 items-center gap-2 rounded-pill bg-brand-yellow px-5 py-3 text-sm font-semibold hover:bg-brand-yellow-soft focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink">
              Cách đăng ký làm bạn đồng hành <ArrowRight size={17} aria-hidden="true" />
            </Link>
          </div>
          <img
            src="/images/blog/worker-checklist-800.webp"
            srcSet="/images/blog/worker-checklist-400.webp 400w, /images/blog/worker-checklist-800.webp 800w"
            sizes="(min-width: 1024px) 48vw, 92vw"
            width={800}
            height={450}
            alt="Người nhận việc xem danh sách cần chuẩn bị trước giờ làm"
            fetchPriority="high"
            decoding="async"
            className="aspect-video w-full rounded-xl border border-ink/10 object-cover"
          />
        </Container>
      </section>

      <section aria-labelledby="worker-benefits" className="border-b border-ink/10 bg-surface-cream">
        <Container className={`${container} py-10 sm:py-14`}>
          <h2 id="worker-benefits" className="scroll-mt-nav-h text-balance text-title-section font-bold leading-[1.12]">Lợi ích khi trở thành bạn đồng hành</h2>
          <div className="mt-6 divide-y divide-ink/10 sm:mt-9">
            {benefits.map(({ title, image, alt, points }, index) => (
              <article key={title} className="grid items-center gap-5 py-7 first:pt-0 sm:py-10 md:grid-cols-2 md:gap-10 lg:gap-16">
                <img
                  src={`/images/worker-benefits/${image}-480.webp`}
                  srcSet={`/images/worker-benefits/${image}-480.webp 480w, /images/worker-benefits/${image}-720.webp 720w`}
                  sizes="(min-width: 768px) 45vw, 92vw"
                  width={720}
                  height={720}
                  alt={alt}
                  loading="lazy"
                  decoding="async"
                  className={`aspect-square w-full rounded-xl object-cover ${index % 2 === 1 ? "md:col-start-2 md:row-start-1" : ""}`}
                />
                <div className={index % 2 === 1 ? "md:col-start-1 md:row-start-1" : undefined}>
                  <h3 className="max-w-[22ch] text-balance text-2xl font-bold sm:text-3xl">{title}</h3>
                  <ul className="mt-4 max-w-[52ch] list-disc space-y-2 pl-5 text-pretty text-body text-ink-soft marker:text-ink-amber">
                    {points.map((point) => <li key={point}>{point}</li>)}
                  </ul>
                </div>
              </article>
            ))}
          </div>
          <Link to={routes.HOW_IT_WORKS} className={`mt-2 ${textLink}`}>
            Xem hướng dẫn nhận việc <ArrowRight size={17} aria-hidden="true" />
          </Link>
        </Container>
      </section>

      <section aria-labelledby="worker-jobs" className="bg-white">
        <Container className={`${container} py-10 sm:py-14`}>
          <h2 id="worker-jobs" className="text-title-sub font-semibold">Chọn nhóm việc bạn muốn nhận</h2>
          <ul className="mt-5 grid gap-4 md:grid-cols-3">
            {priorityJobCategories.map(({ slug, title, description }) => {
              const photo = jobPhotos[slug];
              return (
                <li key={slug}>
                  <Link to={`${routes.EXPLORE}/${slug}`} className={`${browseCardClass} flex h-full flex-col`}>
                    <img
                      src={photo.small}
                      srcSet={`${photo.small} ${photo.smallWidth}w, ${photo.large} ${photo.largeWidth}w`}
                      sizes="(min-width: 768px) 30vw, 92vw"
                      width={480}
                      height={320}
                      alt=""
                      loading="lazy"
                      decoding="async"
                      className="aspect-3/2 w-full rounded-t-xl object-cover"
                    />
                    <div className="flex flex-1 flex-col gap-2 p-5">
                      <h3 className="text-lg font-semibold group-hover:underline group-hover:underline-offset-4">{title}</h3>
                      <p className="text-pretty text-body-sm text-ink-soft">{description}</p>
                      <ArrowRight size={17} className="mt-auto self-end text-ink-soft" aria-hidden="true" />
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        </Container>
      </section>

      <section id="content" aria-labelledby="worker-start" className="border-y border-ink/10 bg-surface-sand">
        <Container className={`${container} grid gap-8 py-10 sm:py-14 lg:grid-cols-[0.9fr_1.1fr] lg:gap-14`}>
          <div>
            <h2 id="worker-start" className="text-title-sub font-semibold">Từ hồ sơ đến việc đầu tiên</h2>
            <ol className="mt-3 space-y-4">
              {steps.map(([title, description], index) => (
                <li key={title} className="flex gap-3 border-t border-ink/10 pt-4">
                  <span className="grid size-8 shrink-0 place-items-center rounded-full bg-brand-yellow text-sm font-semibold" aria-hidden="true">{index + 1}</span>
                  <div>
                    <h3 className="font-semibold">{title}</h3>
                    <p className="mt-1 text-body-sm text-ink-soft">{description}</p>
                  </div>
                </li>
              ))}
            </ol>
            <p className="mt-4 text-body-sm text-ink-soft">Thời điểm chi trả phụ thuộc quy trình áp dụng cho từng việc.</p>
          </div>
          <div className="rounded-xl border border-ink/15 bg-white p-5 sm:p-6">
            <h2 className="text-title-sub font-semibold">Kiểm tra trước khi nhận</h2>
            <dl className="mt-3 divide-y divide-ink/10">
              {checklist.map(({ icon: Icon, label, detail }) => (
                <div key={label} className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 py-3">
                  <Icon size={19} className="row-span-2 mt-0.5 text-ink-amber" aria-hidden="true" />
                  <dt className="text-sm font-semibold">{label}</dt>
                  <dd className="text-body-sm text-ink-soft">{detail}</dd>
                </div>
              ))}
            </dl>
          </div>
        </Container>
      </section>

      <section aria-labelledby="worker-download" className="bg-white">
        <Container className={`${container} flex flex-wrap items-center justify-between gap-4 py-8`}>
          <div>
            <h2 id="worker-download" className="text-title-sub font-semibold">JobFree Worker trên Android</h2>
            <p className="mt-2 text-body-sm text-ink-soft">Xem thông tin tải ứng dụng dành cho bạn đồng hành.</p>
          </div>
          <Link to={routes.DOWNLOAD} className={textLink}>
            <img src="/icons/google-play.svg" alt="" width={22} height={22} />
            Xem trang tải ứng dụng <ArrowRight size={17} aria-hidden="true" />
          </Link>
        </Container>
      </section>
    </>
  );
}
