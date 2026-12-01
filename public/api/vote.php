<?php
// Counts one "I want this app on another platform" click. Stores no text from the visitor.
declare(strict_types=1);

require __DIR__ . '/lib.php';

const WINDOW_SECONDS = 86400;
const VOTES_PER_ADDRESS = 10;
const VOTES_PER_WINDOW = 500;

header('Content-Type: application/json');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');

function reply(int $status, string $result): void
{
    http_response_code($status);
    echo json_encode(['result' => $result]);
    exit;
}

/** Browsers send Origin with every POST, so this stops votes cast from other sites. */
function same_origin(): bool
{
    $origin = parse_url($_SERVER['HTTP_ORIGIN'] ?? '');
    if (!is_array($origin) || empty($origin['host'])) {
        return false;
    }
    $host = $origin['host'] . (isset($origin['port']) ? ':' . $origin['port'] : '');
    return strcasecmp($host, $_SERVER['HTTP_HOST'] ?? '') === 0;
}

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    header('Allow: POST');
    reply(405, 'method');
}
if (!same_origin()) {
    reply(403, 'origin');
}

$db = null;
try {
    $app = $_POST['app'] ?? null;
    $platform = $_POST['platform'] ?? null;
    $allowed = allowed_wishes();
    // Only pairs from the list pass; anything else never reaches the database.
    if (!is_string($app) || !is_string($platform) || !in_array($platform, $allowed[$app] ?? [], true)) {
        reply(400, 'unknown');
    }

    $db = database();
    $now = time();
    $wish = $app . ':' . $platform;

    $db->exec('BEGIN IMMEDIATE');
    query($db, 'DELETE FROM seen WHERE at < ?', [$now - WINDOW_SECONDS]);
    $visitor = visitor($db);

    if (query($db, 'SELECT 1 FROM seen WHERE visitor = ? AND wish = ?', [$visitor, $wish])->fetchColumn()) {
        $result = [200, 'already'];
    } elseif (
        query($db, 'SELECT COUNT(*) FROM seen WHERE visitor = ?', [$visitor])->fetchColumn() >= VOTES_PER_ADDRESS
        || query($db, 'SELECT COUNT(*) FROM seen')->fetchColumn() >= VOTES_PER_WINDOW
    ) {
        $result = [429, 'limit'];
    } else {
        query($db, 'INSERT INTO seen (visitor, wish, at) VALUES (?, ?, ?)', [$visitor, $wish, $now]);
        $updated = query(
            $db,
            'UPDATE wishes SET total = total + 1, last_at = ? WHERE app = ? AND platform = ?',
            [$now, $app, $platform]
        )->rowCount();
        if ($updated === 0) {
            query($db, 'INSERT INTO wishes (app, platform, total, last_at) VALUES (?, ?, 1, ?)', [$app, $platform, $now]);
        }
        $result = [200, 'saved'];
    }
    $db->exec('COMMIT');
} catch (Throwable $error) {
    if ($db !== null) {
        try {
            $db->exec('ROLLBACK');
        } catch (Throwable $ignored) {
        }
    }
    error_log('vote.php: ' . $error->getMessage());
    reply(500, 'error');
}

reply($result[0], $result[1]);
