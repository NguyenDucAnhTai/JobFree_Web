import { z } from "zod";

export const commandReasonSchema = z.string().trim().min(10, "Lý do cần ít nhất 10 ký tự.").max(1000, "Lý do tối đa 1.000 ký tự.");
