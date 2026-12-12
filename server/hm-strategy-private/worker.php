<?php
/**
 * Cron worker: retries enquiries not yet delivered to Zoho Flow and emails an
 * alert when one stays undelivered. Run every 5 minutes from hPanel → Cron Jobs:
 *   /usr/bin/php /home/<user>/domains/hyperscalemedia.com.au/hm-strategy-private/worker.php
 * Options: --status  prints a summary and exits.
 */
declare(strict_types=1);

if (PHP_SAPI !== 'cli') {
    http_response_code(404);
    exit;
}
require __DIR__ . '/bootstrap.php';

$db = hm_db();
$cfg = hm_config();

if (in_array('--status', $argv, true)) {
    $r = $db->query('SELECT COUNT(*) total, SUM(delivered_version >= version) delivered, SUM(delivered_version < version) pending FROM enquiries')->fetch();
    echo json_encode($r), PHP_EOL;
    foreach ($db->query('SELECT enquiry_key, updated_at, version, delivered_version, attempts, last_error FROM enquiries WHERE delivered_version < version ORDER BY updated_at') as $p) {
        echo json_encode($p), PHP_EOL;
    }
    exit;
}

$st = $db->prepare('SELECT enquiry_key FROM enquiries WHERE delivered_version < version AND next_attempt_at <= ? ORDER BY updated_at LIMIT 50');
$st->execute([time()]);
$ok = $fail = 0;
foreach ($st->fetchAll(PDO::FETCH_COLUMN) as $key) {
    hm_deliver($key, 10) ? $ok++ : $fail++;
}

// Alert once per enquiry that has been undelivered for too long.
if ($cfg['alert_email']) {
    $cut = gmdate('Y-m-d\TH:i:s\Z', time() - (int) $cfg['alert_after_seconds']);
    $q = $db->prepare('SELECT enquiry_key, updated_at, attempts, last_error FROM enquiries WHERE delivered_version < version AND alerted = 0 AND updated_at < ?');
    $q->execute([$cut]);
    $stuck = $q->fetchAll();
    if ($stuck) {
        $lines = array_map(fn($r) => "{$r['enquiry_key']}  updated {$r['updated_at']}  attempts {$r['attempts']}  {$r['last_error']}", $stuck);
        $sent = @mail(
            $cfg['alert_email'],
            'Website enquiries not reaching Zoho (' . count($stuck) . ')',
            "These strategy-call enquiries are saved on the server but Zoho Flow has not accepted them yet.\n"
            . "They will keep retrying. Check the Zoho Flow webhook.\n\n" . implode("\n", $lines),
            'From: website@hyperscalemedia.com.au'
        );
        if ($sent) {
            $u = $db->prepare('UPDATE enquiries SET alerted = 1 WHERE enquiry_key = ?');
            foreach ($stuck as $r) {
                $u->execute([$r['enquiry_key']]);
            }
        }
    }
}
// Plain-text status (no personal data) for checking from the File Manager.
$sum = $db->query('SELECT COUNT(*) total, COALESCE(SUM(delivered_version >= version),0) delivered, COALESCE(SUM(delivered_version < version),0) pending FROM enquiries')->fetch();
$lines = ['checked_at ' . gmdate('c'), "total {$sum['total']}  delivered {$sum['delivered']}  pending {$sum['pending']}", '', 'latest 10 (key, updated, version/delivered, attempts, last error):'];
foreach ($db->query('SELECT enquiry_key, updated_at, version, delivered_version, attempts, last_error FROM enquiries ORDER BY updated_at DESC LIMIT 10') as $r) {
    $lines[] = "{$r['enquiry_key']}  {$r['updated_at']}  v{$r['version']}/{$r['delivered_version']}  attempts {$r['attempts']}  " . ($r['last_error'] ?? '');
}
@file_put_contents(__DIR__ . '/data/status.txt', implode("\n", $lines) . "\n");

if ($ok || $fail) {
    echo gmdate('c'), " delivered=$ok failed=$fail", PHP_EOL;
}
