<?php
declare(strict_types=1);

header('Cache-Control: no-store');
header('Allow: POST');

function finish(int $status): void
{
    http_response_code($status);
    exit;
}

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    finish(405);
}

$source = $_SERVER['HTTP_SEC_FETCH_SITE'] ?? '';
if ($source !== '' && $source !== 'same-origin') {
    finish(403);
}

$body = file_get_contents('php://input', false, null, 0, 1024);
$payload = $body === false ? null : json_decode($body, true, 4);
if (!is_array($payload) || !is_string($payload['visit'] ?? null)
    || !preg_match('/\A[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}\z/', $payload['visit'])) {
    finish(400);
}

$event = $payload['event'] ?? null;
$value = $payload['value'] ?? null;
$allowed = [
    'page_open' => [null],
    'section_view' => ['hero', 'story', 'rules', 'kit', 'order', 'memories', 'audience', 'faq'],
    'order_click' => ['header', 'hero'],
    'contact_click' => ['telegram', 'max'],
    'faq_open' => [1, 2, 3, 4, 5],
];
if (!is_string($event) || ($event === 'visible_time'
    ? !is_int($value) || $value < 0
    : !isset($allowed[$event]) || !in_array($value, $allowed[$event], true))) {
    finish(400);
}

$root = realpath($_SERVER['DOCUMENT_ROOT'] ?? '');
if ($root === false) {
    finish(500);
}
$defaultDirectory = dirname($root) . '/lototo-private';
$directory = realpath(getenv('LOTOTO_ANALYTICS_DIR') ?: $defaultDirectory);
if ($directory === false || $directory === $root
    || strpos($directory . DIRECTORY_SEPARATOR, rtrim($root, DIRECTORY_SEPARATOR) . DIRECTORY_SEPARATOR) === 0) {
    finish(503);
}

$log = $directory . '/events.ndjson';
if (is_link($log)) {
    finish(503);
}

$line = json_encode([
    'at' => gmdate('c'),
    'visit' => $payload['visit'],
    'event' => $event,
    'value' => $value,
]) . "\n";

umask(0077);
if (@file_put_contents($log, $line, FILE_APPEND | LOCK_EX) !== strlen($line)) {
    finish(503);
}
finish(204);
