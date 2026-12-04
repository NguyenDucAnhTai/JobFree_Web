import { z } from "zod";

export const adminLoginSchema = z.object({
  email: z.string()
    .trim()
    .min(1, "Vui lòng nhập email.")
    .pipe(z.email("Vui lòng nhập email hợp lệ.")),
  password: z.string().min(1, "Vui lòng nhập mật khẩu."),
});

export type AdminLoginInput = z.input<typeof adminLoginSchema>;
export type AdminLoginValues = z.output<typeof adminLoginSchema>;
