<?php
// Sets the password of the statistics page. Command line only: php set-password.php
declare(strict_types=1);

if (PHP_SAPI !== 'cli') {
    http_response_code(404);
    exit;
}

require __DIR__ . '/../api/lib.php';

const MIN_LENGTH = 12;

function ask(string $label): string
{
    $terminal = function_exists('stream_isatty') && stream_isatty(STDIN) && function_exists('shell_exec');
    fwrite(STDOUT, $label);
    if ($terminal) {
        shell_exec('stty -echo');
    }
    $line = rtrim((string) fgets(STDIN), "\r\n");
    if ($terminal) {
        shell_exec('stty echo');
        fwrite(STDOUT, PHP_EOL);
    }
    return $line;
}

$password = ask('New password (min. ' . MIN_LENGTH . ' characters): ');
if (strlen($password) < MIN_LENGTH) {
    fwrite(STDERR, "Too short. Nothing changed.\n");
    exit(1);
}
if (!hash_equals($password, ask('Repeat it: '))) {
    fwrite(STDERR, "The two entries differ. Nothing changed.\n");
    exit(1);
}

// Fails here, with a readable message, if SQLite is missing.
database()->exec('DELETE FROM attempts');

$file = data_dir() . DIRECTORY_SEPARATOR . 'stats-password';
umask(0077);
if (file_put_contents($file, password_hash($password, PASSWORD_DEFAULT) . PHP_EOL) === false) {
    fwrite(STDERR, "Cannot write $file\n");
    exit(1);
}
chmod($file, 0600);
fwrite(STDOUT, "Saved to $file\n");
