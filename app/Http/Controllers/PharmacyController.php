<?php

namespace App\Http\Controllers;

use App\Models\Ordonnance;
use App\Models\PharmacyDispensation;
use App\Models\PharmacyProduct;
use App\Models\PharmacyStockMovement;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;

class PharmacyController extends Controller
{
    public function expiredProducts(Request $request): JsonResponse
    {
        $soonDays = max(1, min(365, (int) $request->query('soon_days', 30)));
        $today = now()->startOfDay();
        $soonLimit = now()->addDays($soonDays)->endOfDay();

        $expired = PharmacyProduct::query()
            ->where('is_active', true)
            ->whereNotNull('expiration_date')
            ->whereDate('expiration_date', '<', $today)
            ->orderBy('expiration_date')
            ->get();

        $soonToExpire = PharmacyProduct::query()
            ->where('is_active', true)
            ->whereNotNull('expiration_date')
            ->whereDate('expiration_date', '>=', $today)
            ->whereDate('expiration_date', '<=', $soonLimit)
            ->orderBy('expiration_date')
            ->get();

        return response()->json([
            'expired' => $expired,
            'soon_to_expire' => $soonToExpire,
            'soon_days' => $soonDays,
        ]);
    }

    public function products(Request $request): JsonResponse
    {
        $search = trim((string) $request->query('search', ''));
        $category = trim((string) $request->query('category', ''));
        $activeOnly = $request->query('active_only', '1') === '1';

        $query = PharmacyProduct::query();

        if ($activeOnly) {
            $query->where('is_active', true);
        }

        if ($search !== '') {
            $query->where(function ($nested) use ($search): void {
                $nested->where('name', 'like', "%{$search}%")
                    ->orWhere('sku', 'like', "%{$search}%");
            });
        }

        if ($category !== '') {
            $query->where('category', $category);
        }

        $products = $query
            ->orderBy('name')
            ->get()
            ->map(function (PharmacyProduct $product): array {
                return [
                    'id' => $product->id,
                    'sku' => $product->sku,
                    'name' => $product->name,
                    'category' => $product->category,
                    'unit' => $product->unit,
                    'description' => $product->description,
                    'batch_number' => $product->batch_number,
                    'expiration_date' => optional($product->expiration_date)?->toDateString(),
                    'current_stock' => $product->current_stock,
                    'min_stock' => $product->min_stock,
                    'max_stock' => $product->max_stock,
                    'is_active' => $product->is_active,
                    'is_low_stock' => $product->is_low_stock,
                ];
            });

        return response()->json([
            'data' => $products,
            'total' => $products->count(),
        ]);
    }

    public function createProduct(Request $request): JsonResponse
    {
        $this->ensurePharmacyManager($request);

        $validated = $request->validate([
            'sku' => ['required', 'string', 'max:80', 'unique:pharmacy_products,sku'],
            'name' => ['required', 'string', 'max:180'],
            'category' => ['nullable', 'string', 'max:120'],
            'unit' => ['required', 'string', 'max:30'],
            'description' => ['nullable', 'string', 'max:4000'],
            'batch_number' => ['nullable', 'string', 'max:120'],
            'expiration_date' => ['nullable', 'date'],
            'current_stock' => ['nullable', 'numeric', 'min:0'],
            'min_stock' => ['required', 'numeric', 'min:0'],
            'max_stock' => ['nullable', 'numeric', 'gte:min_stock'],
        ]);

        $product = PharmacyProduct::create([
            ...$validated,
            'current_stock' => (float) ($validated['current_stock'] ?? 0),
            'is_active' => true,
        ]);

        return response()->json([
            'message' => 'Produit pharmacie cree avec succes.',
            'data' => $product,
        ], 201);
    }

    public function updateProduct(Request $request, int $id): JsonResponse
    {
        $this->ensurePharmacyManager($request);

        $product = PharmacyProduct::findOrFail($id);

        $validated = $request->validate([
            'name' => ['sometimes', 'string', 'max:180'],
            'category' => ['nullable', 'string', 'max:120'],
            'unit' => ['sometimes', 'string', 'max:30'],
            'description' => ['nullable', 'string', 'max:4000'],
            'batch_number' => ['nullable', 'string', 'max:120'],
            'expiration_date' => ['nullable', 'date'],
            'min_stock' => ['sometimes', 'numeric', 'min:0'],
            'max_stock' => ['nullable', 'numeric'],
            'is_active' => ['sometimes', 'boolean'],
        ]);

        if (isset($validated['max_stock']) && isset($validated['min_stock']) && (float) $validated['max_stock'] < (float) $validated['min_stock']) {
            return response()->json(['message' => 'max_stock doit etre superieur ou egal a min_stock.'], 422);
        }

        $product->update($validated);

        return response()->json([
            'message' => 'Produit mis a jour avec succes.',
            'data' => $product,
        ]);
    }

