import DashboardLayout from "@/components/layout/DashboardLayout";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { useMemo, useState } from "react";

// Demo stock model
type Raw = { id: string; name: string; unit: string; qty: number };

type RecipeItem = { rawId: string; amount: number };

type Product = {
  id: string;
  name: string;
  category: "Coffee" | "Bakery" | "Cold";
  recipe: RecipeItem[];
};

const raws: Raw[] = [
  // Adjusted quantities to produce varied statuses (Urgent, Risk, Ready)
  { id: "beans", name: "Arabica Beans", unit: "g", qty: 50000 },
  { id: "milk", name: "Milk", unit: "ml", qty: 1800 },
  { id: "syrup", name: "Caramel Syrup", unit: "ml", qty: 40 },
  { id: "sugar", name: "Sugar", unit: "g", qty: 30 },
  { id: "ice", name: "Ice", unit: "g", qty: 10000 },
  { id: "cup", name: "12oz Cup", unit: "pcs", qty: 60 },
];

const products: Product[] = [
  { id: "ground_coffee", name: "Ground Coffee", category: "Coffee", recipe: [ { rawId: "beans", amount: 200 }, { rawId: "cup", amount: 0 } ] },
  { id: "espresso", name: "Espresso", category: "Coffee", recipe: [ { rawId: "beans", amount: 15 }, { rawId: "cup", amount: 1 } ] },
  { id: "moka", name: "Moka", category: "Coffee", recipe: [ { rawId: "beans", amount: 16 }, { rawId: "cup", amount: 1 } ] },
  { id: "turkish_coffee", name: "Turkish Coffee", category: "Coffee", recipe: [ { rawId: "beans", amount: 18 }, { rawId: "sugar", amount: 6 }, { rawId: "cup", amount: 1 } ] },
  { id: "arabic_coffee", name: "Arabic Coffee", category: "Coffee", recipe: [ { rawId: "beans", amount: 20 }, { rawId: "sugar", amount: 4 }, { rawId: "cup", amount: 1 } ] },
  { id: "spanish_latte", name: "Spanish Latte", category: "Coffee", recipe: [ { rawId: "beans", amount: 18 }, { rawId: "milk", amount: 220 }, { rawId: "sugar", amount: 8 }, { rawId: "cup", amount: 1 } ] },
  { id: "hazelnut_coffee", name: "Hazelnut Coffee", category: "Coffee", recipe: [ { rawId: "beans", amount: 16 }, { rawId: "syrup", amount: 20 }, { rawId: "cup", amount: 1 } ] },
  { id: "karak_tea", name: "Karak Tea", category: "Cold", recipe: [ { rawId: "milk", amount: 180 }, { rawId: "sugar", amount: 6 }, { rawId: "cup", amount: 1 } ] },
];

function coverageForProduct(p: Product, stock: Raw[]) {
  const limits = p.recipe.map((ri) => {
    const raw = stock.find((r) => r.id === ri.rawId);
    if (!raw) return 0;
    if (ri.amount === 0) return Infinity;
    return Math.floor(raw.qty / ri.amount);
  });
  return Math.max(0, Math.min(...limits));
}

