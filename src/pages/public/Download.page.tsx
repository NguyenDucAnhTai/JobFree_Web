import { ArrowRight, Download } from "lucide-react";
import { Link } from "react-router-dom";
import logo from "../../assets/logo_dark.svg";
import Container from "../../components/shared/Container";
import { priorityJobCategories } from "../../features/public/job-categories/jobCategories.data";
import PublicPageMeta from "../../features/public/seo/PublicPageMeta";
import { ROUTER_URL } from "../../routes/router.const";

const routes = ROUTER_URL.PUBLIC;
const playStoreUrl = import.meta.env.VITE_GOOGLE_PLAY_URL?.trim();
const playStoreListing = /^https:\/\/play\.google\.com\/store\/apps\/details\?id=[a-zA-Z][\w]*(?:\.[a-zA-Z][\w]*)+(?:&[^#\s]*)?$/.test(playStoreUrl ?? "")
  ? playStoreUrl
  : undefined;

// Bản APK thử nghiệm trong lúc chờ Google Play. Đặt biến môi trường thành chuỗi rỗng để ẩn,
// hoặc trỏ sang URL khác. Bản Employer (54 MB) vượt giới hạn 25 MiB/file của Cloudflare nên để ở GitHub Release.
const demoApks = [
  { name: "JobFree Đồng hành", audience: "Dành cho người nhận việc", size: "4,7 MB", href: import.meta.env.VITE_WORKER_APK_URL ?? "/downloads/jobfree-worker.apk" },
  { name: "JobFree Employer", audience: "Dành cho người đăng việc", size: "54 MB", href: import.meta.env.VITE_EMPLOYER_APK_URL ?? "https://github.com/NguyenDucAnhTai/JobFree_Web/releases/download/apk-demo-1.0.0/jobfree-employer.apk" },
].filter((apk) => apk.href.trim());

export default function DownloadPage({ compact = false }: { compact?: boolean }) {
  return (
    <>
      <PublicPageMeta
        title="Tải ứng dụng JobFree Worker | JobFree"
        description="Xem cách đăng ký làm bạn đồng hành JobFree và trạng thái tải ứng dụng trên Google Play."
        canonicalPath={compact ? routes.EXPLORE : routes.DOWNLOAD}
      />
      <section className="border-b border-ink/10 bg-surface-cream pt-nav-h">
        <Container className={compact ? "mx-auto max-w-xl py-12 sm:py-20" : "mx-auto grid max-w-wide items-center gap-8 py-10 sm:py-14 lg:grid-cols-[1.05fr_0.95fr] lg:gap-14"}>
          <div>
            <p className="text-sm font-semibold text-ink-amber">JobFree Worker</p>
            <h1 className="mt-3 max-w-[17ch] text-balance text-title-section font-bold leading-[1.12]">
              {compact ? "Tải ứng dụng JobFree" : "Đăng ký làm bạn đồng hành JobFree"}
            </h1>
            {!compact && <p className="mt-5 max-w-[48ch] text-pretty text-body text-ink-soft">
              Khi ứng dụng JobFree Worker có trên Google Play, bạn có thể tải app, tạo hồ sơ và hoàn tất các bước xác minh trong ứng dụng.
            </p>}
            <div className="mt-6 rounded-xl border border-ink/15 bg-white p-4 sm:max-w-sm sm:p-5">
              <div className="flex items-center gap-3">
                <img src="/icons/google-play.svg" alt="" width={32} height={32} />
                <p className="font-semibold">Google Play</p>
              </div>
              {playStoreListing ? (
                <a href={playStoreListing} className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-lg bg-brand-yellow px-4 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink">
                  Tải JobFree Worker <ArrowRight size={16} aria-hidden="true" />
                </a>
              ) : (
                <p className="mt-2 text-body-sm text-ink-soft">{compact ? "Đường dẫn tải ứng dụng đang được cập nhật." : "Đăng ký đang chờ đường dẫn tải ứng dụng chính thức."}</p>
              )}
            </div>
            {demoApks.length > 0 && (
              <section aria-labelledby="demo-apk-heading" className="mt-4 rounded-xl border border-ink/15 bg-white p-4 sm:max-w-sm sm:p-5">
                <h2 id="demo-apk-heading" className="font-semibold">Bản thử nghiệm Android (APK)</h2>
                <p className="mt-1 text-body-sm text-ink-soft">Dùng để trải nghiệm trước khi có bản Google Play. Phiên bản 1.0.0.</p>
                <ul className="mt-3 space-y-2">
                  {demoApks.map(({ name, audience, size, href }) => (
                    <li key={href}>
                      <a href={href} download className="flex min-h-11 items-center gap-3 rounded-lg border border-ink/15 px-3 py-2 hover:bg-surface-sand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink">
                        <Download size={18} aria-hidden="true" className="shrink-0" />
                        <span className="min-w-0 flex-1">
                          <span className="block text-sm font-semibold">Tải {name}</span>
                          <span className="block text-xs text-ink-soft">{audience} · APK · {size}</span>
                        </span>
                      </a>
                    </li>
                  ))}
                </ul>
                <p className="mt-3 text-xs text-ink-muted">
                  Chỉ dành cho điện thoại Android. Khi cài, máy có thể yêu cầu cho phép cài ứng dụng từ trình duyệt. Khi bản Google Play ra mắt, hãy gỡ bản thử nghiệm trước khi cài lại từ Google Play.
                </p>
              </section>
            )}
            {!compact && <Link to={routes.JOB_CATEGORIES} className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-sm text-sm font-semibold underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink">
              Xem các nhóm việc <ArrowRight size={17} aria-hidden="true" />
            </Link>}
          </div>
          {!compact && <figure className="grid place-items-center gap-4 rounded-card bg-brand-yellow-muted px-4 py-6 sm:py-8">
            <div aria-hidden="true" className="w-full max-w-[17rem] rounded-[2rem] border-[5px] border-ink bg-white p-4 shadow-card-soft">
              <div className="mx-auto mb-5 h-1.5 w-14 rounded-full bg-ink" />
              <img src={logo} alt="" className="h-7 w-auto" />
              <div className="mt-4 rounded-xl bg-brand-yellow p-4">
                <p className="text-xs font-semibold">JobFree Worker</p>
                <p className="mt-1 text-lg font-bold">Bạn muốn làm việc gì?</p>
              </div>
              <ul className="mt-3 space-y-2">
                {priorityJobCategories.map(({ slug, title, icon: Icon }) => (
                  <li key={slug} className="flex items-center gap-2 rounded-lg border border-ink/10 p-2 text-xs font-semibold">
                    <span className="grid size-8 shrink-0 place-items-center rounded-md bg-surface-sand">
                      <Icon size={16} />
                    </span>
                    {title}
                  </li>
                ))}
              </ul>
              <div className="mx-auto mt-5 h-1 w-20 rounded-full bg-ink" />
            </div>
            <figcaption className="text-center text-xs font-medium text-ink-soft">Màn hình minh họa ứng dụng JobFree Worker</figcaption>
          </figure>}
        </Container>
      </section>
    </>
  );
}
