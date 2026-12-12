<?php
/**
 * Hyperscale Media strategy-call intake: storage, validation and delivery
 * to Zoho Flow. Lives OUTSIDE public_html. Included by public api.php and
 * by worker.php (cron).
 */
declare(strict_types=1);

const HM_VERSION = '1.0.0';

function hm_config(): array
{
    static $cfg = null;
    if ($cfg === null) {
        $file = __DIR__ . '/config.php';
        if (!is_file($file)) {
            throw new RuntimeException('config.php missing');
        }
        $cfg = require $file;
        $cfg += [
            'allowed_hosts' => [],
            'notify_email' => '',
            'alert_email' => '',
            'max_contacts_per_hour' => 8,
            'alert_after_seconds' => 900,
            'ip_salt' => '',
            'force_test' => false,
        ];
    }
    return $cfg;
}

function hm_db(): PDO
{
    static $db = null;
    if ($db) {
        return $db;
    }
    $dir = __DIR__ . '/data';
    if (!is_dir($dir)) {
        mkdir($dir, 0700, true);
    }
    $db = new PDO('sqlite:' . $dir . '/enquiries.sqlite', null, null, [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
    ]);
    $db->exec('PRAGMA busy_timeout = 5000');
    $db->exec('PRAGMA journal_mode = WAL');
    $db->exec('CREATE TABLE IF NOT EXISTS enquiries (
        enquiry_key TEXT PRIMARY KEY,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        ip_hash TEXT,
        data TEXT NOT NULL,
        version INTEGER NOT NULL DEFAULT 1,
        delivered_version INTEGER NOT NULL DEFAULT 0,
        attempts INTEGER NOT NULL DEFAULT 0,
        next_attempt_at INTEGER NOT NULL DEFAULT 0,
        last_error TEXT,
        alerted INTEGER NOT NULL DEFAULT 0
    )');
    $db->exec('CREATE INDEX IF NOT EXISTS idx_pending ON enquiries (delivered_version, version, next_attempt_at)');
    $db->exec('CREATE INDEX IF NOT EXISTS idx_ip ON enquiries (ip_hash, created_at)');
    return $db;
}

function hm_now(): string
{
    return gmdate('Y-m-d\TH:i:s\Z');
}

/* ————————————————— options (must match widget.js) ————————————————— */

const HM_SERVICES = [
    'AI UGC / creator ads', 'AI TV commercial / brand film', 'Static and Video Ads',
    'Do it all for me', 'Growth strategy / funnels', 'Help me choose',
];
const HM_BUDGETS = [
    'Under A$1,500' => 0, 'A$1,500 – A$3,000' => 1500, 'A$3,000 – A$7,500' => 3000,
    'A$7,500 – A$15,000' => 7500, 'A$15,000+' => 15000, 'Not sure yet' => null,
];
const HM_TIMING = ['Within 30 days', '1 – 3 months', '3+ months', 'Just exploring'];
const HM_LISTEN = [
    'current_marketing' => ['I do', 'An agency', 'Our in-house team', 'A freelancer', 'A mix of people', 'No one yet'],
    'change_reason' => ['Slow responses', 'Too few results', 'Too expensive', 'Quality or volume falls short', 'We’re starting fresh', 'Something else'],
    'top_priority' => ['Great customer service', 'On-time delivery', 'Quality content', 'Honesty', 'Value for money'],
];

/* ————————————————— validation ————————————————— */

class HmInputError extends Exception
{
    public array $fields;
    public function __construct(string $msg, array $fields = [])
    {
        parent::__construct($msg);
        $this->fields = $fields;
    }
}

function hm_str($v, int $max): string
{
    if (!is_string($v)) {
        return '';
    }
    $v = trim(preg_replace('/[\x00-\x1F\x7F]+/u', ' ', $v) ?? '');
    return mb_substr($v, 0, $max);
}

function hm_valid_phone(string $p): bool
{
    $d = preg_replace('/[^\d+]/', '', $p) ?? '';
    $d = ltrim($d, '+');
    return (bool) preg_match('/^\d{8,15}$/', $d);
}

function hm_validate_key($k): string
{
    if (!is_string($k) || !preg_match('/^[a-f0-9-]{32,36}$/i', $k)) {
        throw new HmInputError('Invalid enquiry key');
    }
    return strtolower($k);
}

