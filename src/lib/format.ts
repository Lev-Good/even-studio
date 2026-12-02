export function formatPrice(value: number) {
  return `₪${value.toLocaleString("he-IL")}`;
}

export function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("he-IL", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}
