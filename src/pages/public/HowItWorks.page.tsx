import { useRef, useState, type KeyboardEvent } from "react";
import { ArrowRight, ClipboardList } from "lucide-react";
import { Link } from "react-router-dom";
import Container from "../../components/shared/Container";
import PublicPageMeta from "../../features/public/seo/PublicPageMeta";
import { ROUTER_URL } from "../../routes/router.const";

const routes = ROUTER_URL.PUBLIC;
const container = "mx-auto max-w-wide";
const textLink = "inline-flex min-h-11 items-center gap-2 rounded-sm text-sm font-semibold underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink";

const flows = [
  {
    id: "employer",
    label: "Tôi cần người hỗ trợ",
    title: "Từ mô tả việc đến xác nhận kết quả",
    steps: [
      ["Mô tả việc cần làm", "Ghi rõ nhiệm vụ, thời gian, địa điểm và yêu cầu bàn giao."],
      ["Thống nhất chi phí và xác nhận", "Làm rõ mức trả, chi phí phát sinh và người sẽ nhận việc."],
      ["Theo dõi tiến độ", "Kiểm tra thời điểm bắt đầu và trao đổi nếu có thay đổi."],
      ["Kiểm tra kết quả", "Xác nhận đã bàn giao, đối chiếu chi phí và đánh giá sau khi hoàn tất."],
    ],
    link: { to: routes.EMPLOYERS, label: "Xem các việc có thể nhờ hỗ trợ" },
  },
  {
    id: "worker",
    label: "Tôi muốn nhận việc",
    title: "Từ chọn việc đến bàn giao",
    steps: [
      ["Đọc kỹ yêu cầu", "Xem nhiệm vụ, địa chỉ, giờ hẹn và mức trả trước khi nhận."],
      ["Xác nhận việc phù hợp", "Trao đổi những điểm chưa rõ và kiểm tra dụng cụ cần chuẩn bị."],
      ["Thực hiện và bàn giao", "Ghi nhận thời điểm bắt đầu, làm theo yêu cầu và báo khi bàn giao xong."],
      ["Theo dõi kết quả", "Kiểm tra trạng thái xác nhận, thanh toán và đánh giá."],
    ],
    link: { to: routes.WORKERS, label: "Tìm hiểu cách trở thành bạn đồng hành" },
  },
] as const;

