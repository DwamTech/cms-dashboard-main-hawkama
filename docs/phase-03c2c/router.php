<?php

$path = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
if (str_starts_with($path, '/storage/')) {
    $file = realpath(__DIR__.'/storage/app/public/'.substr($path, 9));
    $base = realpath(__DIR__.'/storage/app/public');
    if (! $file || ! str_starts_with($file, $base.DIRECTORY_SEPARATOR) || ! is_file($file)) {
        http_response_code(404);

        return;
    }
    header('Content-Type: '.mime_content_type($file));
    readfile($file);

    return;
}
$app = require __DIR__.'/bootstrap-runtime.php';
$kernel = $app->make(Illuminate\Contracts\Http\Kernel::class);
$request = Illuminate\Http\Request::capture();
$response = $kernel->handle($request);
file_put_contents(dirname(__DIR__).'/http-sanitized.jsonl', json_encode(['method' => $request->method(), 'path' => $request->path(), 'status' => $response->getStatusCode()])."\n", FILE_APPEND);
$response->send();
$kernel->terminate($request, $response);
