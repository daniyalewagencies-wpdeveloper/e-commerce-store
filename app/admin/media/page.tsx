"use client";

import { useEffect, useState } from "react";
import { Image as ImageIcon, Upload } from "lucide-react";
import { supabase } from "@/lib/supabase";
import Button from "@/components/ui/Button";
import Skeleton from "@/components/ui/Skeleton";
import useToast from "@/components/ui/Toast";

type MediaAsset = { id: string; url: string; name: string; source: string; createdAt?: string };

export default function MediaPage() {
  const toast = useToast(); const [assets, setAssets] = useState<MediaAsset[]>([]); const [loading, setLoading] = useState(true); const [uploading, setUploading] = useState(false);
  const load = async () => { setLoading(true); const [{ data: productImages }, { data: categories }, { data: media }] = await Promise.all([
    supabase.from("product_images").select("id,image_url,products(title)"),
    supabase.from("categories").select("id,name,image_url,created_at").not("image_url", "is", null),
    supabase.from("media").select("id,url,filename,created_at").order("created_at", { ascending: false }),
  ]);
    const all = [
      ...(productImages || []).map((image: any) => ({ id: `product-${image.id}`, url: image.image_url, name: image.products?.title || "Product image", source: "Product" })),
      ...(categories || []).filter((category: any) => category.image_url).map((category: any) => ({ id: `category-${category.id}`, url: category.image_url, name: category.name, source: "Category", createdAt: category.created_at })),
      ...(media || []).map((asset: any) => ({ id: `media-${asset.id}`, url: asset.url, name: asset.filename, source: "Library", createdAt: asset.created_at })),
    ]; setAssets(all); setLoading(false); };
  useEffect(() => { void load(); }, []);
  const upload = async (file?: File) => { if (!file) return; if (!file.type.startsWith("image/")) return toast.error("Please select an image file."); setUploading(true); const path = `library/${crypto.randomUUID()}-${file.name}`; const { error } = await supabase.storage.from("product-images").upload(path, file, { contentType: file.type }); if (error) { toast.error(error.message); setUploading(false); return; } const { data } = supabase.storage.from("product-images").getPublicUrl(path); const { error: recordError } = await supabase.from("media").insert({ url: data.publicUrl, filename: file.name, size: file.size, mime_type: file.type }); if (recordError) toast.error(recordError.message); else { toast.success("Image uploaded to Media Library."); void load(); } setUploading(false); };
  return <div className="space-y-6 font-sans"><div className="flex items-end justify-between border-b border-black/5 pb-4"><div><h1 className="text-2xl font-serif font-bold text-[#1A1A1A]">Media Library</h1><p className="text-xs text-[#6B6B6B]">All product, category, and library images in one place.</p></div><label className="inline-flex h-11 cursor-pointer items-center justify-center bg-[#1A1A1A] px-6 text-xs font-medium uppercase tracking-wider text-white hover:bg-[#333333]"><Upload className="mr-1 h-4 w-4" />{uploading ? "Uploading..." : "Upload image"}<input disabled={uploading} className="sr-only" type="file" accept="image/*" onChange={(e) => void upload(e.target.files?.[0])} /></label></div>{loading ? <div className="grid grid-cols-2 gap-4 md:grid-cols-5">{Array.from({ length: 10 }).map((_, i) => <Skeleton key={i} className="aspect-square" />)}</div> : assets.length === 0 ? <div className="border border-dashed border-black/10 bg-white py-20 text-center text-xs text-[#6B6B6B]"><ImageIcon className="mx-auto mb-3 h-8 w-8" />No images found yet.</div> : <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">{assets.map((asset) => <div key={asset.id} className="overflow-hidden border border-black/5 bg-white"><div className="aspect-square bg-[#F5F5F0]"><img src={asset.url} alt={asset.name} className="h-full w-full object-cover" /></div><div className="p-3"><p className="truncate text-xs font-semibold text-[#1A1A1A]">{asset.name}</p><p className="mt-1 text-[9px] font-bold uppercase tracking-widest text-[#6B6B6B]">{asset.source}</p></div></div>)}</div>}</div>;
}