    public function movements(Request $request): JsonResponse
    {
        $productId = (int) $request->query('product_id', 0);
        $type = trim((string) $request->query('movement_type', ''));
        $perPage = max(1, min(200, (int) $request->query('per_page', 20)));

        $query = PharmacyStockMovement::query()
            ->with(['product:id,sku,name,unit', 'performer:id,name,email'])
            ->latest('created_at');

        if ($productId > 0) {
            $query->where('product_id', $productId);
        }

        if ($type !== '') {
            $query->where('movement_type', $type);
        }

        return response()->json($query->paginate($perPage));
    }

    public function createMovement(Request $request): JsonResponse
    {
        $this->ensurePharmacyManager($request);

        $validated = $request->validate([
            'product_id' => ['required', 'integer', 'exists:pharmacy_products,id'],
            'movement_type' => ['required', 'in:in,out,adjustment'],
            'quantity' => ['nullable', 'numeric', 'gt:0'],
            'quantity_change' => ['nullable', 'numeric'],
            'reason' => ['nullable', 'string', 'max:255'],
            'reference_type' => ['nullable', 'string', 'max:100'],
            'reference_id' => ['nullable', 'integer'],
        ]);

        $actor = $request->user();

        $movement = DB::transaction(function () use ($validated, $actor): PharmacyStockMovement {
            $product = PharmacyProduct::query()->lockForUpdate()->findOrFail($validated['product_id']);

            $type = $validated['movement_type'];
            if ($type === 'adjustment') {
                $change = (float) ($validated['quantity_change'] ?? 0);
                if ($change == 0.0) {
                    abort(response()->json(['message' => 'quantity_change ne peut pas etre zero pour adjustment.'], 422));
                }

                return $this->applyAdjustment(
                    product: $product,
                    change: $change,
                    performedBy: $actor?->id,
                    reason: $validated['reason'] ?? null,
                    referenceType: $validated['reference_type'] ?? null,
                    referenceId: $validated['reference_id'] ?? null,
                    meta: ['source' => 'pharmacy_module', 'adjustment' => true],
                );
            }

            $quantity = (float) ($validated['quantity'] ?? 0);
            if ($quantity <= 0) {
                abort(response()->json(['message' => 'quantity est requise et doit etre positive.'], 422));
            }

            return $this->applyMovement(
                product: $product,
                movementType: $type,
                quantity: $quantity,
                performedBy: $actor?->id,
                reason: $validated['reason'] ?? null,
                referenceType: $validated['reference_type'] ?? null,
                referenceId: $validated['reference_id'] ?? null,
                meta: ['source' => 'pharmacy_module'],
            );
        });

        return response()->json([
            'message' => 'Mouvement stock enregistre avec succes.',
            'data' => $movement->load(['product:id,sku,name,current_stock', 'performer:id,name']),
        ], 201);
    }

    public function lowStockAlerts(): JsonResponse
    {
        $alerts = PharmacyProduct::query()
            ->where('is_active', true)
            ->whereColumn('current_stock', '<=', 'min_stock')
            ->orderBy('current_stock')
            ->get()
            ->map(function (PharmacyProduct $product): array {
                return [
                    'product_id' => $product->id,
                    'sku' => $product->sku,
                    'name' => $product->name,
                    'unit' => $product->unit,
                    'current_stock' => $product->current_stock,
                    'min_stock' => $product->min_stock,
                    'shortage' => max(0, $product->min_stock - $product->current_stock),
                ];
            });

        return response()->json([
            'data' => $alerts,
            'total' => $alerts->count(),
        ]);
    }