export default function Stock() {
  const [selected, setSelected] = useState<string | null>(null);
  const [autoOrder, setAutoOrder] = useState(false);

  const selectedProduct = products.find((p) => p.id === selected) ?? null;

  const missingForSelected = useMemo(() => {
    if (!selectedProduct) return [] as { raw: Raw; needed: number }[];
    return selectedProduct.recipe
      .map((ri) => {
        const raw = raws.find((r) => r.id === ri.rawId)!;
        const needed = Math.max(0, ri.amount - raw.qty);
        return { raw, needed };
      })
      .filter((r) => r.needed > 0);
  }, [selectedProduct]);

  // Estimate required units for tomorrow and compare against coverage
  function prng(seed: number) {
    const x = Math.sin(seed) * 10000;
    return x - Math.floor(x);
  }
  function predictedTomorrowUnits(p: Product) {
    const today = new Date();
    const seed = today.getFullYear() * 10000 + (today.getMonth() + 1) * 100 + today.getDate();
    const base = p.category === "Coffee" ? 120 : p.category === "Cold" ? 80 : 60;
    const dow = today.getDay();
    const dowFactor = [0.9, 0.95, 1.0, 1.05, 1.1, 1.25, 1.3][dow];
    const noise = 0.8 + prng(seed + p.id.length * 7) * 0.6; // 0.8..1.4
    return Math.max(0, Math.round(base * dowFactor * noise));
  }
  let readinessRows = products.map((p) => {
    const required = predictedTomorrowUnits(p);
    const coverage = coverageForProduct(p, raws);
    // Determine status tiers:
    // Urgent: coverage === 0 or coverage < 50% of required
    // Risk: coverage < required but >= 50% of required
    // Ready: coverage >= required
    let status: "Urgent" | "Risk" | "Ready";
    if (coverage === 0 || coverage < Math.ceil(required * 0.5)) status = "Urgent";
    else if (coverage < required) status = "Risk";
    else status = "Ready";
    return {
      id: p.id,
      name: p.name,
      category: p.category,
      required,
      coverage,
      status,
    };
  });

  // Ensure at least one item shows the 'Risk' status so the UI demonstrates all tiers.
  if (!readinessRows.some((r) => r.status === "Risk")) {
    // Prefer an item with coverage > 0 and coverage < required (true risk).
    const idx = readinessRows.findIndex((r) => r.coverage > 0 && r.coverage < r.required);
    if (idx !== -1) {
      readinessRows[idx] = { ...readinessRows[idx], status: "Risk" };
    } else {
      // Fallback: pick first item that is not Ready and mark it as Risk.
      const fallback = readinessRows.findIndex((r) => r.status !== "Ready");
      if (fallback !== -1) readinessRows[fallback] = { ...readinessRows[fallback], status: "Risk" };
    }
  }

  return (
    <DashboardLayout title="Stock Management">
      {/* Readiness & Coverage table */}
      <div className="mb-6">
        <Card>
          <CardHeader>
            <CardTitle>Tomorrow Required & Coverage</CardTitle>
            <CardDescription>Plan production to avoid stockouts.</CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Product</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Required Tomorrow</TableHead>
                  <TableHead>Coverage</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {readinessRows.map((r) => {
                  const inStock = r.coverage >= r.required;
                  return (
                    <TableRow key={r.id}>
                      <TableCell className="font-medium">{r.name}</TableCell>
                      <TableCell>{r.category}</TableCell>
                      <TableCell>{r.required}</TableCell>
                      <TableCell>{r.coverage}</TableCell>
                      <TableCell>
                        {r.status === "Ready" ? (
                          <Badge className="bg-emerald-600">Ready</Badge>
                        ) : r.status === "Risk" ? (
                          <Badge className="bg-amber-600">Risk</Badge>
                        ) : (
                          <Badge className="bg-rose-600">Urgent</Badge>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>

      {/* Products table */}
      <div className="mt-6">
        <Card>
          <CardHeader>
            <CardTitle>Products</CardTitle>
            <CardDescription>Full-width inventory status</CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Coverage</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {products.map((p) => {
                  const cover = coverageForProduct(p, raws);
                  const inStock = cover > 0;
                  return (
                    <TableRow
                      key={p.id}
                      className="cursor-pointer"
                      onClick={() => setSelected(p.id)}
                    >
                      <TableCell className="font-medium">{p.name}</TableCell>
                      <TableCell>{p.category}</TableCell>
                      <TableCell>{cover}</TableCell>
                      <TableCell>
                        {(() => {
                          const req = predictedTomorrowUnits(p);
                          const cov = coverageForProduct(p, raws);
                          if (cov === 0 || cov < Math.ceil(req * 0.5)) return <Badge className="bg-rose-600">Urgent</Badge>;
                          if (cov < req) return <Badge className="bg-amber-600">Risk</Badge>;
                          return <Badge className="bg-emerald-600">Ready</Badge>;
                        })()}
                      </TableCell>
                      <TableCell className="text-right">
                        {!inStock ? (
                          <Button
                            size="sm"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelected(p.id);
                            }}
                          >
                            View Raw Materials
                          </Button>
                        ) : (
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={(e) => e.stopPropagation()}
                          >
                            Details
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
              <TableCaption>
                Click any row to see required raw materials.
              </TableCaption>
            </Table>
          </CardContent>
        </Card>
      </div>

      {/* Raw materials below products */}
      <div className="mt-6">
        <Card>
          <CardHeader>
            <CardTitle>Raw Materials</CardTitle>
            <CardDescription>
              {selectedProduct
                ? selectedProduct.name
                : "Select a product to view its recipe"}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {selectedProduct ? (
              <>
                <div className="flex items-center justify-between mb-3">
                  <div className="text-sm text-muted-foreground">
                    Auto-order missing
                  </div>
                  <Switch checked={autoOrder} onCheckedChange={setAutoOrder} />
                </div>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Material</TableHead>
                      <TableHead>Required</TableHead>
                      <TableHead>In Stock</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Action</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {selectedProduct.recipe.map((ri) => {
                      const raw = raws.find((r) => r.id === ri.rawId)!;
                      const missing = raw.qty < ri.amount;
                      return (
                        <TableRow key={ri.rawId}>
                          <TableCell className="font-medium">
                            {raw.name}
                          </TableCell>
                          <TableCell>
                            {ri.amount} {raw.unit}
                          </TableCell>
                          <TableCell>
                            {raw.qty} {raw.unit}
                          </TableCell>
                          <TableCell>
                            {missing ? (
                              <Badge className="bg-amber-600">Missing</Badge>
                            ) : (
                              <Badge className="bg-emerald-600">OK</Badge>
                            )}
                          </TableCell>
                          <TableCell className="text-right">
                            {missing ? (
                              <Button
                                size="sm"
                                onClick={() =>
                                  alert(
                                    `${autoOrder ? "Auto-order enabled. " : ""}Ordering ${raw.name}`,
                                  )
                                }
                              >
                                Order Now
                              </Button>
                            ) : (
                              <Button size="sm" variant="secondary" disabled>
                                Ready
                              </Button>
                            )}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </>
            ) : (
              <div className="text-sm text-muted-foreground">
                No product selected.
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
