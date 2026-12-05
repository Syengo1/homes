// src/lib/format.ts
export function formatListingPrice(input: {
  price: number | null;
  currency: string;
  priceOnRequest: boolean;
}): string {
  if (input.priceOnRequest || input.price === null) {
    return "Price Upon Request";
  }

  try {
    return new Intl.NumberFormat("en-KE", {
      style: "currency",
      currency: input.currency || "KES",
      maximumFractionDigits: 0,
    }).format(input.price);
  } catch {
    return `${input.currency} ${input.price.toLocaleString()}`;
  }
}

export function formatSpecKey(rawKey: string): string {
  return rawKey
    .replace(/[_-]+/g, " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());
}