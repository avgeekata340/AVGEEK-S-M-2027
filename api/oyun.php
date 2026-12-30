<?php
// AVGEEK Games hesabı ve çok oyunculu servis. PHP 7.2+, SQLite ya da MySQL.
// Aynı uçlar story-server.mjs içinde de var; oyun ikisini ayırt etmez.
declare(strict_types=1);
error_reporting(E_ALL);
ini_set('display_errors', '0');
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');

// How long a browser stays signed in, in seconds; counted anew at every visit.
const PRESENCE_MS = 45000;
const LONG = 15552000;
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
 // Accounts stay where they already are, even if another folder has become writable since.
 foreach ($places as $dir) if (@is_file($dir . '/oyun.sqlite') && @is_writable($dir)) return $dir . '/oyun.sqlite';
 $inside = __DIR__ . '/veri/ad.php';
 if (@is_file($inside)) { $name = @include $inside; if (is_string($name) && @is_file(__DIR__ . '/veri/' . $name . '.sqlite')) return __DIR__ . '/veri/' . $name . '.sqlite'; }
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
 try { $db->query('SELECT 1 FROM ag_guard LIMIT 1'); }
 catch (PDOException $e) {
  // Tables are made once, by one visitor at a time.
  $lock = $my ? null : @fopen($file . '.kilit', 'c');
  if ($lock) flock($lock, LOCK_EX);
  $id = $my ? 'BIGINT PRIMARY KEY AUTO_INCREMENT' : 'INTEGER PRIMARY KEY AUTOINCREMENT';
  $end = $my ? ' ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin' : '';
  foreach ([
   "ag_pilots(id $id,handle VARCHAR(40) NOT NULL UNIQUE,name VARCHAR(40) NOT NULL,secret VARCHAR(255) NOT NULL,level INTEGER NOT NULL DEFAULT 0)",
   "ag_guard(uid BIGINT PRIMARY KEY,secret VARCHAR(255) NOT NULL,fails INTEGER NOT NULL DEFAULT 0,at BIGINT NOT NULL DEFAULT 0)",
   "ag_sessions(token CHAR(64) PRIMARY KEY,uid BIGINT NOT NULL,expires BIGINT NOT NULL)",
   "ag_tries(ip CHAR(64) NOT NULL,at BIGINT NOT NULL)",
   "ag_players(uid BIGINT PRIMARY KEY,seen BIGINT NOT NULL,mode VARCHAR(8) NOT NULL,grp BIGINT NOT NULL DEFAULT 0,armed INTEGER NOT NULL DEFAULT 0,moved BIGINT NOT NULL DEFAULT 0,state TEXT)",
   "ag_invites(id $id,sender BIGINT NOT NULL,target BIGINT NOT NULL,grp BIGINT NOT NULL,at BIGINT NOT NULL)",
   "ag_events(id $id,uid BIGINT NOT NULL,room BIGINT NOT NULL,kind VARCHAR(8) NOT NULL,data TEXT NOT NULL,at BIGINT NOT NULL)",
   "ag_career(uid BIGINT PRIMARY KEY,points INTEGER NOT NULL DEFAULT 0,wins INTEGER NOT NULL DEFAULT 0,losses INTEGER NOT NULL DEFAULT 0,kills INTEGER NOT NULL DEFAULT 0,downs INTEGER NOT NULL DEFAULT 0)",
   "ag_match(id $id,owner BIGINT NOT NULL,status INTEGER NOT NULL DEFAULT 0,won INTEGER NOT NULL DEFAULT 0,host BIGINT NOT NULL,at BIGINT NOT NULL,home VARCHAR(12) NOT NULL,away VARCHAR(12) NOT NULL,air INTEGER NOT NULL,bots TEXT,botsat BIGINT NOT NULL DEFAULT 0)",
   "ag_seats(mid BIGINT NOT NULL,seat INTEGER NOT NULL,uid BIGINT NOT NULL,data VARCHAR(80) NOT NULL,ready INTEGER NOT NULL DEFAULT 0,able BIGINT NOT NULL DEFAULT 0,gone BIGINT NOT NULL DEFAULT 0,killer BIGINT NOT NULL DEFAULT 0,score INTEGER NOT NULL DEFAULT 0,PRIMARY KEY(mid,seat)" . ($my ? ',KEY uid(uid)' : '') . ')',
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

// The answer to the security question: case, spaces and signs do not matter.
function answer($raw): string {
 $s = is_string($raw) && strlen($raw) <= 240 ? $raw : '';
 if (class_exists('Normalizer')) $s = (string) Normalizer::normalize($s, Normalizer::FORM_KC);
 $s = (string) preg_replace('/[^\p{L}\d]+/u', '', handle($s));
 return preg_match('/^.{2,60}$/u', $s) ? $s : '';
}
function guard(int $uid, string $answer) {
 $secret = password_hash(fold($answer), PASSWORD_DEFAULT);
 if (row('SELECT uid FROM ag_guard WHERE uid=?', $uid)) return;
 try { run('INSERT INTO ag_guard(uid,secret) VALUES(?,?)', $uid, $secret); } catch (PDOException $e) {}
}

function numbers($list, int $n): ?array {
 if (!is_array($list) || count($list) !== $n) return null;
 $out = [];
 foreach (array_values($list) as $v) {
  if (!is_int($v) && !is_float($v) || !is_finite((float) $v) || abs($v) > 1e13) return null;
  $out[] = $v;
 }
 return $out;
}

// --- Story Mode: matches of up to four against four ---------------------------
// Seats 0–3 are our side, 4–7 the opponents. A seat without an account is a bot,
// known to everybody in the match as −(seat+1). One pilot's browser flies the bots.
const BOTS = ['Doğan', 'Atmaca', 'Yıldırım', 'Bozkurt', 'Kartal', 'Şahin', 'Akbaba', 'Pençe'];
const STEPS = [0, 300, 900, 1900, 3400, 5500, 8200, 11800, 16000];
function rankOf(int $points): int { $r = 0; foreach (STEPS as $i => $p) if ($points >= $p) $r = $i; return $r; }
function worth(int $rank): int { return 10 + 10 * $rank; }
// Seats 8–15 and 16–23 are what the two sides have on the ground: [kind,x,z,heading].
const UNITS = ['Tank', 'Hava savunma', 'Radar'];
const WORTH = [8, 30, 20];
function sideOf(int $seat): int { return ($seat < 8 ? $seat > 3 : $seat > 15) ? 1 : 0; }
function price(array $s): int { return $s['seat'] > 7 ? WORTH[$s['data'][0]] : worth($s['rank']); }
// A side is beaten once all its aircraft, or everything it had on the ground, is gone.
function beaten(array $seats, int $side): bool {
 foreach ([false, true] as $land) {
  $n = $left = 0;
  foreach ($seats as $s) if ($s['seat'] > 7 === $land && sideOf($s['seat']) === $side) { $n++; if (!$s['gone']) $left++; }
  if ($n && !$left) return true;
 }
 return false;
}
// aircraft, rank (1 for a friend: "my own aircraft"), short missile, how many, long missile, how many, ground weapon, how many
function gear($raw): ?array {
 $s = numbers($raw, 6) ?? numbers($raw, 8);
 if (!$s) return null;
 $s = array_map('intval', $s); $g = $s[6] ?? -1; $c = $s[7] ?? 0;
 foreach ([$s[2], $s[4], $g] as $v) if ($v < -1 || $v > 99) return null;
 return $s[0] < 0 || ($s[0] > 4 && $s[0] !== 7 && $s[0] !== 8) || $s[1] < 0 || $s[1] > 8 || $s[3] < 0 || $s[5] < 0 || $c < 0 || $s[3] + $s[5] + $c > 6 ? null : $s;
}
// The rank a browser remembers for an account this server has lost, within what those fights could have given.
function restored($raw): ?array {
 $c = numbers($raw, 5);
 if (!$c || min($c) < 0) return null;
 [$p, $w, $l, $k, $d] = array_map('intval', $c);
 return [min($p, 20000, $w * 830 + $k * 90), min($w, 3000), min($l, 3000), min($k, 9000), min($d, 3000)];
}
function career(int $uid): array {
 $c = row('SELECT points,wins,losses,kills,downs FROM ag_career WHERE uid=?', $uid) ?: ['points' => 0, 'wins' => 0, 'losses' => 0, 'kills' => 0, 'downs' => 0];
 return array_map('intval', $c);
}
function seats(int $mid): array {
 $list = rows('SELECT s.*,a.name,c.points FROM ag_seats s LEFT JOIN ag_pilots a ON a.id=s.uid LEFT JOIN ag_career c ON c.uid=s.uid WHERE s.mid=? ORDER BY s.seat', $mid);
 foreach ($list as &$s) {
  foreach (['seat', 'uid', 'ready', 'able', 'gone', 'killer', 'score', 'points'] as $k) $s[$k] = (int) $s[$k];
  $s['data'] = json_decode($s['data']);
  $s['id'] = $s['uid'] ?: -$s['seat'] - 1;
  $s['rank'] = $s['uid'] ? rankOf($s['points']) : ($s['seat'] > 7 ? 0 : (int) $s['data'][1]);
  if (!$s['uid']) $s['name'] = $s['seat'] > 7 ? UNITS[$s['data'][0]] . ' ' . ($s['seat'] % 8 + 1) : BOTS[$s['seat']];
 }
 unset($s);
 return $list;
}
// The newest match this pilot has a place in and has not left.
function fight(int $uid, int $t) {
 $m = row('SELECT m.*,s.seat,s.ready FROM ag_match m JOIN ag_seats s ON s.mid=m.id WHERE s.uid=? ORDER BY m.id DESC LIMIT 1', $uid);
 return $m && (int) $m['ready'] < 2 && (int) $m['status'] < 3 && $t - (int) $m['at'] < ((int) $m['status'] === 1 ? 7200000 : 300000) ? $m : null;
}
function settle(int $mid, bool $abandoned = false) {
 $list = seats($mid);
 $over = beaten($list, 1);
 if (!$over && !beaten($list, 0) && !$abandoned) return;
 $home = $over && !$abandoned ? 1 : 0;
 // Only the request that closes the match hands out the points.
 if (!run('UPDATE ag_match SET status=2,won=?,at=? WHERE id=? AND status=1', $home, now(), $mid)->rowCount()) return;
 foreach ($list as $s) {
  if (!$s['uid']) continue;
  $score = $kills = $total = 0; $side = sideOf($s['seat']); $won = $abandoned ? 0 : ($side ? 1 - $home : $home);
  foreach ($list as $x) if (sideOf($x['seat']) !== $side) { $total += price($x); if ($x['gone'] && $x['killer'] === $s['uid']) { $kills += $x['seat'] < 8 ? 1 : 0; $score += price($x); } }
  if ($won) $score += 20 + intdiv($total, 2) + ($s['gone'] ? 0 : 10);
  run('UPDATE ag_seats SET score=? WHERE mid=? AND seat=?', $score, $mid, $s['seat']);
  $add = [$score, $won, 1 - $won, $kills, $s['gone'] ? 1 : 0, $s['uid']];
  $sql = 'UPDATE ag_career SET points=points+?,wins=wins+?,losses=losses+?,kills=kills+?,downs=downs+? WHERE uid=?';
  if (!run($sql, ...$add)->rowCount()) {
   try { run('INSERT INTO ag_career(points,wins,losses,kills,downs,uid) VALUES(?,?,?,?,?,?)', ...$add); }
   catch (PDOException $e) { run($sql, ...$add); }
  }
 }
}
function fall(int $mid, int $seat, int $killer) {
 if (run('UPDATE ag_seats SET gone=?,killer=? WHERE mid=? AND seat=? AND gone=0', now(), $killer, $mid, $seat)->rowCount()) settle($mid);
}
// Everybody has said yes: the match begins.
function launch(int $mid) {
 if ((int) row('SELECT COUNT(*) AS n FROM ag_seats WHERE mid=? AND uid>0 AND ready=0', $mid)['n'] === 0) run('UPDATE ag_match SET status=1,at=? WHERE id=? AND status=0', now(), $mid);
}
function quit(array $m, int $uid) {
 $mid = (int) $m['id'];
 if ((int) $m['status'] === 0) {
  if ((int) $m['owner'] === $uid) run('UPDATE ag_match SET status=3 WHERE id=? AND status=0', $mid);
  else { run('DELETE FROM ag_seats WHERE mid=? AND uid=?', $mid, $uid); launch($mid); }
  return;
 }
 run('UPDATE ag_seats SET ready=2,able=0 WHERE mid=? AND uid=?', $mid, $uid);
 if ((int) $m['status'] !== 1) return;
 fall($mid, (int) $m['seat'], 0);
 if (!row('SELECT s.uid FROM ag_seats s JOIN ag_players p ON p.uid=s.uid WHERE s.mid=? AND s.ready=1 AND p.seen>? LIMIT 1', $mid, now() - 45000)) settle($mid, true);
}
function arrange(int $uid, array $in): array {
 $t = now(); $places = [];
 foreach (['home', 'away'] as $k) if (!is_string($in[$k] ?? null) || !preg_match('/^[A-Z0-9]{2,6}-\d\d[LRC]?$/', $in[$k])) refuse(400, 'Havalimanı geçersiz.');
 $met = [];
 if ((int) row('SELECT COUNT(*) AS n FROM ag_match WHERE owner=? AND at>?', $uid, $t - 60000)['n'] >= ((int) getenv('AVGEEK_DENEME') ?: 20)) refuse(429, 'Çok sık savaş kurdun. Bir dakika bekle.');
 $land = $in['yer'] ?? []; $next = [8, 16]; $units = [];
 if (!is_array($land) || count($land) > 16) refuse(400, 'Kara birliği geçersiz.');
 foreach ($land as $raw) {
  $u = numbers($raw, 5);
  if (!$u) refuse(400, 'Kara birliği geçersiz.');
  [$side, $kind, $x, $z, $to] = array_map('intval', $u);
  if ($side < 0 || $side > 1 || $kind < 0 || $kind > 2 || abs($x) > 9e6 || abs($z) > 9e6 || $to < 0 || $to > 360 || $next[$side] > 15 + $side * 8) refuse(400, 'Kara birliği geçersiz.');
  $units[] = [$next[$side]++, 0, json_encode([$kind, $x, $z, $to])];
 }
 foreach (['us' => 0, 'them' => 4] as $side => $first) {
  $list = $in[$side] ?? null;
  if (!is_array($list) || count($list) < ($first && $next[1] > 16 ? 0 : 1) || count($list) > 4) refuse(400, 'Her takımda 1 ile 4 arası pilot olmalı.');
  foreach (array_values($list) as $i => $raw) {
   $who = is_array($raw) && is_int($raw[0] ?? null) ? $raw[0] : -1;
   $s = $who >= 0 ? gear(array_slice($raw, 1)) : null;
   if (!$s || $first === 0 && $i === 0 && $who !== $uid) refuse(400, 'Senaryo geçersiz.');
   if ($who && $who !== $uid) {
    $p = row('SELECT p.seen,p.grp,a.name FROM ag_players p JOIN ag_pilots a ON a.id=p.uid WHERE p.uid=?', $who);
    if (!$p || $t - (int) $p['seen'] > PRESENCE_MS) refuse(409, ($p ? $p['name'] : 'Arkadaşın') . ' şu an oyunda değil.');
    $busy = fight($who, $t);
    if ($busy && (int) $busy['status'] === 1 && $t - (int) $busy['at'] < 3600000) refuse(409, $p['name'] . ' şu an başka bir savaşta.');
   }
   if ($who && isset($met[$who])) refuse(400, 'Aynı pilot iki kez seçilmiş.');
   if ($who) $met[$who] = 1;
   $places[] = [$first + $i, $who, json_encode($s)];
  }
 }
 $places = array_merge($places, $units);
 $old = fight($uid, $t);
 if ($old && (int) $old['status'] < 2) quit($old, $uid);
 run('INSERT INTO ag_match(owner,host,at,home,away,air) VALUES(?,?,?,?,?,?)', $uid, $uid, $t, $in['home'], $in['away'], empty($in['air']) ? 0 : 1);
 $mid = (int) row('SELECT MAX(id) AS n FROM ag_match WHERE owner=?', $uid)['n'];
 foreach ($places as $p) run('INSERT INTO ag_seats(mid,seat,uid,data) VALUES(?,?,?,?)', $mid, ...$p);
 return ['id' => $mid];
}

function sync(int $uid, array $in): array {
 $t = now();
 $mode = in_array($in['mode'] ?? '', ['all', 'group', 'match'], true) ? $in['mode'] : 'off';
 $m = fight($uid, $t); $mid = $m ? (int) $m['id'] : 0;
 $war = $mode === 'match' && $m && (int) $m['status'] === 1 && ($in['m'] ?? 0) === $mid;
 if ($mode === 'match' && !$war) $mode = 'off';
 $armed = $war || !empty($in['armed']) && $mode !== 'off' ? 1 : 0;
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
 $players = $seats = []; $host = false;
 if ($war) {
  // Someone else flies the bots once the pilot who did is paused or gone.
  run('UPDATE ag_seats SET able=? WHERE mid=? AND uid=?', empty($in['h']) ? 0 : $t, $mid, $uid);
  $seats = seats($mid); $flies = (int) $m['host']; $heir = 0; $ok = false;
  foreach ($seats as $s) if ($s['uid'] && $s['able'] > $t - 7000) { if ($s['uid'] === $flies) $ok = true; if (!$heir) $heir = $s['uid']; }
  if (!$ok && $heir) { run('UPDATE ag_match SET host=? WHERE id=? AND host=?', $heir, $mid, $flies); $flies = $heir; }
  $host = $flies === $uid; $room = 5000000000 + $mid;
  if ($host && is_array($in['b'] ?? null)) {
   $bots = [];
   foreach (array_slice($in['b'], 0, 8) as $b) if ($b = numbers($b, 19)) $bots[] = $b;
   run('UPDATE ag_match SET bots=?,botsat=? WHERE id=?', json_encode($bots), $t, $mid);
  }
  $states = [];
  foreach (rows("SELECT p.* FROM ag_players p JOIN ag_seats s ON s.uid=p.uid WHERE s.mid=? AND p.uid<>?", $mid, $uid) as $p) $states[(int) $p['uid']] = $p;
  foreach ($seats as $s) if (isset($states[$s['uid']]) && !$s['gone']) {
   $p = $states[$s['uid']];
   if ($t - (int) $p['seen'] > 45000) { fall($mid, $s['seat'], 0); continue; }
   $players[] = ['id' => $s['uid'], 'name' => $s['name'], 'armed' => 1, 'r' => $s['rank'], 'side' => $s['seat'] < 4 ? 0 : 1, 'age' => $t - (int) $p['moved'], 's' => $p['mode'] === 'match' && $p['state'] ? json_decode($p['state']) : null];
  }
  if (!$host && $m['bots']) {
   $by = array_column($seats, null, 'seat');
   foreach (json_decode($m['bots']) as $b) if (isset($by[$b[0]]) && !$by[$b[0]]['uid'] && !$by[$b[0]]['gone'])
    $players[] = ['id' => -$b[0] - 1, 'name' => BOTS[$b[0]], 'armed' => 1, 'r' => $by[$b[0]]['rank'], 'side' => $b[0] < 4 ? 0 : 1, 'age' => $t - (int) $m['botsat'], 's' => array_slice($b, 1, 16), 'x' => array_slice($b, 17)];
  }
 } elseif ($room >= 0) {
  $list = $room ? rows("SELECT p.*,a.name,c.points FROM ag_players p JOIN ag_pilots a ON a.id=p.uid LEFT JOIN ag_career c ON c.uid=p.uid WHERE p.mode='group' AND p.grp=? AND p.uid<>? AND p.seen>? LIMIT 60", $room, $uid, $t - PRESENCE_MS)
   : rows("SELECT p.*,a.name,c.points FROM ag_players p JOIN ag_pilots a ON a.id=p.uid LEFT JOIN ag_career c ON c.uid=p.uid WHERE p.mode='all' AND p.uid<>? AND p.seen>? LIMIT 60", $uid, $t - PRESENCE_MS);
  foreach ($list as $p) $players[] = ['id' => (int) $p['uid'], 'name' => $p['name'], 'armed' => (int) $p['armed'], 'r' => rankOf((int) $p['points']), 'age' => $t - (int) $p['moved'], 's' => $p['state'] ? json_decode($p['state']) : null];
 }
 if ($room >= 0 && !empty($in['e']) && is_array($in['e'])) {
  $recent = (int) row('SELECT COUNT(*) AS n FROM ag_events WHERE uid=? AND at>?', $uid, $t - 10000)['n'];
  foreach (array_slice($in['e'], 0, $war ? 24 : 8) as $e) {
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
   if (!$data || (!$armed && $kind !== 'cm') || $recent++ > ($war ? 200 : 40)) continue;
   $from = $uid;
   if ($war && isset($e[2])) {
    // The pilot who flies the bots speaks for them.
    foreach ($seats as $s) if ($host && !$s['uid'] && $s['id'] === $e[2]) $from = $e[2];
    if ($from === $uid) continue;
   }
   $at = $kind === 'shot' ? 7 : ($kind === 'blast' ? 4 : -1);
   if ($at > 0) {
    $aim = 0;
    foreach ($players as $p) if ($p['id'] === (int) $data[$at] && $p['armed'] && $p['s']) $aim = $p['id'];
    foreach ($seats as $s) if ($s['id'] === (int) $data[$at] && !$s['gone']) $aim = $s['id'];
    $data[$at] = $aim;
   }
   run('INSERT INTO ag_events(uid,room,kind,data,at) VALUES(?,?,?,?,?)', $from, $room, $kind, json_encode($data), $t);
   if ($war && $kind === 'down') {
    $by = 0; $place = null;
    foreach ($seats as $s) { if ($s['id'] === (int) $data[0]) $by = $s['id']; if ($s['id'] === $from) $place = $s['seat']; }
    if ($place !== null) fall($mid, $place, $by);
   }
  }
 }
 $after = is_int($in['after'] ?? null) ? $in['after'] : -1;
 $last = (int) (row('SELECT MAX(id) AS n FROM ag_events')['n'] ?? 0);
 $events = []; $called = array_column($seats, 'name', 'id');
 if ($room >= 0 && $after >= 0 && $after < $last)
  foreach (rows('SELECT e.*,a.name FROM ag_events e LEFT JOIN ag_pilots a ON a.id=e.uid WHERE e.id>? AND e.room=? AND e.uid<>? AND e.at>? ORDER BY e.id LIMIT 60', $after, $room, $uid, $t - 12000) as $e)
   if (!$host || (int) $e['uid'] > 0) $events[] = ['from' => (int) $e['uid'], 'name' => $e['name'] ?? $called[(int) $e['uid']] ?? '', 'kind' => $e['kind'], 'd' => json_decode($e['data'])];
 $group = [];
 if ($grp) foreach (rows('SELECT p.uid,p.seen,p.mode,p.state,a.name,c.points FROM ag_players p JOIN ag_pilots a ON a.id=p.uid LEFT JOIN ag_career c ON c.uid=p.uid WHERE p.grp=? AND p.seen>? ORDER BY a.name LIMIT 12', $grp, $t - 600000) as $p)
  $group[] = ['id' => (int) $p['uid'], 'name' => $p['name'], 'r' => rankOf((int) $p['points']), 'on' => $t - (int) $p['seen'] < PRESENCE_MS, 'fly' => $p['state'] !== null && $p['mode'] === 'group'];
 $invites = [];
 foreach (rows('SELECT i.id,a.name FROM ag_invites i JOIN ag_pilots a ON a.id=i.sender WHERE i.target=? AND i.at>? ORDER BY i.id LIMIT 3', $uid, $t - 60000) as $i) $invites[] = ['id' => (int) $i['id'], 'name' => $i['name']];
 $online = (int) row("SELECT COUNT(*) AS n FROM ag_players WHERE mode='all' AND seen>?", $t - PRESENCE_MS)['n'];
 if (random_int(0, 150) === 0) {
  run('DELETE FROM ag_events WHERE at<?', $t - 60000);
  run('DELETE FROM ag_invites WHERE at<?', $t - 120000);
  run('DELETE FROM ag_sessions WHERE expires<?', $t);
  run('DELETE FROM ag_seats WHERE mid IN (SELECT id FROM ag_match WHERE at<?)', $t - 86400000);
  run('DELETE FROM ag_match WHERE at<?', $t - 86400000);
 }
 $match = null;
 if ($m) {
  // Read again: this very request may have ended it.
  $m = row('SELECT * FROM ag_match WHERE id=?', $mid); $seats = seats($mid); $kills = [[], []];
  foreach ($seats as $s) if ($s['gone']) $kills[1 - sideOf($s['seat'])][] = $s['killer'];
  $kills = array_map('array_count_values', $kills);
  $match = ['id' => $mid, 'owner' => (int) $m['owner'], 'status' => (int) $m['status'], 'won' => (int) $m['won'], 'host' => $host, 'home' => $m['home'], 'away' => $m['away'], 'air' => (int) $m['air'], 't' => $t - (int) $m['at'], 'seats' => []];
  foreach ($seats as $s) $match['seats'][] = ['seat' => $s['seat'], 'uid' => $s['uid'], 'id' => $s['id'], 'name' => $s['name'], 'r' => $s['rank'], 'd' => $s['data'], 'ready' => $s['ready'], 'gone' => $s['gone'] ? 1 : 0, 'killer' => $s['killer'], 'kills' => $kills[sideOf($s['seat'])][$s['id']] ?? 0, 'score' => $s['score']];
  if ($match['status'] === 2) $match['career'] = career($uid);
 }
 return ['id' => $uid, 'players' => $players, 'group' => $group, 'invites' => $invites, 'events' => $events, 'last' => $last, 'online' => $online, 'match' => $match];
}

// Open api/oyun.php?op=durum in a browser to see whether the host keeps what is written.
function status() {
 global $db;
 $db = connect();
 $db->exec('CREATE TABLE IF NOT EXISTS ag_mark(v CHAR(12) NOT NULL)');
 $mark = row('SELECT v FROM ag_mark LIMIT 1');
 if (!$mark) { run('INSERT INTO ag_mark(v) VALUES(?)', bin2hex(random_bytes(4))); $mark = row('SELECT v FROM ag_mark LIMIT 1'); }
 $outside = strpos(str_replace('\\', '/', store_shown()), str_replace('\\', '/', __DIR__)) !== 0;
 send(['surum' => 4, 'php' => PHP_VERSION, 'veritabani' => $db->getAttribute(PDO::ATTR_DRIVER_NAME), 'yer' => $outside ? 'web klasörünün dışında' : 'api/veri',
  'kayitli_oyuncu' => (int) row('SELECT COUNT(*) AS n FROM ag_pilots')['n'], 'kutu' => $mark['v'], 'sunucu' => substr(md5((string) gethostname()), 0, 6)]);
}
function store_shown(): string { $f = __DIR__ . '/ayar.php'; return is_file($f) ? __DIR__ . '/mysql' : store(); }
function serve() {
 global $db;
 if (($_SERVER['REQUEST_METHOD'] ?? '') === 'GET' && ($_GET['op'] ?? '') === 'durum') return status();
 if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST' || ($_SERVER['HTTP_X_AVGEEK'] ?? '') !== 'story' || ($_SERVER['HTTP_SEC_FETCH_SITE'] ?? '') === 'cross-site') refuse(403, 'İstek kabul edilmedi.');
 $raw = (string) file_get_contents('php://input', false, null, 0, 12001);
 if (strlen($raw) > 12000) refuse(413, 'İstek çok uzun.');
 $in = json_decode($raw, true, 6);
 if (!is_array($in)) refuse(400, 'Geçersiz istek.');
 $op = (string) ($_GET['op'] ?? '');
 $db = connect();
 $key = is_string($in['k'] ?? null) ? $in['k'] : (string) ($_COOKIE['avgstory'] ?? '');
 $sid = hash('sha256', preg_match('/^[0-9a-f]{64}$/', $key) ? $key : '');
 $t = now();
 $profile = function (int $id) { $p = row('SELECT id,name FROM ag_pilots WHERE id=?', $id); return ['id' => (int) $p['id'], 'name' => $p['name'], 'career' => career($id), 'guard' => (bool) row('SELECT uid FROM ag_guard WHERE uid=?', $id)]; };

 if ($op === 'register' || $op === 'login' || $op === 'reset') {
  $ip = hash('sha256', 'avgeek' . ($_SERVER['REMOTE_ADDR'] ?? ''));
  run('DELETE FROM ag_tries WHERE at<?', $t - 60000);
  if ((int) row('SELECT COUNT(*) AS n FROM ag_tries WHERE ip=?', $ip)['n'] >= ((int) getenv('AVGEEK_DENEME') ?: 30)) refuse(429, 'Bir dakika bekleyip tekrar dene.');
  run('INSERT INTO ag_tries(ip,at) VALUES(?,?)', $ip, $t);
  $name = is_string($in['name'] ?? null) ? trim($in['name']) : '';
  if (class_exists('Normalizer')) $name = (string) Normalizer::normalize($name, Normalizer::FORM_KC);
  $pass = $in['pass'] ?? null;
  if (!preg_match('/^[\p{L}\d_]{3,20}$/u', $name) || !is_string($pass) || strlen($pass) < 8 || strlen($pass) > 128) refuse(400, 'Nick 3–20 harf, rakam veya alt çizgi, şifre 8–128 karakter olmalı.');
  $handle = handle($name);
  $old = row('SELECT id,secret FROM ag_pilots WHERE handle=?', $handle);
  $word = answer($in['answer'] ?? '');
  if ($op !== 'login' && isset($in['answer']) && $word === '') refuse(400, 'Güvenlik cevabı en az 2 harf olmalı.');
  if ($op === 'register') {
   if ($old) refuse(409, 'Bu nick alınmış. Senin hesabınsa Giriş yap düğmesine bas.');
   try { run('INSERT INTO ag_pilots(handle,name,secret) VALUES(?,?,?)', $handle, $name, password_hash(fold($pass), PASSWORD_DEFAULT)); }
   catch (PDOException $e) { if (substr((string) $e->getCode(), 0, 2) === '23') refuse(409, 'Bu nick alınmış. Senin hesabınsa Giriş yap düğmesine bas.'); throw $e; }
   $uid = (int) row('SELECT id FROM ag_pilots WHERE handle=?', $handle)['id'];
   if ($word !== '') guard($uid, $word);
   if ($c = restored($in['career'] ?? null)) try { run('INSERT INTO ag_career(uid,points,wins,losses,kills,downs) VALUES(?,?,?,?,?,?)', $uid, ...$c); } catch (PDOException $e) {}
  } elseif ($op === 'reset') {
   $wrong = 'Nick veya güvenlik cevabı yanlış.';
   $g = $old ? row('SELECT * FROM ag_guard WHERE uid=?', $old['id']) : null;
   if (!$g) { password_verify(fold($word), '$2y$10$abcdefghijklmnopqrstuuW4XJ8f0yQ0Qk5m1hJm9jY0H2r3o4x5S'); refuse(401, $wrong); }
   // Five wrong answers close this way in for an hour. Counted before the check, so parallel tries gain nothing.
   run('UPDATE ag_guard SET fails=0 WHERE uid=? AND at<?', $old['id'], $t - 3600000);
   if (!run('UPDATE ag_guard SET fails=fails+1,at=? WHERE uid=? AND fails<5', $t, $old['id'])->rowCount()) refuse(429, 'Çok fazla yanlış cevap. Bir saat sonra tekrar dene.');
   if ($word === '' || !password_verify(fold($word), $g['secret'])) refuse(401, $wrong);
   $uid = (int) $old['id'];
   run('UPDATE ag_pilots SET secret=? WHERE id=?', password_hash(fold($pass), PASSWORD_DEFAULT), $uid);
   run('UPDATE ag_guard SET fails=0 WHERE uid=?', $uid);
   run('DELETE FROM ag_sessions WHERE uid=?', $uid);
  } else {
   $ok = $old && password_verify(fold($pass), $old['secret']);
   if (!$old) refuse(401, 'Bu nickte hesap yok. Önce Kaydol düğmesine bas.');
   if (!$ok) refuse(401, 'Şifre yanlış.');
   $uid = (int) $old['id'];
  }
  $value = bin2hex(random_bytes(32));
  run('DELETE FROM ag_sessions WHERE token=?', $sid);
  run('INSERT INTO ag_sessions(token,uid,expires) VALUES(?,?,?)', hash('sha256', $value), $uid, $t + LONG * 1000);
  cookie($value, LONG);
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
 if ($op === 'me') {
  // Whoever keeps playing is never asked for the password again.
  run('UPDATE ag_sessions SET expires=? WHERE token=?', $t + LONG * 1000, $sid); cookie($key, LONG);
  return send($profile($uid));
 }
 if ($op === 'sync') return send(sync($uid, $in));
 if ($op === 'guard') {
  $word = answer($in['answer'] ?? '');
  if ($word === '') refuse(400, 'Güvenlik cevabı en az 2 harf olmalı.');
  if (row('SELECT uid FROM ag_guard WHERE uid=?', $uid)) refuse(409, 'Güvenlik cevabın zaten kayıtlı.');
  guard($uid, $word); return send(new stdClass());
 }
 if ($op === 'top') {
  $list = [];
  foreach (rows('SELECT c.*,a.name FROM ag_career c JOIN ag_pilots a ON a.id=c.uid WHERE c.points>0 ORDER BY c.points DESC,c.uid LIMIT 20') as $c) $list[] = ['id' => (int) $c['uid'], 'name' => $c['name'], 'points' => (int) $c['points'], 'wins' => (int) $c['wins'], 'kills' => (int) $c['kills']];
  return send(['list' => $list, 'me' => 1 + (int) row('SELECT COUNT(*) AS n FROM ag_career WHERE points>?', career($uid)['points'])['n']]);
 }
 if (in_array($op, ['match', 'ready', 'go', 'quit'], true)) {
  // Story Mode: 'match' arranges one, 'ready' takes the seat, 'go' does not wait for the rest, 'quit' leaves.
  if ($op === 'match') return send(arrange($uid, $in));
  $m = fight($uid, $t);
  if (!$m || (int) $m['id'] !== ($in['id'] ?? 0)) { if ($op === 'quit') return send(new stdClass()); refuse(410, 'Bu savaş artık yok.'); }
  if ($op === 'quit') quit($m, $uid);
  if ($op === 'ready' && (int) $m['status'] === 0 && ($d = gear($in['d'] ?? null))) run('UPDATE ag_seats SET data=? WHERE mid=? AND uid=?', json_encode($d), $m['id'], $uid);
  if ($op === 'ready') run('UPDATE ag_seats SET ready=1 WHERE mid=? AND uid=? AND ready=0', $m['id'], $uid);
  if ($op === 'go') { if ((int) $m['owner'] !== $uid) refuse(403, 'Savaşı kuran başlatır.'); run('DELETE FROM ag_seats WHERE mid=? AND uid>0 AND uid<>? AND ready=0', $m['id'], $uid); }
  if ($op !== 'quit') launch((int) $m['id']);
  return send(new stdClass());
 }
 if ($op === 'find') {
  $to = row('SELECT a.id,a.name,p.seen FROM ag_pilots a LEFT JOIN ag_players p ON p.uid=a.id WHERE a.handle=?', handle(trim(is_string($in['name'] ?? null) ? $in['name'] : '')));
  if (!$to) refuse(404, 'Bu nickte bir oyuncu yok.');
  if ((int) $to['id'] === $uid) refuse(400, 'Bu senin nickin. Arkadaşınınkini yaz.');
  return send(['id' => (int) $to['id'], 'name' => $to['name'], 'on' => $t - (int) $to['seen'] < PRESENCE_MS]);
 }
 if ($op === 'invite') {
  $to = row('SELECT a.id,a.name,p.seen,p.grp FROM ag_pilots a LEFT JOIN ag_players p ON p.uid=a.id WHERE a.handle=?', handle(trim(is_string($in['name'] ?? null) ? $in['name'] : '')));
  if (!$to) refuse(404, 'Bu nickte bir oyuncu yok.');
  if ((int) $to['id'] === $uid) refuse(400, 'Kendine istek atamazsın.');
  if ($t - (int) $to['seen'] > PRESENCE_MS) refuse(409, $to['name'] . ' şu an oyunda değil.');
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
