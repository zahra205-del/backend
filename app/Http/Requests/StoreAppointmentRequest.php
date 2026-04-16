<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StoreAppointmentRequest extends FormRequest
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
            'appointment_at' => ['required', 'date'],
            'reason' => ['nullable', 'string', 'max:3000'],
            'status' => ['nullable', 'in:scheduled,confirmed,arrived,validated,completed,cancelled'],
        ];
    }
}
