<?php
// peta.php — OpenStreetMap data around a point, for the studio's "Lokasi nyata" scenes
//   peta.php?a=data&lat=-0.305&lon=100.369&r=150  -> Overpass JSON (roads, buildings, parks, water, trees, shops)
//   peta.php?a=cari&q=jam+gadang                    -> place search (Nominatim), up to 6 results
//   peta.php?a=cfg                                  -> {"google": true} when the owner set a Google key (the key itself stays here)
// Results are cached on disk for 30 days, so a popular spot is fetched from OpenStreetMap only once.
// Data © OpenStreetMap contributors (ODbL). The studio shows this credit in the video.
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: private, no-store');
// only approved accounts (and the admin) may use the map: keeps the Google key and the map quota for this site's own members
require __DIR__ . '/akun-lib.php';
$pu = current_user();
if (!is_admin() && (!$pu || ($pu['status'] ?? '') !== 'aktif')) { http_response_code(401); echo json_encode(['error' => 'Silakan masuk dulu untuk memakai peta.']); exit; }
$a = $_GET['a'] ?? 'data';
$dir = __DIR__ . '/peta-cache';
if (!is_dir($dir)) @mkdir($dir, 0755, true);
if (!file_exists($dir . '/.htaccess')) @file_put_contents($dir . '/.htaccess', "Require all denied\n");
$ua = 'kartun.aanjutawan.pro (3D cartoon studio)';

@set_time_limit(160);
function ambil($url, $post, $ua, $timeout = 40, $headers = []) {
  $ch = curl_init($url);
  curl_setopt_array($ch, [CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => $timeout, CURLOPT_CONNECTTIMEOUT => 10, CURLOPT_USERAGENT => $ua, CURLOPT_FOLLOWLOCATION => true, CURLOPT_HTTPHEADER => $headers]);
  if ($post !== null) { curl_setopt($ch, CURLOPT_POST, true); curl_setopt($ch, CURLOPT_POSTFIELDS, $post); }
  $body = curl_exec($ch); $code = curl_getinfo($ch, CURLINFO_HTTP_CODE); curl_close($ch);
  return [$code, $body];
}
function gagal($msg, $code = 400) { http_response_code($code); echo json_encode(['error' => $msg]); exit; }

// a simple limit per visitor: 30 fresh fetches per hour (cached answers do not count)
function batas($dir) {
  $ip = preg_replace('/[^0-9a-f:.]/i', '', $_SERVER['REMOTE_ADDR'] ?? 'x');
  $f = $dir . '/ip-' . md5($ip) . '.txt'; $now = time();
  $t = array_filter(explode(',', @file_get_contents($f) ?: ''), fn($x) => $x && $now - (int)$x < 3600);
  if (count($t) >= 30) gagal('Terlalu banyak permintaan peta. Coba lagi sebentar lagi.', 429);
  $t[] = $now; @file_put_contents($f, implode(',', $t));
}

// the Google key never leaves the server: the browser only learns whether Google search is available
function gkey() { $k = trim(@file_get_contents(__DIR__ . '/peta-gkey.txt') ?: ''); return preg_match('/^[A-Za-z0-9_\-]{20,60}$/', $k) ? $k : ''; }
if ($a === 'cfg') { echo json_encode(['google' => gkey() !== '']); exit; }
if ($a === 'cari') {
  $q = trim(mb_substr($_GET['q'] ?? '', 0, 120));
  if (mb_strlen($q) < 3) gagal('Tulis nama tempat minimal 3 huruf.');
  $f = $dir . '/cari2-' . md5(mb_strtolower($q)) . '.json';
  if (is_file($f) && time() - filemtime($f) < 30 * 86400) { readfile($f); exit; }
  batas($dir);
  $out = []; $src = 'osm';
  if ($k = gkey()) { // Google Places (New) Text Search, called from here so the key stays private
    [$code, $body] = ambil('https://places.googleapis.com/v1/places:searchText', json_encode(['textQuery' => $q, 'languageCode' => 'id', 'regionCode' => 'ID', 'pageSize' => 6]), $ua, 15,
      ['Content-Type: application/json', 'X-Goog-Api-Key: ' . $k, 'X-Goog-FieldMask: places.displayName,places.formattedAddress,places.location']);
    if ($code === 200 && $body) foreach (json_decode($body, true)['places'] ?? [] as $p) if (isset($p['location']))
      $out[] = ['nama' => trim(($p['displayName']['text'] ?? '') . ', ' . ($p['formattedAddress'] ?? ''), ', '), 'lat' => (float)$p['location']['latitude'], 'lon' => (float)$p['location']['longitude']];
    if ($out) $src = 'google';
  }
  if (!$out) {
    [$code, $body] = ambil('https://nominatim.openstreetmap.org/search?format=json&limit=6&accept-language=id&countrycodes=&q=' . rawurlencode($q), null, $ua, 20);
    if ($code !== 200 || !$body) gagal('Pencarian tempat sedang tidak bisa. Coba lagi.', 502);
    foreach (json_decode($body, true) ?: [] as $r) $out[] = ['nama' => $r['display_name'] ?? '', 'lat' => (float)$r['lat'], 'lon' => (float)$r['lon']];
  }
  $j = json_encode(['hasil' => $out, 'sumber' => $src]); if ($out) @file_put_contents($f, $j); echo $j; exit;
}

