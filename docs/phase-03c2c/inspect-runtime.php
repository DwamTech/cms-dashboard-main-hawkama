<?php

$app = require __DIR__.'/bootstrap-runtime.php';
use App\Modules\Donations\Models\Donation;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

$action = $argv[1] ?? 'audit';
if ($action === 'privacy') {
    $donor = App\Modules\Donations\Models\Donor::firstOrCreate(['uuid' => '00000000-0000-4000-8000-000000000003'], ['name' => 'Synthetic privacy fixture', 'email' => 'private-integration@example.test', 'phone' => '+201000000003', 'privacy_state' => 'private']);
    file_put_contents($runtime['root'].'/private-contact.json', json_encode(['id' => $donor->id, 'email' => $donor->email, 'phone' => $donor->phone]));
    echo json_encode(['synthetic_private_donor_id' => $donor->id]);

    return;
}
if ($action === 'large-id') {
    if (! Donation::whereKey('9007199254740993')->exists()) {
        $donation = new Donation;
        $donation->forceFill(['id' => '9007199254740993', 'uuid' => (string) Str::uuid(), 'reference' => 'DON-INTEGRATIONBIGID', 'donor_id' => 1, 'source' => 'online', 'amount_minor' => '12345', 'currency' => 'BHD', 'is_public_anonymous' => true, 'status' => 'confirmed', 'reservation_state' => 'converted'])->save();
    }
    echo json_encode(['fixture_id' => '9007199254740993', 'synthetic_states_only' => true]);

    return;
}
if ($action === 'expire') {
    $accounts = json_decode(file_get_contents($runtime['root'].'/private-accounts.json'), true);
    DB::table('personal_access_tokens')->where('tokenable_id', $accounts['both']['id'])->update(['expires_at' => now()->subMinute()]);
    echo json_encode(['actor' => 'both', 'tokens_expired' => true]);

    return;
}
$counts = [];
foreach (DB::select("SELECT name FROM sqlite_master WHERE type='table'") as $table) {
    if (preg_match('/^(payments|payment_.*|donation_(ledger_entries|reservations|receipts|guest_capabilities|external_submissions))$/', $table->name)) {
        $counts[$table->name] = DB::table($table->name)->count();
    }
}
echo json_encode(['database' => DB::selectOne('PRAGMA database_list')->file, 'environment' => $app->environment(), 'currency' => config('donations.currency'), 'payments_enabled' => config('payments.enabled'), 'paymob_enabled' => config('payments.gateways.paymob.enabled'), 'mail' => config('mail.default'), 'log' => config('logging.default'), 'financial_row_counts' => $counts, 'project_counters' => DB::table('donation_projects')->get(['id', 'collected_amount_minor', 'reserved_amount_minor'])->all()], JSON_PRETTY_PRINT);
