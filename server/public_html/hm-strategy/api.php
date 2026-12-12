<?php
/**
 * POST /hm-strategy/contact | /hm-strategy/brief | /hm-strategy/listen
 * Thin public entry point. All logic and secrets live outside public_html.
 */
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');
header('X-Robots-Tag: noindex');

function hm_reply(int $code, array $body): void
{
    http_response_code($code);
    echo json_encode($body);
}

$stage = $_GET['stage'] ?? '';
if (!in_array($stage, ['contact', 'brief', 'listen'], true)) {
    hm_reply(404, ['saved' => false, 'error' => 'Not found']);
    exit;
}
if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    header('Allow: POST');
    hm_reply(405, ['saved' => false, 'error' => 'Method not allowed']);
    exit;
}

$private = getenv('HM_STRATEGY_PRIVATE') ?: dirname(__DIR__, 2) . '/hm-strategy-private';
try {
    require $private . '/bootstrap.php';
    $cfg = hm_config();
} catch (Throwable $e) {
    error_log('hm-strategy: bootstrap failed: ' . $e->getMessage());
    hm_reply(503, ['saved' => false, 'error' => 'Unavailable']);
    exit;
}

// Same-site check: Origin (or Referer) must be one of our hosts.
$origin = $_SERVER['HTTP_ORIGIN'] ?? ($_SERVER['HTTP_REFERER'] ?? '');
$host = strtolower((string) parse_url($origin, PHP_URL_HOST));
if ($cfg['allowed_hosts'] && !in_array($host, $cfg['allowed_hosts'], true)) {
    hm_reply(403, ['saved' => false, 'error' => 'Forbidden']);
    exit;
}

$raw = file_get_contents('php://input', false, null, 0, 16384);
$input = json_decode((string) $raw, true);
if (!is_array($input)) {
    hm_reply(400, ['saved' => false, 'error' => 'Bad request']);
    exit;
}

// Honeypot and too-fast submissions: pretend success, store nothing.
if ($stage === 'contact' && (($input['website'] ?? '') !== '' || (int) ($input['elapsed_ms'] ?? 0) < 800)) {
    hm_reply(200, ['saved' => true]);
    exit;
}

try {
    $res = hm_save_stage($stage, $input, hm_ip_hash());
} catch (HmInputError $e) {
    hm_reply(422, ['saved' => false, 'error' => $e->getMessage(), 'fields' => $e->fields ?: null]);
    exit;
} catch (Throwable $e) {
    error_log('hm-strategy: save failed: ' . $e->getMessage());
    hm_reply(500, ['saved' => false, 'error' => 'Could not save']);
    exit;
}

// Durable now. Answer the browser first, then try Zoho Flow; cron retries failures.
hm_reply(200, ['saved' => true]);
if (function_exists('litespeed_finish_request')) {
    litespeed_finish_request();
} elseif (function_exists('fastcgi_finish_request')) {
    fastcgi_finish_request();
} else {
    @ob_flush();
    flush();
}
ignore_user_abort(true);
try {
    hm_deliver($res['key']);
} catch (Throwable $e) {
    error_log('hm-strategy: deliver failed: ' . $e->getMessage());
}
try {
    hm_notify($res['key'], $stage);
} catch (Throwable $e) {
    error_log('hm-strategy: notify failed: ' . $e->getMessage());
}
