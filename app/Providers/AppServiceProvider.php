<?php

namespace App\Providers;

use App\Models\Sale;
use App\Models\User;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        //
    }

    public function boot(): void
    {
        Gate::define('void-sale', fn (User $user, ?Sale $sale = null) => $user->isAdmin());
    }
}