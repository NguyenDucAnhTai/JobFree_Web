import { NavLink, Outlet } from "react-router-dom";
import { LogOut } from "lucide-react";
import { isCurrentAuthorization, useAuthStore } from "../../stores";
import { filterInternalMenuItems, type InternalMenuItem } from "./internal-menu.model";

interface InternalLayoutProps {
  menuItems: InternalMenuItem[];
}

export default function InternalLayout({ menuItems }: InternalLayoutProps) {
  const logout = useAuthStore((state) => state.logout);
  const isLoggingOut = useAuthStore((state) => state.status === "logging-out");
  const user = useAuthStore((state) => state.user);
  const status = useAuthStore((state) => state.status);
  const visibleMenuItems = filterInternalMenuItems(menuItems, (capability) =>
    isCurrentAuthorization(status, user) && user.capabilities.includes(capability),
  );

  return (
    <div className="grid min-h-dvh bg-[#f6f7f9] text-[#172033] lg:grid-cols-[260px_1fr]">
      <aside className="border-r border-[#dfe3ea] bg-white px-5 py-6">
        <p className="text-body-sm font-black">JobFree</p>

        <nav className="mt-8 grid gap-2">
          {visibleMenuItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `rounded-xl px-4 py-3 text-body-xs font-bold transition-colors ${
                  isActive
                    ? "bg-[#172033] text-white"
                    : "text-[#526072] hover:bg-[#eef1f5]"
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <button
          type="button"
          onClick={() => void logout()}
          disabled={isLoggingOut}
          className="mt-8 inline-flex min-h-11 w-full items-center gap-2 rounded-xl border border-[#dfe3ea] px-4 py-3 text-left text-body-xs font-bold text-[#526072] transition-colors hover:bg-[#eef1f5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#172033] disabled:cursor-not-allowed disabled:opacity-60"
        >
          <LogOut aria-hidden="true" size={16} />
          {isLoggingOut ? "Đang đăng xuất…" : "Đăng xuất"}
        </button>
      </aside>

      <main className="min-w-0 px-6 py-6 lg:px-8">
        <Outlet />
      </main>
    </div>
  );
}
