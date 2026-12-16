export const PORTAL_MEDIA = {
  heroGrill: "/images/portal/hero-grill.jpg",
  diningOverhead: "/images/portal/dining-overhead.jpg",
  branches: ["/images/portal/branch-1.jpg", "/images/portal/branch-2.jpg"],
  dishes: [
    "/images/portal/dish-1.jpg",
    "/images/portal/dish-2.jpg",
    "/images/portal/dish-3.jpg",
    "/images/portal/dish-4.jpg",
  ],
} as const;

export function getBranchCoverImage(index: number): string {
  return PORTAL_MEDIA.branches[index % PORTAL_MEDIA.branches.length];
}

export function getDishFallbackImage(
  categoryIndex: number,
  itemIndex: number,
): string {
  const combined = categoryIndex + itemIndex;

  return PORTAL_MEDIA.dishes[combined % PORTAL_MEDIA.dishes.length];
}
