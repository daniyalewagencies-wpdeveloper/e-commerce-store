"use client";

import React, { useState, useEffect } from "react";
import { Plus, Edit, Trash2, ListOrdered, ArrowDown, ArrowUp, Upload, Image as ImageIcon, X } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { Category, Product } from "@/types";
import { slugify } from "@/lib/utils";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Modal from "@/components/ui/Modal";
import Skeleton from "@/components/ui/Skeleton";
import useToast from "@/components/ui/Toast";

export default function AdminCategoriesPage() {
  const toast = useToast();
  
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Category Modal Form state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [bannerFile, setBannerFile] = useState<File | null>(null);
  const [bannerPreview, setBannerPreview] = useState("");
  const [isBannerDragging, setIsBannerDragging] = useState(false);
  const [sortOrder, setSortOrder] = useState("0");
  const [productSortMode, setProductSortMode] = useState<"newest" | "manual" | "best_selling">("newest");
  const [orderingCategory, setOrderingCategory] = useState<Category | null>(null);
  const [collectionProducts, setCollectionProducts] = useState<Product[]>([]);
  const [productCounts, setProductCounts] = useState<Record<string, number>>({});
  const [savingProductOrder, setSavingProductOrder] = useState(false);
  const [collectionSortingEnabled, setCollectionSortingEnabled] = useState(false);

  const loadCategories = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from("categories")
        .select("*, product_categories(count)")
        .order("sort_order", { ascending: true });
      if (error) throw error;
      if (data) {
        setCategories(data as Category[]);
        setCollectionSortingEnabled(Object.prototype.hasOwnProperty.call(data[0] || {}, "product_sort_mode"));
        setProductCounts(Object.fromEntries(data.map((category: any) => [
          category.id,
          category.product_categories?.[0]?.count || 0,
        ])));
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCategories();
  }, []);

  const openAddModal = () => {
    setEditingCategory(null);
    setName("");
    setDescription("");
    setImageUrl("");
    setBannerFile(null);
    setBannerPreview("");
    setSortOrder("0");
    setProductSortMode("newest");
    setIsModalOpen(true);
  };

  const openEditModal = (c: Category) => {
    setEditingCategory(c);
    setName(c.name);
    setDescription(c.description || "");
    setImageUrl(c.image_url || "");
    setBannerFile(null);
    setBannerPreview(c.image_url || "");
    setSortOrder(c.sort_order.toString());
    setProductSortMode(c.product_sort_mode || "newest");
    setCollectionProducts([]);
    setIsModalOpen(true);
    void loadCategoryProducts(c);
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name) {
      toast.error("Category name is required");
      return;
    }

    const payload: Record<string, string | number | null> = {
      name,
      slug: slugify(name),
      description,
      image_url: imageUrl || null,
      sort_order: parseInt(sortOrder) || 0,
    };
    if (collectionSortingEnabled) payload.product_sort_mode = productSortMode;

    try {
      let categoryId = editingCategory?.id;
      if (editingCategory) {
        const { error } = await supabase
          .from("categories")
          .update(payload)
          .eq("id", editingCategory.id);
        if (error) throw error;
        toast.success("Category updated.");
      } else {
        const { data, error } = await supabase.from("categories").insert(payload).select("id").single();
        if (error) throw error;
        categoryId = data.id;
        toast.success("Category created successfully!");
      }
      if (bannerFile && categoryId) {
        const bannerUrl = await uploadCategoryBanner(categoryId, bannerFile);
        const { error } = await supabase.from("categories").update({ image_url: bannerUrl }).eq("id", categoryId);
        if (error) throw error;
        setImageUrl(bannerUrl);
      }
      setIsModalOpen(false);
      loadCategories();
    } catch (err: any) {
      toast.error(err.message || "Failed to save category");
    }
  };

  const setBanner = (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Please select an image file for the collection banner");
      return;
    }
    if (bannerPreview.startsWith("blob:")) URL.revokeObjectURL(bannerPreview);
    setBannerFile(file);
    setBannerPreview(URL.createObjectURL(file));
  };

  const uploadCategoryBanner = async (categoryId: string, file: File) => {
    const extension = file.name.split(".").pop()?.toLowerCase() || "jpg";
    const path = `categories/${categoryId}/${crypto.randomUUID()}.${extension}`;

    const { error } = await supabase.storage
      .from("product-images")
      .upload(path, file, { contentType: file.type, upsert: false });

    if (error) {
      console.warn("Banner upload storage error:", error.message);
      if (file.size > 3 * 1024 * 1024) {
        throw new Error("This image is over 3 MB and Storage upload is unavailable. Add the Storage policy migration, then try again.");
      }
      return await fileToDataUrl(file);
    }

    const { data } = supabase.storage.from("product-images").getPublicUrl(path);
    return data.publicUrl;
  };

  const fileToDataUrl = (file: File) =>
    new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === "string") {
          resolve(reader.result);
        } else {
          reject(new Error("Unable to read image file"));
        }
      };
      reader.onerror = () => reject(new Error("Unable to read image file"));
      reader.readAsDataURL(file);
    });

  const loadCategoryProducts = async (category: Category, sortMode = category.product_sort_mode || "newest") => {
    try {
      const productFields = collectionSortingEnabled
        ? "*, images:product_images(*), product_categories!inner(category_id, sort_order)"
        : "*, images:product_images(*), product_categories!inner(category_id)";
      const { data, error } = await supabase
        .from("products")
        .select(productFields)
        .eq("product_categories.category_id", category.id);
      if (error) throw error;
      const products = (data || []) as Product[];
      products.sort((first, second) => {
        if (sortMode === "manual" && collectionSortingEnabled) {
          const firstOrder = first.product_categories?.[0]?.sort_order || 0;
          const secondOrder = second.product_categories?.[0]?.sort_order || 0;
          return firstOrder - secondOrder;
        }
        if (sortMode === "best_selling") return ((second as Product & { sales_count?: number }).sales_count || 0) - ((first as Product & { sales_count?: number }).sales_count || 0);
        return new Date(second.created_at).getTime() - new Date(first.created_at).getTime();
      });
      setCollectionProducts(products);
    } catch (err: any) {
      toast.error(err.message || "Unable to load collection products");
    }
  };

  const openManualOrder = async (category: Category) => {
    await loadCategoryProducts(category);
    setOrderingCategory(category);
  };

  const moveCollectionProduct = async (index: number, direction: -1 | 1) => {
    if (!editingCategory || productSortMode !== "manual" || !collectionSortingEnabled) return;
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= collectionProducts.length) return;

    const reordered = [...collectionProducts];
    [reordered[index], reordered[targetIndex]] = [reordered[targetIndex], reordered[index]];
    setCollectionProducts(reordered);
    try {
      setSavingProductOrder(true);
      const results = await Promise.all(reordered.map((product, sort_order) => supabase
        .from("product_categories")
        .update({ sort_order })
        .eq("product_id", product.id)
        .eq("category_id", editingCategory.id)));
      const failed = results.find((result) => result.error);
      if (failed?.error) throw failed.error;
      toast.success("Manual product order saved");
    } catch (err: any) {
      toast.error(err.message || "Unable to save manual product order");
      void loadCategoryProducts(editingCategory, "manual");
    } finally {
      setSavingProductOrder(false);
    }
  };

  const handleDeleteCategory = async (id: string) => {
    if (!confirm("Delete this category? Products linked to it will become uncategorized. This cannot be undone.")) return;
    try {
      const { error } = await supabase.from("categories").delete().eq("id", id);
      if (error) throw error;
      toast.success("Category deleted.");
      loadCategories();
    } catch (err: any) {
      toast.error(err.message || "Failed to delete");
    }
  };

  return (
    <div className="space-y-6 font-sans">
      <div className="flex justify-between items-center border-b border-black/5 pb-4">
        <div>
          <h1 className="text-2xl font-serif font-bold text-[#1A1A1A]">Categories Management</h1>
          <p className="text-xs text-[#6B6B6B]">Add or edit product collections.</p>
        </div>
        <Button variant="primary" onClick={openAddModal} className="flex items-center gap-1 text-xs">
          <Plus className="w-4 h-4" /> Add Category
        </Button>
      </div>

      {loading ? (
        <div className="space-y-4">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
        </div>
      ) : categories.length === 0 ? (
        <div className="text-center py-20 bg-white border border-black/5">
          <p className="text-xs text-[#6B6B6B]">No category definitions found.</p>
        </div>
      ) : (
        <div className="bg-white border border-black/5 shadow-sm overflow-hidden">
          <table className="w-full text-left border-collapse text-xs text-[#1A1A1A]">
            <thead>
              <tr className="border-b border-black/5 text-[#6B6B6B] uppercase text-[10px] font-bold tracking-wider py-3 px-6 bg-[#F8F9FA]">
                <th className="py-3 px-6">Image</th>
                <th>Category Name</th>
                <th>Slug Slug</th>
                <th>Sort Order</th>
                <th>Products</th>
                <th className="text-right pr-6">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/5">
              {categories.map((c) => (
                <tr key={c.id} className="hover:bg-[#F8F9FA]/50 transition-colors">
                  <td className="py-3 px-6">
                    <div className="w-8 h-8 bg-[#F5F5F0] overflow-hidden">
                      {c.image_url ? (
                        <img src={c.image_url} alt={c.name} className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-[8px] text-[#6B6B6B] uppercase">Cat</div>
                      )}
                    </div>
                  </td>
                  <td className="font-semibold">{c.name}</td>
                  <td className="font-mono text-[11px]">{c.slug}</td>
                  <td>{c.sort_order}</td>
                  <td>
                    <button onClick={() => openManualOrder(c)} className="font-semibold text-accent hover:underline" title="View products in this category">
                      {productCounts[c.id] || 0} {(productCounts[c.id] || 0) === 1 ? "product" : "products"}
                    </button>
                  </td>
                  <td className="text-right pr-6 space-x-2">
                    <button onClick={() => openManualOrder(c)} className="p-1 hover:text-accent transition-colors" title="View products in this category">
                      <ListOrdered className="w-4 h-4 inline" />
                    </button>
                    <button onClick={() => openEditModal(c)} className="p-1 hover:text-accent transition-colors" title="Edit">
                      <Edit className="w-4 h-4 inline" />
                    </button>
                    <button onClick={() => handleDeleteCategory(c.id)} className="p-1 hover:text-red-600 transition-colors" title="Delete">
                      <Trash2 className="w-4 h-4 inline" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Save Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingCategory ? "Edit Category Details" : "Add New Collection Category"}
        className={editingCategory ? "max-w-5xl" : undefined}
      >
        <form onSubmit={handleSaveCategory} className="space-y-4">
          <Input label="CATEGORY NAME *" required value={name} onChange={(e) => setName(e.target.value)} />
          <div>
            <label className="mb-2 block text-[10px] font-bold uppercase tracking-widest text-[#6B6B6B]">Collection banner</label>
            <div
              onDragOver={(event) => { event.preventDefault(); setIsBannerDragging(true); }}
              onDragLeave={() => setIsBannerDragging(false)}
              onDrop={(event) => { event.preventDefault(); setIsBannerDragging(false); setBanner(event.dataTransfer.files[0]); }}
              className={`relative overflow-hidden border border-dashed p-4 transition-colors ${isBannerDragging ? "border-accent bg-accent/5" : "border-[#CFCFC8] bg-[#FAFAF8]"}`}
            >
              {bannerPreview ? (
                <div className="relative aspect-[3/1] overflow-hidden bg-[#F5F5F0]">
                  <img src={bannerPreview} alt="Collection banner preview" className="h-full w-full object-cover" />
                  <button type="button" onClick={() => { if (bannerPreview.startsWith("blob:")) URL.revokeObjectURL(bannerPreview); setBannerFile(null); setBannerPreview(""); setImageUrl(""); }} className="absolute right-2 top-2 bg-white p-1.5 text-[#1A1A1A] shadow-sm" aria-label="Remove collection banner"><X className="h-4 w-4" /></button>
                </div>
              ) : (
                <label className="flex min-h-28 cursor-pointer flex-col items-center justify-center gap-2 text-xs text-[#6B6B6B]">
                  <Upload className="h-5 w-5" />
                  <span>Drag & drop a collection banner here, or click to upload</span>
                  <span className="text-[10px]">Recommended wide image: 1600 × 500 px</span>
                  <input type="file" accept="image/*" className="sr-only" onChange={(event) => setBanner(event.target.files?.[0])} />
                </label>
              )}
            </div>
            <div className="mt-3 flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest text-[#6B6B6B]"><ImageIcon className="h-3 w-3" /> Or use image URL</div>
            <Input label="BANNER IMAGE URL" value={imageUrl} onChange={(e) => { setImageUrl(e.target.value); if (!bannerFile) setBannerPreview(e.target.value); }} className="mt-2" />
          </div>
          <Input label="SORT SEQUENCE ORDER (NUMERIC)" type="number" value={sortOrder} onChange={(e) => setSortOrder(e.target.value)} />
          <div>
            <label className="block text-[10px] uppercase font-bold tracking-widest text-[#6B6B6B] mb-2">Category Description</label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full p-3 text-xs border border-[#E5E5E0] bg-white rounded-none resize-none focus:outline-none focus:border-accent"
              placeholder="Short description of the collection style."
            />
          </div>

          {editingCategory && (
            <section className="border-t border-black/5 pt-5">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-widest text-[#1A1A1A]">Products in this category</h4>
                  <p className="mt-1 text-[11px] text-[#6B6B6B]">These products are currently tagged in {editingCategory.name}.</p>
                </div>
                <span className="bg-[#F5F5F0] px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-[#1A1A1A]">
                  {collectionProducts.length} {collectionProducts.length === 1 ? "Product" : "Products"}
                </span>
              </div>
              <div className="mb-4 flex flex-col gap-2 border border-black/5 bg-[#FAFAFA] p-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <label htmlFor="product-sort-mode" className="block text-[10px] font-bold uppercase tracking-widest text-[#1A1A1A]">Product display order</label>
                  <p className="mt-1 text-[10px] text-[#6B6B6B]">Choose how this category appears on the storefront.</p>
                </div>
                <select
                  id="product-sort-mode"
                  value={productSortMode}
                  disabled={!collectionSortingEnabled}
                  onChange={(event) => {
                    const nextMode = event.target.value as typeof productSortMode;
                    setProductSortMode(nextMode);
                    void loadCategoryProducts(editingCategory, nextMode);
                  }}
                  className="h-9 border border-[#D8D8D0] bg-white px-3 text-xs font-semibold text-[#1A1A1A] focus:outline-none focus:border-accent disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <option value="newest">Newest products first</option>
                  <option value="best_selling">Best selling products first</option>
                  <option value="manual">Manual order</option>
                </select>
              </div>
              {!collectionSortingEnabled ? (
                <p className="mb-3 text-[10px] font-medium text-amber-700">Apply the collection sorting database migration to enable these options.</p>
              ) : productSortMode === "manual" && (
                <p className="mb-3 text-[10px] font-medium text-[#6B6B6B]">Use the arrows on each product to set its exact position. Changes save immediately.</p>
              )}
              {collectionProducts.length === 0 ? (
                <p className="border border-dashed border-black/10 py-8 text-center text-xs text-[#6B6B6B]">No products are tagged in this category yet.</p>
              ) : (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                  {collectionProducts.map((product, index) => (
                    <article key={product.id} className="overflow-hidden border border-black/10 bg-white">
                      <div className="relative aspect-square bg-[#F5F5F0]">
                        {product.images?.[0]?.image_url ? (
                          <img src={product.images[0].image_url} alt={product.images[0].alt_text || product.title} className="h-full w-full object-cover" />
                        ) : (
                          <div className="flex h-full items-center justify-center text-[9px] font-bold uppercase tracking-widest text-[#999]">No image</div>
                        )}
                        {productSortMode === "manual" && collectionSortingEnabled && (
                          <div className="absolute left-2 top-2 flex gap-1">
                            <button type="button" aria-label={`Move ${product.title} up`} disabled={savingProductOrder || index === 0} onClick={() => moveCollectionProduct(index, -1)} className="bg-white p-1 text-[#1A1A1A] shadow-sm disabled:cursor-not-allowed disabled:opacity-40"><ArrowUp className="h-3.5 w-3.5" /></button>
                            <button type="button" aria-label={`Move ${product.title} down`} disabled={savingProductOrder || index === collectionProducts.length - 1} onClick={() => moveCollectionProduct(index, 1)} className="bg-white p-1 text-[#1A1A1A] shadow-sm disabled:cursor-not-allowed disabled:opacity-40"><ArrowDown className="h-3.5 w-3.5" /></button>
                          </div>
                        )}
                        <span className={`absolute right-2 top-2 px-1.5 py-1 text-[8px] font-bold uppercase tracking-wider ${product.status === "active" ? "bg-green-100 text-green-700" : "bg-[#F5F5F0] text-[#6B6B6B]"}`}>{product.status}</span>
                      </div>
                      <div className="p-2.5">
                        <h5 className="min-h-8 text-[11px] font-semibold leading-4 text-[#1A1A1A]">{product.title}</h5>
                        <p className="mt-1 text-[9px] text-[#6B6B6B]">SKU: {product.sku}</p>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>
          )}

          <div className="flex gap-2 justify-end pt-4 border-t border-black/5">
            <Button variant="outline" size="sm" type="button" onClick={() => setIsModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" type="submit">
              Save Category
            </Button>
          </div>
        </form>
      </Modal>

      <Modal isOpen={!!orderingCategory} onClose={() => setOrderingCategory(null)} title={`${orderingCategory?.name || "Category"} Products`} className="max-w-5xl">
        <div className="mb-5 flex items-center justify-between border-b border-black/5 pb-4">
          <p className="text-xs text-[#6B6B6B]">Products tagged in this collection.</p>
          <span className="bg-[#F5F5F0] px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-[#1A1A1A]">
            {collectionProducts.length} {collectionProducts.length === 1 ? "Product" : "Products"}
          </span>
        </div>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {collectionProducts.length === 0 ? <p className="col-span-full py-10 text-center text-xs text-[#6B6B6B]">No products are tagged in this collection yet.</p> : collectionProducts.map((product) => (
            <article key={product.id} className="overflow-hidden border border-black/10 bg-white shadow-sm">
              <div className="relative aspect-square bg-[#F5F5F0]">
                {product.images?.[0]?.image_url ? (
                  <img src={product.images[0].image_url} alt={product.images[0].alt_text || product.title} className="h-full w-full object-cover" />
                ) : (
                  <div className="flex h-full items-center justify-center text-[10px] font-bold uppercase tracking-widest text-[#999]">No image</div>
                )}
                <span className={`absolute right-2 top-2 px-2 py-1 text-[9px] font-bold uppercase tracking-wider ${product.status === "active" ? "bg-green-100 text-green-700" : "bg-[#F5F5F0] text-[#6B6B6B]"}`}>
                  {product.status}
                </span>
              </div>
              <div className="p-3">
                <h4 className="min-h-8 text-xs font-semibold leading-4 text-[#1A1A1A]">{product.title}</h4>
                <p className="mt-2 text-[10px] text-[#6B6B6B]">SKU: {product.sku}</p>
              </div>
            </article>
          ))}
        </div>
      </Modal>
    </div>
  );
}
