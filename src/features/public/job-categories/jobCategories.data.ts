import type { LucideIcon } from "lucide-react";
import { HandHelping, PackageOpen, ShoppingBasket, Truck, Video } from "lucide-react";

export type CategoryVisualVariant =
  | "service-rhythm"
  | "storefront"
  | "operational-lanes"
  | "event-timeline"
  | "campaign-field"
  | "guest-service";

export type JobCategory = {
  slug: string;
  shortLabel: string;
  title: string;
  heroProposition: string;
  description: string;
  icon: LucideIcon;
  employerUseCases: readonly string[];
  typicalTasks: readonly string[];
  workerExpectations: readonly string[];
  usefulShiftInformation: readonly string[];
  visualVariant: CategoryVisualVariant;
};

export const priorityJobCategories = [
  {
    slug: "delivery-help",
    shortLabel: "Giao hàng hộ",
    title: "Giao hàng hộ",
    heroProposition: "Hỗ trợ nhận và giao hàng theo điểm hẹn.",
    description: "Nhận hàng tại điểm gửi, chuyển đến đúng địa chỉ và xác nhận đã bàn giao.",
    icon: Truck,
    employerUseCases: ["Gửi một kiện hàng tới người nhận", "Chuyển hàng giữa hai địa chỉ"],
    typicalTasks: ["Nhận hàng tại điểm gửi", "Giao đúng địa chỉ", "Xác nhận bàn giao"],
    workerExpectations: ["Kiểm tra kích thước và loại hàng", "Xác nhận giờ hẹn và người nhận"],
    usefulShiftInformation: ["Địa chỉ nhận và giao", "Khung giờ và thông tin liên hệ", "Kích thước kiện hàng và yêu cầu bàn giao"],
    visualVariant: "operational-lanes",
  },
  {
    slug: "moving-help",
    shortLabel: "Phụ chuyển trọ",
    title: "Phụ chuyển trọ",
    heroProposition: "Gom gọn đồ cũ, xếp gọn chỗ mới.",
    description: "JobFree phụ bạn gom đồ, đóng gói, bê chuyển và sắp xếp tại phòng mới. Có thể thêm phần dọn nhẹ sau khi chuyển đồ vào cùng yêu cầu.",
    icon: PackageOpen,
    employerUseCases: ["Phụ đóng gói đồ cá nhân", "Cần người bê và xếp thùng lên xe hoặc xuống xe"],
    typicalTasks: ["Đóng thùng", "Bê và xếp đồ", "Sắp xếp tại nơi ở mới"],
    workerExpectations: ["Hỏi trước về đồ nặng hoặc dễ vỡ", "Kiểm tra số tầng, thang máy và phương tiện"],
    usefulShiftInformation: ["Địa chỉ cũ và mới", "Danh sách đồ và khối lượng dự kiến", "Cầu thang, thang máy và vị trí đỗ xe"],
    visualVariant: "guest-service",
  },
  {
    slug: "shopping-help",
    shortLabel: "Mua hàng hộ",
    title: "Mua hàng hộ",
    heroProposition: "Bạn gửi danh sách, JobFree đi mua.",
    description: "Nhờ bạn đồng hành mua đồ ở chợ hoặc cửa hàng theo danh sách và ngân sách đã chốt. Bạn duyệt món thay thế và nhận đồ theo giờ hẹn.",
    icon: ShoppingBasket,
    employerUseCases: ["Nhờ đi chợ mua thực phẩm", "Nhờ mua đồ dùng ở cửa hàng"],
    typicalTasks: ["Mua theo danh sách", "Xác nhận món thay thế", "Bàn giao hàng và hóa đơn"],
    workerExpectations: ["Xác nhận ngân sách và cách thanh toán trước khi mua", "Hỏi trước khi thay món hoặc vượt ngân sách"],
    usefulShiftInformation: ["Danh sách, số lượng và ngân sách", "Cửa hàng hoặc khu vực mua", "Giờ giao và yêu cầu về hóa đơn"],
    visualVariant: "storefront",
  },
] as const satisfies readonly JobCategory[];

