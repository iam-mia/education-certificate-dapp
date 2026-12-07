export function shortenAddress(address: string, chars = 4): string {
  if (!address || address.length < chars * 2 + 2) {
    return address;
  }
  return `${address.slice(0, chars + 2)}...${address.slice(-chars)}`;
}

export function formatIssueDate(unixTimestampSeconds: number): string {
  if (!unixTimestampSeconds) {
    return "N/A";
  }
  return new Date(unixTimestampSeconds * 1000).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

