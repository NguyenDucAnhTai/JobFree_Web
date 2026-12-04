import { useRef, useState } from "react";
import type { FormEvent } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Eye, EyeOff, LoaderCircle } from "lucide-react";
import { useForm } from "react-hook-form";
import { AdminFormField } from "../../../components/admin/AdminFormField";
import { Button } from "../../../components/ui/button";
import { Input } from "../../../components/ui/input";
import { getAdminLoginFailureMessage } from "../admin-login-failure";
import {
  adminLoginSchema,
  type AdminLoginInput,
  type AdminLoginValues,
} from "../schemas/admin-login.schema";

export interface AdminLoginFormProps {
  onSubmit?: (values: AdminLoginValues) => Promise<void>;
  authenticationAvailable?: boolean;
}

export function AdminLoginForm({ onSubmit, authenticationAvailable = false }: AdminLoginFormProps) {
  const [showPassword, setShowPassword] = useState(false);
  const submitting = useRef(false);
  const {
    register,
    handleSubmit,
    clearErrors,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<AdminLoginInput, unknown, AdminLoginValues>({
    resolver: zodResolver(adminLoginSchema),
    mode: "onBlur",
    reValidateMode: "onChange",
    defaultValues: { email: "", password: "" },
  });

  const onValidSubmit = async (values: AdminLoginValues) => {
    if (!onSubmit || !authenticationAvailable) {
      setError("root.server", {
        type: "unavailable",
        message: "Hệ thống xác thực chưa được kết nối. Thông tin đăng nhập chưa được gửi đi.",
      });
      return;
    }

    try {
      await onSubmit(values);
    } catch (error) {
      setError("root.server", { type: "server", message: getAdminLoginFailureMessage(error) });
    }
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    if (submitting.current) {
      event.preventDefault();
      return;
    }
    submitting.current = true;
    clearErrors("root");
    try {
      await handleSubmit(onValidSubmit)(event);
    } finally {
      submitting.current = false;
    }
  };

  return (
    <form className="space-y-5" onSubmit={submit} noValidate aria-busy={isSubmitting}>
      {!authenticationAvailable && (
        <div className="rounded-md border border-[var(--admin-warning)] bg-[var(--admin-warning-background)] p-3 text-sm text-[var(--admin-warning)]" role="status">
          Hệ thống xác thực chưa được cấu hình hợp lệ. Biểu mẫu không gửi thông tin đăng nhập.
        </div>
      )}

      <AdminFormField
        label="Email công việc"
        required
        error={errors.email?.message}
        renderControl={({ id, ...fieldProps }) => (
          <Input
            {...register("email")}
            {...fieldProps}
            id={id}
            type="email"
            inputMode="email"
            autoComplete="username"
            autoCapitalize="none"
            placeholder="ten@congty.vn"
            className="h-11"
          />
        )}
      />

      <AdminFormField
        label="Mật khẩu"
        required
        error={errors.password?.message}
        renderControl={({ id, ...fieldProps }) => (
          <span className="relative block">
            <Input
              {...register("password")}
              {...fieldProps}
              id={id}
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              placeholder="Nhập mật khẩu"
              className="h-11 pr-12"
            />
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="absolute right-1 top-1/2 h-11 min-h-11 w-11 -translate-y-1/2"
              aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
              aria-pressed={showPassword}
              onClick={() => setShowPassword((visible) => !visible)}
            >
              {showPassword ? <EyeOff aria-hidden="true" size={18} /> : <Eye aria-hidden="true" size={18} />}
            </Button>
          </span>
        )}
      />

      {errors.root?.server?.message && (
        <p role="alert" className="rounded-md border border-[var(--admin-danger-foreground)]/25 bg-[var(--admin-danger)] p-3 text-sm text-[var(--admin-danger-foreground)]">
          {errors.root.server.message}
        </p>
      )}

      <Button type="submit" variant="primary" className="h-11 w-full" disabled={isSubmitting || !authenticationAvailable} aria-busy={isSubmitting}>
        {isSubmitting && <LoaderCircle aria-hidden="true" size={17} className="motion-safe:animate-spin" />}
        {isSubmitting ? "Đang xử lý…" : "Đăng nhập"}
      </Button>
    </form>
  );
}
