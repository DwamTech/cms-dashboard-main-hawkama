<?php

// Read-only preflight. Never migrates, seeds, truncates, refreshes, or runs tests.
$environment = parse_ini_file(dirname(__DIR__, 3).'/DwamCMS/.env.testing', false, INI_SCANNER_RAW);
$result = ['environment' => $environment['APP_ENV'] ?? null, 'driver' => $environment['DB_CONNECTION'] ?? null, 'host' => $environment['DB_HOST'] ?? null, 'database' => $environment['DB_DATABASE'] ?? null, 'ack' => $environment['DONATIONS_CONCURRENCY_DATABASE_ACKNOWLEDGED'] ?? null];
try {
    if ($result['environment'] !== 'testing' || $result['driver'] !== 'mysql' || $result['database'] !== 'donations_concurrency_test' || $result['host'] !== '127.0.0.1' || $result['ack'] !== 'true') {
        throw new RuntimeException('Identity rejected');
    }
    $pdo = new PDO('mysql:host=127.0.0.1;port=3306;dbname=donations_concurrency_test', $environment['DB_USERNAME'], $environment['DB_PASSWORD'], [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]);
    $result['connected_database'] = $pdo->query('SELECT DATABASE()')->fetchColumn();
    $result['table_count'] = $pdo->query('SELECT COUNT(*) FROM information_schema.tables WHERE table_schema=DATABASE()')->fetchColumn();
    // Do not emit raw grants; authentication clauses may contain password hashes.
    $grants = $pdo->query('SHOW GRANTS')->fetchAll(PDO::FETCH_COLUMN);
    $result['restricted_to_test_database'] = count(array_filter($grants, fn ($grant) => ! str_contains($grant, 'GRANT USAGE ON *.*') && ! str_contains($grant, 'ON `donations_concurrency_test`.*'))) === 0;
    $result['exclusive_disposable_ownership'] = 'NOT ESTABLISHED';
    $result['mysql_acceptance'] = 'NOT VERIFIED';
} catch (Throwable $error) {
    $result['connection_result'] = 'unavailable or identity rejected';
    $result['error_code'] = (string) $error->getCode();
}
echo json_encode($result, JSON_PRETTY_PRINT);
