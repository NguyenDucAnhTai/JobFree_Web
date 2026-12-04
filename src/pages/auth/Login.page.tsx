import { LockKeyhole } from "lucide-react";
import logoDark from "../../assets/logo_dark.svg";
import "../../components/admin/admin-theme.css";
import { isAdminAuthConfigured } from "../../features/auth/admin-auth.config";
import { AdminLoginForm } from "../../features/auth/components/AdminLoginForm";
import { useAuthStore } from "../../stores";

export default function LoginPage() {
  const login = useAuthStore((state) => state.login);
  const lastMessage = useAuthStore((state) => state.lastMessage);
  const authenticationAvailable = isAdminAuthConfigured();

  const handleLogin = async (values: { email: string; password: string }) => {
    await login(values);
  };

  return (
    <main data-admin-console className="grid min-h-dvh bg-[var(--admin-background)] text-[var(--admin-foreground)] lg:grid-cols-[minmax(0,1.05fr)_minmax(28rem,0.95fr)]">
      <section className="relative isolate flex min-h-64 flex-col justify-between overflow-hidden bg-brand-yellow px-6 py-7 text-ink sm:px-10 sm:py-9 lg:min-h-dvh lg:px-14 lg:py-12">
        <div className="relative z-10">
          <img src={logoDark} alt="JobFree" className="h-9 w-auto sm:h-10" />
          <p className="mt-12 text-xs font-extrabold uppercase tracking-[0.22em] sm:mt-16">Admin workspace</p>
          <p className="mt-4 max-w-xl text-4xl font-black leading-[1.04] tracking-[-0.045em] sm:text-5xl xl:text-6xl">
            Không gian<br className="hidden sm:block" /> quản trị nội bộ.
          </p>
          <p className="mt-5 max-w-md text-sm font-medium leading-6 text-ink-soft sm:text-base">
            Đăng nhập dành cho nhân sự JobFree được cấp quyền truy cập.
          </p>
        </div>

        <div className="relative z-10 mt-8 flex items-start gap-3 border-t border-ink/20 pt-4 text-sm font-semibold sm:mt-12">
          <LockKeyhole aria-hidden="true" size={18} className="mt-0.5 shrink-0" />
          <p>Chỉ tiếp tục khi bạn được cấp quyền sử dụng khu vực nội bộ.</p>
        </div>

        <div aria-hidden="true" className="pointer-events-none absolute -bottom-32 -right-24 -z-0 size-80 rounded-full border-[1.5rem] border-ink/10 sm:size-[26rem] sm:border-[2rem]" />
        <div aria-hidden="true" className="pointer-events-none absolute bottom-20 right-12 -z-0 hidden h-28 w-28 rotate-12 border-2 border-ink/20 lg:block" />
        <span className="relative z-10 mt-7 text-xs font-semibold text-ink-soft">JobFree · Internal access</span>
      </section>

      <section className="flex min-w-0 items-center justify-center px-5 py-10 sm:px-10 lg:px-12">
        <div className="w-full max-w-md">
          <div className="mb-8">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[var(--admin-muted)]">Chào mừng trở lại</p>
            <h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">Đăng nhập</h1>
            <p className="mt-3 text-sm leading-6 text-[var(--admin-muted)]">
              Sử dụng email công việc và mật khẩu của bạn.
            </p>
          </div>

          {lastMessage && <p role="status" className="mb-5 rounded-md border border-[var(--admin-warning)] bg-[var(--admin-warning-background)] p-3 text-sm text-[var(--admin-warning)]">{lastMessage}</p>}

          <AdminLoginForm onSubmit={handleLogin} authenticationAvailable={authenticationAvailable} />

          <footer className="mt-8 flex items-center justify-between gap-4 border-t border-[var(--admin-border)] pt-5 text-xs text-[var(--admin-muted)]">
            <span>JobFree · Khu vực nội bộ</span>
            <span>Chỉ dành cho nhân sự</span>
          </footer>
        </div>
      </section>
    </main>
  );
}
