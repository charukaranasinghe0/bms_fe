"use client";

import { useCallback, useEffect, useState } from "react";
import { useForm, useFieldArray, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import {
  tierEngineApi,
  type LoyaltyTier,
  type LoyaltySettings,
} from "@/services/tierEngine";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Spinner } from "@/components/ui/Spinner";
import { setCurrency } from "@/utils/format";

// ── Zod schema — mirrors backend validateContinuousRanges exactly ─────────────

const perksSchema = z.object({
  free_coffee:       z.boolean().optional(),
  birthday_discount: z.number().min(0).max(100).optional(),
});

const tierRowSchema = z.object({
  id:              z.string().optional(),
  name:            z.string().min(1, "Name required"),
  minPoints:       z.number().int().min(0),
  maxPoints:       z.number().int().min(0).nullable(),
  pointMultiplier: z.number().min(0.1, "Multiplier must be > 0"),
  perksConfig:     perksSchema,
});

const formSchema = z.object({
  tiers: z.array(tierRowSchema),
}).superRefine(({ tiers }, ctx) => {
  if (tiers.length === 0) return;

  const sorted = [...tiers].map((t, i) => ({ ...t, _idx: i }))
    .sort((a, b) => a.minPoints - b.minPoints);

  // Must start at 0
  if (sorted[0].minPoints !== 0) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: [`tiers`, sorted[0]._idx, "minPoints"],
      message: "The lowest tier must start at 0",
    });
  }

  for (let i = 0; i < sorted.length; i++) {
    const cur  = sorted[i];
    const next = sorted[i + 1];

    // Only last tier may have null maxPoints
    if (cur.maxPoints === null && next !== undefined) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: [`tiers`, cur._idx, "maxPoints"],
        message: "Only the highest tier may have an open-ended range",
      });
    }

    // maxPoints >= minPoints
    if (cur.maxPoints !== null && cur.maxPoints < cur.minPoints) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: [`tiers`, cur._idx, "maxPoints"],
        message: `Max must be ≥ min (${cur.minPoints})`,
      });
    }

    if (next) {
      // No gaps
      if (cur.maxPoints !== null && next.minPoints !== cur.maxPoints + 1) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: [`tiers`, next._idx, "minPoints"],
          message: `Gap: must start at ${cur.maxPoints + 1} (after "${cur.name}" ends at ${cur.maxPoints})`,
        });
      }
      // No overlaps
      if (cur.maxPoints !== null && next.minPoints <= cur.maxPoints) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: [`tiers`, next._idx, "minPoints"],
          message: `Overlap with "${cur.name}" (ends at ${cur.maxPoints})`,
        });
      }
    }
  }
});

type FormValues = z.infer<typeof formSchema>;

// ── Settings form ─────────────────────────────────────────────────────────────

const settingsSchema = z.object({
  pointsPerCurrencyUnit: z.number().min(0.01),
  redemptionThreshold:   z.number().int().min(1),
  redemptionValue:       z.number().min(0.01),
  currencyCode:          z.string().min(1),
  currencySymbol:        z.string().min(1),
});

type SettingsValues = z.infer<typeof settingsSchema>;

// ── Helpers ───────────────────────────────────────────────────────────────────

function FieldError({ msg }: { msg?: string }) {
  return msg ? <p className="text-xs text-destructive mt-0.5">{msg}</p> : null;
}

function apiErr(err: unknown) {
  return (err as { response?: { data?: { message?: string } } })?.response?.data?.message
    ?? (err as Error)?.message
    ?? "Something went wrong";
}

const TIER_COLORS = [
  "border-amber-300 bg-amber-50",
  "border-blue-300 bg-blue-50",
  "border-purple-300 bg-purple-50",
  "border-green-300 bg-green-50",
  "border-rose-300 bg-rose-50",
];

// ── Settings Panel ────────────────────────────────────────────────────────────

