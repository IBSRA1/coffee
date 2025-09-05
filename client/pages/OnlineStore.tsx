import React, { useEffect, useMemo, useState } from "react";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogTrigger } from "@/components/ui/dialog";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

type Category = { id: string; name: string; variants?: string[] };
type CardItem = { id: string; title: string; description?: string; categoryId?: string; prices?: Record<string, string>; images?: string[] };

function uid(prefix = "id") {
  return `${prefix}_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
}

export default function OnlineStore() {
  const [categories, setCategories] = useState<Category[]>(() => {
    try {
      const raw = localStorage.getItem("store_categories");
      if (raw) return JSON.parse(raw);
    } catch {}
    return [
      { id: "c_coffee", name: "Drink", variants: ["Medium", "Large"] },
      { id: "c_beans", name: "Coffee Bean", variants: ["250g", "500g", "750g", "1000g"] },
    ];
  });

  const [cards, setCards] = useState<CardItem[]>(() => {
    try {
      const raw = localStorage.getItem("store_cards");
      if (raw) return JSON.parse(raw);
    } catch {}
    return [];
  });

  useEffect(() => {
    try {
      localStorage.setItem("store_categories", JSON.stringify(categories));
    } catch {}
  }, [categories]);

  useEffect(() => {
    try {
      localStorage.setItem("store_cards", JSON.stringify(cards));
    } catch {}
  }, [cards]);

  // Category modal state
  const [catOpen, setCatOpen] = useState(false);
  const [editingCat, setEditingCat] = useState<Category | null>(null);
  const [catName, setCatName] = useState("");
  const [catVariantsText, setCatVariantsText] = useState(""); // comma separated

  // Card modal state
  const [cardOpen, setCardOpen] = useState(false);
  const [editingCard, setEditingCard] = useState<CardItem | null>(null);
  const [cardTitle, setCardTitle] = useState("");
  const [cardDesc, setCardDesc] = useState("");
  const [cardCat, setCardCat] = useState<string | undefined>(undefined);
  const [cardPrices, setCardPrices] = useState<Record<string, string>>({});
  const [cardImages, setCardImages] = useState<string[]>([]);

  function openNewCategory() {
    setEditingCat(null);
    setCatName("");
    setCatVariantsText("");
    setCatOpen(true);
  }

  function saveCategory(e?: React.FormEvent) {
    if (e) e.preventDefault();
    const name = catName.trim();
    if (!name) return alert("Category name required");
    const variants = catVariantsText
      .split(',')
      .map((v) => v.trim())
      .filter(Boolean);
    if (editingCat) {
      setCategories((prev) => prev.map((c) => (c.id === editingCat.id ? { ...c, name, variants } : c)));
    } else {
      setCategories((prev) => [...prev, { id: uid("cat"), name, variants }]);
    }
    setCatOpen(false);
  }

  function editCategory(c: Category) {
    setEditingCat(c);
    setCatName(c.name);
    setCatVariantsText((c.variants || []).join(', '));
    setCatOpen(true);
  }

  function deleteCategory(c: Category) {
    if (!confirm(`Delete category ${c.name}? Cards will be uncategorized.`)) return;
    setCategories((prev) => prev.filter((x) => x.id !== c.id));
    setCards((prev) => prev.map((card) => (card.categoryId === c.id ? { ...card, categoryId: undefined } : card)));
  }

  function onPickImages(e: React.ChangeEvent<HTMLInputElement>) {
    const urls = Array.from(e.target.files || []).slice(0, 3).map((f) => URL.createObjectURL(f));
    setCardImages(urls);
  }

  function openNewCard() {
    setEditingCard(null);
    setCardTitle("");
    setCardDesc("");
    setCardCat(undefined);
    setCardPrices({});
    setCardImages([]);
    setCardOpen(true);
  }

  function openEditCard(card: CardItem) {
    setEditingCard(card);
    setCardTitle(card.title);
    setCardDesc(card.description || "");
    setCardCat(card.categoryId);
    setCardPrices(card.prices || {});
    setCardImages(card.images || []);
    setCardOpen(true);
  }

  function saveCard(e?: React.FormEvent) {
    if (e) e.preventDefault();
    if (!cardTitle.trim()) return alert("Title required");
    const item: CardItem = {
      id: editingCard ? editingCard.id : uid("card"),
      title: cardTitle,
      description: cardDesc,
      categoryId: cardCat,
      prices: cardPrices,
      images: cardImages,
    };
    if (editingCard) {
      setCards((prev) => prev.map((c) => (c.id === editingCard.id ? item : c)));
    } else {
      setCards((prev) => [item, ...prev]);
    }
    setCardOpen(false);
    setEditingCard(null);
    setCardTitle("");
    setCardDesc("");
    setCardCat(undefined);
    setCardPrices({});
    setCardImages([]);
  }

  function deleteCard(card: CardItem) {
    if (!confirm(`Delete card ${card.title}?`)) return;
    setCards((prev) => prev.filter((c) => c.id !== card.id));
  }

  const categoriesMap = useMemo(() => Object.fromEntries(categories.map((c) => [c.id, c])), [categories]);

  // Infer variants from category name if not provided
  function inferVariantsByName(name?: string) {
    if (!name) return [] as string[];
    const n = name.toLowerCase();
    if (n.includes("drink") || n.includes("beverage") || n.includes("coffee" ) && n.includes("drink")) return ["Medium", "Large"];
    if (n.includes("bean") || n.includes("coffee")) return ["250g", "500g", "750g", "1000g"];
    return [] as string[];
  }

  function getVariantsForCategory(catId?: string) {
    if (!catId) return [] as string[];
    const cat = categoriesMap[catId];
    if (!cat) return [];
    if (cat.variants && cat.variants.length > 0) return cat.variants;
    return inferVariantsByName(cat.name);
  }

  // When category changes in the card form, ensure cardPrices keys match variants
  React.useEffect(() => {
    const variants = cardCat ? getVariantsForCategory(cardCat) : [];
    setCardPrices((prev) => {
      const next: Record<string, string> = {};
      if (variants.length > 0) {
        variants.forEach((v) => {
          next[v] = prev[v] ?? "";
        });
      } else {
        next["Default"] = prev["Default"] ?? "";
      }
      return next;
    });
  }, [cardCat, categoriesMap]);

  // Variants for selected card category
  const currentVariants = cardCat ? getVariantsForCategory(cardCat) : [];

  return (
    <DashboardLayout title="Online Store">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="md:col-span-1">
          <Card>
            <CardHeader>
              <CardTitle>Categories</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-col gap-2">
                {categories.map((c) => (
                  <div key={c.id} className="flex items-center justify-between gap-2">
                    <div>
                      <div className="font-medium">{c.name}</div>
                      <div className="text-xs text-muted-foreground">{(c.variants || []).join(', ')}</div>
                    </div>
                    <div className="flex gap-2">
                      <Button size="sm" variant="secondary" onClick={() => editCategory(c)}>
                        Edit
                      </Button>
                      <Button size="sm" variant="destructive" onClick={() => deleteCategory(c)}>
                        Delete
                      </Button>
                    </div>
                  </div>
                ))}
                <div className="pt-2">
                  <Button onClick={openNewCategory}>Add Category</Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="md:col-span-3">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold">Cards</h2>
            <div className="flex items-center gap-2">
              <Button onClick={openNewCard}>Add Card</Button>

              <Button
                variant="secondary"
                onClick={() => {
                  navigator.clipboard?.writeText(JSON.stringify(cards));
                  alert("Copied cards JSON to clipboard");
                }}
              >
                Export
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {cards.length === 0 && <div className="text-sm text-muted-foreground">No cards yet. Add one.</div>}
            {cards.map((card) => (
              <Card key={card.id}>
                <CardContent>
                  <div className="flex items-center gap-3">
                    {card.images && card.images[0] ? (
                      <img src={card.images[0]} className="h-20 w-20 object-cover rounded-md" />
                    ) : (
                      <div className="h-20 w-20 rounded-md bg-muted" />
                    )}
                    <div className="flex-1">
                      <div className="font-semibold">{card.title}</div>
                      <div className="text-sm text-muted-foreground">{card.description}</div>
                      <div className="text-xs mt-2">
                        {card.prices && Object.keys(card.prices).length > 0
                          ? Object.entries(card.prices)
                              .map(([k, v]) => `${k}: $${v}`)
                              .join(' · ')
                          : ''}
                        {card.categoryId ? ` · ${categoriesMap[card.categoryId]?.name ?? ''}` : ' · Uncategorized'}
                      </div>
                      <div className="mt-3 flex gap-2">
                        <Button size="sm" variant="secondary" onClick={() => openEditCard(card)}>Edit</Button>
                        <Button size="sm" variant="destructive" onClick={() => deleteCard(card)}>Delete</Button>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </div>

      {/* Card Dialog */}
      <Dialog open={cardOpen} onOpenChange={setCardOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{editingCard ? 'Edit Card' : 'Add Card'}</DialogTitle>
            <DialogDescription>Provide card details and category.</DialogDescription>
          </DialogHeader>
          <form className="grid gap-4" onSubmit={saveCard}>
            <div className="grid gap-2">
              <Label>Images (max 3)</Label>
              <Input type="file" accept="image/*" multiple onChange={onPickImages} />
              {cardImages.length > 0 && (
                <div className="flex gap-2 mt-1">
                  {cardImages.map((src, i) => (
                    <img key={i} src={src} alt="preview" className="h-16 w-16 object-cover rounded-md border" />
                  ))}
                </div>
              )}
            </div>

            <div className="grid gap-2">
              <Label>Title</Label>
              <Input value={cardTitle} onChange={(e) => setCardTitle(e.target.value)} required />
            </div>

            <div className="grid gap-2">
              <Label>Description</Label>
              <Textarea value={cardDesc} onChange={(e) => setCardDesc(e.target.value)} />
            </div>

            <div className="grid gap-2">
              <Label>Category</Label>
              <Select onValueChange={(v) => setCardCat(v)} value={cardCat as any}>
                <SelectTrigger className="w-[200px]">
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  {categories.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name}
                    </SelectItem>
                  ))}
                  <SelectItem key="uncategorized" value={undefined as any}>
                    Uncategorized
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Prices per variant for the selected category */}
            <div className="grid gap-2">
              <Label>Prices</Label>
              <div className="grid gap-2">
                {(cardCat ? categoriesMap[cardCat]?.variants || [] : []).length > 0 ? (
                  (categoriesMap[cardCat!]?.variants || []).map((v) => (
                    <div key={v} className="grid grid-cols-2 gap-2">
                      <div className="py-2">{v}</div>
                      <Input type="number" min="0" step="0.01" value={cardPrices[v] ?? ''} onChange={(e) => setCardPrices((prev) => ({ ...prev, [v]: e.target.value }))} />
                    </div>
                  ))
                ) : (
                  <div className="grid grid-cols-2 gap-2">
                    <div className="py-2">Default</div>
                    <Input type="number" min="0" step="0.01" value={cardPrices['Default'] ?? ''} onChange={(e) => setCardPrices((prev) => ({ ...prev, ['Default']: e.target.value }))} />
                  </div>
                )}
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <Button type="button" variant="secondary" onClick={() => { setCardOpen(false); setEditingCard(null); }}>
                Cancel
              </Button>
              <Button type="submit">Save Card</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Category Dialog */}
      <Dialog open={catOpen} onOpenChange={setCatOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{editingCat ? "Edit Category" : "Add Category"}</DialogTitle>
            <DialogDescription>Categories help organize cards in the store. Add variants separated by comma (eg: Medium, Large)</DialogDescription>
          </DialogHeader>
          <form className="grid gap-4" onSubmit={(e) => { e.preventDefault(); saveCategory(); }}>
            <div className="grid gap-2">
              <Label>Name</Label>
              <Input value={catName} onChange={(e) => setCatName(e.target.value)} required />
            </div>
            <div className="grid gap-2">
              <Label>Variants (comma separated)</Label>
              <Input value={catVariantsText} onChange={(e) => setCatVariantsText(e.target.value)} placeholder="e.g. Medium, Large" />
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="secondary" onClick={() => setCatOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">Save</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
}
