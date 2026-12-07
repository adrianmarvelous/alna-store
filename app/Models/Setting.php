<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;

#[Fillable(['key', 'value'])]
class Setting extends Model
{
    public const DEFAULTS = [
        'store_name' => 'Alana & co',
        'store_address' => 'Jl. Kemang Raya No. 21, Jakarta Selatan',
        'store_phone' => '0812-3456-7890',
        'tax_percent' => '0',
        'receipt_footer' => 'Terima kasih sudah belanja di Alana & co',
        'currency' => 'IDR',
    ];

    public static function values(): array
    {
        return array_merge(self::DEFAULTS, self::query()->pluck('value', 'key')->all());
    }

    public static function get(string $key, mixed $default = null): mixed
    {
        return self::query()->where('key', $key)->value('value') ?? $default ?? (self::DEFAULTS[$key] ?? null);
    }

    public static function put(string $key, mixed $value): void
    {
        self::query()->updateOrCreate(['key' => $key], ['value' => (string) $value]);
    }

    public static function putMany(array $values): void
    {
        foreach ($values as $key => $value) {
            self::put($key, $value);
        }
    }
}
