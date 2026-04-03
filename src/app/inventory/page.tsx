"use client";

import { useCallback, useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { inventoryApi, type InventoryItem, type InventoryBatch, type Equipment, type InventoryAlert } from "@/services/inventory";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";

// ── Helpers ───────────────────────────────────────────────────────────────────
function FieldError({ msg }: { msg?: string }) {
  return msg ? <p className="text-xs text-destructive mt-0.5">{msg}</p> : null;
}

function apiErr(err: unknown) {
  return (err as { response?: { data?: { message?: string } } })?.response?.data?.message ?? "Something went wrong";
}

// ── Add Item Modal ────────────────────────────────────────────────────────────
interface ItemFields { name: string; category: string; unit: string; minReorderLevel: number; isPerishable: boolean }

function AddItemModal({ onClose, onSaved }: { onClose: () => void; onSaved: () => void }) {
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<ItemFields>({
    defaultValues: { name: "", category: "", unit: "kg", minReorderLevel: 0, isPerishable: false },
  });

  const onSubmit = async (data: ItemFields) => {
    try {
      await inventoryApi.createItem(data);
      toast.success("Item added");
      onSaved(); onClose();
    } catch (err) { toast.error(apiErr(err)); }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm"
      onClick={(e) => e.target === e.currentTarget && onClose()}>
      <Card className="w-full max-w-sm shadow-xl">
        <CardHeader><CardTitle>Add Inventory Item</CardTitle></CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-3">
            <div>
              <label className="text-sm font-medium">Name *</label>
              <Input {...register("name", { required: "Required" })} placeholder="e.g. Flour" className="mt-1" />
              <FieldError msg={errors.name?.message} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-sm font-medium">Category *</label>
                <Input {...register("category", { required: "Required" })} placeholder="e.g. Dry Goods" className="mt-1" />
                <FieldError msg={errors.category?.message} />
              </div>
              <div>
                <label className="text-sm font-medium">Unit *</label>
                <Input {...register("unit", { required: "Required" })} placeholder="kg / L / pcs" className="mt-1" />
                <FieldError msg={errors.unit?.message} />
              </div>
            </div>
            <div>
              <label className="text-sm font-medium">Min Reorder Level</label>
              <Input type="number" min="0" step="0.1" {...register("minReorderLevel", { valueAsNumber: true })} className="mt-1" />
            </div>
            <div className="flex items-center gap-2">
              <input type="checkbox" id="perishable" {...register("isPerishable")} className="h-4 w-4 rounded border-border" />
              <label htmlFor="perishable" className="text-sm font-medium">Perishable (track expiry)</label>
            </div>
            <div className="flex gap-3 pt-1">
              <Button type="button" variant="outline" className="flex-1" onClick={onClose}>Cancel</Button>
              <Button type="submit" disabled={isSubmitting} className="flex-1 bg-amber-500 hover:bg-amber-600 text-white">
                {isSubmitting ? "Saving..." : "Add Item"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

// ── Add Batch Modal ───────────────────────────────────────────────────────────
interface BatchFields { itemId: string; lotNumber: string; quantity: number; unitCost: number; expirationDate: string }

function AddBatchModal({ items, onClose, onSaved }: { items: InventoryItem[]; onClose: () => void; onSaved: () => void }) {
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<BatchFields>({
    defaultValues: { itemId: "", lotNumber: "", quantity: 0, unitCost: 0, expirationDate: "" },
  });

  const onSubmit = async (data: BatchFields) => {
    try {
      await inventoryApi.createBatch({
        itemId: data.itemId,
        lotNumber: data.lotNumber || undefined,
        quantity: data.quantity,
        unitCost: data.unitCost || undefined,
        expirationDate: data.expirationDate || null,
      });
      toast.success("Batch added");
      onSaved(); onClose();
    } catch (err) { toast.error(apiErr(err)); }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm"
      onClick={(e) => e.target === e.currentTarget && onClose()}>
      <Card className="w-full max-w-sm shadow-xl">
        <CardHeader><CardTitle>Add Stock Batch</CardTitle></CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-3">
            <div>
              <label className="text-sm font-medium">Item *</label>
              <select {...register("itemId", { required: "Required" })}
                className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2 text-sm">
                <option value="">Select item</option>
                {items.map((i) => <option key={i.id} value={i.id}>{i.name} ({i.unit})</option>)}
              </select>
              <FieldError msg={errors.itemId?.message} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-sm font-medium">Lot Number</label>
                <Input {...register("lotNumber")} placeholder="Optional" className="mt-1" />
              </div>
              <div>
                <label className="text-sm font-medium">Quantity *</label>
                <Input type="number" min="0.001" step="0.001"
                  {...register("quantity", { required: "Required", valueAsNumber: true, min: 0.001 })} className="mt-1" />
                <FieldError msg={errors.quantity?.message} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-sm font-medium">Unit Cost</label>
                <Input type="number" min="0" step="0.01" {...register("unitCost", { valueAsNumber: true })} className="mt-1" />
              </div>
              <div>
                <label className="text-sm font-medium">Expiry Date</label>
                <Input type="date" {...register("expirationDate")} className="mt-1" />
              </div>
            </div>
            <div className="flex gap-3 pt-1">
              <Button type="button" variant="outline" className="flex-1" onClick={onClose}>Cancel</Button>
              <Button type="submit" disabled={isSubmitting} className="flex-1 bg-amber-500 hover:bg-amber-600 text-white">
                {isSubmitting ? "Saving..." : "Add Batch"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

// ── Adjust Stock Modal ────────────────────────────────────────────────────────
interface AdjustFields { batchId: string; quantity: number; type: "USE" | "SALE" | "DAMAGE" | "LOSS"; reason: string }

function AdjustStockModal({ items, onClose, onSaved }: { items: InventoryItem[]; onClose: () => void; onSaved: () => void }) {
  const [batches, setBatches] = useState<InventoryBatch[]>([]);
  const { register, handleSubmit, watch, formState: { errors, isSubmitting } } = useForm<AdjustFields>({
    defaultValues: { batchId: "", quantity: 0, type: "USE", reason: "" },
  });

  const selectedItem = watch("batchId");

  const loadBatches = async (itemId: string) => {
    if (!itemId) { setBatches([]); return; }
    try {
      const b = await inventoryApi.listBatches(itemId);
      setBatches(b.filter((x) => x.quantity > 0));
    } catch { setBatches([]); }
  };

  const onSubmit = async (data: AdjustFields) => {
    try {
      await inventoryApi.adjustStock({ batchId: data.batchId, quantity: data.quantity, type: data.type, reason: data.reason || undefined });
      toast.success("Stock adjusted");
      onSaved(); onClose();
    } catch (err) { toast.error(apiErr(err)); }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm"
      onClick={(e) => e.target === e.currentTarget && onClose()}>
      <Card className="w-full max-w-sm shadow-xl">
        <CardHeader><CardTitle>Adjust Stock</CardTitle></CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-3">
            <div>
              <label className="text-sm font-medium">Item</label>
              <select onChange={(e) => loadBatches(e.target.value)}
                className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2 text-sm">
                <option value="">Select item</option>
                {items.map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}
              </select>
            </div>
            <div>
              <label className="text-sm font-medium">Batch *</label>
              <select {...register("batchId", { required: "Required" })}
                className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2 text-sm">
                <option value="">Select batch</option>
                {batches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.lotNumber ? `Lot ${b.lotNumber}` : b.id.slice(0, 8)} — qty {b.quantity}
                    {b.expirationDate ? ` · exp ${new Date(b.expirationDate).toLocaleDateString()}` : ""}
                  </option>
                ))}
              </select>
              <FieldError msg={errors.batchId?.message} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-sm font-medium">Quantity *</label>
                <Input type="number" min="0.001" step="0.001"
                  {...register("quantity", { required: "Required", valueAsNumber: true, min: 0.001 })} className="mt-1" />
                <FieldError msg={errors.quantity?.message} />
              </div>
              <div>
                <label className="text-sm font-medium">Type</label>
                <select {...register("type")}
                  className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2 text-sm">
                  <option value="USE">Use (production)</option>
                  <option value="SALE">Sale</option>
                  <option value="DAMAGE">Damage</option>
                  <option value="LOSS">Loss</option>
                </select>
              </div>
            </div>
            <div>
              <label className="text-sm font-medium">Reason</label>
              <Input {...register("reason")} placeholder="Optional note" className="mt-1" />
            </div>
            <div className="flex gap-3 pt-1">
              <Button type="button" variant="outline" className="flex-1" onClick={onClose}>Cancel</Button>
              <Button type="submit" disabled={isSubmitting} className="flex-1 bg-amber-500 hover:bg-amber-600 text-white">
                {isSubmitting ? "Saving..." : "Adjust"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

// ── Add Equipment Modal ───────────────────────────────────────────────────────
function AddEquipmentModal({ onClose, onSaved }: { onClose: () => void; onSaved: () => void }) {
  const { register, handleSubmit, formState: { isSubmitting } } = useForm<{ name: string; serialNumber: string }>();

  const onSubmit = async (data: { name: string; serialNumber: string }) => {
    try {
      await inventoryApi.createEquipment({ name: data.name, serialNumber: data.serialNumber || undefined });
      toast.success("Equipment added");
      onSaved(); onClose();
    } catch (err) { toast.error(apiErr(err)); }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm"
      onClick={(e) => e.target === e.currentTarget && onClose()}>
      <Card className="w-full max-w-xs shadow-xl">
        <CardHeader><CardTitle>Add Equipment</CardTitle></CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-3">
            <div>
              <label className="text-sm font-medium">Name *</label>
              <Input {...register("name", { required: true })} placeholder="e.g. Oven #2" className="mt-1" />
            </div>
            <div>
              <label className="text-sm font-medium">Serial Number</label>
              <Input {...register("serialNumber")} placeholder="Optional" className="mt-1" />
            </div>
            <div className="flex gap-3 pt-1">
              <Button type="button" variant="outline" className="flex-1" onClick={onClose}>Cancel</Button>
              <Button type="submit" disabled={isSubmitting} className="flex-1 bg-amber-500 hover:bg-amber-600 text-white">
                {isSubmitting ? "Saving..." : "Add"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

// ── Page ──────────────────────────────────────────────────────────────────────
type Modal = "addItem" | "addBatch" | "adjustStock" | "addEquipment" | null;

export default function InventoryPage() {
  const { user, ready } = useRequireAuth();
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [equipment, setEquipment] = useState<Equipment[]>([]);
  const [alerts, setAlerts] = useState<InventoryAlert | null>(null);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState<Modal>(null);
  const isAdmin = user?.role === "ADMIN";

  const load = useCallback(async () => {
    try {
      const [itemsData, alertsData, eqData] = await Promise.all([
        inventoryApi.listItems(),
        inventoryApi.getAlerts(),
        inventoryApi.listEquipment(),
      ]);
      setItems(itemsData);
      setAlerts(alertsData);
      setEquipment(eqData);
    } catch {
      toast.error("Failed to load inventory");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (ready && user) load();
  }, [ready, user, load]);

  if (!ready || !user) return null;

  const lowStockCount = alerts?.lowStockItems.length ?? 0;
  const expiringCount = alerts?.expiringBatches.length ?? 0;

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Inventory</h1>
          <p className="text-sm text-muted-foreground mt-1">Stock levels, batches, equipment and alerts</p>
        </div>
        {isAdmin && (
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => setModal("adjustStock")}>Adjust Stock</Button>
            <Button variant="outline" size="sm" onClick={() => setModal("addBatch")}>+ Batch</Button>
            <Button className="bg-amber-500 hover:bg-amber-600 text-white" size="sm" onClick={() => setModal("addItem")}>+ Item</Button>
          </div>
        )}
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <Card>
          <CardContent className="pt-5">
            <p className="text-xs text-muted-foreground uppercase tracking-wide">Total Items</p>
            <p className="mt-1 text-3xl font-bold">{loading ? "—" : items.length}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <p className="text-xs text-muted-foreground uppercase tracking-wide">Low Stock</p>
            <p className={`mt-1 text-3xl font-bold ${lowStockCount > 0 ? "text-amber-600" : "text-green-600"}`}>
              {loading ? "—" : lowStockCount}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <p className="text-xs text-muted-foreground uppercase tracking-wide">Expiring Soon</p>
            <p className={`mt-1 text-3xl font-bold ${expiringCount > 0 ? "text-destructive" : "text-green-600"}`}>
              {loading ? "—" : expiringCount}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <p className="text-xs text-muted-foreground uppercase tracking-wide">Equipment</p>
            <p className="mt-1 text-3xl font-bold">{loading ? "—" : equipment.length}</p>
          </CardContent>
        </Card>
      </div>

      {/* Alerts */}
      {!loading && (lowStockCount > 0 || expiringCount > 0) && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {lowStockCount > 0 && (
            <Card className="border-amber-200 bg-amber-50">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm text-amber-800">⚠ Low Stock ({lowStockCount})</CardTitle>
              </CardHeader>
              <CardContent className="space-y-1">
                {alerts!.lowStockItems.map((item) => (
                  <div key={item.id} className="flex justify-between text-xs">
                    <span className="font-medium">{item.name}</span>
                    <span className="text-amber-700">{item.totalQuantity} / {item.minReorderLevel} min</span>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}
          {expiringCount > 0 && (
            <Card className="border-red-200 bg-red-50">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm text-destructive">🗓 Expiring Soon ({expiringCount})</CardTitle>
              </CardHeader>
              <CardContent className="space-y-1">
                {alerts!.expiringBatches.map((b) => (
                  <div key={b.id} className="flex justify-between text-xs">
                    <span className="font-medium">{b.itemName} {b.lotNumber && `(Lot ${b.lotNumber})`}</span>
                    <span className="text-destructive">{b.quantity} units · {new Date(b.expirationDate).toLocaleDateString()}</span>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {/* Items table */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <CardTitle className="text-sm">Stock Catalog</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {loading ? (
            <div className="space-y-2 p-4">
              {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-10 w-full" />)}
            </div>
          ) : items.length === 0 ? (
            <p className="p-6 text-center text-sm text-muted-foreground">No inventory items yet. Add your first item.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="border-b bg-muted/40">
                  <tr>
                    <th className="px-4 py-2 text-left font-medium text-muted-foreground">Item</th>
                    <th className="px-4 py-2 text-left font-medium text-muted-foreground">Category</th>
                    <th className="px-4 py-2 text-left font-medium text-muted-foreground">Stock</th>
                    <th className="px-4 py-2 text-left font-medium text-muted-foreground">Reorder At</th>
                    <th className="px-4 py-2 text-left font-medium text-muted-foreground">Next Expiry</th>
                    <th className="px-4 py-2 text-left font-medium text-muted-foreground">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {items.map((item) => (
                    <tr key={item.id} className="hover:bg-muted/20">
                      <td className="px-4 py-3">
                        <p className="font-medium">{item.name}</p>
                        {item.isPerishable && <p className="text-xs text-muted-foreground">Perishable</p>}
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">{item.category}</td>
                      <td className="px-4 py-3 font-semibold">
                        {item.totalQuantity} <span className="text-xs font-normal text-muted-foreground">{item.unit}</span>
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">{item.minReorderLevel} {item.unit}</td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {item.nextExpiry ? new Date(item.nextExpiry).toLocaleDateString() : "—"}
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant={item.isLowStock ? "destructive" : "default"}>
                          {item.isLowStock ? "Low Stock" : "OK"}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Equipment */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <CardTitle className="text-sm">Equipment</CardTitle>
          {isAdmin && (
            <Button size="sm" variant="outline" onClick={() => setModal("addEquipment")}>+ Add</Button>
          )}
        </CardHeader>
        <CardContent>
          {loading ? (
            <Skeleton className="h-16 w-full" />
          ) : equipment.length === 0 ? (
            <p className="text-sm text-muted-foreground">No equipment registered.</p>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {equipment.map((eq) => (
                <div key={eq.id} className="rounded-lg border px-4 py-3">
                  <p className="font-medium text-sm">{eq.name}</p>
                  {eq.serialNumber && <p className="text-xs text-muted-foreground">S/N: {eq.serialNumber}</p>}
                  <p className="text-xs text-muted-foreground mt-1">Maintenance cost: ${eq.totalMaintenanceCost.toFixed(2)}</p>
                  {eq.upcomingMaintenance && (
                    <Badge variant="destructive" className="mt-1 text-xs">
                      Due {new Date(eq.upcomingMaintenance.nextDueDate).toLocaleDateString()}
                    </Badge>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Modals */}
      {modal === "addItem" && <AddItemModal onClose={() => setModal(null)} onSaved={load} />}
      {modal === "addBatch" && <AddBatchModal items={items} onClose={() => setModal(null)} onSaved={load} />}
      {modal === "adjustStock" && <AdjustStockModal items={items} onClose={() => setModal(null)} onSaved={load} />}
      {modal === "addEquipment" && <AddEquipmentModal onClose={() => setModal(null)} onSaved={load} />}
    </div>
  );
}