    public function stockIn(Request $request): JsonResponse
    {
        $this->ensurePharmacyManager($request);

        $validated = $request->validate([
            'product_id' => ['required', 'integer', 'exists:pharmacy_products,id'],
            'quantity' => ['required', 'numeric', 'gt:0'],
            'reason' => ['nullable', 'string', 'max:255'],
        ]);

        $movement = DB::transaction(function () use ($validated, $request): PharmacyStockMovement {
            $product = PharmacyProduct::query()->lockForUpdate()->findOrFail($validated['product_id']);

            return $this->applyMovement(
                product: $product,
                movementType: 'in',
                quantity: (float) $validated['quantity'],
                performedBy: $request->user()?->id,
                reason: $validated['reason'] ?? 'Entree stock',
                referenceType: 'manual_stock_in',
                referenceId: null,
                meta: ['source' => 'stock_in_endpoint'],
            );
        });

        return response()->json([
            'message' => 'Entree de stock enregistree.',
            'data' => $movement->load(['product:id,sku,name,current_stock', 'performer:id,name']),
        ], 201);
    }

    public function stockOut(Request $request): JsonResponse
    {
        $this->ensurePharmacyManager($request);

        $validated = $request->validate([
            'product_id' => ['required', 'integer', 'exists:pharmacy_products,id'],
            'quantity' => ['required', 'numeric', 'gt:0'],
            'reason' => ['nullable', 'string', 'max:255'],
        ]);

        $movement = DB::transaction(function () use ($validated, $request): PharmacyStockMovement {
            $product = PharmacyProduct::query()->lockForUpdate()->findOrFail($validated['product_id']);

            return $this->applyMovement(
                product: $product,
                movementType: 'out',
                quantity: (float) $validated['quantity'],
                performedBy: $request->user()?->id,
                reason: $validated['reason'] ?? 'Sortie stock',
                referenceType: 'manual_stock_out',
                referenceId: null,
                meta: ['source' => 'stock_out_endpoint'],
            );
        });

        return response()->json([
            'message' => 'Sortie de stock enregistree.',
            'data' => $movement->load(['product:id,sku,name,current_stock', 'performer:id,name']),
        ], 201);
    }

    public function dispense(Request $request): JsonResponse
    {
        $this->ensurePharmacyManager($request);
        $actor = $request->user();

        $validated = $request->validate([
            'ordonnance_id' => ['required', 'integer', 'exists:ordonnances,id'],
            'lignes' => ['nullable', 'array'],
            'lignes.*.ligne_id' => ['required_with:lignes', 'integer', 'exists:ordonnance_lignes,id'],
            'lignes.*.quantity' => ['nullable', 'numeric', 'gt:0'],
            'dispensed_at' => ['nullable', 'date'],
        ]);

        $dispensedAt = isset($validated['dispensed_at'])
            ? Carbon::parse($validated['dispensed_at'])
            : now();

        $ordonnance = DB::transaction(function () use ($validated, $actor, $dispensedAt): Ordonnance {
            $ordonnance = Ordonnance::query()
                ->with(['lignes', 'lignes.product'])
                ->lockForUpdate()
                ->findOrFail($validated['ordonnance_id']);

            if ($ordonnance->status === 'dispensed') {
                abort(response()->json(['message' => 'Ordonnance deja totalement dispensee.'], 422));
            }

            $linePayload = collect($validated['lignes'] ?? [])->keyBy('ligne_id');
            $targetLines = $ordonnance->lignes->filter(function ($line) use ($linePayload) {
                return $linePayload->isEmpty() || $linePayload->has($line->id);
            });

            foreach ($targetLines as $line) {
                if (! $line->product_id) {
                    abort(response()->json([
                        'message' => "La ligne {$line->id} n'est pas liee a un produit de stock.",
                    ], 422));
                }

                $lineQuantity = (float) ($line->quantite ?? 0);
                $alreadyDispensed = (float) ($line->quantite_dispensee ?? 0);
                $remaining = max(0, $lineQuantity - $alreadyDispensed);

                $requested = $linePayload->has($line->id)
                    ? (float) ($linePayload->get($line->id)['quantity'] ?? $remaining)
                    : $remaining;

                if ($requested <= 0) {
                    continue;
                }

                if ($remaining > 0 && $requested > $remaining) {
                    abort(response()->json([
                        'message' => "Quantite demandee superieure au restant pour la ligne {$line->id}.",
                    ], 422));
                }

                $product = PharmacyProduct::query()->lockForUpdate()->findOrFail($line->product_id);

                $movement = $this->applyMovement(
                    product: $product,
                    movementType: 'out',
                    quantity: $requested,
                    performedBy: $actor->id,
                    reason: "Dispensation ordonnance #{$ordonnance->id}",
                    referenceType: 'ordonnance',
                    referenceId: $ordonnance->id,
                    meta: [
                        'ordonnance_id' => $ordonnance->id,
                        'ordonnance_ligne_id' => $line->id,
                    ],
                );

                $line->quantite_dispensee = $alreadyDispensed + $requested;
                $line->save();

                PharmacyDispensation::create([
                    'ordonnance_id' => $ordonnance->id,
                    'ordonnance_ligne_id' => $line->id,
                    'product_id' => $product->id,
                    'pharmacien_user_id' => $actor->id,
                    'quantity' => $requested,
                    'dispensed_at' => $dispensedAt,
                    'status' => 'dispensed',
                    'meta' => [
                        'movement_id' => $movement->id,
                    ],
                ]);
            }

            $ordonnance->load('lignes');
            $hasRemaining = $ordonnance->lignes->contains(function ($line): bool {
                $expected = (float) ($line->quantite ?? 0);
                $dispensed = (float) ($line->quantite_dispensee ?? 0);

                return $expected > $dispensed;
            });

            if (! $ordonnance->validated_at) {
                $ordonnance->validated_at = now();
            }

            if (! $ordonnance->validated_by) {
                $ordonnance->validated_by = $actor->id;
            }

            $ordonnance->status = $hasRemaining ? 'partially_dispensed' : 'dispensed';
            if (! $hasRemaining) {
                $ordonnance->dispensed_at = $dispensedAt;
            }

            $ordonnance->save();

            return $ordonnance;
        });

        return response()->json([
            'message' => 'Dispensation enregistree avec succes.',
            'data' => $ordonnance->load([
                'lignes.product:id,name,unit',
                'dispensations.product:id,name,unit',
                'validator:id,name,email',
            ]),
        ]);
    }

