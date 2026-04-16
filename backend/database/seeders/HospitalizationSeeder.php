<?php

namespace Database\Seeders;

use App\Models\Bed;
use App\Models\Room;
use App\Models\Service;
use Illuminate\Database\Seeder;

class HospitalizationSeeder extends Seeder
{
    public function run(): void
    {
        $services = [
            [
                'name' => 'Cardiologie',
                'description' => 'Surveillance cardio, post-infarctus et suivi intensif.',
                'max_beds' => 24,
                'rooms' => [
                    ['room_number' => '201', 'floor' => 2, 'type' => 'double', 'max_beds' => 2],
                    ['room_number' => '202', 'floor' => 2, 'type' => 'triple', 'max_beds' => 3],
                    ['room_number' => '203', 'floor' => 2, 'type' => 'double', 'max_beds' => 2],
                ],
            ],
            [
                'name' => 'Urgences',
                'description' => 'Prise en charge immediate, triage et stabilisation.',
                'max_beds' => 30,
                'rooms' => [
                    ['room_number' => '101', 'floor' => 1, 'type' => 'triple', 'max_beds' => 3],
                    ['room_number' => '102', 'floor' => 1, 'type' => 'triple', 'max_beds' => 3],
                    ['room_number' => '103', 'floor' => 1, 'type' => 'double', 'max_beds' => 2],
                    ['room_number' => '104', 'floor' => 1, 'type' => 'double', 'max_beds' => 2],
                ],
            ],
            [
                'name' => 'Pediatrie',
                'description' => 'Hospitalisation pediatrique et soins de suivi.',
                'max_beds' => 18,
                'rooms' => [
                    ['room_number' => '301', 'floor' => 3, 'type' => 'double', 'max_beds' => 2],
                    ['room_number' => '302', 'floor' => 3, 'type' => 'double', 'max_beds' => 2],
                    ['room_number' => '303', 'floor' => 3, 'type' => 'single', 'max_beds' => 1],
                ],
            ],
            [
                'name' => 'Orthopedie',
                'description' => 'Traumatologie, fractures et chirurgie osseuse.',
                'max_beds' => 20,
                'rooms' => [
                    ['room_number' => '401', 'floor' => 4, 'type' => 'triple', 'max_beds' => 3],
                    ['room_number' => '402', 'floor' => 4, 'type' => 'double', 'max_beds' => 2],
                    ['room_number' => '403', 'floor' => 4, 'type' => 'double', 'max_beds' => 2],
                ],
            ],
            [
                'name' => 'Medecine generale',
                'description' => 'Suivi polyvalent et hospitalisation courte duree.',
                'max_beds' => 32,
                'rooms' => [
                    ['room_number' => '501', 'floor' => 5, 'type' => 'triple', 'max_beds' => 3],
                    ['room_number' => '502', 'floor' => 5, 'type' => 'triple', 'max_beds' => 3],
                    ['room_number' => '503', 'floor' => 5, 'type' => 'double', 'max_beds' => 2],
                    ['room_number' => '504', 'floor' => 5, 'type' => 'double', 'max_beds' => 2],
                ],
            ],
            [
                'name' => 'Soins intensifs',
                'description' => 'Unite de soins critiques et surveillance continue.',
                'max_beds' => 12,
                'rooms' => [
                    ['room_number' => '601', 'floor' => 6, 'type' => 'single', 'max_beds' => 1],
                    ['room_number' => '602', 'floor' => 6, 'type' => 'single', 'max_beds' => 1],
                    ['room_number' => '603', 'floor' => 6, 'type' => 'double', 'max_beds' => 2],
                ],
            ],
        ];

        foreach ($services as $serviceData) {
            $rooms = $serviceData['rooms'];
            unset($serviceData['rooms']);

            $service = Service::updateOrCreate(
                ['name' => $serviceData['name']],
                $serviceData
            );

            foreach ($rooms as $roomData) {
                $room = Room::updateOrCreate(
                    [
                        'service_id' => $service->id,
                        'room_number' => $roomData['room_number'],
                    ],
                    [
                        'floor' => $roomData['floor'],
                        'type' => $roomData['type'],
                        'max_beds' => $roomData['max_beds'],
                        'is_active' => true,
                    ]
                );

                $bedLetters = range('A', 'Z');

                for ($bedIndex = 0; $bedIndex < $roomData['max_beds']; $bedIndex++) {
                    Bed::updateOrCreate(
                        [
                            'room_id' => $room->id,
                            'bed_letter' => $bedLetters[$bedIndex],
                        ],
                        [
                            'service_id' => $service->id,
                            'status' => Bed::STATUS_AVAILABLE,
                            'is_active' => true,
                        ]
                    );
                }
            }
        }
    }
}
