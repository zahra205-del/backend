<?php

namespace Database\Seeders;

use App\Models\Permission;
use App\Models\Role;
use Illuminate\Database\Seeder;

class AccessControlSeeder extends Seeder
{
    public function run(): void
    {
        $roles = [
            'admin' => 'Administrateur',
            'directeur' => 'Directeur',
            'medecin' => 'Medecin',
            'infirmiere' => 'Infirmiere',
            'infirmier' => 'Infirmier',
            'patient' => 'Patient',
            'receptionniste' => 'Receptionniste',
            'pharmacien' => 'Pharmacien',
        ];

        $permissions = [
            'user.manage' => 'Gerer les utilisateurs',
            'role.manage' => 'Gerer les roles',
            'dashboard.view' => 'Acceder au tableau de bord',
            'patient.search' => 'Rechercher un patient',
            'patient.create' => 'Creer un patient',
            'patient.read' => 'Consulter les patients',
            'patient.update' => 'Mettre a jour un patient',
            'medical_record.read' => 'Consulter les dossiers medicaux',
            'medical_record.update' => 'Mettre a jour les dossiers medicaux',
            'consultation.manage' => 'Gerer les consultations',
            'appointment.read' => 'Consulter les rendez-vous',
            'appointment.manage' => 'Gerer les rendez-vous',
            'admission.create' => 'Initier une admission',
            'admission.manage' => 'Gerer les admissions',
            'orientation.manage' => 'Gerer les orientations',
            'pharmacy.read' => 'Consulter la pharmacie',
            'pharmacy.manage' => 'Gerer la pharmacie',
            'messaging.use' => 'Utiliser la messagerie securisee',
            'biometric.enroll' => 'Enroller les donnees biometries',
            'biometric.auth' => 'Utiliser la connexion biometrie',
            'notification.send' => 'Diffuser des notifications',
            'notification.read' => 'Consulter les notifications',
            'audit.read' => 'Consulter les journaux audit',
        ];

        $rolePermissions = [
            'admin' => array_keys($permissions),
            'directeur' => [
                'dashboard.view',
                'patient.read',
                'appointment.read',
                'admission.manage',
                'orientation.manage',
                'pharmacy.read',
                'notification.read',
                'audit.read',
            ],
            'medecin' => [
                'dashboard.view',
                'patient.read',
                'medical_record.read',
                'medical_record.update',
                'consultation.manage',
                'appointment.read',
                'appointment.manage',
                'admission.create',
                'admission.manage',
                'messaging.use',
                'notification.read',
                'biometric.auth',
            ],
            'infirmiere' => [
                'dashboard.view',
                'patient.read',
                'medical_record.read',
                'admission.manage',
                'messaging.use',
                'notification.read',
            ],
            'infirmier' => [
                'dashboard.view',
                'patient.read',
                'medical_record.read',
                'admission.manage',
                'messaging.use',
                'notification.read',
            ],
            'receptionniste' => [
                'dashboard.view',
                'patient.search',
                'patient.create',
                'patient.read',
                'appointment.read',
                'appointment.manage',
                'admission.create',
                'orientation.manage',
                'messaging.use',
                'notification.read',
                'biometric.auth',
            ],
            'pharmacien' => [
                'dashboard.view',
                'pharmacy.read',
                'pharmacy.manage',
                'messaging.use',
                'notification.read',
            ],
            'patient' => [
                'dashboard.view',
                'appointment.read',
                'notification.read',
                'messaging.use',
                'biometric.enroll',
                'biometric.auth',
            ],
        ];

        foreach ($permissions as $name => $label) {
            Permission::updateOrCreate(
                ['name' => $name],
                ['label' => $label]
            );
        }

        foreach ($roles as $name => $label) {
            $role = Role::updateOrCreate(
                ['name' => $name],
                ['label' => $label]
            );

            $permissionIds = Permission::query()
                ->whereIn('name', $rolePermissions[$name] ?? [])
                ->pluck('id')
                ->all();

            $role->permissions()->sync($permissionIds);
        }
    }
}
