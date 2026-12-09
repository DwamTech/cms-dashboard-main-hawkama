<?php

$app = require __DIR__.'/bootstrap-runtime.php';
use App\Models\User;
use App\Modules\Donations\Models\Donation;
use App\Modules\Donations\Models\Donor;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

if (DB::select("SELECT name FROM sqlite_master WHERE type='table'")) {
    throw new RuntimeException('UAT initialization requires a newly created empty SQLite file');
}
Artisan::call('migrate', ['--force' => true]);
$accounts = [];
$grants = [
    'admin' => [],
    'project' => ['donations.projects.view', 'donations.projects.manage'],
    'category_view' => ['donations.categories.view'],
    'category_manage' => ['donations.categories.manage'],
    'donor' => ['donations.donors.view'],
    'donation' => ['donations.donations.view'],
    'both' => ['donations.donors.view', 'donations.donations.view'],
    'denied' => [],
];
foreach ($grants as $label => $permissions) {
    $password = bin2hex(random_bytes(20));
    $actor = User::create(['name' => 'LOCAL UAT '.$label, 'email' => 'uat-'.str_replace('_', '-', $label).'@example.test', 'password' => $password, 'role' => $label === 'admin' ? 'admin' : 'editor', 'is_active' => true, 'dashboard_permissions' => $permissions]);
    $accounts[$label] = ['identity' => $actor->email, 'password' => $password, 'id' => $actor->id];
}
$donor = Donor::create(['uuid' => (string) Str::uuid(), 'name' => '[UAT ONLY] متبرع اختبار أول', 'privacy_state' => 'private', 'locale' => 'ar']);
$other = Donor::create(['uuid' => (string) Str::uuid(), 'name' => '[UAT ONLY] متبرع اختبار ثان', 'privacy_state' => 'active']);
$ids = [];
foreach ([['9007199254740993', 'EGP'], ['12345', 'KWD'], ['123', 'JPY']] as $index => [$amount, $currency]) {
    $record = Donation::create(['uuid' => (string) Str::uuid(), 'reference' => 'DON-UAT-READ-00'.($index + 1), 'donor_id' => $donor->id, 'source' => 'online', 'amount_minor' => $amount, 'currency' => $currency, 'is_public_anonymous' => true]);
    $record->forceFill(['created_at' => '2026-10-24 23:59:59'])->save();
    $ids[] = (string) $record->id;
}
file_put_contents($runtime['root'].'/private-accounts.json', json_encode($accounts));
file_put_contents($runtime['root'].'/fixtures.json', json_encode(['donor' => $donor->id, 'other_donor' => $other->id, 'records' => $ids]));
require __DIR__.'/audit.php';
