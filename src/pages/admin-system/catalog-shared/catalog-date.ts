export function catalogBusinessDateTime(value: string) {
  const instant = Date.parse(`${value}:00+07:00`);
  const [datePart, timePart] = value.split("T");
  const [year, month, day] = (datePart ?? "").split("-").map(Number);
  const [hour, minute] = (timePart ?? "").split(":").map(Number);
  const local = new Date(instant + 7 * 60 * 60 * 1000);
  if (!Number.isFinite(instant) || local.getUTCFullYear() !== year || local.getUTCMonth() + 1 !== month || local.getUTCDate() !== day || local.getUTCHours() !== hour || local.getUTCMinutes() !== minute) throw new RangeError("Thời điểm hiệu lực không hợp lệ.");
  return new Date(instant).toISOString();
}

export function catalogBusinessDateLabel(value: string) {
  return new Date(value).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" });
}
