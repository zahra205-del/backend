<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class UpdateMedicalRecordRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'age' => ['nullable', 'integer', 'min:0', 'max:130'],
            'groupe_sanguin' => ['nullable', 'string', 'max:10'],
            'general_info' => ['nullable', 'string', 'max:5000'],
            'allergies' => ['nullable', 'array'],
            'maladies_chroniques' => ['nullable', 'array'],
            'medical_history' => ['nullable', 'array'],
            'antecedents' => ['nullable', 'array'],
            'vaccins' => ['nullable', 'array'],
            'current_treatments' => ['nullable', 'array'],
            'treatments' => ['nullable', 'array'],
        ];
    }
}
