<?php

use Illuminate\Contracts\Console\Kernel;
use Illuminate\Foundation\Testing\RefreshDatabaseState;

$backend = getcwd();
require $backend.'/vendor/autoload.php';
$app = require $backend.'/bootstrap/app.php';
$kernel = $app->make(Kernel::class);
$kernel->bootstrap();

if (! $app->environment('testing') || config('database.default') !== 'sqlite'
    || config('database.connections.sqlite.database') !== ':memory:' || config('mail.default') !== 'array') {
    throw new RuntimeException('Test bootstrap requires isolated in-memory SQLite and array mail');
}

if ($kernel->call('cms:install:fresh-begin', ['--json' => true]) !== 0) {
    throw new RuntimeException('Unable to open the disposable install window');
}
if ($kernel->call('migrate', ['--force' => true]) !== 0) {
    throw new RuntimeException('Unable to migrate the isolated test database');
}
RefreshDatabaseState::$inMemoryConnections['sqlite'] = $app->make('db')->connection('sqlite')->getPdo();
RefreshDatabaseState::$migrated = true;

// The one-time Laravel bootstrap must not remain on PHPUnit's handler stack.
restore_exception_handler();
restore_error_handler();
