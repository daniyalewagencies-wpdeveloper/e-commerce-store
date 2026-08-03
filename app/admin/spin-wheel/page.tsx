"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { Category, Product, SpinPrize } from "@/types";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import useToast from "@/components/ui/Toast";

export default function SpinWheelAdmin() {
  const toast = useToast();
  const [prizes, setPrizes] = useState<SpinPrize[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [type, setType] = useState<'collection' | 'product'>('collection');
  const [targetId, setTargetId] = useState('');
  const [discountType, setDiscountType] = useState<'percentage' | 'fixed'>('percentage');
  const [value, setValue] = useState('');
  const [label, setLabel] = useState('');
  const [schemaMissing, setSchemaMissing] = useState<string | null>(null);
  const [schemaApplyError, setSchemaApplyError] = useState<string | null>(null);
  const [isApplying, setIsApplying] = useState(false);
  const loadedOnce = useRef(false);

  const load = async () => {
    setSchemaMissing(null);
    setSchemaApplyError(null);
    const [prizeRes, catRes, prodRes] = await Promise.all([
      supabase.from('spin_prizes').select('*').order('sort_order'),
      supabase.from('categories').select('*').order('name'),
      supabase.from('products').select('id,title,slug,price,sale_price,sku,stock_quantity,status,created_at,updated_at').order('title'),
    ]);

    if (prizeRes.error) {
      const msg = String(prizeRes.error.message || prizeRes.error);
      if (msg.toLowerCase().includes("could not find the table") || (prizeRes.error.code && prizeRes.error.code === '42P01')) {
        setSchemaMissing(msg);
      } else {
        toast.error(msg);
      }
    } else {
      setPrizes((prizeRes.data || []) as SpinPrize[]);
    }

    if (catRes.error) toast.error(String(catRes.error.message || catRes.error)); else setCategories((catRes.data || []) as Category[]);
    if (prodRes.error) toast.error(String(prodRes.error.message || prodRes.error)); else setProducts((prodRes.data || []) as Product[]);
  };

  useEffect(() => {
    // React Strict Mode intentionally runs effects twice in development. Avoid
    // duplicate database calls and duplicate error notifications.
    if (loadedOnce.current) return;
    loadedOnce.current = true;
    void load();
  }, []);

  const options = type === 'collection' ? categories : products;

  const add = async (event: FormEvent) => {
    event.preventDefault();
    if (prizes.length >= 5) return toast.error('The wheel can contain exactly 5 rewards. Remove one first.');
    const numericValue = Number(value);
    if (!targetId || !Number.isFinite(numericValue) || numericValue <= 0) return toast.error('Select an item and enter a valid discount.');
    if (discountType === 'percentage' && numericValue > 100) return toast.error('Percentage discounts cannot exceed 100%.');
    const selectedName = type === 'collection' ? categories.find((item) => item.id === targetId)?.name : products.find((item) => item.id === targetId)?.title;
    const { error } = await supabase.from('spin_prizes').insert({ label: label.trim() || selectedName || 'Exclusive reward', target_type: type, target_id: targetId, discount_type: discountType, discount_value: numericValue, sort_order: prizes.length + 1 });
    if (error) toast.error(error.message); else { toast.success('Spin reward added.'); setTargetId(''); setValue(''); setLabel(''); void load(); }
  };

  const remove = async (id: string) => {
    const { error } = await supabase.from('spin_prizes').delete().eq('id', id);
    if (error) toast.error(error.message); else { toast.success('Reward removed.'); void load(); }
  };

  const applySchema = async () => {
    setIsApplying(true);
    setSchemaApplyError(null);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) {
        toast.error('Please sign in again before applying the schema.');
        return;
      }
      const res = await fetch('/api/admin/apply-spin-schema', { method: 'POST', headers: { Authorization: `Bearer ${session.access_token}` } });
      const body = await res.json();
      if (!res.ok) {
        const message = body.error || 'Failed to apply schema';
        setSchemaApplyError(message);
        toast.error(message);
      } else {
        toast.success('Spin schema applied. Reloading...');
        void load();
        setSchemaMissing(null);
      }
    } catch (err: any) {
      toast.error(err?.message || 'Schema apply failed');
    } finally {
      setIsApplying(false);
    }
  };

  return (
    <div className="max-w-5xl space-y-7 font-sans">
      <div className="border-b border-black/5 pb-4">
        <h1 className="text-2xl font-serif font-bold">Spin Wheel Rewards</h1>
        <p className="text-xs text-[#6B6B6B]">Add exactly five exclusive product or collection discounts. Every signed-in email gets one spin.</p>
      </div>

      {schemaMissing && (
        <div className="border border-red-200 bg-red-50 p-4 rounded-sm">
          <div className="flex items-center justify-between">
            <div className="text-sm text-red-700">Could not find `public.spin_prizes` table in the database schema.</div>
            <div className="flex items-center gap-2">
              <Button onClick={applySchema} disabled={isApplying}>Create tables</Button>
            </div>
          </div>
          <div className="mt-2 text-xs text-red-600">Error: {schemaMissing}</div>
          {schemaApplyError && <div className="mt-2 text-xs text-red-700">Setup result: {schemaApplyError}</div>}
        </div>
      )}

      <form onSubmit={add} className="space-y-5 border border-black/5 bg-white p-6">
        <div className="grid gap-4 md:grid-cols-3">
          <label className="text-[10px] font-bold tracking-wider">REWARD TYPE
            <select value={type} onChange={(e) => { setType(e.target.value as 'collection' | 'product'); setTargetId(''); }} className="mt-1.5 h-11 w-full border border-black/10 px-3 text-xs">
              <option value="collection">Collection</option>
              <option value="product">Product</option>
            </select>
          </label>
          <label className="text-[10px] font-bold tracking-wider">CHOOSE {type.toUpperCase()}
            <select value={targetId} onChange={(e) => setTargetId(e.target.value)} className="mt-1.5 h-11 w-full border border-black/10 px-3 text-xs">
              <option value="">Select</option>
              {options.map((item) => <option key={item.id} value={item.id}>{type === 'collection' ? (item as Category).name : (item as Product).title}</option>)}
            </select>
          </label>
          <Input label="DISPLAY NAME (OPTIONAL)" value={label} onChange={(e) => setLabel(e.target.value)} />
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <label className="text-[10px] font-bold tracking-wider">DISCOUNT TYPE
            <select value={discountType} onChange={(e) => setDiscountType(e.target.value as 'percentage' | 'fixed')} className="mt-1.5 h-11 w-full border border-black/10 px-3 text-xs">
              <option value="percentage">Percentage (%)</option>
              <option value="fixed">Fixed amount (Rs.)</option>
            </select>
          </label>
          <Input label={discountType === 'percentage' ? 'EXTRA DISCOUNT %' : 'EXTRA DISCOUNT AMOUNT'} type="number" min="1" value={value} onChange={(e) => setValue(e.target.value)} required />
        </div>

        <Button type="submit" disabled={prizes.length >= 5}><Plus className="mr-1 h-4 w-4" />Add reward ({prizes.length}/5)</Button>
      </form>

      <div className="bg-white border border-black/5 p-6">
        {prizes.length === 0 ? (<div className="text-xs text-[#6B6B6B]">No rewards yet.</div>) : (
          <div className="space-y-3">
            {prizes.map((p) => (
              <div key={p.id} className="flex items-center justify-between">
                <div className="text-sm">{p.label} — {p.discount_value}{p.discount_type === 'percentage' ? '%' : ' Rs.'}</div>
                <button onClick={() => void remove(p.id)} className="text-red-600 text-xs">Remove</button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
