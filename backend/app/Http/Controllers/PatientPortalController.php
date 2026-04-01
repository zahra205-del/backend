<?php

namespace App\Http\Controllers;

use App\Models\Analyse;
use App\Models\Medecin;
use App\Models\Ordonnance;
use App\Models\PatientRecord;
use App\Models\RendezVous;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PatientPortalController extends Controller
{
    public function portalData(Request $request): JsonResponse
    {
        $patient = $request->user();

        if ($patient->role !== 'patient') {
            return response()->json(['message' => 'Acces reserve aux patients.'], 403);
        }

        $dossier = PatientRecord::firstOrCreate(
            ['user_id' => $patient->id],
            [
                'age' => null,
                'groupe_sanguin' => null,
                'allergies' => [],
                'maladies_chroniques' => [],
                'antecedents' => [],
                'vaccins' => [],
            ]
        );

        $specialites = Medecin::query()
            ->with('specialite:id,nom')
            ->get()
            ->pluck('specialite.nom')
            ->filter()
            ->unique()
            ->values();

        $medecins = Medecin::query()
            ->with('specialite:id,nom')
            ->orderBy('nom')
            ->get()
            ->map(function (Medecin $medecin): array {
                return [
                    'id' => $medecin->id,
                    'nom' => $medecin->nom,
                    'specialite' => $medecin->specialite?->nom,
                    'disponibilites' => $medecin->disponibilites ?? [],
                ];
            });

        $rendezVous = RendezVous::query()
            ->where('patient_id', $patient->id)
            ->with('medecin.specialite:id,nom')
            ->orderByDesc('date')
            ->orderByDesc('heure')
            ->get()
            ->map(function (RendezVous $rdv): array {
                return [
                    'id' => sprintf('RDV-%04d', $rdv->id),
                    'specialite' => $rdv->medecin?->specialite?->nom,
                    'medecin' => $rdv->medecin?->nom,
                    'date' => $rdv->date,
                    'heure' => $rdv->heure,
                    'statut' => $rdv->statut,
                    'motif' => $rdv->motif,
                ];
            });

        $ordonnances = Ordonnance::query()
            ->where('patient_id', $patient->id)
            ->with('medecin:id,nom')
            ->orderByDesc('date')
            ->get()
            ->map(function (Ordonnance $ordonnance): array {
                return [
                    'id' => sprintf('ORD-%04d', $ordonnance->id),
                    'date' => $ordonnance->date,
                    'medecin' => $ordonnance->medecin?->nom ?? 'Non assigne',
                    'details' => $ordonnance->details,
                ];
            });

        $analyses = Analyse::query()
            ->where('patient_id', $patient->id)
            ->orderByDesc('date')
            ->get()
            ->map(function (Analyse $analyse): array {
                return [
                    'id' => sprintf('ANL-%04d', $analyse->id),
                    'type' => $analyse->type,
                    'date' => $analyse->date,
                    'statut' => $analyse->statut,
                ];
            });

        return response()->json([
            'specialites' => $specialites,
            'medecins' => $medecins,
            'dossierMedical' => [
                'patientId' => $patient->id,
                'age' => $dossier->age,
                'groupeSanguin' => $dossier->groupe_sanguin,
                'allergies' => $dossier->allergies ?? [],
                'maladiesChroniques' => $dossier->maladies_chroniques ?? [],
                'antecedents' => $dossier->antecedents ?? [],
                'vaccins' => $dossier->vaccins ?? [],
            ],
            'ordonnances' => $ordonnances,
            'analyses' => $analyses,
            'rendezVous' => $rendezVous,
        ]);
    }

    public function storeAppointment(Request $request): JsonResponse
    {
        $patient = $request->user();

        if ($patient->role !== 'patient') {
            return response()->json(['message' => 'Acces reserve aux patients.'], 403);
        }

        $validated = $request->validate([
            'specialite' => ['required', 'string'],
            'medecin_id' => ['required', 'exists:medecins,id'],
            'date' => ['required', 'date'],
            'heure' => ['required', 'date_format:H:i'],
            'motif' => ['required', 'string', 'max:2000'],
        ]);

        $medecin = Medecin::query()
            ->with('specialite:id,nom')
            ->findOrFail($validated['medecin_id']);

        if (($medecin->specialite?->nom ?? '') !== $validated['specialite']) {
            return response()->json([
                'message' => 'Le medecin choisi ne correspond pas a la specialite selectionnee.',
            ], 422);
        }

        $rdv = RendezVous::create([
            'patient_id' => $patient->id,
            'medecin_id' => $medecin->id,
            'date' => $validated['date'],
            'heure' => $validated['heure'],
            'motif' => $validated['motif'],
            'statut' => 'En attente',
        ]);

        return response()->json([
            'message' => 'Rendez-vous cree avec succes.',
            'rendezVous' => [
                'id' => sprintf('RDV-%04d', $rdv->id),
                'specialite' => $medecin->specialite?->nom,
                'medecin' => $medecin->nom,
                'date' => $rdv->date,
                'heure' => $rdv->heure,
                'statut' => $rdv->statut,
                'motif' => $rdv->motif,
            ],
        ], 201);
    }
}
