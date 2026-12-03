import { ArrowLeft, ArrowRight, ClipboardCheck, Clock3, MapPin, UserCheck } from "lucide-react";
import { Link, Navigate, useParams } from "react-router-dom";
import Container from "../../components/shared/Container";
import CategoryArtwork from "../../features/public/job-categories/CategoryArtwork";
import { findJobCategory, pausedJobCategories } from "../../features/public/job-categories/jobCategories.data";
import PublicPageMeta from "../../features/public/seo/PublicPageMeta";

const supportLinkClass = "inline-flex min-h-12 items-center justify-center gap-2 rounded-pill bg-brand-yellow px-5 py-3 text-sm font-semibold text-ink hover:bg-brand-yellow-soft focus-visible:outline-2 focus-visible:outline-offset-4";

const trackedItems = [
  { icon: ClipboardCheck, title: "Thông tin ca", text: "Nhiệm vụ, thời gian, địa điểm và yêu cầu được mô tả cho ca." },
  { icon: UserCheck, title: "Matching và xác nhận", text: "Theo dõi tiến trình tìm người và trạng thái xác nhận của hai bên." },
  { icon: Clock3, title: "Điểm danh", text: "Ghi nhận check-in/out theo quy trình áp dụng cho ca." },
  { icon: ClipboardCheck, title: "Hoàn thành và lịch sử", text: "Lưu trạng thái hoàn thành, bằng chứng khi phù hợp và đánh giá sau ca." },
];

