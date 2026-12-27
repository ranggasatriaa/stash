<?php

use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Schedule;

// Housekeeping: expired exports/imports and idempotency records. Never purges Trash.
Schedule::command('stash:prune')->hourly()->withoutOverlapping()->onOneServer();

// Keep failed-job records bounded (inspect with `php artisan queue:failed`).
Schedule::command('queue:prune-failed --hours=720')->daily();

// Expired personal access tokens.
Schedule::command('sanctum:prune-expired --hours=24')->daily();

Artisan::command('stash:telegram-webhook', function () {
    $token = config('stash.telegram.token');
    $this->info(Http::post("https://api.telegram.org/bot{$token}/setWebhook", [
        'url' => route('api.telegram.webhook'),
        'secret_token' => config('stash.telegram.secret'),
        'allowed_updates' => ['message'],
    ])->body());
})->purpose('Point the Telegram bot at this app (needs a public HTTPS APP_URL)');