// a=data
$lat = (float)($_GET['lat'] ?? 0); $lon = (float)($_GET['lon'] ?? 0); $r = (int)($_GET['r'] ?? 150);
if (!$lat && !$lon) gagal('Titik lokasi belum dipilih.');
if ($lat < -85 || $lat > 85 || $lon < -180 || $lon > 180) gagal('Titik lokasi tidak valid.');
$r = max(80, min(260, $r));
// round to ~11 m so nearby clicks share the cache
$lat = round($lat, 4); $lon = round($lon, 4);
$f = $dir . '/data-' . $lat . '_' . $lon . '_' . $r . '.json';
if (is_file($f) && time() - filemtime($f) < 30 * 86400) { readfile($f); exit; }
$R = $r + 40;
$A = "(around:$R,$lat,$lon)";
// four small queries instead of one big one: busy public servers often refuse a large request but take small ones
$parts = [
  'jalan' => "way[\"highway\"]$A;",
  'bangunan' => "way[\"building\"]$A;way[\"building:part\"]$A;",
  'area' => "way[\"leisure\"]$A;way[\"landuse\"]$A;way[\"natural\"]$A;way[\"waterway\"]$A;way[\"amenity\"=\"parking\"]$A;way[\"place\"=\"square\"]$A;",
  'titik' => "node[\"natural\"=\"tree\"]$A;node[\"highway\"=\"street_lamp\"]$A;node[\"amenity\"]$A;node[\"shop\"]$A;",
];
$servers = ['https://maps.mail.ru/osm/tools/overpass/api/interpreter', 'https://overpass-api.de/api/interpreter', 'https://overpass.private.coffee/api/interpreter', 'https://overpass.kumi.systems/api/interpreter'];
// each part is kept as soon as it arrives, so a second call picks up where this one stopped
$pf = fn($k) => substr($f, 0, -5) . "-$k.json";
$got = []; foreach ($parts as $k => $p) { $x = $pf($k); if (is_file($x) && time() - filemtime($x) < 86400) { $j = json_decode(file_get_contents($x), true); if (is_array($j)) $got[$k] = $j; } }
if (!$got) batas($dir); // a follow-up call for the same place does not count again
$last = 0; $t0 = time(); $round = 0; $BATAS = 38;
while (count($got) < count($parts) && time() - $t0 < $BATAS) {
  foreach ($parts as $k => $p) {
    if (isset($got[$k])) continue;
    foreach ($servers as $s) {
      if (time() - $t0 >= $BATAS) break 3;
      [$code, $body] = ambil($s, 'data=' . rawurlencode("[out:json][timeout:25];($p);out geom qt 3000;"), $ua, max(5, min(27, $BATAS - (time() - $t0))));
      $last = $code;
      if ($code === 200 && $body && $body[0] === '{') { $j = json_decode($body, true); if (is_array($j) && isset($j['elements'])) { $got[$k] = $j['elements']; @file_put_contents($pf($k), json_encode($j['elements'])); break; } }
    }
  }
  if (count($got) < count($parts) && time() - $t0 < $BATAS - 4) { $round++; sleep(min(1 + $round, 4)); }
}
$lengkap = count($got) === count($parts);
if ($lengkap || (isset($got['jalan'], $got['bangunan']) && !empty($_GET['boleh_sebagian']))) {
  $el = []; foreach ($got as $e) foreach ($e as $x) $el[$x['type'] . $x['id']] = $x; $el = array_values($el);
  $out = json_encode(['elements' => $el, 'lat' => $lat, 'lon' => $lon, 'r' => $r, 'lengkap' => $lengkap]);
  if ($lengkap) { @file_put_contents($f, $out); foreach ($parts as $k => $p) @unlink($pf($k)); }
  echo $out; exit;
}
if ($got) { http_response_code(202); echo json_encode(['lanjut' => true, 'dapat' => array_keys($got), 'perlu' => array_keys($parts)]); exit; }
gagal('Data peta sedang tidak bisa diambil (server peta sibuk). Coba lagi sebentar lagi.', $last === 429 ? 429 : 502);
