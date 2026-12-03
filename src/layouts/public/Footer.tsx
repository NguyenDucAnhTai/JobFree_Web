import { Link } from "react-router-dom";
import logoDark from "../../assets/logo_dark.svg";
import Container from "../../components/shared/Container";
import { ROUTER_URL } from "../../routes/router.const";

const productLinks = [
  ["Cần người hỗ trợ", "/employers"],
  ["Trở thành bạn đồng hành", "/workers"],
  ["Cách hoạt động", "/how-it-works"],
  ["Loại công việc", "/services"],
  ["Doanh nghiệp vừa & nhỏ", ROUTER_URL.PUBLIC.BUSINESS],
] as const;
const companyLinks = [
  ["Sứ mệnh JobFree", "/about"],
  ["Hợp tác", "/partners"],
  ["Blog", "/blog"],
  ["FAQ", "/faq"],
  ["Liên hệ", "/contact"],
] as const;

export default function Footer() {
  return (
    <footer className="w-full border-t border-ink/10 bg-surface-sand text-ink">
      <Container>
        <div className="grid gap-10 py-12 sm:grid-cols-2 lg:grid-cols-[1.3fr_0.8fr_0.8fr] lg:gap-16 lg:py-16">
          <div>
            <Link
              to="/"
              className="inline-block rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink"
            >
              <img src={logoDark} alt="JobFree" width={120} height={40} className="h-10 w-auto" loading="lazy" />
            </Link>
            <p className="mt-5 max-w-[42ch] text-body-sm font-medium text-ink-soft">
              <strong className="font-semibold text-ink">Nền tảng tìm việc tức thì.</strong>{" "}
              JobFree kết nối người cần hỗ trợ với bạn đồng hành cho các việc hằng ngày như giao hàng, mua hàng hộ và phụ chuyển trọ.
            </p>
            <p className="mt-6 max-w-[42ch] text-body-xs text-ink-soft">
              Ứng dụng dành cho bạn đồng hành sẽ được triển khai theo từng khu vực.
            </p>
          </div>
          <FooterColumn title="Sản phẩm" links={productLinks} />
          <FooterColumn title="Công ty" links={companyLinks} />
        </div>
        <div className="border-t border-ink/10 py-6 text-body-xs font-medium text-ink-soft">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p>© 2026 JobFree Vietnam. All rights reserved.</p>
            <nav aria-label="Chính sách" className="flex flex-wrap gap-x-5 gap-y-2">
              <Link to={ROUTER_URL.PUBLIC.PRIVACY} className="py-2 underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2">
                Chính sách quyền riêng tư
              </Link>
              <Link to={ROUTER_URL.PUBLIC.TERMS} className="py-2 underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2">
                Điều khoản sử dụng
              </Link>
            </nav>
          </div>
        </div>
      </Container>
    </footer>
  );
}

function FooterColumn({
  title,
  links,
}: {
  title: string;
  links: readonly (readonly [string, string])[];
}) {
  return (
    <div>
      <h2 className="text-body-sm font-black text-ink">{title}</h2>
      <ul className="mt-5 space-y-3">
        {links.map(([label, to]) => (
          <li key={to}>
            <Link
              to={to}
              className="rounded-sm text-body-sm font-medium text-ink-soft transition-colors hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
            >
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