export default function JobCategoryDetailPage() {
  const { slug } = useParams();
  const category = findJobCategory(slug);

  const upcoming = slug === "warehouse" || slug === "shop-livestream"
    ? pausedJobCategories.find((item) => item.slug === slug)
    : undefined;

  if (upcoming) {
    const title = upcoming.slug === "warehouse" ? "Phụ kho" : "Phụ shop & livestream";
    return (
      <section className="bg-surface-cream pt-nav-h">
        <PublicPageMeta title={`${title} | JobFree`} description={upcoming.description} canonicalPath={`/job-categories/${upcoming.slug}`} />
        <Container className="mx-auto max-w-4xl py-12 sm:py-16">
          <Link to="/#audience" className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4">
            <ArrowLeft size={16} aria-hidden="true" /> Nhóm việc theo ca
          </Link>
          <h1 className="mt-4 text-title-section font-bold">{title}</h1>
          <p className="mt-4 max-w-[54ch] text-body text-ink-soft">{upcoming.description}</p>
          <p className="mt-5 text-sm font-semibold text-ink-amber">Nhóm này hiện chưa mở.</p>
          <Link to="/services" className="mt-5 inline-flex min-h-11 items-center gap-2 text-sm font-semibold underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4">
            Xem dịch vụ đang mở <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </Container>
      </section>
    );
  }

  if (!category && slug && (pausedJobCategories.some((item) => item.slug === slug) || ["retail", "promotion", "event", "hospitality", "fnb"].includes(slug))) {
    return <Navigate to="/services" replace />;
  }

  if (!category) {
    return (
      <div className="bg-surface-cream py-24 text-ink">
        <PublicPageMeta
          title="Không tìm thấy loại công việc — JobFree"
          description="Danh mục này hiện không có trong danh sách loại công việc JobFree giới thiệu."
          robots="noindex,follow"
        />
        <Container className="max-w-3xl">
          <p className="text-body-xs font-black uppercase text-ink-amber">Không tìm thấy danh mục</p>
          <h1 className="mt-4 font-display text-title-section font-bold">Loại công việc này chưa có trong danh mục.</h1>
          <p className="mt-5 text-body leading-relaxed text-ink-soft">Kiểm tra lại đường dẫn hoặc quay về danh sách các loại công việc JobFree giới thiệu.</p>
          <Link to="/services" className="mt-7 inline-flex min-h-12 items-center gap-2 rounded-pill border-2 border-ink bg-brand-yellow px-6 py-3 text-body-sm font-black focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink"><ArrowLeft size={18} aria-hidden="true" /> Xem danh mục</Link>
        </Container>
      </div>
    );
  }

  const Icon = category.icon;
  const isDelivery = category.slug === "delivery-help";
  const isMoving = category.slug === "moving-help";
  const isShopping = category.slug === "shopping-help";

  return (
    <div className="bg-surface-cream text-ink">
      <PublicPageMeta
        title={isMoving ? "Phụ chuyển trọ, đóng gói và dọn nhẹ | JobFree" : `${category.shortLabel} — Loại công việc trên JobFree`}
        description={category.description}
        canonicalPath={`/job-categories/${category.slug}`}
      />
      {isDelivery ? (
        <section className="bg-ink pt-nav-h text-white">
          <div className="relative isolate grid min-h-[clamp(28rem,68svh,50rem)] items-end md:items-center">
            <img
              src="/images/delivery-motorbike-1440.webp"
              srcSet="/images/delivery-motorbike-768.webp 768w, /images/delivery-motorbike-1440.webp 1440w"
              sizes="100vw"
              width={1440}
              height={810}
              alt="Bạn đồng hành áo vàng JobFree chở kiện hàng bằng xe máy, nhìn từ phía sau"
              fetchPriority="high"
              decoding="async"
              className="absolute inset-0 size-full object-cover object-[67%_center] md:object-center"
            />
            <div aria-hidden="true" className="absolute inset-0 bg-black/60" />
            <Container className="relative mx-auto max-w-wide py-10 sm:py-16">
              <nav aria-label="Breadcrumb" className="text-sm font-semibold">
                <Link to="/services" className="rounded-sm underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white">Dịch vụ hỗ trợ</Link>
                <span aria-hidden="true" className="px-2">/</span>
                <span aria-current="page">{category.shortLabel}</span>
              </nav>
              <h1 className="mt-5 max-w-[18ch] text-balance text-title-section font-bold leading-[1.12]">{category.title}</h1>
              <p className="mt-4 max-w-[45ch] text-pretty text-body">{category.description}</p>
              <Link to="/employers" className={`mt-6 ${supportLinkClass} focus-visible:outline-white`}>
                Cần người hỗ trợ <ArrowRight size={17} aria-hidden="true" />
              </Link>
            </Container>
          </div>
        </section>
      ) : (
        <section className="pt-[calc(var(--spacing-nav-h)+1.5rem)]">
          <Container>
            <nav aria-label="Breadcrumb" className="text-body-xs font-bold text-ink-muted">
              <Link to="/services" className="rounded-sm underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink">Loại công việc</Link>
              <span aria-hidden="true" className="px-2">/</span><span aria-current="page" className="text-ink">{category.shortLabel}</span>
            </nav>
            <div className="grid items-center gap-10 pb-16 pt-8 md:pb-20 lg:min-h-[580px] lg:grid-cols-[0.95fr_1.05fr] lg:gap-16 lg:py-16">
              <div>
                <p className="inline-flex items-center gap-2 text-body-xs font-black uppercase text-ink-amber"><Icon size={16} aria-hidden="true" />{category.title}</p>
                <h1 className="mt-5 max-w-[14ch] text-balance font-display text-title-hero font-bold leading-[1.08]">{category.heroProposition}</h1>
                <p className="mt-6 max-w-[56ch] text-pretty text-hero-desc font-medium leading-relaxed text-ink-soft">{category.description}</p>
                <Link to="/employers" className={`mt-8 ${supportLinkClass} focus-visible:outline-ink`}>Cần người hỗ trợ <ArrowRight size={17} aria-hidden="true" /></Link>
              </div>
              <div className="mx-auto w-full max-w-[620px] overflow-hidden rounded-xl">
                {isMoving ? (
                  <img
                    src="/images/jobfree-moving-help-768.webp"
                    srcSet="/images/jobfree-moving-help-480.webp 480w, /images/jobfree-moving-help-768.webp 768w"
                    sizes="(min-width: 1024px) 44vw, 92vw"
                    width={768}
                    height={512}
                    alt="Hai bạn đồng hành mặc áo gile vàng cùng bê thùng qua cửa phòng trọ"
                    fetchPriority="high"
                    decoding="async"
                    className="aspect-3/2 w-full object-cover"
                  />
                ) : isShopping ? (
                  <img
                    src="/images/jobfree-grocery-helper-960.webp"
                    srcSet="/images/jobfree-grocery-helper-480.webp 480w, /images/jobfree-grocery-helper-960.webp 960w"
                    sizes="(min-width: 1024px) 44vw, 92vw"
                    width={960}
                    height={640}
                    alt="Bạn đồng hành mặc áo gile vàng chọn hàng trong cửa hàng"
                    fetchPriority="high"
                    decoding="async"
                    className="aspect-3/2 w-full object-cover"
                  />
                ) : (
                  <CategoryArtwork category={category} />
                )}
              </div>
            </div>
          </Container>
        </section>
      )}

      {isMoving || isShopping ? <ServiceDetails service={isMoving ? "moving" : "shopping"} /> : (
        <>
          <section className="bg-white py-section-y">
            <Container>
              <div className="grid gap-12 lg:grid-cols-[0.7fr_1.3fr] lg:gap-20">
                <div>
                  <p className="text-body-xs font-black uppercase text-ink-amber">Employer</p>
                  <h2 className="mt-3 max-w-[14ch] font-display text-title-section font-bold leading-tight">Ca này cần hỗ trợ ở đâu?</h2>
                  <p className="mt-5 max-w-[44ch] text-body leading-relaxed text-ink-soft">Một vài bối cảnh Employer có thể mô tả khi tạo ca thuộc nhóm {category.shortLabel}.</p>
                </div>
                <div className="border-t-2 border-ink">
                  {category.employerUseCases.map((item, index) => (
                    <div key={item} className="grid grid-cols-[3rem_1fr] gap-4 border-b border-ink/15 py-5">
                      <span className="text-body-xs font-black text-ink-amber">0{index + 1}</span>
                      <p className="max-w-[58ch] font-bold leading-relaxed">{item}</p>
                    </div>
                  ))}
                </div>
              </div>
              <div className="mt-16 grid gap-8 border-t border-ink/15 pt-12 lg:grid-cols-[0.7fr_1.3fr] lg:gap-20">
                <div>
                  <p className="text-body-xs font-black uppercase text-ink-amber">Ví dụ nhiệm vụ</p>
                  <h2 className="mt-3 max-w-[14ch] font-display text-title-sub font-semibold">Phần việc cần được mô tả cụ thể.</h2>
                  <p className="mt-4 max-w-[44ch] text-body-sm leading-relaxed text-ink-soft">Đây là ví dụ dạng nhiệm vụ, không đồng nghĩa mọi Worker đều có cùng kinh nghiệm hoặc được tự động xác nhận cho công việc.</p>
                </div>
                <ul className="grid gap-x-8 sm:grid-cols-2">
                  {category.typicalTasks.map((task, index) => (
                    <li key={task} className="flex items-start gap-3 border-b border-ink/15 py-4">
                      <span className="mt-1 grid h-6 w-6 shrink-0 place-items-center border border-ink text-[0.65rem] font-black">0{index + 1}</span>
                      <span className="font-bold leading-relaxed">{task}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </Container>
          </section>

          <section className="bg-surface-cream py-section-y">
            <Container className="grid gap-12 lg:grid-cols-2 lg:gap-20">
              <InfoList title="Worker nên biết trước" items={category.workerExpectations} icon={UserCheck} />
              <InfoList title="Thông tin ca nên nêu rõ" items={category.usefulShiftInformation} icon={MapPin} />
            </Container>
          </section>

          <section className="bg-surface-navy py-section-y text-white">
            <Container>
              <div className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:gap-20">
                <div>
                  <p className="text-body-xs font-black uppercase text-brand-yellow">Theo dõi theo ca</p>
                  <h2 className="mt-3 max-w-[15ch] font-display text-title-section font-bold leading-tight">Thông tin theo từng mốc công việc.</h2>
                </div>
                <div className="grid gap-x-8 sm:grid-cols-2">
                  {trackedItems.map(({ icon: ItemIcon, title, text }) => (
                    <article key={title} className="border-t border-white/25 py-5">
                      <ItemIcon size={22} className="text-brand-yellow" aria-hidden="true" />
                      <h3 className="mt-4 font-black">{title}</h3>
                      <p className="mt-2 text-body-sm leading-relaxed text-white/70">{text}</p>
                    </article>
                  ))}
                </div>
              </div>
            </Container>
          </section>

          <section className="bg-brand-yellow py-16 md:py-20">
            <Container>
              <div className="grid gap-8 lg:grid-cols-[1fr_auto_auto] lg:items-end">
                <div>
                  <p className="text-body-xs font-black uppercase">{category.shortLabel}</p>
                  <h2 className="mt-3 max-w-[17ch] font-display text-title-section font-bold">Bạn tham gia ca với vai trò nào?</h2>
                </div>
                <Link to="/employers" className="inline-flex min-h-12 items-center justify-center gap-2 rounded-pill border-2 border-ink bg-ink px-6 py-3 text-body-sm font-black text-brand-yellow focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink">Tôi cần tuyển người <ArrowRight size={17} aria-hidden="true" /></Link>
                <Link to="/workers" className="inline-flex min-h-12 items-center justify-center gap-2 rounded-pill border-2 border-ink bg-white px-6 py-3 text-body-sm font-black text-ink focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink">Tôi muốn nhận việc <ArrowRight size={17} aria-hidden="true" /></Link>
              </div>
              <Link to="/services" className="mt-10 inline-flex items-center gap-2 text-body-sm font-bold underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"><ArrowLeft size={17} aria-hidden="true" /> Tất cả loại công việc</Link>
            </Container>
          </section>
        </>
      )}
    </div>
  );
}

const serviceDetails = {
  moving: {
    stepsTitle: "Bốn bước để chuyển trọ gọn hơn",
    introduction: "Bạn chọn những phần cần giúp. Bạn đồng hành JobFree cùng bạn chốt trước đồ cần chuyển và cách sắp xếp ở phòng mới.",
    steps: [
      { title: "Gom đồ", description: "Phân loại quần áo, đồ bếp và vật dụng cá nhân. Để riêng đồ dễ vỡ và những món bạn cần dùng ngay." },
      { title: "Đóng gói", description: "Đóng thùng theo nhóm và ghi nhãn để bạn dễ tìm đồ khi đến phòng mới." },
      { title: "Chuyển đồ", description: "Phụ bê thùng và xếp đồ lên hoặc xuống xe theo phần việc đã thống nhất." },
      { title: "Xếp lại", description: "Đặt thùng đúng khu vực và giúp sắp những món cần dùng trước theo hướng dẫn của bạn." },
    ],
    noteId: "moving-cleanup",
    noteTitle: "Dọn nhẹ sau khi chuyển đồ",
    note: "Bạn đồng hành có thể gom bìa carton, túi và băng keo còn sót, rồi quét nhanh khu vực vừa chuyển đồ. Bạn có thể gộp phần dọn nhẹ vào cùng yêu cầu, đỡ phải đặt thêm người chỉ để xử lý những việc nhỏ này.",
    requestTitle: "Bạn cần JobFree phụ phần nào?",
    request: "Cho JobFree biết giờ hẹn, địa chỉ, số tầng và các món nặng hoặc dễ vỡ. Nếu cần thùng, xe hoặc dọn nhẹ, hãy ghi rõ để hai bên thống nhất trước.",
  },
  shopping: {
    stepsTitle: "Từ danh sách đến lúc nhận đồ",
    introduction: "Nhờ mua thực phẩm hoặc đồ dùng hằng ngày ở chợ hay cửa hàng bạn chọn. Bạn quyết định cần mua gì và chi bao nhiêu.",
    steps: [
      { title: "Gửi danh sách", description: "Ghi tên món, số lượng và nhãn hiệu hoặc kích cỡ nếu bạn có yêu cầu." },
      { title: "Chốt ngân sách", description: "Thống nhất mức chi tối đa, nơi mua và cách thanh toán trước khi đi mua." },
      { title: "Duyệt món thay thế", description: "Nếu hết hàng, bạn đồng hành hỏi bạn trước khi đổi món hoặc mua món có giá cao hơn." },
      { title: "Nhận đồ và đối chiếu", description: "Nhận hàng tại địa chỉ và giờ đã hẹn. Kiểm lại đồ và đối chiếu khoản đã chi với hóa đơn hoặc ghi chú mua hàng." },
    ],
    noteId: "shopping-substitutions",
    noteTitle: "Hết món? Bạn quyết định.",
    note: "Bạn có thể ghi trước món nào được đổi và món nào cần bỏ qua nếu hết hàng. Ví dụ, có thể đổi nhãn hiệu trứng nhưng giữ đúng loại sữa bạn cần.",
    requestTitle: "Bạn muốn nhờ mua gì?",
    request: "Chuẩn bị danh sách đồ, mức chi tối đa, nơi mua nếu có và địa chỉ nhận. Nếu cần lấy hóa đơn hoặc mua đúng nhãn hiệu, hãy ghi rõ trong yêu cầu.",
  },
};

function ServiceDetails({ service }: { service: keyof typeof serviceDetails }) {
  const details = serviceDetails[service];
  const stepsId = `${service}-steps`;
  const requestId = `${service}-request`;
  return (
    <>
      <section aria-labelledby={stepsId} className="bg-white py-section-y">
        <Container className="grid gap-8 lg:grid-cols-[0.8fr_1.2fr] lg:gap-20">
          <div>
            <h2 id={stepsId} className="max-w-[16ch] text-balance font-display text-title-section font-bold leading-tight">{details.stepsTitle}</h2>
            <p className="mt-4 max-w-[42ch] text-pretty text-body leading-relaxed text-ink-soft">{details.introduction}</p>
          </div>
          <ol role="list" className="border-t border-ink/15">
            {details.steps.map(({ title, description }, index) => (
              <li key={title} className="grid grid-cols-[auto_1fr] gap-4 border-b border-ink/15 py-5 sm:gap-6">
                <span aria-hidden="true" className="pt-1 text-sm font-bold tabular-nums text-ink-amber">0{index + 1}</span>
                <div>
                  <h3 className="text-balance text-xl font-bold">{title}</h3>
                  <p className="mt-2 max-w-[55ch] text-pretty leading-relaxed text-ink-soft">{description}</p>
                </div>
              </li>
            ))}
          </ol>
        </Container>
      </section>

      <section aria-labelledby={details.noteId} className="border-y border-ink/10 bg-surface-cream py-section-y">
        <Container className="grid gap-6 lg:grid-cols-[0.8fr_1.2fr] lg:gap-20">
          <h2 id={details.noteId} className="max-w-[17ch] text-balance font-display text-title-section font-bold leading-tight">{details.noteTitle}</h2>
          <p className="max-w-[55ch] text-pretty text-body leading-relaxed text-ink-soft">
            {details.note}
          </p>
        </Container>
      </section>

      <section aria-labelledby={requestId} className="bg-white py-section-y">
        <Container className="grid gap-6 lg:grid-cols-[0.8fr_1.2fr] lg:gap-20">
          <h2 id={requestId} className="max-w-[18ch] text-balance font-display text-title-section font-bold leading-tight">{details.requestTitle}</h2>
          <div>
            <p className="max-w-[55ch] text-pretty text-body leading-relaxed text-ink-soft">{details.request}</p>
            <Link to="/employers" className={`mt-5 ${supportLinkClass} focus-visible:outline-ink`}>
              Cần người hỗ trợ <ArrowRight size={17} aria-hidden="true" />
            </Link>
          </div>
        </Container>
      </section>
    </>
  );
}

function InfoList({
  title,
  items,
  icon: Icon,
}: {
  title: string;
  items: readonly string[];
  icon: typeof UserCheck;
}) {
  return (
    <section>
      <Icon size={25} aria-hidden="true" />
      <h2 className="mt-4 font-display text-title-sub font-semibold">{title}</h2>
      <ul className="mt-4">
        {items.map((item) => <li key={item} className="border-t border-ink/15 py-4 font-medium leading-relaxed">{item}</li>)}
      </ul>
    </section>
  );
}