function hm_clean_contact(array $in): array
{
    $c = [
        'name' => hm_str($in['name'] ?? '', 120),
        'email' => strtolower(hm_str($in['email'] ?? '', 190)),
        'business' => hm_str($in['business'] ?? '', 160),
        'phone' => hm_str($in['phone'] ?? '', 40),
        'ai_callback' => ($in['ai_callback'] ?? false) === true,
    ];
    $err = [];
    if (mb_strlen($c['name']) < 2) {
        $err['name'] = 'Please enter your name.';
    }
    if (!filter_var($c['email'], FILTER_VALIDATE_EMAIL)) {
        $err['email'] = 'Please enter a valid email address.';
    }
    if (mb_strlen($c['business']) < 2) {
        $err['business'] = 'Please enter your business name.';
    }
    if ($c['phone'] !== '' && !hm_valid_phone($c['phone'])) {
        $err['phone'] = 'Please check this phone number.';
    }
    if ($c['ai_callback'] && !hm_valid_phone($c['phone'])) {
        $err['phone'] = 'Add a valid phone number for the AI callback, or untick it.';
    }
    if ($err) {
        throw new HmInputError('Please check the highlighted fields.', $err);
    }
    return $c;
}

function hm_clean_brief(array $in): array
{
    if (($in['skipped'] ?? false) === true) {
        return ['status' => 'skipped'];
    }
    $services = array_values(array_unique(array_filter(
        is_array($in['services'] ?? null) ? $in['services'] : [],
        fn($s) => is_string($s) && in_array($s, HM_SERVICES, true)
    )));
    $budget = is_string($in['budget'] ?? null) && array_key_exists($in['budget'], HM_BUDGETS) ? $in['budget'] : '';
    $timing = is_string($in['start_timing'] ?? null) && in_array($in['start_timing'], HM_TIMING, true) ? $in['start_timing'] : '';
    if (!$services || $budget === '' || $timing === '') {
        throw new HmInputError('Please answer all three, or skip this step.');
    }
    return ['status' => 'submitted', 'services' => $services, 'budget' => $budget, 'start_timing' => $timing];
}

function hm_clean_listen(array $in): array
{
    if (($in['skipped'] ?? false) === true) {
        return ['status' => 'skipped'];
    }
    $out = ['status' => 'answered'];
    $any = false;
    foreach (HM_LISTEN as $k => $opts) {
        $v = $in[$k] ?? '';
        $out[$k] = is_string($v) && in_array($v, $opts, true) ? $v : '';
        $any = $any || $out[$k] !== '';
    }
    if (!$any) {
        $out['status'] = 'skipped';
    }
    return $out;
}

/* ————————————————— triage + payload ————————————————— */

function hm_triage(array $d): string
{
    // Priority: completed the whole form (step 2 and all three step-3 questions)
    // and wants to start within 30 days. Budget does not affect priority.
    $brief = $d['brief'] ?? [];
    $listen = $d['listen'] ?? [];
    $status = $brief['status'] ?? 'pending';
    if ($status !== 'submitted') {
        return $status === 'skipped' ? 'discovery' : 'awaiting_brief';
    }
    $fullListen = ($listen['status'] ?? '') === 'answered'
        && ($listen['current_marketing'] ?? '') !== ''
        && ($listen['change_reason'] ?? '') !== ''
        && ($listen['top_priority'] ?? '') !== '';
    if ($brief['start_timing'] === 'Within 30 days' && $fullListen) {
        return 'priority';
    }
    if ($brief['start_timing'] === 'Just exploring') {
        return 'exploratory';
    }
    return 'discovery';
}

function hm_is_test(array $d): bool
{
    if (hm_config()['force_test']) {
        return true;
    }
    $email = $d['contact']['email'] ?? '';
    $page = $d['meta']['page'] ?? '';
    return str_starts_with($page, '/staging-')
        || preg_match('/@(example\.(com|org|net)|test\.invalid)$/', $email) === 1
        || stripos($d['contact']['business'] ?? '', 'TEST ') === 0;
}

