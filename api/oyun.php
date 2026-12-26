<?php
// AVGEEK Games hesabı ve çok oyunculu servis. PHP 7.2+, SQLite ya da MySQL.
// Aynı uçlar story-server.mjs içinde de var; oyun ikisini ayırt etmez.
declare(strict_types=1);
error_reporting(E_ALL);
ini_set('display_errors', '0');
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');

final class Refusal extends Exception {}
function refuse(int $code, string $text) { throw new Refusal($text, $code); }
function send($data, int $code = 200) {
 http_response_code($code);
 echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_PRESERVE_ZERO_FRACTION);
}
function now(): int { return (int) round(microtime(true) * 1000); }

// Two first visitors may create the folder at the same moment.
function folder(string $dir): bool { if (@is_dir($dir) || @mkdir($dir, 0700, true)) return true; clearstatcache(); return @is_dir($dir); }
// Keep the database outside the public folder whenever the host allows it.
function store(): string {
 $root = rtrim((string) ($_SERVER['DOCUMENT_ROOT'] ?? ''), '/\\');
 $places = [];
 if (getenv('AVGEEK_VERI')) $places[] = getenv('AVGEEK_VERI');
 if ($root !== '' && dirname($root) !== $root) $places[] = dirname($root) . '/avgeek-veri';
 foreach ($places as $dir) {
  if (folder($dir) && @is_writable($dir)) return $dir . '/oyun.sqlite';
 }
 // Inside the public folder the file name itself is a secret, next to the .htaccess rule.
 $dir = __DIR__ . '/veri';
 if (!folder($dir)) refuse(500, 'Sunucuda api/veri klasörüne yazma izni gerekli.');
 $key = $dir . '/ad.php';
 if (!is_file($key)) {
  @file_put_contents($dir . '/.htaccess', "<IfModule mod_authz_core.c>\nRequire all denied\n</IfModule>\n<IfModule !mod_authz_core.c>\nDeny from all\n</IfModule>\n");
  $h = @fopen($key, 'c+');
  if ($h && flock($h, LOCK_EX)) {
   if (fgets($h) === false) { fwrite($h, "<?php return '" . bin2hex(random_bytes(16)) . "';\n"); fflush($h); }
   flock($h, LOCK_UN); fclose($h);
  }
 }
 $name = @include $key;
 if (!is_string($name)) refuse(500, 'Sunucuda api/veri klasörüne yazma izni gerekli.');
 return $dir . '/' . $name . '.sqlite';
}
function connect(): PDO {
 $file = __DIR__ . '/ayar.php';
 $set = is_file($file) ? include $file : null;
 $opt = [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC, PDO::ATTR_EMULATE_PREPARES => false];
 if (is_array($set) && !empty($set['dsn'])) {
  if (defined('PDO::MYSQL_ATTR_FOUND_ROWS')) $opt[PDO::MYSQL_ATTR_FOUND_ROWS] = true;
  $db = new PDO($set['dsn'], $set['user'] ?? null, $set['pass'] ?? null, $opt);
 } else {
  if (!in_array('sqlite', PDO::getAvailableDrivers(), true)) refuse(500, 'Hostingde SQLite kapalı. api/ayar.php ile MySQL bilgisi gir.');
  $file = store();
  $db = new PDO('sqlite:' . $file, null, null, $opt);
  $db->exec('PRAGMA busy_timeout=4000');
  // Never WAL: on network disks it makes accounts and sessions seem to vanish.
  if (strcasecmp((string) $db->query('PRAGMA journal_mode')->fetchColumn(), 'wal') === 0) {
   try { $db->query('PRAGMA journal_mode=DELETE')->fetchColumn(); } catch (PDOException $e) {}
  }
 }
 $my = $db->getAttribute(PDO::ATTR_DRIVER_NAME) === 'mysql';
 try { $db->query('SELECT 1 FROM ag_events LIMIT 1'); }
 catch (PDOException $e) {
  // Tables are made once, by one visitor at a time.
  $lock = $my ? null : @fopen($file . '.kilit', 'c');
  if ($lock) flock($lock, LOCK_EX);
  $id = $my ? 'BIGINT PRIMARY KEY AUTO_INCREMENT' : 'INTEGER PRIMARY KEY AUTOINCREMENT';
  $end = $my ? ' ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin' : '';
  foreach ([
   "ag_pilots(id $id,handle VARCHAR(40) NOT NULL UNIQUE,name VARCHAR(40) NOT NULL,secret VARCHAR(255) NOT NULL,level INTEGER NOT NULL DEFAULT 0)",
   "ag_sessions(token CHAR(64) PRIMARY KEY,uid BIGINT NOT NULL,expires BIGINT NOT NULL)",
   "ag_tries(ip CHAR(64) NOT NULL,at BIGINT NOT NULL)",
   "ag_players(uid BIGINT PRIMARY KEY,seen BIGINT NOT NULL,mode VARCHAR(8) NOT NULL,grp BIGINT NOT NULL DEFAULT 0,armed INTEGER NOT NULL DEFAULT 0,moved BIGINT NOT NULL DEFAULT 0,state TEXT)",
   "ag_invites(id $id,sender BIGINT NOT NULL,target BIGINT NOT NULL,grp BIGINT NOT NULL,at BIGINT NOT NULL)",
   "ag_events(id $id,uid BIGINT NOT NULL,room BIGINT NOT NULL,kind VARCHAR(8) NOT NULL,data TEXT NOT NULL,at BIGINT NOT NULL)",
  ] as $t) $db->exec("CREATE TABLE IF NOT EXISTS $t$end");
  if ($lock) { flock($lock, LOCK_UN); fclose($lock); }
 }
 return $db;
}

