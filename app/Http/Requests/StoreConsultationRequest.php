<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StoreConsultationRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'patient_id' => ['required', 'integer', 'exists:users,id'],
            'consultation_date' => ['nullable', 'date'],
            'notes' => ['required', 'string', 'max:5000'],
            'diagnosis' => ['nullable', 'string', 'max:5000'],
            'treatment' => ['nullable', 'string', 'max:5000'],
            'ai_suggestions' => ['nullable', 'string', 'max:5000'],
            'medical_record' => ['nullable', 'array'],
            'medical_record.general_info' => ['nullable', 'string', 'max:5000'],
            'medical_record.antecedents' => ['nullable', 'array'],
            'medical_record.medical_history' => ['nullable', 'array'],
            'medical_record.allergies' => ['nullable', 'array'],
            'medical_record.treatments' => ['nullable', 'array'],
            'medical_record.current_treatments' => ['nullable', 'array'],
            'ordonnance' => ['nullable', 'array'],
            'ordonnance.date' => ['nullable', 'date'],
            'ordonnance.details' => ['nullable', 'string', 'max:5000'],
            'ordonnance.lignes' => ['nullable', 'array'],
            'ordonnance.lignes.*.produit_id' => ['nullable', 'integer', 'exists:pharmacy_products,id'],
            'ordonnance.lignes.*.produit_label' => ['nullable', 'string', 'max:180'],
            'ordonnance.lignes.*.posologie' => ['nullable', 'string', 'max:255'],
            'ordonnance.lignes.*.quantite' => ['required_with:ordonnance.lignes', 'numeric', 'gt:0'],
            'ordonnance.lignes.*.duree' => ['nullable', 'string', 'max:120'],
            'ordonnance.lignes.*.instructions' => ['nullable', 'string', 'max:1000'],
        ];
    }
}
