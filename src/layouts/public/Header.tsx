import { useEffect, useRef, useState } from "react";
import { ChevronDown, Menu, X } from "lucide-react";
import { Link } from "react-router-dom";
import logo from "../../assets/logo_dark.svg";
import { priorityJobCategories } from "../../features/public/job-categories/jobCategories.data";
import { ROUTER_URL } from "../../routes/router.const";

const routes = ROUTER_URL.PUBLIC;
const groups = [
  {
    id: "solutions",
    label: "Dịch vụ",
    links: [
      { label: "Cần người hỗ trợ", to: routes.EMPLOYERS },
      ...priorityJobCategories.map(({ slug, title }) => ({
        label: title,
        to: `${routes.EXPLORE}/${slug}`,
      })),
    ],
  },
  {
    id: "resources",
    label: "Tài nguyên",
    links: [
      { label: "Cách hoạt động", to: routes.HOW_IT_WORKS },
      { label: "Bài viết & sự kiện", to: routes.BLOG },
      { label: "Câu hỏi thường gặp", to: routes.FAQ },
      { label: "Tải ứng dụng", to: routes.DOWNLOAD },
    ],
  },
  {
    id: "company",
    label: "Về chúng tôi",
    links: [
      { label: "Sứ mệnh JobFree", to: routes.ABOUT },
      { label: "Hợp tác", to: routes.PARTNERS },
      { label: "Liên hệ", to: routes.CONTACT },
    ],
  },
] as const;

type Group = (typeof groups)[number];
type GroupId = Group["id"];
const navItem = "flex min-h-11 items-center justify-between gap-2 rounded-lg px-3 py-2 text-sm font-medium text-ink hover:bg-surface-cream focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink";

export default function Header() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openGroup, setOpenGroup] = useState<GroupId | null>(null);
  const headerRef = useRef<HTMLElement>(null);
  const mobileButton = useRef<HTMLButtonElement>(null);

  function closeNavigation() {
    setMobileOpen(false);
    setOpenGroup(null);
  }

  useEffect(() => {
    if (!mobileOpen && !openGroup) return;

    function handleEscape(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      if (openGroup) {
        document.getElementById(`nav-trigger-${openGroup}`)?.focus();
        setOpenGroup(null);
      } else {
        mobileButton.current?.focus();
        setMobileOpen(false);
      }
    }

    function handleOutsideClick(event: PointerEvent) {
      if (!headerRef.current?.contains(event.target as Node)) closeNavigation();
    }

    document.addEventListener("keydown", handleEscape);
    document.addEventListener("pointerdown", handleOutsideClick);
    return () => {
      document.removeEventListener("keydown", handleEscape);
      document.removeEventListener("pointerdown", handleOutsideClick);
    };
  }, [mobileOpen, openGroup]);

  function renderGroup({ id, label, links }: Group) {
    const expanded = openGroup === id;

    return (
      <div key={id} className="lg:relative">
        <button
          id={`nav-trigger-${id}`}
          type="button"
          aria-expanded={expanded}
          aria-controls={`nav-panel-${id}`}
          className={`${navItem} w-full`}
          onClick={() => setOpenGroup(expanded ? null : id)}
        >
          {label}
          <ChevronDown size={16} className={expanded ? "rotate-180" : undefined} aria-hidden="true" />
        </button>
        <div
          id={`nav-panel-${id}`}
          hidden={!expanded}
          className="rounded-xl bg-surface-sand p-1.5 lg:absolute lg:top-full lg:left-0 lg:mt-2 lg:w-64 lg:border lg:border-ink/10 lg:bg-white lg:shadow-md"
        >
          {links.map((link) => (
            <Link key={link.to} to={link.to} onClick={closeNavigation} className={navItem}>
              {link.label}
            </Link>
          ))}
        </div>
      </div>
    );
  }

  return (
    <header ref={headerRef} className="fixed inset-x-0 top-0 z-50 border-b border-ink/10 bg-brand-yellow">
      <div className="mx-auto flex h-nav-h max-w-wide items-center justify-between gap-4 px-page-x">
        <Link to={routes.HOME} onClick={closeNavigation} aria-label="JobFree, trang chủ" className="shrink-0 rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink">
          <img src={logo} alt="" className="h-8 w-auto sm:h-9" />
        </Link>
        <button
          ref={mobileButton}
          type="button"
          aria-label={mobileOpen ? "Đóng menu" : "Mở menu"}
          aria-controls="public-navigation"
          aria-expanded={mobileOpen}
          onClick={() => {
            setOpenGroup(null);
            setMobileOpen(!mobileOpen);
          }}
          className="grid size-11 place-items-center rounded-lg border border-ink/25 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink lg:hidden"
        >
          {mobileOpen ? <X size={22} aria-hidden="true" /> : <Menu size={22} aria-hidden="true" />}
        </button>
        <nav
          id="public-navigation"
          aria-label="Điều hướng chính"
          className={`${mobileOpen ? "grid" : "hidden"} absolute inset-x-0 top-full max-h-[calc(100dvh-var(--spacing-nav-h))] gap-1 overflow-y-auto border-b border-ink/10 bg-white px-page-x py-4 lg:static lg:flex lg:max-h-none lg:items-center lg:gap-2 lg:overflow-visible lg:border-0 lg:bg-transparent lg:p-0`}
        >
          {renderGroup(groups[0])}
          <Link to={routes.WORKERS} onClick={closeNavigation} className={navItem}>Trở thành bạn đồng hành</Link>
          <Link to={routes.BUSINESS} onClick={closeNavigation} className={navItem}>Doanh nghiệp vừa &amp; nhỏ</Link>
          {renderGroup(groups[1])}
          {renderGroup(groups[2])}
          <Link
            to={routes.EXPLORE}
            onClick={closeNavigation}
            className={`${navItem} justify-start`}
          >
            Khám phá JobFree
          </Link>
        </nav>
      </div>
    </header>
  );
}
