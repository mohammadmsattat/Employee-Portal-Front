export const amountText = (value: number, currency?: string) =>
  `${Number(value || 0).toLocaleString("en-US", { maximumFractionDigits: 2 })}${currency ? ` ${currency}` : ""}`;
