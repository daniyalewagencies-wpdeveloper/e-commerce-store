import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(amount: number, currencySymbol: string = "Rs.", currencyCode: string = "PKR"): string {
  try {
    return new Intl.NumberFormat("en-PK", {
      style: "currency",
      currency: currencyCode,
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    })
      .format(amount)
      .replace("PKR", currencySymbol)
      .trim();
  } catch (e) {
    return `${currencySymbol}${amount.toFixed(2)}`;
  }
}

export function slugify(text: string): string {
  return text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/\s+/g, "-") // Replace spaces with -
    .replace(/[^\w\-]+/g, "") // Remove all non-word chars
    .replace(/\-\-+/g, "-") // Replace multiple - with single -
    .replace(/^-+/, "") // Trim - from start of text
    .replace(/-+$/, ""); // Trim - from end of text
}

export function formatDate(dateString: string): string {
  if (!dateString) return "";
  const date = new Date(dateString);
  return new Intl.DateTimeFormat("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  }).format(date);
}

export function getOrderStatusColor(status: string): string {
  switch (status.toLowerCase()) {
    case "pending":
      return "bg-yellow-50 text-yellow-700 border-yellow-200/50";
    case "processing":
      return "bg-blue-50 text-blue-700 border-blue-200/50";
    case "shipped":
      return "bg-indigo-50 text-indigo-700 border-indigo-200/50";
    case "delivered":
      return "bg-green-50 text-green-700 border-green-200/50";
    case "cancelled":
    case "failed":
      return "bg-red-50 text-red-700 border-red-200/50";
    default:
      return "bg-gray-50 text-gray-700 border-gray-200/50";
  }
}