    private function ensurePharmacyManager(Request $request): void
    {
        $role = (string) ($request->user()?->role ?? '');

        if (! in_array($role, ['admin', 'pharmacien'], true)) {
            abort(403, 'Acces refuse.');
        }
    }

    private function applyMovement(
        PharmacyProduct $product,
        string $movementType,
        float $quantity,
        ?int $performedBy,
        ?string $reason,
        ?string $referenceType,
        ?int $referenceId,
        array $meta = [],
    ): PharmacyStockMovement {
        if ($quantity <= 0) {
            abort(response()->json(['message' => 'Quantite invalide pour mouvement de stock.'], 422));
        }

        $stockBefore = (float) $product->current_stock;
        $change = $movementType === 'in' ? $quantity : -$quantity;
        $stockAfter = $stockBefore + $change;

        if ($stockAfter < 0) {
            abort(response()->json(['message' => 'Stock insuffisant pour ce mouvement.'], 422));
        }

        $product->current_stock = $stockAfter;
        $product->save();

        return PharmacyStockMovement::create([
            'product_id' => $product->id,
            'movement_type' => $movementType,
            'quantity_change' => $change,
            'stock_before' => $stockBefore,
            'stock_after' => $stockAfter,
            'reason' => $reason,
            'reference_type' => $referenceType,
            'reference_id' => $referenceId,
            'performed_by' => $performedBy,
            'meta' => $meta,
        ]);
    }

    private function applyAdjustment(
        PharmacyProduct $product,
        float $change,
        ?int $performedBy,
        ?string $reason,
        ?string $referenceType,
        ?int $referenceId,
        array $meta = [],
    ): PharmacyStockMovement {
        $stockBefore = (float) $product->current_stock;
        $stockAfter = $stockBefore + $change;

        if ($stockAfter < 0) {
            abort(response()->json(['message' => 'Stock insuffisant pour cet ajustement.'], 422));
        }

        $product->current_stock = $stockAfter;
        $product->save();

        return PharmacyStockMovement::create([
            'product_id' => $product->id,
            'movement_type' => 'adjustment',
            'quantity_change' => $change,
            'stock_before' => $stockBefore,
            'stock_after' => $stockAfter,
            'reason' => $reason,
            'reference_type' => $referenceType,
            'reference_id' => $referenceId,
            'performed_by' => $performedBy,
            'meta' => $meta,
        ]);
    }
}

