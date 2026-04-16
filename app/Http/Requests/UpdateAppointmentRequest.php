<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class UpdateAppointmentRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'appointment_at' => ['sometimes', 'date'],
            'reason' => ['nullable', 'string', 'max:3000'],
            'status' => ['sometimes', 'in:scheduled,confirmed,arrived,validated,completed,cancelled'],
        ];
    }
}