export const pausedJobCategories = [
  {
    slug: "warehouse",
    shortLabel: "Kho vận",
    title: "Kho vận",
    heroProposition: "Lượng đơn thay đổi, công việc cần rõ từng khâu.",
    description:
      "Ca kho vận có thể gồm nhiều nhiệm vụ khác nhau. Nêu rõ khu vực, thao tác dự kiến và yêu cầu trước khi Worker xác nhận.",
    icon: Truck,
    employerUseCases: [
      "Bổ sung người cho khâu xử lý đơn",
      "Hỗ trợ phân loại hoặc sắp xếp hàng",
      "Hỗ trợ nhập, xuất hoặc kiểm đếm theo hướng dẫn",
    ],
    typicalTasks: [
      "Phân loại hàng hóa",
      "Đóng gói hoặc gom đơn",
      "Hỗ trợ nhập, xuất và sắp xếp kho",
    ],
    workerExpectations: [
      "Đọc loại hàng và thao tác dự kiến trong ca",
      "Xác nhận vị trí làm việc, thời gian và điểm tập trung",
      "Kiểm tra yêu cầu về trang phục hoặc dụng cụ nếu được nêu",
    ],
    usefulShiftInformation: [
      "Khu vực kho và điểm tập trung",
      "Nhóm thao tác dự kiến và hướng dẫn tại chỗ",
      "Vật dụng hoặc trang phục cần có, nếu áp dụng",
    ],
    visualVariant: "operational-lanes",
  },
  {
    slug: "shop-livestream",
    shortLabel: "Hỗ trợ shop livestream",
    title: "Hỗ trợ shop livestream",
    heroProposition: "Chuẩn bị hàng và theo dõi đơn trong buổi livestream.",
    description: "Hỗ trợ shop trước, trong và sau buổi livestream, từ chuẩn bị sản phẩm đến phân loại và đóng gói đơn.",
    icon: Video,
    employerUseCases: [
      "Chuẩn bị sản phẩm mẫu và sắp xếp khu vực lên sóng",
      "Ghi nhận đơn hoặc đối chiếu mã sản phẩm theo hướng dẫn của shop",
      "Gom đơn và bàn giao hàng sau buổi livestream",
    ],
    typicalTasks: [
      "Chuẩn bị sản phẩm trước buổi live",
      "Ghi nhận và đối chiếu đơn",
      "Phân loại và đóng gói hàng",
    ],
    workerExpectations: [
      "Xác nhận giờ có mặt và thời lượng buổi live",
      "Hỏi ai phụ trách hướng dẫn, ghi nhận và bàn giao đơn",
      "Kiểm tra công cụ shop sẽ cung cấp trong ca",
    ],
    usefulShiftInformation: [
      "Địa điểm, giờ chuẩn bị và giờ dự kiến kết thúc",
      "Danh sách sản phẩm và quy trình đối chiếu đơn",
      "Người hướng dẫn và cách bàn giao hàng",
    ],
    visualVariant: "storefront",
  },
  {
    slug: "daily-helper",
    shortLabel: "Daily Helper",
    title: "Daily Helper",
    heroProposition: "Người hỗ trợ cho những việc thường ngày.",
    description: "Giao hàng, chuyển hàng, đi chợ hộ và phụ chuyển trọ theo thời gian và địa điểm đã thống nhất.",
    icon: HandHelping,
    employerUseCases: [
      "Nhờ nhận, giao hoặc chuyển hàng giữa các địa điểm",
      "Nhờ đi chợ theo danh sách và ngân sách đã thống nhất",
      "Tìm người phụ đóng thùng, bê đồ và sắp xếp khi chuyển trọ",
    ],
    typicalTasks: [
      "Giao hàng và chuyển hàng",
      "Đi chợ hộ",
      "Phụ chuyển trọ",
    ],
    workerExpectations: [
      "Kiểm tra địa chỉ nhận và bàn giao cùng giờ hẹn",
      "Xác nhận khối lượng đồ, cầu thang và phương tiện cần dùng",
      "Làm rõ ngân sách đi chợ và cách xử lý nếu hết món",
    ],
    usefulShiftInformation: [
      "Điểm nhận, điểm giao và người liên hệ",
      "Danh sách đồ, kích thước hoặc trọng lượng nếu cần di chuyển",
      "Ngân sách và hướng dẫn bàn giao",
    ],
    visualVariant: "guest-service",
  },
] satisfies readonly JobCategory[];

export const jobCategories = priorityJobCategories;

export function findJobCategory(slug: string | undefined) {
  return jobCategories.find((category) => category.slug === slug);
}
