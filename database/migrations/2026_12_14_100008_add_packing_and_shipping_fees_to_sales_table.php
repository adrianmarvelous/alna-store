<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('sales', function (Blueprint $table) {
            $table->decimal('packing_fee', 15, 2)->default(0)->after('tax');
            $table->decimal('shipping_fee', 15, 2)->default(0)->after('packing_fee');
        });
    }

    public function down(): void
    {
        Schema::table('sales', function (Blueprint $table) {
            $table->dropColumn(['packing_fee', 'shipping_fee']);
        });
    }
};
