<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table): void {
            if (! Schema::hasColumn('users', 'face_embedding')) {
                $table->longText('face_embedding')->nullable();
            }

            if (! Schema::hasColumn('users', 'face_embedding_updated_at')) {
                $table->timestamp('face_embedding_updated_at')->nullable()->index();
            }

            if (! Schema::hasColumn('users', 'biometric_enabled')) {
                $table->boolean('biometric_enabled')->default(false)->index();
            }

            if (! Schema::hasColumn('users', 'biometric_face_image_path')) {
                $table->string('biometric_face_image_path')->nullable();
            }

            if (! Schema::hasColumn('users', 'qr_identifier')) {
                $table->string('qr_identifier')->nullable()->unique();
            }
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table): void {
            if (Schema::hasColumn('users', 'qr_identifier')) {
                $table->dropUnique('users_qr_identifier_unique');
                $table->dropColumn('qr_identifier');
            }

            if (Schema::hasColumn('users', 'biometric_face_image_path')) {
                $table->dropColumn('biometric_face_image_path');
            }

            if (Schema::hasColumn('users', 'biometric_enabled')) {
                $table->dropColumn('biometric_enabled');
            }

            if (Schema::hasColumn('users', 'face_embedding_updated_at')) {
                $table->dropColumn('face_embedding_updated_at');
            }

            if (Schema::hasColumn('users', 'face_embedding')) {
                $table->dropColumn('face_embedding');
            }
        });
    }
};