export default function HowItWorksPage() {
  const [activeIndex, setActiveIndex] = useState(0);
  const tabs = useRef<Array<HTMLButtonElement | null>>([]);
  const active = flows[activeIndex];

  function handleTabKey(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const target = ["ArrowLeft", "ArrowRight"].includes(event.key)
      ? (index + (event.key === "ArrowRight" ? 1 : -1) + flows.length) % flows.length
      : event.key === "Home" ? 0 : event.key === "End" ? flows.length - 1 : undefined;
    if (target === undefined) return;
    event.preventDefault();
    setActiveIndex(target);
    tabs.current[target]?.focus();
  }

  return (
    <>
      <PublicPageMeta
        title="Cách JobFree hoạt động"
        description="Xem cách nhờ người hỗ trợ hoặc nhận việc trên JobFree, từ mô tả công việc đến xác nhận bàn giao."
        canonicalPath={routes.HOW_IT_WORKS}
      />
      <section className="border-b border-ink/10 bg-surface-cream pt-nav-h">
        <Container className={`${container} grid items-center gap-8 py-10 sm:py-14 lg:grid-cols-[0.95fr_1.05fr] lg:gap-14`}>
          <div>
            <h1 className="max-w-[16ch] text-balance text-title-section font-bold leading-[1.12]">Cách JobFree hoạt động</h1>
            <p className="mt-5 max-w-[49ch] text-pretty text-body text-ink-soft">
              Từ lúc mô tả việc cần làm đến khi bàn giao, cả người cần hỗ trợ và bạn đồng hành đều biết cần chuẩn bị gì và xác nhận ở bước nào.
            </p>
            <a href="#content" className={`mt-4 ${textLink}`}>Xem các bước <ArrowRight size={17} aria-hidden="true" /></a>
          </div>
          <img
            src="/images/worker-benefits/guidance-720.webp"
            srcSet="/images/worker-benefits/guidance-480.webp 480w, /images/worker-benefits/guidance-720.webp 720w"
            sizes="(min-width: 1024px) 48vw, 92vw"
            width={720}
            height={720}
            alt="Hai người trao đổi về danh sách công việc tại bàn đóng gói"
            fetchPriority="high"
            decoding="async"
            className="aspect-[4/3] w-full rounded-xl border border-ink/10 object-cover"
          />
        </Container>
      </section>

      <section id="content" aria-labelledby="flow-heading" className="scroll-mt-nav-h bg-white">
        <Container className={`${container} grid gap-6 py-10 sm:py-14 lg:grid-cols-[0.78fr_1.22fr] lg:gap-14`}>
          <div>
            <h2 id="flow-heading" className="text-balance text-title-section font-bold leading-[1.12]">Xem theo vai trò của bạn</h2>
            <div role="tablist" aria-label="Chọn vai trò" className="mt-5 grid max-w-lg grid-cols-2 gap-1 rounded-xl border border-ink/10 bg-surface-sand p-1">
              {flows.map(({ id, label }, index) => (
                <button
                  key={id}
                  ref={(node) => { tabs.current[index] = node; }}
                  id={`flow-tab-${id}`}
                  type="button"
                  role="tab"
                  aria-selected={activeIndex === index}
                  aria-controls={`flow-panel-${id}`}
                  tabIndex={activeIndex === index ? 0 : -1}
                  onClick={() => setActiveIndex(index)}
                  onKeyDown={(event) => handleTabKey(event, index)}
                  className={`min-h-11 rounded-lg px-3 py-2 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink ${activeIndex === index ? "bg-brand-yellow text-ink" : "text-ink-soft hover:bg-white"}`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
          <div>
            {flows.map(({ id, title, steps, link }) => (
              <div key={id} id={`flow-panel-${id}`} role="tabpanel" aria-labelledby={`flow-tab-${id}`} hidden={active.id !== id} tabIndex={0} className="rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink">
                <h3 className="text-title-sub font-semibold">{title}</h3>
                <ol className="mt-3 divide-y divide-ink/10 border-y border-ink/10">
                  {steps.map(([step, description], index) => (
                    <li key={step} className="flex gap-3 py-4">
                      <span aria-hidden="true" className="grid size-8 shrink-0 place-items-center rounded-full bg-brand-yellow-muted text-sm font-semibold">{index + 1}</span>
                      <div>
                        <h4 className="font-semibold">{step}</h4>
                        <p className="mt-1 text-pretty text-body-sm text-ink-soft">{description}</p>
                      </div>
                    </li>
                  ))}
                </ol>
                <Link to={link.to} className={`mt-4 ${textLink}`}>{link.label} <ArrowRight size={17} aria-hidden="true" /></Link>
              </div>
            ))}
          </div>
        </Container>
      </section>

      <section aria-labelledby="payment-heading" className="border-y border-ink/10 bg-surface-sand">
        <Container className={`${container} flex items-start gap-4 py-8`}>
          <ClipboardList size={22} className="mt-1 shrink-0 text-ink-amber" aria-hidden="true" />
          <div>
            <h2 id="payment-heading" className="text-title-sub font-semibold">Bàn giao và thanh toán</h2>
            <p className="mt-2 max-w-[65ch] text-body-sm text-ink-soft">
              Bàn giao xong, xác nhận kết quả và chi trả là các bước riêng. Hai bên cần làm rõ mức trả và thời điểm thanh toán trước khi nhận việc.
            </p>
          </div>
        </Container>
      </section>
    </>
  );
}
