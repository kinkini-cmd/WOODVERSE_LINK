// Demo records use dates relative to today so sample screens never look stale.
export function sampleDate(offsetDays = 0, { time, year = false } = {}) {
  const date = new Date();
  date.setDate(date.getDate() + offsetDays);
  const day = date.toLocaleDateString("en-US", { month: "short", day: "2-digit", ...(year ? { year: "numeric" } : {}) });
  return time ? `${day}, ${time}` : day;
}
