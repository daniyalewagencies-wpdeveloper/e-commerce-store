"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { ChevronDown, ChevronUp, Edit, Plus, Trash2 } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { Category, HeaderMenuItem } from "@/types";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Skeleton from "@/components/ui/Skeleton";
import Modal from "@/components/ui/Modal";
import useToast from "@/components/ui/Toast";

export default function NavigationPage() {
  const toast = useToast();
  const [items, setItems] = useState<HeaderMenuItem[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [label, setLabel] = useState("");
  const [href, setHref] = useState("/products");
  const [parentId, setParentId] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [position, setPosition] = useState("1");
  const [editingItem, setEditingItem] = useState<HeaderMenuItem | null>(null);

  const parents = useMemo(() => items.filter((item) => !item.parent_id), [items]);
  const childrenByParent = useMemo(() => new Map(parents.map((parent) => [parent.id, items.filter((item) => item.parent_id === parent.id)])), [items, parents]);

  const load = async () => {
    setLoading(true);
    const [{ data: menuData, error: menuError }, { data: categoryData }] = await Promise.all([
      supabase.from("header_menu_items").select("*").order("sort_order", { ascending: true }),
      supabase.from("categories").select("*").order("sort_order", { ascending: true }),
    ]);
    if (menuError) toast.error("Navigation could not be loaded. Please run the latest database migration.");
    else setItems((menuData || []) as HeaderMenuItem[]);
    setCategories((categoryData || []) as Category[]);
    setLoading(false);
  };

  useEffect(() => { void load(); }, []);

  const onCategoryChange = (id: string) => {
    setCategoryId(id);
    const category = categories.find((item) => item.id === id);
    if (category) {
      setLabel(category.name);
      setHref(`/products?category=${category.slug}`);
    }
  };

  const addItem = async (event: FormEvent) => {
    event.preventDefault();
    if (!label.trim() || !href.trim()) return toast.error("Menu name and link are required.");
    setSaving(true);
    const siblings = parentId ? childrenByParent.get(parentId) || [] : parents;
    const requestedPosition = Math.max(1, Math.min(Number(position) || siblings.length + 1, siblings.length + 1));
    const itemsToShift = siblings.filter((item) => item.sort_order >= requestedPosition);
    if (itemsToShift.length) await supabase.from("header_menu_items").upsert(itemsToShift.map((item) => ({ ...item, sort_order: item.sort_order + 1 })));
    const { error } = await supabase.from("header_menu_items").insert({
      label: label.trim(), href: href.trim(), parent_id: parentId || null, sort_order: requestedPosition, is_active: true,
    });
    setSaving(false);
    if (error) return toast.error(error.message);
    toast.success(parentId ? "Dropdown item added to the header." : "Main menu item added to the header.");
    setLabel(""); setHref("/products"); setParentId(""); setCategoryId(""); setPosition("1");
    void load();
  };

  const openEdit = (item: HeaderMenuItem) => {
    setEditingItem(item);
    setLabel(item.label);
    setHref(item.href);
    setParentId(item.parent_id || "");
    setCategoryId("");
    setPosition(String(item.sort_order));
  };

  const updateItem = async (event: FormEvent) => {
    event.preventDefault();
    if (!editingItem || !label.trim() || !href.trim()) return toast.error("Menu name and link are required.");
    if (parentId === editingItem.id) return toast.error("A menu item cannot be its own dropdown parent.");
    setSaving(true);
    const targetParentId = parentId || null;
    const targetSiblings = items.filter((item) => item.id !== editingItem.id && item.parent_id === targetParentId);
    const targetPosition = Math.max(1, Math.min(Number(position) || 1, targetSiblings.length + 1));
    const updatedItem = { ...editingItem, label: label.trim(), href: href.trim(), parent_id: targetParentId };
    const reorderedTarget = [...targetSiblings];
    reorderedTarget.splice(targetPosition - 1, 0, updatedItem);
    const formerSiblings = editingItem.parent_id === targetParentId ? [] : items.filter((item) => item.parent_id === editingItem.parent_id && item.id !== editingItem.id);
    const { error } = await supabase.from("header_menu_items").upsert([
      ...reorderedTarget.map((item, index) => ({ ...item, sort_order: index + 1 })),
      ...formerSiblings.map((item, index) => ({ ...item, sort_order: index + 1 })),
    ]);
    setSaving(false);
    if (error) return toast.error(error.message);
    toast.success("Menu item updated successfully.");
    setEditingItem(null); setLabel(""); setHref("/products"); setParentId(""); setPosition("1");
    void load();
  };

  const removeItem = async (id: string) => {
    if (!window.confirm("Remove this menu item and its dropdown items?")) return;
    const { error } = await supabase.from("header_menu_items").delete().eq("id", id);
    if (error) toast.error(error.message); else { toast.success("Menu item removed."); void load(); }
  };

  const moveItem = async (item: HeaderMenuItem, direction: -1 | 1) => {
    const siblings = (item.parent_id ? childrenByParent.get(item.parent_id) : parents) || [];
    const index = siblings.findIndex((sibling) => sibling.id === item.id);
    const target = siblings[index + direction];
    if (!target) return;
    const { error } = await supabase.from("header_menu_items").upsert([
      { ...item, sort_order: target.sort_order }, { ...target, sort_order: item.sort_order },
    ]);
    if (error) toast.error(error.message); else void load();
  };

  if (loading) return <div className="space-y-6"><Skeleton className="h-8 w-48" /><Skeleton className="h-72 w-full" /></div>;

  const Row = ({ item, nested = false }: { item: HeaderMenuItem; nested?: boolean }) => <div className={`flex items-center gap-3 border border-black/5 bg-white px-4 py-3 ${nested ? "ml-5 border-l-2 border-l-accent/40" : ""}`}>
    <span className="flex h-7 w-7 shrink-0 items-center justify-center bg-[#F5F5F0] text-[10px] font-bold text-[#1A1A1A]">#{item.sort_order}</span><div className="min-w-0 flex-1"><p className="text-xs font-bold text-[#1A1A1A]">{item.label}</p><p className="truncate text-[10px] text-[#6B6B6B]">{item.href}</p></div>
    <button onClick={() => moveItem(item, -1)} className="p-1 text-[#6B6B6B] hover:text-[#1A1A1A]" aria-label="Move up"><ChevronUp className="h-4 w-4" /></button>
    <button onClick={() => moveItem(item, 1)} className="p-1 text-[#6B6B6B] hover:text-[#1A1A1A]" aria-label="Move down"><ChevronDown className="h-4 w-4" /></button>
    <button onClick={() => openEdit(item)} className="p-1 text-[#6B6B6B] hover:text-accent" aria-label="Edit menu item"><Edit className="h-4 w-4" /></button>
    <button onClick={() => removeItem(item.id)} className="p-1 text-red-600 hover:text-red-800" aria-label="Remove menu item"><Trash2 className="h-4 w-4" /></button>
  </div>;

  return <div className="max-w-4xl space-y-7 font-sans">
    <div className="border-b border-black/5 pb-4"><h1 className="text-2xl font-serif font-bold text-[#1A1A1A]">Header Navigation</h1><p className="mt-1 text-xs text-[#6B6B6B]">Create main header links and attach category links inside their dropdown menus.</p></div>
    <form onSubmit={addItem} className="space-y-5 border border-black/5 bg-white p-6 shadow-sm">
      <div className="grid gap-4 md:grid-cols-2"><Input label="MENU ITEM NAME *" value={label} onChange={(event) => setLabel(event.target.value)} placeholder="e.g. Signature Perfume" required /><Input label="LINK *" value={href} onChange={(event) => setHref(event.target.value)} placeholder="/products?category=signature-perfume" required /></div>
      <div className="grid gap-4 md:grid-cols-3">
        <label className="block text-[10px] font-bold tracking-wider text-[#1A1A1A]">ADD AS
          <select value={parentId} onChange={(event) => setParentId(event.target.value)} className="mt-1.5 h-11 w-full border border-black/10 bg-white px-3 text-xs font-normal outline-none focus:border-accent"><option value="">Main header menu item</option>{parents.map((parent) => <option key={parent.id} value={parent.id}>Dropdown under: {parent.label}</option>)}</select>
        </label>
        <label className="block text-[10px] font-bold tracking-wider text-[#1A1A1A]">LINK TO A CATEGORY (OPTIONAL)
          <select value={categoryId} onChange={(event) => onCategoryChange(event.target.value)} className="mt-1.5 h-11 w-full border border-black/10 bg-white px-3 text-xs font-normal outline-none focus:border-accent"><option value="">Custom link</option>{categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select>
        </label>
        <Input label="MENU POSITION" type="number" min="1" value={position} onChange={(event) => setPosition(event.target.value)} />
      </div>
      <p className="text-[11px] leading-relaxed text-[#6B6B6B]">To add “Signature Perfume” in a dropdown, select the parent menu above, then choose Signature Perfume from the category list. It will appear automatically under that header menu.</p>
      <Button type="submit" variant="primary" disabled={saving} className="uppercase"> <Plus className="mr-1 h-4 w-4" /> {saving ? "Adding..." : "Add menu item"}</Button>
    </form>
    <div className="space-y-3"><h2 className="text-sm font-bold uppercase tracking-widest text-[#1A1A1A]">Current header menu</h2>{parents.length === 0 ? <p className="border border-dashed border-black/10 bg-white p-6 text-xs text-[#6B6B6B]">No custom navigation yet. The storefront is using its standard menu until you add one.</p> : parents.map((parent) => <div key={parent.id} className="space-y-2"><Row item={parent} />{(childrenByParent.get(parent.id) || []).map((child) => <Row key={child.id} item={child} nested />)}</div>)}</div>
    <Modal isOpen={editingItem !== null} onClose={() => setEditingItem(null)} title="Edit Header Menu Item">
      <form onSubmit={updateItem} className="space-y-4">
        <Input label="MENU ITEM NAME *" value={label} onChange={(event) => setLabel(event.target.value)} required />
        <Input label="LINK *" value={href} onChange={(event) => setHref(event.target.value)} required />
        <label className="block text-[10px] font-bold tracking-wider text-[#1A1A1A]">MENU / DROPDOWN PARENT
          <select value={parentId} onChange={(event) => setParentId(event.target.value)} className="mt-1.5 h-11 w-full border border-black/10 bg-white px-3 text-xs font-normal outline-none focus:border-accent"><option value="">Main header menu item</option>{parents.filter((parent) => parent.id !== editingItem?.id).map((parent) => <option key={parent.id} value={parent.id}>Dropdown under: {parent.label}</option>)}</select>
        </label>
        <Input label="MENU POSITION" type="number" min="1" value={position} onChange={(event) => setPosition(event.target.value)} />
        <div className="flex justify-end gap-2 pt-2"><Button type="button" variant="outline" onClick={() => setEditingItem(null)}>Cancel</Button><Button type="submit" disabled={saving}>{saving ? "Saving..." : "Save changes"}</Button></div>
      </form>
    </Modal>
  </div>;
}
