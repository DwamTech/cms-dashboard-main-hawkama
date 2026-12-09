<?php

if (! isset($app)) {
    $app = require __DIR__.'/bootstrap-runtime.php';
}
use Illuminate\Support\Facades\DB;

$counts = [];
foreach (DB::select("SELECT name FROM sqlite_master WHERE type='table'") as $table) {
    $counts[$table->name] = DB::table($table->name)->count();
}
$manual = [];
foreach (['donation_project_categories', 'donation_projects', 'donation_project_media', 'gallery_media', 'donors', 'donations'] as $table) {
    $manual[$table] = ['count' => $counts[$table], 'sha256' => hash('sha256', json_encode(DB::table($table)->orderBy('id')->get()))];
}
echo json_encode(['environment' => $app->environment(), 'driver' => DB::getDriverName(), 'database' => DB::selectOne('PRAGMA database_list')->file, 'currency' => config('donations.currency'), 'payments_enabled' => config('payments.enabled'), 'paymob_enabled' => config('payments.gateways.paymob.enabled'), 'fake_gateway_enabled' => config('payments.gateways.fake.enabled'), 'reconciliation_enabled' => config('payments.reconciliation.enabled'), 'webhook_scheduler_enabled' => config('payments.webhook_consumer.scheduler_enabled'), 'outbox_scheduler_enabled' => config('payments.lifecycle_outbox.scheduler_enabled'), 'mail' => config('mail.default'), 'cache' => config('cache.default'), 'session' => config('session.driver'), 'storage_root' => config('filesystems.disks.public.root'), 'app_class_snapshot' => (new ReflectionClass(App\Models\User::class))->getFileName(), 'counts' => $counts, 'manual_state' => $manual], JSON_PRETTY_PRINT);
