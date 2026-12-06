/** Full rupee price in Indian grouping: 38000 → "₹ 38,000/-", 105000 → "₹ 1,05,000/-". */
export function formatRupees(rupees: number): string {
  return `₹ ${Math.round(rupees).toLocaleString("en-IN")}/-`;
}

/** UI bike prices are held in lakhs (filters use them); show them as full rupees. */
export function formatLakhs(lakhs: number): string {
  return formatRupees(lakhs * 100_000);
}
