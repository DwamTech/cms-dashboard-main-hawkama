<?php

$app = require __DIR__.'/bootstrap-runtime.php';
use App\Models\User;
use App\Modules\Donations\Models\Donation;
use App\Modules\Donations\Models\Donor;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

if (DB::select("SELECT name FROM sqlite_master WHERE type='table'")) {
    throw new RuntimeException('Database must be newly created and empty');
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
    $user = User::create(['name' => 'Integration '.$label, 'email' => 'integration-'.$label.'@example.test', 'password' => $password, 'role' => $label === 'admin' ? 'admin' : 'editor', 'is_active' => true, 'dashboard_permissions' => $permissions]);
    $accounts[$label] = ['identity' => $user->email, 'password' => $password, 'id' => $user->id];
}
$first = Donor::create(['uuid' => (string) Str::uuid(), 'name' => 'متبرع اختباري أول', 'privacy_state' => 'private', 'locale' => 'ar']);
$second = Donor::create(['uuid' => (string) Str::uuid(), 'name' => 'متبرع اختباري ثان', 'privacy_state' => 'active']);
$ids = [];
foreach ([['9007199254740993', 'EGP'], ['12345', 'KWD'], ['123', 'JPY']] as $index => [$amount,$currency]) {
    $donation = Donation::create(['uuid' => (string) Str::uuid(), 'reference' => 'DON-INTEGRATION'.($index + 1), 'donor_id' => $first->id, 'source' => 'online', 'amount_minor' => $amount, 'currency' => $currency, 'is_public_anonymous' => true]);
    $donation->forceFill(['created_at' => '2026-10-24 23:59:59'])->save();
    $ids[] = (string) $donation->id;
}
file_put_contents($runtime['root'].'/private-accounts.json', json_encode($accounts));
file_put_contents($runtime['root'].'/fixtures.json', json_encode(['donor' => (string) $first->id, 'other_donor' => (string) $second->id, 'records' => $ids]));
for ($i = 1; $i <= 3; $i++) {
    $im = imagecreatetruecolor(80, 60);
    imagefill($im, 0, 0, imagecolorallocate($im, 30 * $i, 110, 90));
    imagepng($im, $runtime['root'].'/image'.$i.'.png');
    imagedestroy($im);
}
echo json_encode(['driver' => DB::getDriverName(), 'database' => realpath($runtime['database']), 'new_empty_database_before_migration' => true, 'environment' => $app->environment(), 'currency' => config('donations.currency'), 'payments_enabled' => config('payments.enabled'), 'paymob_enabled' => config('payments.gateways.paymob.enabled'), 'mail' => config('mail.default'), 'account_count' => count($accounts), 'synthetic_donors' => 2, 'synthetic_records' => 3, 'app_class_snapshot' => (new ReflectionClass(User::class))->getFileName()], JSON_PRETTY_PRINT);
