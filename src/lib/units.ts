/** "boxes" → "box", "pieces" → "piece", "kg" → "kg". Good enough for unit labels. */
export function singular(unit: string): string {
  const u = unit.trim();
  if (/(xes|ches|shes|sses|zes)$/i.test(u)) return u.slice(0, -2);
  if (/[^aeiou]ies$/i.test(u)) return `${u.slice(0, -3)}y`;
  if (/s$/i.test(u) && !/ss$/i.test(u) && u.length > 2) return u.slice(0, -1);
  return u;
}
