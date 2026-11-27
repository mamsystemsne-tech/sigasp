export function summarizeProductCategories(groups) {
  const counts = new Map();
  for (const group of groups) {
    const rawCount = group?._count?._all;
    if (!Number.isSafeInteger(rawCount) || rawCount <= 0) continue;
    const category = typeof group.category === "string" ? group.category.trim() : "";
    const label = category || "Sans catégorie";
    counts.set(label, (counts.get(label) ?? 0) + rawCount);
  }

  const categories = [...counts.entries()]
    .map(([category, count]) => ({ category, count }))
    .sort((left, right) => left.category.localeCompare(right.category, "fr"));
  return { categories, total: categories.reduce((sum, item) => sum + item.count, 0) };
}
