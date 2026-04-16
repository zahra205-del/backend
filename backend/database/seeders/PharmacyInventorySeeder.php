<?php

namespace Database\Seeders;

use App\Models\PharmacyProduct;
use App\Models\PharmacyStockMovement;
use App\Models\User;
use Illuminate\Database\Seeder;

class PharmacyInventorySeeder extends Seeder
{
    public function run(): void
    {
        $pharmacienId = User::query()->where('email', 'pharmacien@test.com')->value('id');
        $adminId = User::query()->where('email', 'admin@test.com')->value('id');

        $products = [
            [
                'sku' => 'MED-PARA-500',
                'name' => 'Paracetamol 500mg',
                'category' => 'Antalgique',
                'unit' => 'comprime',
                'description' => 'Traitement douleurs et fievre.',
                'batch_number' => 'LOT-PA-2601',
                'expiration_date' => now()->addMonths(18)->toDateString(),
                'min_stock' => 120,
                'max_stock' => 1200,
                'initial_stock' => 850,
            ],
            [
                'sku' => 'MED-AMOX-1G',
                'name' => 'Amoxicilline 1g',
                'category' => 'Antibiotique',
                'unit' => 'comprime',
                'description' => 'Traitement infections bacteriennes.',
                'batch_number' => 'LOT-AM-2602',
                'expiration_date' => now()->addDays(20)->toDateString(),
                'min_stock' => 60,
                'max_stock' => 600,
                'initial_stock' => 420,
            ],
            [
                'sku' => 'MED-VENT-100',
                'name' => 'Ventoline 100mcg',
                'category' => 'Respiratoire',
                'unit' => 'flacon',
                'description' => 'Bronchodilatateur inhalation.',
                'batch_number' => 'LOT-VE-2603',
                'expiration_date' => now()->addMonths(10)->toDateString(),
                'min_stock' => 20,
                'max_stock' => 180,
                'initial_stock' => 18,
            ],
            [
                'sku' => 'MED-INSU-RAP',
                'name' => 'Insuline rapide',
                'category' => 'Endocrino',
                'unit' => 'stylo',
                'description' => 'Controle glycemique rapide.',
                'batch_number' => 'LOT-IN-2604',
                'expiration_date' => now()->addMonths(8)->toDateString(),
                'min_stock' => 25,
                'max_stock' => 240,
                'initial_stock' => 130,
            ],
            [
                'sku' => 'MED-SERUM-NS',
                'name' => 'Serum physiologique 500ml',
                'category' => 'Perfusion',
                'unit' => 'poche',
                'description' => 'Rehydratation et dilution.',
                'batch_number' => 'LOT-SE-2605',
                'expiration_date' => now()->addMonths(20)->toDateString(),
                'min_stock' => 90,
                'max_stock' => 900,
                'initial_stock' => 560,
            ],
            [
                'sku' => 'MED-CEF-500',
                'name' => 'Cefuroxime 500mg',
                'category' => 'Antibiotique',
                'unit' => 'comprime',
                'description' => 'Antibiotherapie orale.',
                'batch_number' => 'LOT-CE-2606',
                'expiration_date' => now()->subDays(10)->toDateString(),
                'min_stock' => 40,
                'max_stock' => 400,
                'initial_stock' => 210,
            ],
        ];

        foreach ($products as $data) {
            $product = PharmacyProduct::updateOrCreate(
                ['sku' => $data['sku']],
                [
                    'name' => $data['name'],
                    'category' => $data['category'],
                    'unit' => $data['unit'],
                    'description' => $data['description'],
                    'batch_number' => $data['batch_number'],
                    'expiration_date' => $data['expiration_date'],
                    'min_stock' => $data['min_stock'],
                    'max_stock' => $data['max_stock'],
                    'is_active' => true,
                ]
            );

            $this->applyMovementIfMissing(
                product: $product,
                movementType: 'in',
                quantityChange: (float) $data['initial_stock'],
                reason: 'Stock initial seed',
                referenceType: 'seed_inventory',
                referenceId: 1,
                performerId: $adminId,
                meta: ['seed' => true, 'step' => 'initial_load']
            );
        }

        $ventoline = PharmacyProduct::query()->where('sku', 'MED-VENT-100')->first();
        if ($ventoline) {
            $this->applyMovementIfMissing(
                product: $ventoline,
                movementType: 'out',
                quantityChange: -8,
                reason: 'Distribution service pneumologie',
                referenceType: 'seed_distribution',
                referenceId: 101,
                performerId: $pharmacienId,
                meta: ['seed' => true, 'service' => 'Pneumologie']
            );
        }

        $insuline = PharmacyProduct::query()->where('sku', 'MED-INSU-RAP')->first();
        if ($insuline) {
            $this->applyMovementIfMissing(
                product: $insuline,
                movementType: 'adjustment',
                quantityChange: 5,
                reason: 'Ajustement inventaire positif',
                referenceType: 'seed_adjustment',
                referenceId: 202,
                performerId: $adminId,
                meta: ['seed' => true, 'inventory_gap' => 'found_and_corrected']
            );
        }
    }

    private function applyMovementIfMissing(
        PharmacyProduct $product,
        string $movementType,
        float $quantityChange,
        string $reason,
        string $referenceType,
        int $referenceId,
        ?int $performerId,
        array $meta = [],
    ): void {
        $exists = PharmacyStockMovement::query()
            ->where('product_id', $product->id)
            ->where('movement_type', $movementType)
            ->where('reason', $reason)
            ->where('reference_type', $referenceType)
            ->where('reference_id', $referenceId)
            ->exists();

        if ($exists) {
            return;
        }

        $stockBefore = (float) $product->current_stock;
        $stockAfter = $stockBefore + $quantityChange;

        if ($stockAfter < 0) {
            $stockAfter = 0;
            $quantityChange = -$stockBefore;
        }

        $product->current_stock = $stockAfter;
        $product->save();

        PharmacyStockMovement::create([
            'product_id' => $product->id,
            'movement_type' => $movementType,
            'quantity_change' => $quantityChange,
            'stock_before' => $stockBefore,
            'stock_after' => $stockAfter,
            'reason' => $reason,
            'reference_type' => $referenceType,
            'reference_id' => $referenceId,
            'performed_by' => $performerId,
            'meta' => $meta,
        ]);
    }
}