/** Flat JSON for Zoho Flow. One record per enquiry_key; later stages resend the full snapshot. */
function hm_payload(string $key, array $row, array $d): array
{
    $c = $d['contact'] ?? [];
    $b = $d['brief'] ?? ['status' => 'pending'];
    $l = $d['listen'] ?? ['status' => 'pending'];
    $parts = preg_split('/\s+/', trim($c['name'] ?? ''), 2) ?: [''];
    return [
        'enquiry_key' => $key,
        'event' => $d['meta']['last_event'] ?? 'contact',
        'version' => (int) $row['version'],
        'created_at' => $row['created_at'],
        'updated_at' => $row['updated_at'],
        'is_test' => hm_is_test($d),
        'name' => $c['name'] ?? '',
        'first_name' => $parts[0] ?? '',
        'last_name' => $parts[1] ?? '',
        'email' => $c['email'] ?? '',
        'business' => $c['business'] ?? '',
        'phone' => $c['phone'] ?? '',
        'ai_callback' => (bool) ($c['ai_callback'] ?? false),
        'brief_status' => $b['status'],
        'services' => implode('; ', $b['services'] ?? []),
        'budget' => $b['budget'] ?? '',
        'start_timing' => $b['start_timing'] ?? '',
        'listen_status' => $l['status'],
        'current_marketing' => $l['current_marketing'] ?? '',
        'change_reason' => $l['change_reason'] ?? '',
        'top_priority' => $l['top_priority'] ?? '',
        'triage' => hm_triage($d),
        'cta_source' => $d['meta']['source'] ?? '',
        'page' => $d['meta']['page'] ?? '',
        'site' => 'hyperscalemedia.com.au',
        'intake_version' => HM_VERSION,
    ];
}

/* ————————————————— persistence ————————————————— */

/** Saves one stage durably and returns the row. Throws on failure. */
function hm_save_stage(string $stage, array $input, string $ipHash): array
{
    $key = hm_validate_key($input['key'] ?? null);
    $db = hm_db();
    $db->exec('BEGIN IMMEDIATE');
    try {
        $st = $db->prepare('SELECT * FROM enquiries WHERE enquiry_key = ?');
        $st->execute([$key]);
        $row = $st->fetch();
        $d = $row ? json_decode($row['data'], true) : ['meta' => []];

        if ($stage === 'contact') {
            if (!$row) {
                $cfg = hm_config();
                $q = $db->prepare('SELECT COUNT(*) FROM enquiries WHERE ip_hash = ? AND created_at > ?');
                $q->execute([$ipHash, gmdate('Y-m-d\TH:i:s\Z', time() - 3600)]);
                if ((int) $q->fetchColumn() >= (int) $cfg['max_contacts_per_hour']) {
                    throw new HmInputError('Too many requests. Please try again later.');
                }
            }
            $d['contact'] = hm_clean_contact($input);
        } else {
            if (!$row || empty($d['contact'])) {
                throw new HmInputError('Unknown enquiry');
            }
            $d[$stage] = $stage === 'brief' ? hm_clean_brief($input) : hm_clean_listen($input);
        }
        $d['meta']['last_event'] = $stage;
        $d['meta']['source'] = hm_str($input['source'] ?? ($d['meta']['source'] ?? ''), 40);
        if (empty($d['meta']['page'])) {
            $d['meta']['page'] = hm_str($input['page'] ?? '', 120);
        }

        $now = hm_now();
        if ($row) {
            $db->prepare('UPDATE enquiries SET data = ?, updated_at = ?, version = version + 1, next_attempt_at = 0 WHERE enquiry_key = ?')
                ->execute([json_encode($d, JSON_UNESCAPED_UNICODE), $now, $key]);
        } else {
            $db->prepare('INSERT INTO enquiries (enquiry_key, created_at, updated_at, ip_hash, data) VALUES (?, ?, ?, ?, ?)')
                ->execute([$key, $now, $now, $ipHash, json_encode($d, JSON_UNESCAPED_UNICODE)]);
        }
        $db->exec('COMMIT');
    } catch (Throwable $e) {
        $db->exec('ROLLBACK');
        throw $e;
    }
    return ['key' => $key];
}

/* ————————————————— delivery ————————————————— */

function hm_http_post_json(string $url, array $payload, int $timeout): array
{
    $body = json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    if (function_exists('curl_init')) {
        $ch = curl_init($url);
        curl_setopt_array($ch, [
            CURLOPT_POST => true,
            CURLOPT_POSTFIELDS => $body,
            CURLOPT_HTTPHEADER => ['Content-Type: application/json', 'Accept: application/json'],
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_CONNECTTIMEOUT => min(5, $timeout),
            CURLOPT_TIMEOUT => $timeout,
        ]);
        $resp = curl_exec($ch);
        $code = (int) curl_getinfo($ch, CURLINFO_RESPONSE_CODE);
        $err = curl_error($ch);
        curl_close($ch);
        return [$code, $resp === false ? $err : (string) $resp];
    }
    $ctx = stream_context_create(['http' => [
        'method' => 'POST', 'header' => "Content-Type: application/json\r\n",
        'content' => $body, 'timeout' => $timeout, 'ignore_errors' => true,
    ]]);
    $resp = @file_get_contents($url, false, $ctx);
    $code = 0;
    foreach ($http_response_header ?? [] as $h) {
        if (preg_match('#^HTTP/\S+\s+(\d{3})#', $h, $m)) {
            $code = (int) $m[1];
        }
    }
    return [$code, (string) $resp];
}

