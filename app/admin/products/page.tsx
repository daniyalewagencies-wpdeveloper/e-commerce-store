"use client";

import React, { useState, useEffect } from "react";
import { Plus, Edit, Trash2, Upload, Image as ImageIcon, X } from "lucide-react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { Product, Category } from "@/types";
import { formatCurrency, slugify } from "@/lib/utils";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Modal from "@/components/ui/Modal";
import Skeleton from "@/components/ui/Skeleton";
import useToast from "@/components/ui/Toast";

export default function AdminProductsPage() {
  const toast = useToast();
  
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Product Modal Form state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [categoryIds, setCategoryIds] = useState<string[]>([]);
  const [price, setPrice] = useState("");
  const [salePrice, setSalePrice] = useState("");
  const [sku, setSku] = useState("");
  const [stockQuantity, setStockQuantity] = useState("0");
  const [status, setStatus] = useState<"draft" | "active">("draft");
  const [imageUrl, setImageUrl] = useState("");
  const [imageFiles, setImageFiles] = useState<File[]>([]);
  const [imagePreviews, setImagePreviews] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  
  // Fetch data
  const loadData = async () => {
    setLoading(true);
    try {
      // Keep the dashboard list deliberately small: large descriptions and nested
      // category joins can cause PostgREST statement timeouts as the catalogue grows.
      const { data: prods, error: productsError } = await supabase
        .from("products")
        .select("id,title,slug,category_id,price,sale_price,sku,stock_quantity,status,created_at,updated_at")
        .order("created_at", { ascending: false })
        .limit(200);
      if (productsError) throw productsError;

      const { data: cats, error: categoriesError } = await supabase
        .from("categories")
        .select("*")
        .order("sort_order", { ascending: true });
      if (categoriesError) throw categoriesError;
      if (cats) setCategories(cats as Category[]);

      if (prods) {
        const { data: assignments, error: assignmentsError } = await supabase
          .from("product_categories")
          .select("product_id,category_id")
          .in("product_id", prods.map((product) => product.id));
        // A product must still be listed if a relation query is temporarily unavailable.
        if (assignmentsError) console.warn("Unable to load product category assignments:", assignmentsError.message);

        const categoriesById = new Map((cats || []).map((category) => [category.id, category as Category]));
        const assignmentsByProduct = new Map<string, { product_id: string; category_id: string }[]>();
        (assignments || []).forEach((assignment) => {
          const current = assignmentsByProduct.get(assignment.product_id) || [];
          current.push(assignment);
          assignmentsByProduct.set(assignment.product_id, current);
        });

        setProducts(prods.map((product) => ({
          ...product,
          category: categoriesById.get(product.category_id || ""),
          product_categories: (assignmentsByProduct.get(product.id) || []).map((assignment) => ({
            ...assignment,
            category: categoriesById.get(assignment.category_id),
          })),
        })) as Product[]);
      }
    } catch (e: any) {
      console.error(e);
      toast.error(e.message || "Unable to load products");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const openAddModal = () => {
    setEditingProduct(null);
    setTitle("");
    setDescription("");
    setCategoryIds([]);
    setPrice("");
    setSalePrice("");
    setSku("");
    setStockQuantity("0");
    setStatus("active");
    setImageUrl("");
    setImageFiles([]);
    setImagePreviews([]);
    setIsModalOpen(true);
  };

  const openEditModal = async (p: Product) => {
    setEditingProduct(p);
    setTitle(p.title);
    setDescription("");
    setCategoryIds(p.product_categories?.map((assignment) => assignment.category_id) || (p.category_id ? [p.category_id] : []));
    setPrice(p.price.toString());
    setSalePrice(p.sale_price?.toString() || "");
    setSku(p.sku);
    setStockQuantity(p.stock_quantity.toString());
    setStatus(p.status);
    setImageUrl("");
    setImageFiles([]);
    setImagePreviews([]);
    setIsModalOpen(true);

    // Fetch the full record only when it is needed for editing.
    const { data, error } = await supabase.from("products").select("*").eq("id", p.id).single();
    if (error) {
      toast.error(error.message || "Unable to load product details");
      return;
    }
    if (data) {
      const fullProduct = data as Product;
      setDescription(fullProduct.description || "");
      setPrice(fullProduct.price.toString());
      setSalePrice(fullProduct.sale_price?.toString() || "");
      setSku(fullProduct.sku);
      setStockQuantity(fullProduct.stock_quantity.toString());
      setStatus(fullProduct.status);
    }
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !price || categoryIds.length === 0 || stockQuantity === "") {
      toast.error("Please fill in required fields");
      return;
    }

    const numericPrice = Number(price);
    const numericStock = Number(stockQuantity);
    if (numericPrice < 0 || numericStock < 0) {
      toast.error("Price and quantity cannot be negative");
      return;
    }

    try {
      setSaving(true);
      const payload = {
        title: title.trim(),
        // A random suffix guarantees a unique URL even when product titles repeat.
        // Existing URLs are intentionally retained when a product is edited.
        slug: editingProduct
          ? editingProduct.slug
          : `${slugify(title) || "product"}-${crypto.randomUUID().replace(/-/g, "").slice(0, 8)}`,
        description,
        // Keep the first selected category as the legacy primary category.
        category_id: categoryIds[0],
        price: numericPrice,
        sale_price: salePrice ? parseFloat(salePrice) : null,
        // New products always receive a unique SKU. Existing product SKUs are preserved on edit.
        sku: editingProduct ? sku : `SKU-${crypto.randomUUID().replace(/-/g, "").slice(0, 12).toUpperCase()}`,
        stock_quantity: numericStock,
        status,
        updated_at: new Date().toISOString(),
      };
      let productId = editingProduct?.id;
      if (editingProduct) {
        // UPDATE
        const { error } = await supabase
          .from("products")
          .update(payload)
          .eq("id", editingProduct.id);

        if (error) throw error;
      } else {
        // CREATE
        const { data: newProd, error } = await supabase
          .from("products")
          .insert(payload)
          .select()
          .single();

        if (error) throw error;

        productId = newProd.id;
      }

      if (productId) {
        await saveProductCategories(productId);
        await saveProductImages(productId);
      }
      toast.success(editingProduct ? "Product updated successfully!" : "Product published successfully!");

      setIsModalOpen(false);
      loadData();
    } catch (err: any) {
      toast.error(err.message || "Failed to save product");
    } finally {
      setSaving(false);
    }
  };

  const saveProductCategories = async (productId: string) => {
    const { error: deleteError } = await supabase
      .from("product_categories")
      .delete()
      .eq("product_id", productId);
    if (deleteError) throw deleteError;

    const { error: insertError } = await supabase
      .from("product_categories")
      .insert(categoryIds.map((category_id) => ({ product_id: productId, category_id })));
    if (insertError) throw insertError;
  };

  const toggleCategory = (categoryId: string) => {
    setCategoryIds((current) =>
      current.includes(categoryId)
        ? current.filter((id) => id !== categoryId)
        : [...current, categoryId]
    );
  };

  const saveProductImages = async (productId: string) => {
    const imageRows: { product_id: string; image_url: string; sort_order: number }[] = [];

    if (imageFiles.length) {
      // Upload with the signed-in admin's browser session. This avoids a local
      // Next.js server proxy and uses the Storage RLS policy directly.
      for (let index = 0; index < imageFiles.length; index += 1) {
        const file = imageFiles[index];
        const extension = file.name.split(".").pop()?.toLowerCase() || "jpg";
        const path = `${productId}/${crypto.randomUUID()}.${extension}`;
        const { error } = await supabase.storage
          .from("product-images")
          .upload(path, file, { contentType: file.type, upsert: false });

        if (error) {
          // Some Supabase projects have Storage RLS enabled before their upload
          // policy is configured. Keep product creation working by storing a
          // small image directly in the product_images record in that case.
          console.warn("Storage upload unavailable; using database image fallback:", error.message);
          if (file.size > 3 * 1024 * 1024) {
            throw new Error("This image is over 3 MB and Storage upload is unavailable. Add the Storage policy migration, then try again.");
          }
          imageRows.push({ product_id: productId, image_url: await fileToDataUrl(file), sort_order: index + 1 });
        } else {
          const { data } = supabase.storage.from("product-images").getPublicUrl(path);
          imageRows.push({ product_id: productId, image_url: data.publicUrl, sort_order: index + 1 });
        }
      }
    }

    if (imageUrl.trim()) {
      imageRows.push({ product_id: productId, image_url: imageUrl.trim(), sort_order: imageRows.length + 1 });
    }

    if (imageRows.length) {
      const { error } = await supabase.from("product_images").insert(imageRows);
      if (error) throw error;
    }
  };

  const fileToDataUrl = (file: File) => new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => typeof reader.result === "string" ? resolve(reader.result) : reject(new Error("Unable to read image"));
    reader.onerror = () => reject(new Error("Unable to read image"));
    reader.readAsDataURL(file);
  });

  const handleImageChange = (files: FileList | null) => {
    if (!files?.length) return;
    const selectedFiles = Array.from(files);
    const invalidFile = selectedFiles.find((file) => !file.type.startsWith("image/"));
    if (invalidFile) {
      toast.error("Only image files can be uploaded");
      return;
    }
    setImageFiles((current) => [...current, ...selectedFiles]);
    setImagePreviews((current) => [...current, ...selectedFiles.map((file) => URL.createObjectURL(file))]);
  };

  const removeImage = (index: number) => {
    URL.revokeObjectURL(imagePreviews[index]);
    setImageFiles((current) => current.filter((_, fileIndex) => fileIndex !== index));
    setImagePreviews((current) => current.filter((_, previewIndex) => previewIndex !== index));
  };

  const handleDeleteProduct = async (id: string) => {
    if (!confirm("Are you sure you want to delete this product? This action is irreversible.")) return;

    try {
      const { error } = await supabase.from("products").delete().eq("id", id);
      if (error) throw error;
      toast.success("Product deleted successfully.");
      loadData();
    } catch (e: any) {
      toast.error(e.message || "Deletion failed");
    }
  };

  return (
    <div className="space-y-6 font-sans">
      <div className="flex justify-between items-center border-b border-black/5 pb-4">
        <div>
          <h1 className="text-2xl font-serif font-bold text-[#1A1A1A]">Products Management</h1>
          <p className="text-xs text-[#6B6B6B]">Add, edit, or remove catalog items.</p>
        </div>
        <Button variant="primary" onClick={openAddModal} className="flex items-center gap-1 text-xs">
          <Plus className="w-4 h-4" /> Add Product
        </Button>
      </div>

      {loading ? (
        <div className="space-y-4">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
        </div>
      ) : products.length === 0 ? (
        <div className="text-center py-20 bg-white border border-black/5">
          <p className="text-xs text-[#6B6B6B]">No products registered in the database.</p>
        </div>
      ) : (
        <div className="bg-white border border-black/5 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs text-[#1A1A1A]">
              <thead>
                <tr className="border-b border-black/5 text-[#6B6B6B] uppercase text-[10px] font-bold tracking-wider py-3 px-6 bg-[#F8F9FA]">
                  <th className="py-3 px-6">SKU</th>
                  <th>Product Name</th>
                  <th>Categories</th>
                  <th>Price</th>
                  <th>Stock</th>
                  <th>Status</th>
                  <th className="text-right pr-6">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/5">
                {products.map((p) => (
                  <tr key={p.id} className="hover:bg-[#F8F9FA]/50 transition-colors">
                    <td className="py-4 px-6 font-mono font-semibold">{p.sku}</td>
                    <td className="font-medium text-accent hover:underline">
                      <Link href={`/products/${p.slug}`} target="_blank">{p.title}</Link>
                    </td>
                    <td>{p.product_categories?.map((assignment) => assignment.category?.name).filter(Boolean).join(", ") || p.category?.name || "Uncategorized"}</td>
                    <td className="font-semibold">{formatCurrency(p.price)}</td>
                    <td>
                      <span className={`font-bold ${p.stock_quantity === 0 ? "text-red-600" : "text-[#1A1A1A]"}`}>
                        {p.stock_quantity}
                      </span>
                    </td>
                    <td>
                      <span className={`px-2 py-0.5 text-[9px] uppercase tracking-wider font-bold border ${
                        p.status === "active" 
                          ? "bg-green-50 text-green-700 border-green-200" 
                          : "bg-gray-50 text-gray-700 border-gray-200"
                      }`}>
                        {p.status}
                      </span>
                    </td>
                    <td className="text-right pr-6 space-x-2">
                      <button onClick={() => openEditModal(p)} className="p-1 hover:text-accent transition-colors" title="Edit">
                        <Edit className="w-4 h-4 inline" />
                      </button>
                      <button onClick={() => handleDeleteProduct(p.id)} className="p-1 hover:text-red-600 transition-colors" title="Delete">
                        <Trash2 className="w-4 h-4 inline" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add / Edit Product Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingProduct ? "Edit Product Details" : "Add New Catalog Product"}
        className="max-w-2xl"
      >
        <form onSubmit={handleSaveProduct} className="space-y-4">
          <Input label="PRODUCT NAME *" required value={title} onChange={(e) => setTitle(e.target.value)} />
          {editingProduct && (
            <Input label="SKU" required value={sku} onChange={(e) => setSku(e.target.value)} />
          )}

          <div className="mb-6">
            <label className="block text-[10px] uppercase font-bold tracking-widest text-[#6B6B6B] mb-2">Collections *</label>
            <p className="mb-3 text-xs text-[#6B6B6B]">Select as many collections as this product belongs to.</p>
            <div className="grid max-h-48 grid-cols-1 gap-2 overflow-y-auto border border-[#E5E5E0] bg-white p-3 sm:grid-cols-2">
              {categories.map((c) => (
                <label key={c.id} className="flex cursor-pointer items-center gap-2 text-xs text-[#1A1A1A]">
                  <input
                    type="checkbox"
                    checked={categoryIds.includes(c.id)}
                    onChange={() => toggleCategory(c.id)}
                    className="rounded border-black/20 text-accent focus:ring-accent"
                  />
                  {c.name}
                </label>
              ))}
            </div>
            {categoryIds.length > 0 && (
              <p className="mt-2 text-[10px] font-bold uppercase tracking-wider text-accent">
                {categoryIds.length} {categoryIds.length === 1 ? "collection" : "collections"} selected
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Input label="PRODUCT PRICE *" required type="number" min="0" step="0.01" value={price} onChange={(e) => setPrice(e.target.value)} />
            <Input label="SALE PRICE (OPTIONAL)" type="number" step="0.01" value={salePrice} onChange={(e) => setSalePrice(e.target.value)} />
            <Input label="PRODUCT QUANTITY *" required type="number" min="0" value={stockQuantity} onChange={(e) => setStockQuantity(e.target.value)} />
          </div>

          <div>
              <label className="block text-[10px] uppercase font-bold tracking-widest text-[#6B6B6B] mb-2">Product Images (Optional)</label>
              <label className="flex min-h-24 cursor-pointer items-center justify-center gap-2 border border-dashed border-[#CFCFC8] bg-[#FAFAF8] px-4 text-xs text-[#6B6B6B] hover:border-accent">
                <Upload className="w-4 h-4" />
                <span>Upload one or more product images</span>
                <input type="file" accept="image/*" multiple className="sr-only" onChange={(e) => handleImageChange(e.target.files)} />
              </label>
              {imagePreviews.length > 0 && (
                <div className="mt-3 grid grid-cols-3 sm:grid-cols-5 gap-3">
                  {imagePreviews.map((preview, index) => (
                    <div key={preview} className="relative aspect-square border border-black/5 bg-[#F5F5F0]">
                      <img src={preview} alt={`Product preview ${index + 1}`} className="h-full w-full object-cover" />
                      <button type="button" onClick={() => removeImage(index)} className="absolute -right-2 -top-2 rounded-full bg-[#1A1A1A] p-1 text-white" aria-label="Remove image">
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
              <div className="mt-3 flex items-center gap-2 text-[10px] uppercase font-bold tracking-widest text-[#6B6B6B]">
                <ImageIcon className="w-3 h-3" /> Or use image URL
              </div>
              <Input label="IMAGE URL" value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} className="mt-2" />
          </div>

          <div>
            <label className="block text-[10px] uppercase font-bold tracking-widest text-[#6B6B6B] mb-2">Product Description</label>
            <textarea
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full p-3 text-xs border border-[#E5E5E0] bg-white rounded-none resize-none focus:outline-none focus:border-accent"
              placeholder="Provide a detailed description of materials, finishes, origins, etc."
            />
          </div>

          <div className="flex justify-between items-center pt-4">
            <div className="flex items-center gap-4">
              <label className="flex items-center gap-1.5 text-xs text-[#1A1A1A] cursor-pointer">
                <input 
                  type="checkbox" 
                  checked={status === "active"} 
                  onChange={(e) => setStatus(e.target.checked ? "active" : "draft")} 
                  className="rounded-none border-black/10 text-accent focus:ring-accent"
                />
                Publish directly (Active status)
              </label>
            </div>

            <div className="flex gap-2">
              <Button variant="outline" size="sm" type="button" onClick={() => setIsModalOpen(false)}>
                Cancel
              </Button>
              <Button variant="primary" size="sm" type="submit" disabled={saving}>
                {saving ? "Saving..." : "Save Product"}
                </Button>
            </div>
          </div>
        </form>
      </Modal>
    </div>
  );
}
