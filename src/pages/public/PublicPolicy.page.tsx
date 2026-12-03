import { Link } from "react-router-dom";
import Container from "../../components/shared/Container";
import PublicPageMeta from "../../features/public/seo/PublicPageMeta";
import { ROUTER_URL } from "../../routes/router.const";

const routes = ROUTER_URL.PUBLIC;
const pages = {
  privacy: {
    title: "Chính sách quyền riêng tư",
    description: "Thông tin về dữ liệu và cookie trên website JobFree.",
    path: routes.PRIVACY,
    sections: [
      ["Cookie trên website", "JobFree không tích hợp cookie phân tích hoặc quảng cáo trên các trang giới thiệu. Nếu bạn từng lưu lựa chọn cookie ở bản trước, cookie đó tự hết hạn sau tối đa 180 ngày. Bạn có thể xóa dữ liệu trang bất cứ lúc nào trong cài đặt trình duyệt."],
      ["Dịch vụ bên ngoài", "Website tải phông chữ từ Google Fonts. Hạ tầng lưu trữ có thể dùng thông tin kỹ thuật để phục vụ và bảo vệ website. Khi mở một liên kết bên ngoài, chính sách của dịch vụ đó sẽ áp dụng."],
    ],
  },
  terms: {
    title: "Điều khoản sử dụng",
    description: "Phạm vi sử dụng website giới thiệu JobFree.",
    path: routes.TERMS,
    sections: [
      ["Phạm vi website", "Website cung cấp thông tin về JobFree, các nhóm việc và cách điều phối ca. Nội dung và ví dụ trên website dùng để tham khảo."],
      ["Thông tin về công việc", "Hãy kiểm tra nhiệm vụ, thời gian, địa điểm, mức trả và yêu cầu của từng ca trước khi xác nhận. Việc đọc nội dung hoặc mở một đường dẫn trên website không tạo giao dịch hay xác nhận ca."],
    ],
  },
} as const;

export default function PublicPolicyPage({ page }: { page: keyof typeof pages }) {
  const { title, description, path, sections } = pages[page];

  return (
    <Container className="mx-auto max-w-4xl pb-section-y pt-[calc(var(--spacing-nav-h)+3rem)]">
      <PublicPageMeta title={`${title} | JobFree`} description={description} canonicalPath={path} />
      <h1 className="text-balance text-title-section font-bold">{title}</h1>
      <p className="mt-4 text-body text-ink-soft">{description}</p>
      {sections.map(([heading, content]) => (
        <section key={heading} className="mt-8 border-t border-ink/15 pt-5">
          <h2 className="text-title-sub font-semibold">{heading}</h2>
          <p className="mt-3 text-pretty text-body text-ink-soft">{content}</p>
        </section>
      ))}
      <Link to={routes.CONTACT} className="mt-6 inline-flex min-h-11 items-center font-semibold underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4">
        Liên hệ JobFree
      </Link>
    </Container>
  );
}
