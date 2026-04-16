<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StorePatientOrientationRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'patient_id' => ['required', 'integer', 'exists:users,id'],
            'doctor_id' => ['nullable', 'integer', 'exists:users,id'],
            'target_service' => ['required', 'string', 'max:150'],
            'priority' => ['nullable', 'in:low,normal,high,urgent'],
            'status' => ['nullable', 'in:pending,in_progress,completed,cancelled'],
            'orientation_notes' => ['nullable', 'string', 'max:4000'],
            'availability_snapshot' => ['nullable', 'array'],
            'oriented_at' => ['nullable', 'date'],
        ];
    }
}