$db = null;
function run(string $sql, ...$args): PDOStatement {
 global $db;
 for ($i = 0; ; $i++) {
  try { $q = $db->prepare($sql); $q->execute($args); return $q; }
  // Two pilots writing at once: wait a moment instead of failing the request.
  catch (PDOException $e) { if ($i > 4 || !preg_match('/locked|busy|deadlock/i', $e->getMessage())) throw $e; usleep(30000 * ($i + 1)); }
 }
}
function row(string $sql, ...$args) { $r = run($sql, ...$args)->fetch(); return $r === false ? null : $r; }
function rows(string $sql, ...$args): array { return run($sql, ...$args)->fetchAll(); }

function handle(string $name): string {
 $s = strtr($name, ['İ' => 'i', 'I' => 'i', 'ı' => 'i', 'Ş' => 'ş', 'Ğ' => 'ğ', 'Ü' => 'ü', 'Ö' => 'ö', 'Ç' => 'ç']);
 return function_exists('mb_strtolower') ? mb_strtolower($s, 'UTF-8') : strtolower($s);
}
function secure(): bool {
 return (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') || ($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https' || (int) ($_SERVER['SERVER_PORT'] ?? 0) === 443;
}
function cookie(string $value, int $ttl) {
 $path = rtrim(str_replace('\\', '/', dirname($_SERVER['SCRIPT_NAME'] ?? '/api/oyun.php')), '/') . '/';
 header('Set-Cookie: avgstory=' . $value . '; Path=' . str_replace([';', ' '], '', $path) . '; HttpOnly; SameSite=Lax; Max-Age=' . $ttl . (secure() ? '; Secure' : ''));
}
// bcrypt reads 72 bytes at most, so long passwords are folded first.
function fold(string $pass): string { return base64_encode(hash('sha256', $pass, true)); }

function numbers($list, int $n): ?array {
 if (!is_array($list) || count($list) !== $n) return null;
 $out = [];
 foreach (array_values($list) as $v) {
  if (!is_int($v) && !is_float($v) || !is_finite((float) $v) || abs($v) > 1e13) return null;
  $out[] = $v;
 }
 return $out;
}

function sync(int $uid, array $in): array {
 $t = now();
 $mode = in_array($in['mode'] ?? '', ['all', 'group'], true) ? $in['mode'] : 'off';
 $armed = !empty($in['armed']) && $mode !== 'off' ? 1 : 0;
 $state = $mode === 'off' ? null : numbers($in['s'] ?? null, 16);
 $old = row('SELECT * FROM ag_players WHERE uid=?', $uid);
 $grp = $old && $t - (int) $old['seen'] < 600000 ? (int) $old['grp'] : 0;
 $text = $state ? json_encode($state) : null;
 if ($old) run('UPDATE ag_players SET seen=?,mode=?,grp=?,armed=?,moved=?,state=? WHERE uid=?', $t, $mode, $grp, $armed, $t, $text, $uid);
 else {
  try { run('INSERT INTO ag_players(uid,seen,mode,grp,armed,moved,state) VALUES(?,?,?,?,?,?,?)', $uid, $t, $mode, $grp, $armed, $t, $text); }
  catch (PDOException $e) { run('UPDATE ag_players SET seen=?,mode=?,armed=?,moved=?,state=? WHERE uid=?', $t, $mode, $armed, $t, $text, $uid); }
 }
 // Room 0 is the open sky, −1 nobody, anything else one group.
 $room = $mode === 'all' ? 0 : ($mode === 'group' && $grp ? $grp : -1);
 $players = [];
 if ($room >= 0) {
  $list = $room ? rows("SELECT p.*,a.name FROM ag_players p JOIN ag_pilots a ON a.id=p.uid WHERE p.mode='group' AND p.grp=? AND p.uid<>? AND p.seen>? LIMIT 60", $room, $uid, $t - 30000)
   : rows("SELECT p.*,a.name FROM ag_players p JOIN ag_pilots a ON a.id=p.uid WHERE p.mode='all' AND p.uid<>? AND p.seen>? LIMIT 60", $uid, $t - 30000);
  foreach ($list as $p) $players[] = ['id' => (int) $p['uid'], 'name' => $p['name'], 'armed' => (int) $p['armed'], 'age' => $t - (int) $p['moved'], 's' => $p['state'] ? json_decode($p['state']) : null];
 }
 if ($room >= 0 && !empty($in['e']) && is_array($in['e'])) {
  $recent = (int) row('SELECT COUNT(*) AS n FROM ag_events WHERE uid=? AND at>?', $uid, $t - 10000)['n'];
  foreach (array_slice($in['e'], 0, 8) as $e) {
   $kind = is_array($e) ? ($e[0] ?? '') : '';
   // Chat is plain text: control characters out, at most 120 characters.
   if ($kind === 'chat') {
    $say = is_array($e[1] ?? null) && is_string($e[1][0] ?? null) ? trim((string) preg_replace('/[\p{C}\s]+/u', ' ', $e[1][0])) : '';
    if ($say === '' || !preg_match('/^.{1,120}/u', $say, $cut) || $recent++ > 40) continue;
    run('INSERT INTO ag_events(uid,room,kind,data,at) VALUES(?,?,?,?,?)', $uid, $room, $kind, json_encode([$cut[0]]), $t);
    continue;
   }
   $size = ['shot' => 8, 'blast' => 5, 'down' => 5, 'cm' => 7][is_string($kind) ? $kind : ''] ?? 0;
   $data = $size ? numbers($e[1] ?? null, $size) : null;
   // Weapons only exist between two pilots who both switched them on.
   // Flares and chaff are seen by everybody.
   if (!$data || (!$armed && $kind !== 'cm') || $recent++ > 40) continue;
   $at = $kind === 'shot' ? 7 : ($kind === 'blast' ? 4 : -1);
   if ($at > 0) {
    $aim = 0;
    foreach ($players as $p) if ($p['id'] === (int) $data[$at] && $p['armed'] && $p['s']) $aim = $p['id'];
    $data[$at] = $aim;
   }
   run('INSERT INTO ag_events(uid,room,kind,data,at) VALUES(?,?,?,?,?)', $uid, $room, $kind, json_encode($data), $t);
  }
 }
 $after = is_int($in['after'] ?? null) ? $in['after'] : -1;
 $last = (int) (row('SELECT MAX(id) AS n FROM ag_events')['n'] ?? 0);
 $events = [];
 if ($room >= 0 && $after >= 0 && $after < $last)
  foreach (rows('SELECT e.*,a.name FROM ag_events e JOIN ag_pilots a ON a.id=e.uid WHERE e.id>? AND e.room=? AND e.uid<>? AND e.at>? ORDER BY e.id LIMIT 60', $after, $room, $uid, $t - 12000) as $e)
   $events[] = ['from' => (int) $e['uid'], 'name' => $e['name'], 'kind' => $e['kind'], 'd' => json_decode($e['data'])];
 $group = [];
 if ($grp) foreach (rows('SELECT p.uid,p.seen,p.mode,p.state,a.name FROM ag_players p JOIN ag_pilots a ON a.id=p.uid WHERE p.grp=? AND p.seen>? ORDER BY a.name LIMIT 12', $grp, $t - 600000) as $p)
  $group[] = ['id' => (int) $p['uid'], 'name' => $p['name'], 'on' => $t - (int) $p['seen'] < 15000, 'fly' => $p['state'] !== null && $p['mode'] === 'group'];
 $invites = [];
 foreach (rows('SELECT i.id,a.name FROM ag_invites i JOIN ag_pilots a ON a.id=i.sender WHERE i.target=? AND i.at>? ORDER BY i.id LIMIT 3', $uid, $t - 60000) as $i) $invites[] = ['id' => (int) $i['id'], 'name' => $i['name']];
 $online = (int) row("SELECT COUNT(*) AS n FROM ag_players WHERE mode='all' AND seen>?", $t - 15000)['n'];
 if (random_int(0, 150) === 0) {
  run('DELETE FROM ag_events WHERE at<?', $t - 60000);
  run('DELETE FROM ag_invites WHERE at<?', $t - 120000);
  run('DELETE FROM ag_sessions WHERE expires<?', $t);
 }
 return ['id' => $uid, 'players' => $players, 'group' => $group, 'invites' => $invites, 'events' => $events, 'last' => $last, 'online' => $online];
}

// Open api/oyun.php?op=durum in a browser to see whether the host keeps what is written.
function status() {
 global $db;
 $db = connect();
 $db->exec('CREATE TABLE IF NOT EXISTS ag_mark(v CHAR(12) NOT NULL)');
 $mark = row('SELECT v FROM ag_mark LIMIT 1');
 if (!$mark) { run('INSERT INTO ag_mark(v) VALUES(?)', bin2hex(random_bytes(4))); $mark = row('SELECT v FROM ag_mark LIMIT 1'); }
 $outside = strpos(str_replace('\\', '/', store_shown()), str_replace('\\', '/', __DIR__)) !== 0;
 send(['surum' => 2, 'php' => PHP_VERSION, 'veritabani' => $db->getAttribute(PDO::ATTR_DRIVER_NAME), 'yer' => $outside ? 'web klasörünün dışında' : 'api/veri',
  'kayitli_oyuncu' => (int) row('SELECT COUNT(*) AS n FROM ag_pilots')['n'], 'kutu' => $mark['v'], 'sunucu' => substr(md5((string) gethostname()), 0, 6)]);
}
function store_shown(): string { $f = __DIR__ . '/ayar.php'; return is_file($f) ? __DIR__ . '/mysql' : store(); }
function serve() {
 global $db;
 if (($_SERVER['REQUEST_METHOD'] ?? '') === 'GET' && ($_GET['op'] ?? '') === 'durum') return status();
 if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST' || ($_SERVER['HTTP_X_AVGEEK'] ?? '') !== 'story' || ($_SERVER['HTTP_SEC_FETCH_SITE'] ?? '') === 'cross-site') refuse(403, 'İstek kabul edilmedi.');
 $raw = (string) file_get_contents('php://input', false, null, 0, 6001);
 if (strlen($raw) > 6000) refuse(413, 'İstek çok uzun.');
 $in = json_decode($raw, true, 6);
 if (!is_array($in)) refuse(400, 'Geçersiz istek.');
 $op = (string) ($_GET['op'] ?? '');
 $db = connect();
 $key = is_string($in['k'] ?? null) ? $in['k'] : (string) ($_COOKIE['avgstory'] ?? '');
 $sid = hash('sha256', preg_match('/^[0-9a-f]{64}$/', $key) ? $key : '');
 $t = now();
 $profile = function (int $id) { $p = row('SELECT id,name,level FROM ag_pilots WHERE id=?', $id); return ['id' => (int) $p['id'], 'name' => $p['name'], 'level' => (int) $p['level']]; };

 if ($op === 'register' || $op === 'login') {
  $ip = hash('sha256', 'avgeek' . ($_SERVER['REMOTE_ADDR'] ?? ''));
  run('DELETE FROM ag_tries WHERE at<?', $t - 60000);
  if ((int) row('SELECT COUNT(*) AS n FROM ag_tries WHERE ip=?', $ip)['n'] >= 30) refuse(429, 'Bir dakika bekleyip tekrar dene.');
  run('INSERT INTO ag_tries(ip,at) VALUES(?,?)', $ip, $t);
  $name = is_string($in['name'] ?? null) ? trim($in['name']) : '';
  if (class_exists('Normalizer')) $name = (string) Normalizer::normalize($name, Normalizer::FORM_KC);
  $pass = $in['pass'] ?? null;
  if (!preg_match('/^[\p{L}\d_]{3,20}$/u', $name) || !is_string($pass) || strlen($pass) < 8 || strlen($pass) > 128) refuse(400, 'Nick 3–20 harf, rakam veya alt çizgi, şifre 8–128 karakter olmalı.');
  $handle = handle($name);
  $old = row('SELECT id,secret FROM ag_pilots WHERE handle=?', $handle);
  if ($op === 'register') {
   if ($old) refuse(409, 'Bu nick alınmış. Senin hesabınsa Giriş yap düğmesine bas.');
   try { run('INSERT INTO ag_pilots(handle,name,secret) VALUES(?,?,?)', $handle, $name, password_hash(fold($pass), PASSWORD_DEFAULT)); }
   catch (PDOException $e) { if (substr((string) $e->getCode(), 0, 2) === '23') refuse(409, 'Bu nick alınmış. Senin hesabınsa Giriş yap düğmesine bas.'); throw $e; }
   $uid = (int) row('SELECT id FROM ag_pilots WHERE handle=?', $handle)['id'];
  } else {
   $ok = $old && password_verify(fold($pass), $old['secret']);
   if (!$old) refuse(401, 'Bu nickte hesap yok. Önce Kaydol düğmesine bas.');
   if (!$ok) refuse(401, 'Şifre yanlış.');
   $uid = (int) $old['id'];
  }
  $value = bin2hex(random_bytes(32));
  run('DELETE FROM ag_sessions WHERE token=?', $sid);
  run('INSERT INTO ag_sessions(token,uid,expires) VALUES(?,?,?)', hash('sha256', $value), $uid, $t + 2592000000);
  cookie($value, 2592000);
  // Some hosts drop cookies, so the game keeps the same key itself.
  return send($profile($uid) + ['key' => $value]);
 }
 $s = row('SELECT uid FROM ag_sessions WHERE token=? AND expires>?', $sid, $t);
 if ($op === 'logout') {
  if ($s) run('UPDATE ag_players SET seen=0,mode=?,grp=0,state=NULL WHERE uid=?', 'off', $s['uid']);
  run('DELETE FROM ag_sessions WHERE token=?', $sid);
  cookie('', 0);
  return send(new stdClass());
 }
 if (!$s) { if ($op === 'me') return send(null); refuse(401, 'AVGEEK Games hesabınla giriş yap.'); }
 $uid = (int) $s['uid'];
 if ($op === 'me') return send($profile($uid));
 if ($op === 'sync') return send(sync($uid, $in));
 if ($op === 'complete') {
  $id = $in['mission'] ?? null;
  if (!is_int($id) || $id < 0 || $id >= 25) refuse(400, 'Görev geçersiz.');
  if ($profile($uid)['level'] < $id) refuse(409, 'Önceki görevleri tamamla.');
  run('UPDATE ag_pilots SET level=level+1 WHERE id=? AND level=?', $uid, $id);
  return send($profile($uid));
 }
 if ($op === 'invite') {
  $to = row('SELECT a.id,a.name,p.seen,p.grp FROM ag_pilots a LEFT JOIN ag_players p ON p.uid=a.id WHERE a.handle=?', handle(trim(is_string($in['name'] ?? null) ? $in['name'] : '')));
  if (!$to) refuse(404, 'Bu nickte bir oyuncu yok.');
  if ((int) $to['id'] === $uid) refuse(400, 'Kendine istek atamazsın.');
  if ($t - (int) $to['seen'] > 15000) refuse(409, $to['name'] . ' şu an oyunda değil.');
  $me = row('SELECT grp FROM ag_players WHERE uid=?', $uid);
  if (!$me) refuse(409, 'Önce çok oyunculuya gir.');
  $grp = (int) $me['grp'];
  if ($grp && (int) $to['grp'] === $grp) refuse(409, $to['name'] . ' zaten grubunda.');
  if ($grp && (int) row('SELECT COUNT(*) AS n FROM ag_players WHERE grp=? AND seen>?', $grp, $t - 600000)['n'] >= 8) refuse(409, 'Grup dolu. En fazla 8 kişi.');
  if ((int) row('SELECT COUNT(*) AS n FROM ag_invites WHERE sender=? AND at>?', $uid, $t - 60000)['n'] >= 10) refuse(429, 'Çok fazla istek attın. Bir dakika bekle.');
  if (!$grp) { $grp = random_int(1, 2000000000); run('UPDATE ag_players SET grp=? WHERE uid=?', $grp, $uid); }
  run('DELETE FROM ag_invites WHERE sender=? AND target=?', $uid, $to['id']);
  run('INSERT INTO ag_invites(sender,target,grp,at) VALUES(?,?,?,?)', $uid, $to['id'], $grp, $t);
  return send(['name' => $to['name']]);
 }
 if ($op === 'answer') {
  $i = row('SELECT * FROM ag_invites WHERE id=? AND target=? AND at>?', is_int($in['id'] ?? null) ? $in['id'] : 0, $uid, $t - 90000);
  if (!$i) refuse(410, 'İsteğin süresi dolmuş.');
  run('DELETE FROM ag_invites WHERE id=?', $i['id']);
  if (!empty($in['yes'])) {
   if ((int) row('SELECT COUNT(*) AS n FROM ag_players WHERE grp=? AND seen>?', $i['grp'], $t - 600000)['n'] >= 8) refuse(409, 'Grup dolu.');
   run('UPDATE ag_players SET grp=? WHERE uid=?', $i['grp'], $uid);
  }
  return send(new stdClass());
 }
 if ($op === 'leave') { run('UPDATE ag_players SET grp=0 WHERE uid=?', $uid); return send(new stdClass()); }
 refuse(404, 'Bulunamadı');
}
try { serve(); }
catch (Refusal $e) { send(['error' => $e->getMessage()], $e->getCode()); }
catch (Throwable $e) { error_log('avgeek: ' . $e->getMessage()); send(['error' => 'Hesap servisi yanıt veremedi.'], 500); }
