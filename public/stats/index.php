<?php
// Read-only counters for the owner, behind a password. Closed until one is set.
declare(strict_types=1);

require __DIR__ . '/../api/lib.php';

const ATTEMPTS_PER_ADDRESS = 5;
const LOCK_SECONDS = 900;

header('Content-Type: text/html; charset=utf-8');
header('Cache-Control: no-store');
header('X-Robots-Tag: noindex, nofollow');
header('X-Content-Type-Options: nosniff');
header('X-Frame-Options: DENY');
header('Referrer-Policy: no-referrer');
header("Content-Security-Policy: default-src 'none'; style-src 'unsafe-inline'");

function stop(int $status, string $message): void
{
    http_response_code($status);
    echo '<!doctype html><meta charset="utf-8"><title>stats</title><p>' . htmlspecialchars($message) . '</p>';
    exit;
}

function ask_for_password(): void
{
    header('WWW-Authenticate: Basic realm="10bashi stats", charset="UTF-8"');
    stop(401, 'Password required.');
}

/** The password from HTTP Basic authentication; the user name is not checked. */
function given_password(): ?string
{
    if (isset($_SERVER['PHP_AUTH_PW'])) {
        return (string) $_SERVER['PHP_AUTH_PW'];
    }
    $header = $_SERVER['HTTP_AUTHORIZATION'] ?? $_SERVER['REDIRECT_HTTP_AUTHORIZATION'] ?? '';
    if (stripos($header, 'Basic ') !== 0) {
        return null;
    }
    $pair = explode(':', (string) base64_decode(substr($header, 6), true), 2);
    return $pair[1] ?? null;
}

// A password must not travel unencrypted. Plain HTTP is accepted from this machine only.
$secure = !empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off';
if (!$secure && !in_array($_SERVER['REMOTE_ADDR'] ?? '', ['127.0.0.1', '::1'], true)) {
    stop(403, 'Open this page over https.');
}

try {
    $file = data_dir() . DIRECTORY_SEPARATOR . 'stats-password';
    $line = is_readable($file) ? trim((string) file_get_contents($file)) : '';
    // Accepts a bare hash or the "name:hash" line that `htpasswd -nB` prints.
    $colon = strpos($line, ':');
    $hash = $colon === false ? $line : substr($line, $colon + 1);
    if ($hash === '' || $hash[0] !== '$') {
        stop(503, 'No password is set yet. See the README: set-password.php.');
    }

    $password = given_password();
    if ($password === null) {
        ask_for_password();
    }

    $db = database();
    $now = time();
    // The attempt is recorded before checking, so parallel guesses cannot slip past the limit.
    $db->exec('BEGIN IMMEDIATE');
    query($db, 'DELETE FROM attempts WHERE at < ?', [$now - LOCK_SECONDS]);
    $visitor = visitor($db);
    $attempts = (int) query($db, 'SELECT COUNT(*) FROM attempts WHERE visitor = ?', [$visitor])->fetchColumn();
    if ($attempts < ATTEMPTS_PER_ADDRESS) {
        query($db, 'INSERT INTO attempts (visitor, at) VALUES (?, ?)', [$visitor, $now]);
    }
    $db->exec('COMMIT');

    if ($attempts >= ATTEMPTS_PER_ADDRESS) {
        stop(429, 'Too many attempts. Wait 15 minutes.');
    }
    if (!password_verify($password, $hash)) {
        sleep(1);
        ask_for_password();
    }
    query($db, 'DELETE FROM attempts WHERE visitor = ?', [$visitor]);
    query($db, 'DELETE FROM seen WHERE at < ?', [$now - 86400]);

    // Every possible wish starts at zero; stored ones overwrite it.
    $rows = [];
    foreach (allowed_wishes() as $app => $platforms) {
        foreach ($platforms as $platform) {
            $rows["$app:$platform"] = ['app' => $app, 'platform' => $platform, 'total' => 0, 'last_at' => null];
        }
    }
    foreach (query($db, 'SELECT app, platform, total, last_at FROM wishes') as $row) {
        $rows[$row['app'] . ':' . $row['platform']] = $row;
    }
    usort($rows, function (array $a, array $b): int {
        return [(int) $b['total'], $a['app'], $a['platform']] <=> [(int) $a['total'], $b['app'], $b['platform']];
    });
} catch (Throwable $error) {
    error_log('stats: ' . $error->getMessage());
    // The reason goes to the server log only; the page gives no details.
    stop(500, 'The counter does not work on this server. Check the PHP error log.');
}

$e = function ($value): string {
    return htmlspecialchars((string) $value, ENT_QUOTES, 'UTF-8');
};
?>
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>stats · 10bashi</title>
<style>
  body { margin: 0; padding: 32px 24px; background: #0d0f0e; color: #d9e0da; font: 15px/1.7 ui-monospace, monospace; }
  table { width: 100%; max-width: 640px; border-collapse: collapse; }
  th, td { padding: 10px 12px 10px 0; border-bottom: 1px solid #28302a; text-align: left; }
  th { color: #93a096; font-weight: 400; }
  .total { color: #7ce38b; font-weight: 700; }
</style>
</head>
<body>
<h1>&gt; wishes</h1>
<table>
  <tr><th>app</th><th>platform</th><th>clicks</th><th>last (UTC)</th></tr>
<?php foreach ($rows as $row): ?>
  <tr>
    <td><?= $e($row['app']) ?></td>
    <td><?= $e($row['platform']) ?></td>
    <td class="total"><?= (int) $row['total'] ?></td>
    <td><?= $row['last_at'] ? $e(gmdate('Y-m-d H:i', (int) $row['last_at'])) : '-' ?></td>
  </tr>
<?php endforeach ?>
</table>
</body>
</html>
