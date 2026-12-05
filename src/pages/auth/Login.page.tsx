import { LockKeyhole, ShieldCheck } from "lucide-react";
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
    <main data-admin-console className="grid min-h-dvh bg-[var(--admin-background)] text-[var(--admin-foreground)] lg:grid-cols-[minmax(0,0.92fr)_minmax(32rem,1.08fr)]">
      <section className="relative flex min-h-64 flex-col justify-between overflow-hidden border-b-4 border-brand-yellow bg-[#18181b] px-6 py-7 text-white sm:px-10 sm:py-9 lg:min-h-dvh lg:border-b-0 lg:border-r-4 lg:px-14 lg:py-12 xl:px-20">
        <div className="relative z-10">
          <img src={logoDark} alt="JobFree" className="h-9 w-auto brightness-0 invert sm:h-10" />
          <div className="mt-10 inline-flex items-center gap-2 border-l-2 border-brand-yellow pl-3 text-xs font-bold tracking-[0.12em] text-white/75 sm:mt-16">
            CỔNG QUẢN TRỊ
          </div>
          <p className="mt-6 max-w-xl text-3xl font-semibold leading-tight tracking-tight sm:text-4xl xl:text-5xl">
            Vận hành JobFree<br className="hidden sm:block" /> trong một không gian.
          </p>
          <p className="mt-5 max-w-md text-sm leading-6 text-white/70 sm:text-base">
            Truy cập dành cho nhân sự được cấp quyền. Quyền sử dụng được xác minh theo phiên đăng nhập.
          </p>
        </div>

        <div className="relative z-10 mt-8 hidden items-start gap-3 border-t border-white/15 pt-5 text-sm leading-6 text-white/75 sm:flex lg:mt-12">
          <ShieldCheck aria-hidden="true" size={19} className="mt-0.5 shrink-0 text-brand-yellow" />
          <p>Không chia sẻ thông tin đăng nhập. Hãy đăng xuất sau khi hoàn tất công việc.</p>
        </div>
      </section>

      <section className="flex min-w-0 items-center justify-center px-5 py-8 sm:px-10 sm:py-12 lg:px-12 xl:px-20">
        <div className="w-full max-w-md rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface)] p-6 sm:p-9">
          <div className="mb-8">
            <p className="text-xs font-bold uppercase tracking-[0.12em] text-[var(--admin-muted)]">Không gian làm việc JobFree</p>
            <h1 className="mt-3 text-2xl font-bold tracking-tight sm:text-[28px]">Đăng nhập</h1>
            <p className="mt-2 text-sm leading-6 text-[var(--admin-muted)]">
              Sử dụng email công việc và mật khẩu đã đăng ký.
            </p>
          </div>

          {lastMessage && <p role="status" className="mb-5 rounded-md border border-[var(--admin-warning)] bg-[var(--admin-warning-background)] p-3 text-sm text-[var(--admin-warning)]">{lastMessage}</p>}

          <AdminLoginForm onSubmit={handleLogin} authenticationAvailable={authenticationAvailable} />

          <footer className="mt-7 flex items-center gap-2 border-t border-[var(--admin-border)] pt-5 text-xs leading-5 text-[var(--admin-muted)]">
            <LockKeyhole aria-hidden="true" size={14} className="shrink-0" />
            <span>Chỉ dành cho nhân sự JobFree được cấp quyền.</span>
          </footer>
        </div>
      </section>
    </main>
  );
}
