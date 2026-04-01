import type { KitchenChef } from "@/services/kitchen";

interface Props {
  chefs: KitchenChef[];
  loading: boolean;
}

export function KitchenChefRoster({ chefs, loading }: Props) {
  const available = chefs.filter((c) => c.status === "AVAILABLE");
  const busy = chefs.filter((c) => c.status === "BUSY");

  return (
    <aside className="w-52 flex-shrink-0 flex flex-col bg-white border-r border-zinc-200 overflow-y-auto">
      <div className="px-4 py-4 border-b border-zinc-100">
        <h2 className="text-xs font-bold uppercase tracking-widest text-zinc-400">Chef Roster</h2>
        <p className="text-xs text-zinc-400 mt-0.5">
          {available.length} available · {busy.length} busy
        </p>
      </div>

      {loading ? (
        <div className="flex flex-1 items-center justify-center">
          <div className="h-6 w-6 animate-spin rounded-full border-2 border-zinc-200 border-t-amber-500" />
        </div>
      ) : (
        <div className="flex-1 px-3 py-3 space-y-4">
          {/* Available chefs */}
          {available.length > 0 && (
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-widest text-green-600 mb-2 px-1">
                Available ({available.length})
              </p>
              <div className="space-y-1.5">
                {available.map((chef) => (
                  <ChefCard key={chef.id} chef={chef} />
                ))}
              </div>
            </div>
          )}

          {/* Busy chefs */}
          {busy.length > 0 && (
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-widest text-amber-600 mb-2 px-1">
                Busy ({busy.length})
              </p>
              <div className="space-y-1.5">
                {busy.map((chef) => (
                  <ChefCard key={chef.id} chef={chef} />
                ))}
              </div>
            </div>
          )}

          {chefs.length === 0 && (
            <div className="flex h-24 items-center justify-center text-xs text-zinc-400 text-center px-2">
              No chefs on roster
            </div>
          )}
        </div>
      )}

      <div className="border-t border-zinc-100 px-4 py-3">
        <p className="text-[10px] text-zinc-400 text-center">
          Managed by Admin · /chefs
        </p>
      </div>
    </aside>
  );
}

function ChefCard({ chef }: { chef: KitchenChef }) {
  const initials = chef.name.split(" ").map((w) => w[0]).join("").slice(0, 2).toUpperCase();

  return (
    <div className={`rounded-xl border p-2.5 transition-all ${
      chef.status === "AVAILABLE"
        ? "border-green-200 bg-green-50"
        : "border-amber-200 bg-amber-50"
    }`}>
      <div className="flex items-center gap-2">
        <div className={`flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full text-xs font-bold ${
          chef.status === "AVAILABLE"
            ? "bg-green-200 text-green-800"
            : "bg-amber-200 text-amber-800"
        }`}>
          {initials}
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold text-zinc-800 truncate">{chef.name}</p>
          <div className="flex items-center gap-1 mt-0.5">
            <div className={`h-1.5 w-1.5 rounded-full ${
              chef.status === "AVAILABLE" ? "bg-green-500" : "bg-amber-500 animate-pulse"
            }`} />
            <span className={`text-[10px] font-medium ${
              chef.status === "AVAILABLE" ? "text-green-600" : "text-amber-600"
            }`}>
              {chef.status === "AVAILABLE" ? "Available" : `Busy · ${chef.activeOrders} item${chef.activeOrders !== 1 ? "s" : ""}`}
            </span>
          </div>
        </div>
      </div>

      {/* Current items */}
      {chef.currentItems.length > 0 && (
        <div className="mt-2 space-y-0.5">
          {chef.currentItems.map((item, i) => (
            <p key={i} className="text-[10px] text-amber-700 bg-amber-100 rounded px-1.5 py-0.5 truncate">
              🍳 {item}
            </p>
          ))}
        </div>
      )}
    </div>
  );
}
