<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreConsultationRequest;
use App\Models\Consultation;
use App\Models\Medecin;
use App\Models\MedicalRecord;
use App\Models\Ordonnance;
use App\Models\OrdonnanceLigne;
use App\Models\User;
use App\Notifications\DoctorModuleNotification;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ConsultationController extends Controller
{
    public function store(StoreConsultationRequest $request): JsonResponse
    {
        $doctor = $request->user();
        $validated = $request->validated();

        $patient = User::query()
            ->where('role', 'patient')
            ->findOrFail($validated['patient_id']);

        $alreadyLinked = $doctor->doctorPatients()->where('users.id', $patient->id)->exists();
        $doctor->doctorPatients()->syncWithoutDetaching([
            $patient->id => ['attached_at' => now()],
        ]);

        if (! $alreadyLinked) {
            $doctor->notify(new DoctorModuleNotification(
                event: 'new_patient',
                title: 'Nouveau patient associe',
                message: "Le patient {$patient->name} a ete associe a votre suivi.",
                payload: ['patient_id' => $patient->id],
            ));
        }

        $recordPayload = $validated['medical_record'] ?? [];

        $medicalRecord = MedicalRecord::firstOrCreate(
            ['patient_id' => $patient->id],
            [
                'age' => null,
                'groupe_sanguin' => null,
                'general_info' => null,
                'antecedents' => [],
                'allergies' => [],
                'maladies_chroniques' => [],
                'vaccins' => [],
                'treatments' => [],
                'medical_history' => [],
                'current_treatments' => [],
            ]
        );

        if (! empty($recordPayload)) {
            $medicalRecord->fill([
                'general_info' => $recordPayload['general_info'] ?? $medicalRecord->general_info,
                'antecedents' => $recordPayload['antecedents'] ?? $medicalRecord->antecedents,
                'medical_history' => $recordPayload['medical_history'] ?? $recordPayload['antecedents'] ?? $medicalRecord->medical_history,
                'allergies' => $recordPayload['allergies'] ?? $medicalRecord->allergies,
                'treatments' => $recordPayload['treatments'] ?? $medicalRecord->treatments,
                'current_treatments' => $recordPayload['current_treatments'] ?? $recordPayload['treatments'] ?? $medicalRecord->current_treatments,
            ]);
            $medicalRecord->save();
        }

        $consultation = Consultation::create([
            'doctor_id' => $doctor->id,
            'patient_id' => $patient->id,
            'medical_record_id' => $medicalRecord->id,
            'consultation_date' => $validated['consultation_date'] ?? now(),
            'notes' => $validated['notes'],
            'diagnosis' => $validated['diagnosis'] ?? null,
            'treatment' => $validated['treatment'] ?? null,
            'ai_suggestions' => $validated['ai_suggestions'] ?? null,
        ]);

        $createdOrdonnance = null;
        $ordonnancePayload = $validated['ordonnance'] ?? null;

        if (is_array($ordonnancePayload)) {
            $doctorProfile = Medecin::query()->where('user_id', $doctor->id)->first();
            $lignes = $ordonnancePayload['lignes'] ?? [];

            $createdOrdonnance = Ordonnance::create([
                'patient_id' => $patient->id,
                'medecin_id' => $doctorProfile?->id,
                'consultation_id' => $consultation->id,
                'date' => $ordonnancePayload['date'] ?? now()->toDateString(),
                'details' => $ordonnancePayload['details'] ?? null,
                'status' => 'pending',
            ]);

            foreach ($lignes as $ligne) {
                $productId = $ligne['produit_id'] ?? null;
                $productLabel = $ligne['produit_label'] ?? null;

                if (! $productId && ! $productLabel) {
                    continue;
                }

                OrdonnanceLigne::create([
                    'ordonnance_id' => $createdOrdonnance->id,
                    'product_id' => $productId,
                    'product_label' => $productLabel,
                    'posologie' => $ligne['posologie'] ?? null,
                    'quantite' => $ligne['quantite'] ?? null,
                    'quantite_dispensee' => 0,
                    'duree' => $ligne['duree'] ?? null,
                    'instructions' => $ligne['instructions'] ?? null,
                ]);
            }
        }

        $notification = new DoctorModuleNotification(
            event: 'consultation_added',
            title: 'Nouvelle consultation ajoutee',
            message: "Une consultation a ete ajoutee pour {$patient->name}.",
            payload: [
                'consultation_id' => $consultation->id,
                'patient_id' => $patient->id,
            ],
        );

        $doctor->notify($notification);
        $patient->notify($notification);

        return response()->json([
            'message' => 'Consultation enregistree avec succes.',
            'data' => $consultation->load(['patient:id,name', 'doctor:id,name']),
            'ordonnance' => $createdOrdonnance?->load(['lignes.product:id,name,unit']),
        ], 201);
    }

    public function byPatient(Request $request, int $id): JsonResponse
    {
        $doctor = $request->user();

        $isLinked = $doctor->doctorPatients()->where('users.id', $id)->exists();

        if (! $isLinked) {
            return response()->json([
                'message' => 'Patient non associe a ce medecin.',
            ], 403);
        }

        $consultations = Consultation::query()
            ->where('doctor_id', $doctor->id)
            ->where('patient_id', $id)
            ->orderByDesc('consultation_date')
            ->get();

        return response()->json([
            'data' => $consultations,
        ]);
    }
}
