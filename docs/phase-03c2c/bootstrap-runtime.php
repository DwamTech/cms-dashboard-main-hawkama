<?php

$runtime = json_decode(file_get_contents(__DIR__.'/runtime.json'), true);
$original = $runtime['workspace'].'/DwamCMS';
$loader = require $original.'/vendor/autoload.php';
foreach (['App\\' => 'app/', 'Database\\Factories\\' => 'database/factories/', 'Database\\Seeders\\' => 'database/seeders/'] as $prefix => $dir) {
    $loader->setPsr4($prefix, __DIR__.'/'.$dir);
}
foreach ($loader->getClassMap() as $class => $file) {
    $normalized = str_replace('\\', '/', realpath($file) ?: $file);
    if (str_starts_with(strtolower($normalized), strtolower($original).'/') && ! str_contains($normalized, '/vendor/')) {
        $loader->addClassMap([$class => __DIR__.substr($normalized, strlen($original))]);
    }
}
$app = require __DIR__.'/bootstrap/app.php';
$app->useEnvironmentPath(__DIR__.'/empty-env');
$app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();
if ($app->environment() !== 'testing' || config('database.default') !== 'sqlite' || realpath(config('database.connections.sqlite.database')) !== realpath($runtime['database']) || ! str_starts_with(realpath($runtime['database']), realpath($runtime['root']).DIRECTORY_SEPARATOR) || config('payments.enabled') || config('payments.gateways.paymob.enabled') || config('mail.default') !== 'array') {
    throw new RuntimeException('Isolation guard rejected runtime');
}
Illuminate\Support\Facades\Http::preventStrayRequests();

return $app;
