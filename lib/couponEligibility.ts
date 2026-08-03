import { SupabaseClient } from "@supabase/supabase-js";
import { CartItem, Coupon } from "@/types";

/**
 * Checks every supported product-to-collection relationship. Older products
 * use `products.category_id`; newer products may use `product_categories`.
 * A coupon scoped to either relationship must be accepted consistently.
 */
export async function couponAppliesToCart(
  client: SupabaseClient,
  coupon: Pick<Coupon, "applicable_products" | "applicable_categories">,
  items: CartItem[],
) {
  const selectedProducts = coupon.applicable_products || [];
  const selectedCategories = coupon.applicable_categories || [];

  if (!selectedProducts.length && !selectedCategories.length) return true;
  if (items.some((item) => selectedProducts.includes(item.productId))) return true;
  if (!selectedCategories.length) return false;

  const productIds = [...new Set(items.map((item) => item.productId))];
  const [assignmentResult, primaryCategoryResult] = await Promise.all([
    client
      .from("product_categories")
      .select("product_id")
      .in("product_id", productIds)
      .in("category_id", selectedCategories),
    client
      .from("products")
      .select("id")
      .in("id", productIds)
      .in("category_id", selectedCategories),
  ]);

  return Boolean(assignmentResult.data?.length || primaryCategoryResult.data?.length);
}
