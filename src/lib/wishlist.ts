import type { WishListItem, WishListPriority, WishListStatus } from "../types";

export function mapRowToWishListItem(row: {
  id: string;
  name: string;
  estimated_price: number | null;
  notes: string | null;
  priority: string;
  status: string;
  created_at: string;
  purchased_at: string | null;
}): WishListItem {
  return {
    id: String(row.id),
    name: row.name,
    estimatedPrice: row.estimated_price != null ? Number(row.estimated_price) : null,
    notes: row.notes,
    priority: row.priority as WishListPriority,
    status: row.status as WishListStatus,
    createdAt: row.created_at,
    purchasedAt: row.purchased_at,
  };
}
