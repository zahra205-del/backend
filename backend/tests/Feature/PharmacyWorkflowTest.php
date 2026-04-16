<?php

namespace Tests\Feature;

use App\Models\Medecin;
use App\Models\PharmacyProduct;
use App\Models\Role;
use App\Models\Specialite;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class PharmacyWorkflowTest extends TestCase
{
    use RefreshDatabase;

    public function test_receptionniste_cannot_manage_pharmacy_stock(): void
    {
        $receptionniste = User::factory()->create([
            'name' => 'Reception Test',
            'email' => 'reception.stock@test.local',
            'role' => 'receptionniste',
            'is_active' => true,
        ]);

        $product = PharmacyProduct::query()->create([
            'sku' => 'MED-LOCK-001',
            'name' => 'Produit Protege',
            'category' => 'Test',
            'unit' => 'boite',
            'description' => 'Produit reserve',
            'batch_number' => 'LOT-LOCK-001',
            'expiration_date' => now()->addMonths(6)->toDateString(),
            'current_stock' => 20,
            'min_stock' => 5,
            'max_stock' => 50,
            'is_active' => true,
        ]);

        Sanctum::actingAs($receptionniste);

        $response = $this->postJson('/api/pharmacy/stock/in', [
            'product_id' => $product->id,
            'quantity' => 5,
            'reason' => 'Tentative non autorisee',
        ]);

        $response->assertForbidden();
    }

    public function test_end_to_end_patient_consultation_ordonnance_dispensation_flow(): void
    {
        foreach (['admin', 'medecin', 'pharmacien', 'patient'] as $roleName) {
            Role::query()->updateOrCreate(
                ['name' => $roleName],
                ['label' => ucfirst($roleName)]
            );
        }

        $admin = User::factory()->create([
            'name' => 'Admin Test',
            'email' => 'admin.flow@test.local',
            'role' => 'admin',
            'is_active' => true,
        ]);

        $doctorUser = User::factory()->create([
            'name' => 'Dr Flow',
            'email' => 'doctor.flow@test.local',
            'role' => 'medecin',
            'is_active' => true,
        ]);

        $pharmacienUser = User::factory()->create([
            'name' => 'Pharmacien Flow',
            'email' => 'pharmacien.flow@test.local',
            'role' => 'pharmacien',
            'is_active' => true,
        ]);

        $specialite = Specialite::query()->create(['nom' => 'Medecine generale']);

        Medecin::query()->create([
            'user_id' => $doctorUser->id,
            'specialite_id' => $specialite->id,
            'nom' => 'Dr Flow',
            'numero_ordre' => 'ORD-TEST-001',
            'telephone' => '0600000000',
            'adresse' => 'Hopital central',
            'disponibilites' => ['Lundi 09:00'],
        ]);

        $product = PharmacyProduct::query()->create([
            'sku' => 'MED-001',
            'name' => 'Amoxicilline 500mg',
            'category' => 'Antibiotique',
            'unit' => 'boite',
            'description' => 'Test product',
            'batch_number' => 'LOT-2026-001',
            'expiration_date' => now()->addDays(15)->toDateString(),
            'current_stock' => 100,
            'min_stock' => 10,
            'max_stock' => 500,
            'is_active' => true,
        ]);

        PharmacyProduct::query()->create([
            'sku' => 'MED-EXP-001',
            'name' => 'Produit Expire',
            'category' => 'Test',
            'unit' => 'boite',
            'description' => 'Expired product',
            'batch_number' => 'LOT-OLD-001',
            'expiration_date' => now()->subDays(2)->toDateString(),
            'current_stock' => 12,
            'min_stock' => 5,
            'max_stock' => 50,
            'is_active' => true,
        ]);

        Sanctum::actingAs($admin);

        $patientResponse = $this->postJson('/api/patients', [
            'email' => 'patient.flow@test.local',
            'password' => 'password123',
            'first_name' => 'Patient',
            'last_name' => 'Flow',
            'date_of_birth' => '1998-04-02',
            'gender' => 'male',
            'phone' => '0611111111',
            'address' => 'Rue Test 10',
        ]);

        $patientResponse->assertCreated();
        $patientId = (int) $patientResponse->json('data.id');

        Sanctum::actingAs($doctorUser);

        $consultationResponse = $this->postJson('/api/consultations', [
            'patient_id' => $patientId,
            'notes' => 'Consultation de test avec prescription.',
            'diagnosis' => 'Infection bacterienne simple',
            'treatment' => 'Antibiotique oral',
            'ordonnance' => [
                'date' => now()->toDateString(),
                'details' => 'Prescription standard test',
                'lignes' => [
                    [
                        'produit_id' => $product->id,
                        'posologie' => '1 comprime matin et soir',
                        'quantite' => 8,
                        'duree' => '4 jours',
                        'instructions' => 'Apres repas',
                    ],
                ],
            ],
        ]);

        $consultationResponse->assertCreated();
        $ordonnanceId = (int) $consultationResponse->json('ordonnance.id');
        $this->assertGreaterThan(0, $ordonnanceId);

        Sanctum::actingAs($pharmacienUser);

        $stockInResponse = $this->postJson('/api/pharmacy/stock/in', [
            'product_id' => $product->id,
            'quantity' => 5,
            'reason' => 'Reception fournisseur test',
        ]);
        $stockInResponse->assertCreated();

        $stockOutResponse = $this->postJson('/api/pharmacy/stock/out', [
            'product_id' => $product->id,
            'quantity' => 2,
            'reason' => 'Ajustement inventaire test',
        ]);
        $stockOutResponse->assertCreated();

        $dispenseResponse = $this->postJson('/api/pharmacy/dispense', [
            'ordonnance_id' => $ordonnanceId,
        ]);

        $dispenseResponse->assertOk();

        $product->refresh();
        $this->assertSame(95.0, (float) $product->current_stock);

        $this->assertDatabaseHas('ordonnances', [
            'id' => $ordonnanceId,
            'status' => 'dispensed',
        ]);

        $this->assertDatabaseHas('pharmacy_dispensations', [
            'ordonnance_id' => $ordonnanceId,
            'product_id' => $product->id,
            'pharmacien_user_id' => $pharmacienUser->id,
            'quantity' => 8,
        ]);

        $expiredResponse = $this->getJson('/api/pharmacy/products/expired?soon_days=30');
        $expiredResponse->assertOk();
        $this->assertNotEmpty($expiredResponse->json('expired'));
        $this->assertNotEmpty($expiredResponse->json('soon_to_expire'));
    }
}
