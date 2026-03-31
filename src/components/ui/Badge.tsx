type BadgeColor = "green" | "red" | "amber" | "zinc" | "blue";

const colorMap: Record<BadgeColor, string> = {
  green: "bg-green-100 text-green-700",
  red:   "bg-red-100 text-red-700",
  amber: "bg-amber-100 text-amber-700",
  zinc:  "bg-zinc-100 text-zinc-600",
  blue:  "bg-blue-100 text-blue-700",
};

export function Badge({
  children,
  color = "zinc",
}: {
  children: React.ReactNode;
  color?: BadgeColor;
}) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${colorMap[color]}`}
    >
      {children}
    </span>
  );
}