function SettingsPanel({ settings, onSaved }: { settings: LoyaltySettings; onSaved: () => void }) {
  const {
    register, handleSubmit,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<SettingsValues>({
    resolver: zodResolver(settingsSchema),
    defaultValues: {
      pointsPerCurrencyUnit: Number(settings.pointsPerCurrencyUnit),
      redemptionThreshold:   settings.redemptionThreshold,
      redemptionValue:       Number(settings.redemptionValue),
      currencyCode:          settings.currencyCode,
      currencySymbol:        settings.currencySymbol,
    },
  });

  const onSubmit = async (data: SettingsValues) => {
    try {
      await tierEngineApi.updateSettings({
        pointsPerCurrencyUnit: String(data.pointsPerCurrencyUnit),
        redemptionThreshold:   data.redemptionThreshold,
        redemptionValue:       String(data.redemptionValue),
        currencyCode:          data.currencyCode,
        currencySymbol:        data.currencySymbol,
      });
      setCurrency(data.currencySymbol, data.currencyCode);
      toast.success("Settings saved");
      onSaved();
    } catch (err) { toast.error(apiErr(err)); }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Global Loyalty Settings</CardTitle>
        <CardDescription>Points earning rate and redemption rules</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          {/* Currency — system-wide */}
          <div>
            <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">System Currency</label>
            <p className="text-xs text-muted-foreground mb-2">Used across POS, receipts, and loyalty discounts</p>
            <div className="flex items-center gap-3">
              <div>
                <label className="text-xs text-muted-foreground">Symbol</label>
                <Input {...register("currencySymbol")} placeholder="$" className="mt-0.5 w-20" />
                <FieldError msg={errors.currencySymbol?.message} />
              </div>
              <div>
                <label className="text-xs text-muted-foreground">Code</label>
                <Input {...register("currencyCode")} placeholder="USD" className="mt-0.5 w-24" />
                <FieldError msg={errors.currencyCode?.message} />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
            <div>
              <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Pts per currency unit</label>
              <Input type="number" step="0.1" min="0.1" {...register("pointsPerCurrencyUnit", { valueAsNumber: true })} className="mt-1" />
              <FieldError msg={errors.pointsPerCurrencyUnit?.message} />
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Redeem threshold (pts)</label>
              <Input type="number" min="1" {...register("redemptionThreshold", { valueAsNumber: true })} className="mt-1" />
              <FieldError msg={errors.redemptionThreshold?.message} />
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Redeem value (currency)</label>
              <Input type="number" step="0.01" min="0.01" {...register("redemptionValue", { valueAsNumber: true })} className="mt-1" />
              <FieldError msg={errors.redemptionValue?.message} />
            </div>
          </div>
          <Button type="submit" disabled={isSubmitting || !isDirty} className="bg-amber-500 hover:bg-amber-600 text-white">
            {isSubmitting ? "Saving..." : "Save Settings"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

// ── Tier Row ──────────────────────────────────────────────────────────────────

interface TierRowProps {
  index: number;
  isLast: boolean;
  form: ReturnType<typeof useForm<FormValues>>;
  onRemove: () => void;
  canDelete: boolean;
}

function TierRow({ index, isLast, form, onRemove, canDelete }: TierRowProps) {
  const { register, control, watch, formState: { errors } } = form;
  const tierErrors = errors.tiers?.[index];
  const colorClass = TIER_COLORS[index % TIER_COLORS.length];

  return (
    <div className={`rounded-xl border-2 p-4 space-y-3 ${colorClass}`}>
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
            Tier {index + 1}
          </span>
          {isLast && (
            <Badge variant="outline" className="text-xs">Top tier (open-ended)</Badge>
          )}
        </div>
        {canDelete && (
          <Button type="button" size="sm" variant="destructive" onClick={onRemove}>
            Remove
          </Button>
        )}
      </div>

      {/* Core fields */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="sm:col-span-2">
          <label className="text-xs font-medium">Tier Name *</label>
          <Input {...register(`tiers.${index}.name`)} placeholder="e.g. Gold" className="mt-1" />
          <FieldError msg={tierErrors?.name?.message} />
        </div>
        <div>
          <label className="text-xs font-medium">Min Points *</label>
          <Input
            type="number" min="0"
            {...register(`tiers.${index}.minPoints`, { valueAsNumber: true })}
            className="mt-1"
          />
          <FieldError msg={tierErrors?.minPoints?.message} />
        </div>
        <div>
          <label className="text-xs font-medium">
            Max Points {isLast ? <span className="text-muted-foreground">(leave blank = ∞)</span> : "*"}
          </label>
          <Controller
            control={control}
            name={`tiers.${index}.maxPoints`}
            render={({ field }) => (
              <Input
                type="number" min="0"
                value={field.value ?? ""}
                onChange={(e) => field.onChange(e.target.value === "" ? null : parseInt(e.target.value))}
                placeholder={isLast ? "∞" : "e.g. 499"}
                className="mt-1"
              />
            )}
          />
          <FieldError msg={tierErrors?.maxPoints?.message} />
        </div>
        <div>
          <label className="text-xs font-medium">Points Multiplier *</label>
          <Input
            type="number" step="0.1" min="0.1"
            {...register(`tiers.${index}.pointMultiplier`, { valueAsNumber: true })}
            placeholder="e.g. 1.5"
            className="mt-1"
          />
          <FieldError msg={tierErrors?.pointMultiplier?.message} />
        </div>
      </div>

      {/* Perks editor */}
      <div className="rounded-lg border bg-white/60 p-3 space-y-2">
        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Perks</p>
        <div className="flex flex-wrap gap-4">
          <label className="flex items-center gap-2 text-sm cursor-pointer">
            <input
              type="checkbox"
              {...register(`tiers.${index}.perksConfig.free_coffee`)}
              className="h-4 w-4 rounded border-border"
            />
            ☕ Free daily coffee
          </label>
          <div className="flex items-center gap-2">
            <label className="text-sm whitespace-nowrap">🎂 Birthday discount</label>
            <Input
              type="number" min="0" max="100" step="1"
              {...register(`tiers.${index}.perksConfig.birthday_discount`, { valueAsNumber: true })}
              placeholder="0"
              className="w-20"
            />
            <span className="text-sm text-muted-foreground">%</span>
          </div>
        </div>
      </div>

      {/* Range preview */}
      {(() => {
        const min = watch(`tiers.${index}.minPoints`);
        const max = watch(`tiers.${index}.maxPoints`);
        const mult = watch(`tiers.${index}.pointMultiplier`);
        return (
          <p className="text-xs text-muted-foreground">
            Range: <strong>{min ?? "?"} – {max ?? "∞"} pts</strong> · Multiplier: <strong>{mult ?? "?"}×</strong>
          </p>
        );
      })()}
    </div>
  );
}

// ── Page ──────────────────────────────────────────────────────────────────────

export default function TierBuilderPage() {
  const { user, ready } = useRequireAuth();
  const isAdmin = user?.role === "ADMIN";

  const [tiers, setTiers]       = useState<LoyaltyTier[]>([]);
  const [settings, setSettings] = useState<LoyaltySettings | null>(null);
  const [loading, setLoading]   = useState(true);
  const [saving, setSaving]     = useState(false);
  const [recalculating, setRecalculating] = useState(false);
  const [deleteTarget, setDeleteTarget]   = useState<LoyaltyTier | null>(null);

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: { tiers: [] },
    mode: "onChange",
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "tiers",
  });

  const load = useCallback(async () => {
    try {
      const [t, s] = await Promise.all([tierEngineApi.listTiers(), tierEngineApi.getSettings()]);
      setTiers(t);
      setSettings(s);
      form.reset({
        tiers: t.map((tier) => ({
          id:              tier.id,
          name:            tier.name,
          minPoints:       tier.minPoints,
          maxPoints:       tier.maxPoints,
          pointMultiplier: Number(tier.pointMultiplier),
          perksConfig: {
            free_coffee:       (tier.perksConfig as { free_coffee?: boolean }).free_coffee ?? false,
            birthday_discount: (tier.perksConfig as { birthday_discount?: number }).birthday_discount ?? 0,
          },
        })),
      });
    } catch { toast.error("Failed to load tier configuration"); }
    finally { setLoading(false); }
  }, [form]);

  useEffect(() => { if (ready && user) load(); }, [ready, user, load]);

  const handleSaveAll = async (values: FormValues) => {
    setSaving(true);
    try {
      const existing = new Map(tiers.map((t) => [t.id, t]));
      const submitted = values.tiers;

      // Determine creates vs updates
      const toCreate = submitted.filter((t) => !t.id || !existing.has(t.id));
      const toUpdate = submitted.filter((t) => t.id && existing.has(t.id));
      const submittedIds = new Set(submitted.map((t) => t.id).filter(Boolean));
      const toDelete = tiers.filter((t) => !submittedIds.has(t.id));

      // Execute in order: deletes first, then updates, then creates
      for (const t of toDelete) {
        await tierEngineApi.deleteTier(t.id);
      }
      for (const t of toUpdate) {
        await tierEngineApi.updateTier(t.id!, {
          name:            t.name,
          minPoints:       t.minPoints,
          maxPoints:       t.maxPoints,
          pointMultiplier: t.pointMultiplier,
          perksConfig:     t.perksConfig,
        });
      }
      for (const t of toCreate) {
        await tierEngineApi.createTier({
          name:            t.name,
          minPoints:       t.minPoints,
          maxPoints:       t.maxPoints,
          pointMultiplier: t.pointMultiplier,
          perksConfig:     t.perksConfig,
        });
      }

      toast.success("Tier configuration saved");
      await load();
    } catch (err) {
      toast.error(apiErr(err));
    } finally {
      setSaving(false);
    }
  };

  const handleAddTier = () => {
    const currentTiers = form.getValues("tiers");
    const lastTier = currentTiers[currentTiers.length - 1];

    // Auto-fill minPoints = lastTier.maxPoints + 1 if possible
    const newMin = lastTier?.maxPoints != null ? lastTier.maxPoints + 1 : 0;

    // Close the previous last tier's maxPoints if it was open-ended
    if (lastTier && lastTier.maxPoints === null && currentTiers.length > 0) {
      const suggestedMax = newMin - 1;
      form.setValue(`tiers.${currentTiers.length - 1}.maxPoints`, suggestedMax);
    }

    append({
      name:            "",
      minPoints:       newMin,
      maxPoints:       null,
      pointMultiplier: 1.0,
      perksConfig:     { free_coffee: false, birthday_discount: 0 },
    });
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    try {
      const result = await tierEngineApi.deleteTier(deleteTarget.id);
      toast.success(`"${result.deleted}" deleted. ${result.affectedCustomers} customers recalculated.`);
      setDeleteTarget(null);
      await load();
    } catch (err) {
      toast.error(apiErr(err));
      setDeleteTarget(null);
    }
  };

  const handleRecalculate = async () => {
    setRecalculating(true);
    try {
      const result = await tierEngineApi.recalculate();
      toast.success(`${result.recalculated} customer tiers recalculated`);
    } catch (err) { toast.error(apiErr(err)); }
    finally { setRecalculating(false); }
  };

  if (!ready || !user) return null;

  if (!isAdmin) {
    return (
      <div className="p-6">
        <p className="text-muted-foreground">Admin access required.</p>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6 max-w-5xl">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold">Tier Engine Builder</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Define N tiers with continuous, non-overlapping point ranges. Changes are validated before saving.
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={handleRecalculate}
          disabled={recalculating}
        >
          {recalculating ? <Spinner className="h-4 w-4 mr-1" /> : "↺"} Recalculate All
        </Button>
      </div>

      {loading ? (
        <div className="flex h-40 items-center justify-center"><Spinner /></div>
      ) : (
        <>
          {/* Settings */}
          {settings && <SettingsPanel settings={settings} onSaved={load} />}

          {/* Tier builder */}
          <form onSubmit={form.handleSubmit(handleSaveAll)} className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold">
                Tier Ranges
                <span className="ml-2 text-xs font-normal text-muted-foreground">
                  ({fields.length} tier{fields.length !== 1 ? "s" : ""})
                </span>
              </h2>
              <Button
                type="button"
                onClick={handleAddTier}
                className="bg-amber-500 hover:bg-amber-600 text-white"
              >
                + Add Tier
              </Button>
            </div>

            {/* Global form error (range validation) */}
            {form.formState.errors.tiers?.root?.message && (
              <div className="rounded-lg border border-destructive bg-destructive/10 px-4 py-2 text-sm text-destructive">
                {form.formState.errors.tiers.root.message}
              </div>
            )}

            {fields.length === 0 ? (
              <div className="flex h-32 items-center justify-center rounded-xl border border-dashed text-sm text-muted-foreground">
                No tiers configured. Click "Add Tier" to start.
              </div>
            ) : (
              <div className="space-y-3">
                {fields.map((field, index) => (
                  <TierRow
                    key={field.id}
                    index={index}
                    isLast={index === fields.length - 1}
                    form={form}
                    onRemove={() => remove(index)}
                    canDelete={fields.length > 1}
                  />
                ))}
              </div>
            )}

            {/* Range continuity visualizer */}
            {fields.length > 0 && (
              <div className="rounded-lg border bg-muted/30 p-3">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-2">
                  Range Map
                </p>
                <div className="flex flex-wrap gap-1 items-center text-xs">
                  {form.watch("tiers")
                    .slice()
                    .sort((a, b) => (a.minPoints ?? 0) - (b.minPoints ?? 0))
                    .map((t, i) => (
                      <span key={i} className="flex items-center gap-1">
                        <span className={`rounded px-2 py-0.5 font-medium ${TIER_COLORS[i % TIER_COLORS.length]}`}>
                          {t.name || `Tier ${i + 1}`}: {t.minPoints ?? "?"}–{t.maxPoints ?? "∞"}
                        </span>
                        {i < form.watch("tiers").length - 1 && (
                          <span className="text-muted-foreground">→</span>
                        )}
                      </span>
                    ))}
                </div>
              </div>
            )}

            <div className="flex gap-3 pt-2">
              <Button
                type="submit"
                disabled={saving || !form.formState.isValid}
                className="bg-amber-500 hover:bg-amber-600 text-white px-8"
              >
                {saving ? <><Spinner className="h-4 w-4 mr-2" />Saving...</> : "Save All Tiers"}
              </Button>
              <Button type="button" variant="outline" onClick={load} disabled={saving}>
                Reset
              </Button>
            </div>
          </form>

          {/* Existing tiers summary table */}
          {tiers.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Active Tiers (saved)</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {tiers.map((tier, i) => (
                    <div
                      key={tier.id}
                      className={`flex items-center justify-between rounded-lg border px-4 py-2 ${TIER_COLORS[i % TIER_COLORS.length]}`}
                    >
                      <div className="flex items-center gap-3">
                        <span className="font-semibold text-sm">{tier.name}</span>
                        <span className="text-xs text-muted-foreground">
                          {tier.minPoints}–{tier.maxPoints ?? "∞"} pts
                        </span>
                        <Badge variant="outline" className="text-xs">
                          {Number(tier.pointMultiplier)}× pts
                        </Badge>
                        {(tier.perksConfig as { free_coffee?: boolean }).free_coffee && (
                          <span className="text-xs">☕ Free coffee</span>
                        )}
                        {(tier.perksConfig as { birthday_discount?: number }).birthday_discount ? (
                          <span className="text-xs">
                            🎂 {(tier.perksConfig as { birthday_discount?: number }).birthday_discount}% birthday
                          </span>
                        ) : null}
                      </div>
                      <Button
                        size="sm"
                        variant="destructive"
                        disabled={tiers.length <= 1}
                        onClick={() => setDeleteTarget(tier)}
                      >
                        Delete
                      </Button>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </>
      )}

      <ConfirmDialog
        open={!!deleteTarget}
        title={`Delete tier "${deleteTarget?.name}"?`}
        description="Customers in this tier will be automatically reassigned to the correct tier based on remaining rules. This cannot be undone."
        confirmLabel="Delete Tier"
        destructive
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
