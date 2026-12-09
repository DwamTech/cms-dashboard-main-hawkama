<?php

declare(strict_types=1);

[, $xml, $manifest, $root, $output] = $argv;
$expected = json_decode(file_get_contents($manifest), true, flags: JSON_THROW_ON_ERROR);
$doc = simplexml_load_file($xml, options: LIBXML_NONET);
if ($doc === false) {
    throw new RuntimeException('Unreadable feature test report');
}
$suites = [];
foreach ($doc->xpath('//testcase') as $case) {
    $relative = substr((string) $case['file'], strlen($root) + 1);
    $name = (string) $case['name'];
    if (! array_key_exists($relative, $expected['suites'])
        || isset($case->error) || isset($case->failure) || isset($case->skipped)) {
        throw new RuntimeException('Unexpected or unsuccessful feature test: '.$relative.' '.$name);
    }
    $suites[$relative][] = $name;
}
foreach ($suites as &$names) {
    sort($names, SORT_STRING);
}
unset($names);
ksort($suites, SORT_STRING);
foreach ($expected['suites'] as $file => $suite) {
    if (($suites[$file] ?? null) !== $suite['cases']) {
        throw new RuntimeException('Feature test case drift for '.$file);
    }
}
file_put_contents($output, json_encode([
    'backendCommit' => $expected['backendCommit'],
    'testCount' => array_sum(array_map('count', $suites)),
    'suites' => $suites,
], JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR)."\n");
