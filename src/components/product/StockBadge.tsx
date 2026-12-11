import * as React from "react";
import { Badge } from "@/components/ui/badge";

interface StockBadgeProps {
  stock: number | null;
  lowStockThreshold?: number;
  isDraft?: boolean;
}

export function StockBadge({
  stock,
  lowStockThreshold = 5,
  isDraft = true,
}: StockBadgeProps) {
  if (isDraft) {
    return <Badge variant="placeholder">Draft</Badge>;
  }

  if (stock === null) {
    return <Badge variant="placeholder">Check availability</Badge>;
  }

  if (stock <= 0) {
    return <Badge variant="outOfStock">Out of stock</Badge>;
  }

  if (stock <= lowStockThreshold) {
    return <Badge variant="lowStock">Only {stock} left</Badge>;
  }

  return <Badge variant="forest">In stock</Badge>;
}
