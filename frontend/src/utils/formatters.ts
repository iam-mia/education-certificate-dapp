import type { Language } from "../i18n/translations";

export function shortenAddress(address: string, chars = 4): string {
  if (!address || address.length < chars * 2 + 2) {
    return address;
  }
  return `${address.slice(0, chars + 2)}...${address.slice(-chars)}`;
}

export function formatIssueDate(
  unixTimestampSeconds: number,
  lang: Language = "en"
): string {
  if (!unixTimestampSeconds) {
    return "N/A";
  }
  const locale = lang === "vi" ? "vi-VN" : "en-US";
  return new Date(unixTimestampSeconds * 1000).toLocaleDateString(locale, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function formatDateTime(
  unixTimestampSeconds?: number,
  lang: Language = "en"
): string {
  if (!unixTimestampSeconds) {
    return "N/A";
  }
  const date = new Date(unixTimestampSeconds * 1000);
  if (Number.isNaN(date.getTime())) {
    return formatIssueDate(unixTimestampSeconds, lang);
  }
  const locale = lang === "vi" ? "vi-VN" : "en-US";
  return date.toLocaleString(locale, {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}
