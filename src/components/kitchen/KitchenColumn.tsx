import type { KitchenOrder } from "@/services/kitchen";
import { KitchenOrderCard } from "./KitchenOrderCard";

interface Props {
  title: string;
  status: "PENDING" | "IN_PROGRESS" | "DONE";
  orders: KitchenOrder[];
  onAccept: (id: string) => Promise<void>;
  onDone: (id: string) => Promise<void>;
  accentClass: string;
  emptyMessage: string;
}

export function KitchenColumn({ title, status, orders, onAccept, onDone, accentClass, emptyMessage }: Props) {
  return (
    <div className="flex flex-col min-h-0">
      {/* Column header */}
      <div className={`flex items-center gap-2 rounded-xl px-4 py-3 mb-4 ${accentClass}`}>
        <span className="text-sm font-bold text-white">{title}</span>
        <span className="ml-auto flex h-6 w-6 items-center justify-center rounded-full bg-white/25 text-xs font-bold text-white">
          {orders.length}
        </span>
      </div>

      {/* Orders list */}
      <div className="flex-1 overflow-y-auto space-y-3 pr-1">
        {orders.length === 0 ? (
          <div className="flex h-32 items-center justify-center rounded-xl border border-dashed border-zinc-200 bg-zinc-50 text-sm text-zinc-400">
            {emptyMessage}
          </div>
        ) : (
          orders.map((order) => (
            <KitchenOrderCard
              key={order.id}
              order={order}
              onAccept={onAccept}
              onDone={onDone}
            />
          ))
        )}
      </div>
    </div>
  );
}