/**
 * Sends the latest snapshot of one enquiry to Zoho Flow if it is newer than
 * what was last delivered. Uses a file lock so concurrent requests never
 * deliver an older snapshot after a newer one.
 */
function hm_deliver(string $key, int $timeout = 6): bool
{
    $cfg = hm_config();
    $lock = fopen(__DIR__ . '/data/deliver.lock', 'c');
    if (!$lock || !flock($lock, LOCK_EX)) {
        return false;
    }
    try {
        $db = hm_db();
        $st = $db->prepare('SELECT * FROM enquiries WHERE enquiry_key = ?');
        $st->execute([$key]);
        $row = $st->fetch();
        if (!$row || (int) $row['delivered_version'] >= (int) $row['version']) {
            return true;
        }
        $payload = hm_payload($key, $row, json_decode($row['data'], true));
        [$code, $resp] = hm_http_post_json($cfg['flow_webhook_url'], $payload, $timeout);
        if ($code >= 200 && $code < 300) {
            $db->prepare('UPDATE enquiries SET delivered_version = ?, attempts = 0, last_error = NULL WHERE enquiry_key = ? AND delivered_version < ?')
                ->execute([(int) $row['version'], $key, (int) $row['version']]);
            return true;
        }
        $attempts = (int) $row['attempts'] + 1;
        $backoff = min(3600, 60 * (2 ** min($attempts - 1, 6)));
        $db->prepare('UPDATE enquiries SET attempts = ?, next_attempt_at = ?, last_error = ? WHERE enquiry_key = ?')
            ->execute([$attempts, time() + $backoff, mb_substr("HTTP $code: $resp", 0, 300), $key]);
        return false;
    } finally {
        flock($lock, LOCK_UN);
        fclose($lock);
    }
}

function hm_ip_hash(): string
{
    $ip = $_SERVER['REMOTE_ADDR'] ?? '';
    return hash('sha256', hm_config()['ip_salt'] . '|' . $ip);
}

/* ————————————————— email copies ————————————————— */

/** Emails a plain-text copy of the enquiry after a submitted stage. Skips send nothing. */
function hm_notify(string $key, string $stage): bool
{
    $to = hm_config()['notify_email'] ?? '';
    if ($to === '') {
        return false;
    }
    $st = hm_db()->prepare('SELECT * FROM enquiries WHERE enquiry_key = ?');
    $st->execute([$key]);
    $row = $st->fetch();
    if (!$row) {
        return false;
    }
    $d = json_decode($row['data'], true);
    if ($stage !== 'contact' && (($d[$stage]['status'] ?? '') === 'skipped')) {
        return false;
    }
    $p = hm_payload($key, $row, $d);
    $label = ['contact' => 'New strategy call request', 'brief' => 'Priorities added', 'listen' => 'Optional answers added'][$stage];
    $subject = ($p['is_test'] ? '[TEST] ' : '') . $label . ': ' . $p['name'] . ' (' . $p['business'] . ')';
    $lines = [
        $label . ' from the website.',
        '',
        'Name:          ' . $p['name'],
        'Email:         ' . $p['email'],
        'Business:      ' . $p['business'],
        'Phone:         ' . ($p['phone'] ?: '-'),
        'AI callback:   ' . ($p['ai_callback'] ? 'Yes' : 'No'),
        '',
        'Services:      ' . ($p['services'] ?: '-'),
        'Budget:        ' . ($p['budget'] ?: '-'),
        'Start:         ' . ($p['start_timing'] ?: '-'),
        '',
        'Marketing now: ' . ($p['current_marketing'] ?: '-'),
        'Why change:    ' . ($p['change_reason'] ?: '-'),
        'Need most:     ' . ($p['top_priority'] ?: '-'),
        '',
        'Triage:        ' . $p['triage'],
        'Step 2:        ' . $p['brief_status'] . '   Step 3: ' . $p['listen_status'],
        'Button:        ' . $p['cta_source'] . '   Page: ' . $p['page'],
        'Enquiry key:   ' . $key,
        'Received:      ' . $p['created_at'] . ' (UTC)',
    ];
    $headers = [
        'From: Hyperscale Media website <website@hyperscalemedia.com.au>',
        'Reply-To: ' . $p['email'],
        'Content-Type: text/plain; charset=UTF-8',
    ];
    return @mail($to, '=?UTF-8?B?' . base64_encode($subject) . '?=', implode("\n", $lines), implode("\r\n", $headers));
}
