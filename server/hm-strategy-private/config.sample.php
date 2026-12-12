<?php
/**
 * Copy to config.php in the same private folder (outside public_html)
 * and fill in the real values. config.php is git-ignored: never commit it.
 */
return [
    // Zoho Flow incoming webhook (payload format: JSON). Keep secret.
    'flow_webhook_url' => 'https://flow.zoho.com.au/REPLACE/flow/webhook/incoming?zapikey=REPLACE&isdebug=false',

    // Hosts allowed to post enquiries (Origin / Referer check).
    'allowed_hosts' => ['hyperscalemedia.com.au', 'www.hyperscalemedia.com.au'],

    // A plain-text copy of every submitted step is emailed here. Empty to disable.
    'notify_email' => 'sales@hyperscalemedia.com.au',

    // Where delivery failures are reported (PHP mail()). Empty to disable.
    'alert_email' => 'sales@hyperscalemedia.com.au',

    // Abuse limits per IP (hashed) per hour.
    'max_contacts_per_hour' => 8,

    // Seconds before an undelivered enquiry triggers an alert email.
    'alert_after_seconds' => 900,

    // Salt for hashing IP addresses (any long random string).
    'ip_salt' => 'REPLACE_WITH_RANDOM_STRING',

    // true on staging: every enquiry is flagged is_test=true in the payload.
    'force_test' => false,
];
