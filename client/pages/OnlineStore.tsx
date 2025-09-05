import React, { useEffect, useMemo, useState } from "react";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogTrigger } from "@/components/ui/dialog";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

type Category = { id: string; name: string };
type CardItem = { id: string; title: string; description?: string; categoryId?: string; price?: string; images?: string[] };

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
      { id: "c_coffee", name: "Coffee" },
      { id: "c_merch", name: "Merch" },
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

  // Card modal state
  const [cardOpen, setCardOpen] = useState(false);
  const [cardTitle, setCardTitle] = useState("");
  const [cardDesc, setCardDesc] = useState("");
  const [cardCat, setCardCat] = useState<string | undefined>(undefined);
  const [cardPrice, setCardPrice] = useState("");
  const [cardImages, setCardImages] = useState<string[]>([]);

  function openNewCategory() {
    setEditingCat(null);
    setCatName("");
    setCatOpen(true);
  }

  function saveCategory(e?: React.FormEvent) {
    if (e) e.preventDefault();
    const name = catName.trim();
    if (!name) return alert("Category name required");
    if (editingCat) {
      setCategories((prev) => prev.map((c) => (c.id === editingCat.id ? { ...c, name } : c)));
    } else {
      setCategories((prev) => [...prev, { id: uid("cat"), name }]);
    }
    setCatOpen(false);
  }

  function editCategory(c: Category) {
    setEditingCat(c);
    setCatName(c.name);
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

  function saveCard(e?: React.FormEvent) {
    if (e) e.preventDefault();
    if (!cardTitle.trim()) return alert("Title required");
    const newCard: CardItem = {
      id: uid("card"),
      title: cardTitle,
      description: cardDesc,
      categoryId: cardCat,
      price: cardPrice,
      images: cardImages,
    };
    setCards((prev) => [newCard, ...prev]);
    setCardOpen(false);
    // reset
    setCardTitle("");
    setCardDesc("");
    setCardCat(undefined);
    setCardPrice("");
    setCardImages([]);
  }

  const categoriesMap = useMemo(() => Object.fromEntries(categories.map((c) => [c.id, c])), [categories]);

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
                    <div>{c.name}</div>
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
              <Dialog open={cardOpen} onOpenChange={setCardOpen}>
                <DialogTrigger asChild>
                  <Button>Add Card</Button>
                </DialogTrigger>
                <DialogContent className="max-w-2xl">
                  <DialogHeader>
                    <DialogTitle>Add Card</DialogTitle>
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
                      <Select onValueChange={(v) => setCardCat(v)}>
                        <SelectTrigger className="w-[200px]">
                          <SelectValue placeholder="Select category" />
                        </SelectTrigger>
                        <SelectContent>
                          {categories.map((c) => (
                            <SelectItem key={c.id} value={c.id}>
                              {c.name}
                            </SelectItem>
                          ))}
                          <SelectItem key="uncategorized" value={undefined as any}>Uncategorized</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="grid gap-2">
                      <Label>Price</Label>
                      <Input type="number" min="0" step="0.01" value={cardPrice} onChange={(e) => setCardPrice(e.target.value)} />
                    </div>
                    <div className="flex justify-end gap-2">
                      <Button type="button" variant="secondary" onClick={() => setCardOpen(false)}>
                        Cancel
                      </Button>
                      <Button type="submit">Save Card</Button>
                    </div>
                  </form>
                </DialogContent>
              </Dialog>

              <Button variant="secondary" onClick={() => { navigator.clipboard?.writeText(JSON.stringify(cards)); alert("Copied cards JSON to clipboard"); }}>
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
                    <div>
                      <div className="font-semibold">{card.title}</div>
                      <div className="text-sm text-muted-foreground">{card.description}</div>
                      <div className="text-xs mt-2">{card.price ? `$${card.price}` : ""} · {card.categoryId ? categoriesMap[card.categoryId]?.name ?? "" : "Uncategorized"}</div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </div>

      {/* Category Dialog */}
      <Dialog open={catOpen} onOpenChange={setCatOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{editingCat ? "Edit Category" : "Add Category"}</DialogTitle>
            <DialogDescription>Categories help organize cards in the store.</DialogDescription>
          </DialogHeader>
          <form className="grid gap-4" onSubmit={(e) => { e.preventDefault(); saveCategory(); }}>
            <div className="grid gap-2">
              <Label>Name</Label>
              <Input value={catName} onChange={(e) => setCatName(e.target.value)} required />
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
