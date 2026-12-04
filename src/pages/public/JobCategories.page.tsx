import { ArrowRight, Building2, UserRound } from "lucide-react";
import { Link } from "react-router-dom";
import Container from "../../components/shared/Container";
import { browseCardClass } from "../../features/public/components/BrowseCard.styles";
import { jobCategories } from "../../features/public/job-categories/jobCategories.data";
import PublicPageMeta from "../../features/public/seo/PublicPageMeta";

const flowSteps = [
  "Loại công việc",
  "Yêu cầu",
  "Thời gian và địa điểm",
  "Matching",
  "Xác nhận",
  "Điểm danh",
  "Hoàn thành",
];

export default function JobCategoriesPage() {
  return (
    <div className="bg-surface-cream text-ink">
      <PublicPageMeta
        title="Dịch vụ hỗ trợ | JobFree"
        description="Xem ba dịch vụ đang giới thiệu trên JobFree: giao hàng hộ, phụ chuyển trọ và mua hàng hộ."
        canonicalPath="/services"
      />
      <section id="category-directory" aria-labelledby="explore-heading" className="scroll-mt-nav-h bg-white pt-nav-h">
        <Container className="mx-auto max-w-wide py-10 sm:py-14">
          <div className="mb-7">
            <h1 id="explore-heading" className="text-balance text-title-section font-bold leading-tight">Dịch vụ hỗ trợ</h1>
            <p className="mt-4 max-w-[54ch] text-pretty text-body text-ink-soft">
              Chọn một dịch vụ để xem người hỗ trợ có thể làm gì và bạn cần chuẩn bị thông tin nào.
            </p>
          </div>

          <div className="grid gap-5 lg:grid-cols-3 lg:items-stretch">
            {jobCategories.map((category) => {
              const Icon = category.icon;
              return (
                <Link
                  key={category.slug}
                  to={`/job-categories/${category.slug}`}
                className={`${browseCardClass} flex h-full flex-col gap-4 p-5 sm:p-6`}
                >
                  <div className="flex flex-col justify-between gap-7">
                    <span className="grid size-11 place-items-center rounded-lg bg-brand-yellow-muted"><Icon size={24} aria-hidden="true" /></span>
                    <div>
                      <h2 className="text-lg font-semibold text-ink">{category.shortLabel}</h2>
                      <p className="mt-3 max-w-[46ch] text-body-sm font-medium leading-relaxed text-ink-soft">{category.description}</p>
                      <span className="mt-5 inline-flex items-center gap-2 text-body-sm font-black">Xem loại việc <ArrowRight size={17} aria-hidden="true" /></span>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>

        </Container>
      </section>

      <section className="bg-surface-navy py-section-y text-white">
        <Container>
          <div className="grid gap-12 lg:grid-cols-[0.8fr_1.2fr] lg:gap-20">
            <div>
              <p className="text-body-xs font-black uppercase text-brand-yellow">Hai góc nhìn</p>
              <h2 className="mt-3 max-w-[15ch] font-display text-title-section font-bold leading-tight">Cùng một ca, hai câu hỏi quan trọng.</h2>
            </div>
            <div className="grid gap-8 sm:grid-cols-2">
              <article className="border-t-2 border-brand-yellow pt-5">
                <Building2 size={25} className="text-brand-yellow" aria-hidden="true" />
                <h3 className="mt-5 text-title-sub font-semibold">Employer</h3>
                <p className="mt-3 text-body font-bold leading-relaxed">“Ca này cần người làm việc gì, ở đâu và vào lúc nào?”</p>
                <p className="mt-3 text-body-sm leading-relaxed text-white/70">Mô tả vai trò, yêu cầu và điều kiện ca để Worker cân nhắc trước khi xác nhận.</p>
              </article>
              <article className="border-t-2 border-brand-yellow pt-5">
                <UserRound size={25} className="text-brand-yellow" aria-hidden="true" />
                <h3 className="mt-5 text-title-sub font-semibold">Worker</h3>
                <p className="mt-3 text-body font-bold leading-relaxed">“Tôi sẽ làm gì, ở đâu, khi nào và cần chuẩn bị gì?”</p>
                <p className="mt-3 text-body-sm leading-relaxed text-white/70">Xem nhiệm vụ, lịch, vị trí và yêu cầu Employer cung cấp trước khi quyết định.</p>
              </article>
            </div>
          </div>
        </Container>
      </section>

      <section className="bg-surface-cream py-section-y">
        <Container>
          <div className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:gap-20">
            <div>
              <p className="text-body-xs font-black uppercase text-ink-amber">Từ danh mục đến ca làm</p>
              <h2 className="mt-3 max-w-[15ch] font-display text-title-section font-bold leading-tight">Loại việc là điểm bắt đầu.</h2>
              <p className="mt-5 max-w-[48ch] text-body leading-relaxed text-ink-soft">Danh mục giúp xác định bối cảnh. Ca còn cần yêu cầu, thời gian và địa điểm cụ thể trước khi matching và xác nhận.</p>
            </div>
            <ol className="grid grid-cols-2 gap-x-5 sm:grid-cols-3 lg:grid-cols-2">
              {flowSteps.map((step, index) => (
                <li key={step} className="relative flex min-h-24 items-start gap-3 border-t border-ink/20 py-4">
                  <span className="grid h-8 w-8 shrink-0 place-items-center border border-ink text-xs font-black">0{index + 1}</span>
                  <span className="pt-1 text-sm font-bold">{step}</span>
                </li>
              ))}
            </ol>
          </div>
          <p className="mt-8 max-w-4xl border-l-2 border-brand-yellow pl-4 text-body-sm leading-relaxed text-ink-soft">Xác nhận thanh toán, hoàn thành ca, giải ngân và chi trả cho Worker là các mốc riêng. Một mốc không tự động xác nhận mốc còn lại.</p>
        </Container>
      </section>

      <section className="bg-brand-yellow py-16 md:py-20">
        <Container className="grid gap-8 lg:grid-cols-[1fr_auto_auto] lg:items-end">
          <div>
            <h2 className="max-w-[16ch] font-display text-title-section font-bold">Bắt đầu từ ca bạn cần.</h2>
            <p className="mt-4 max-w-[54ch] text-body font-medium leading-relaxed text-ink-soft">Trao đổi về nhu cầu tuyển người hoặc nhóm việc bạn muốn nhận trong giai đoạn pilot.</p>
          </div>
              <Link to="/employers" className="inline-flex min-h-12 items-center justify-center gap-2 rounded-pill border-2 border-ink bg-ink px-6 py-3 text-body-sm font-black text-brand-yellow focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink motion-reduce:transition-none">Tôi cần tuyển người <ArrowRight size={17} aria-hidden="true" /></Link>
              <Link to="/workers" className="inline-flex min-h-12 items-center justify-center gap-2 rounded-pill border-2 border-ink bg-white px-6 py-3 text-body-sm font-black text-ink focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink motion-reduce:transition-none">Tôi muốn nhận việc <ArrowRight size={17} aria-hidden="true" /></Link>
        </Container>
      </section>
    </div>
  );
}
