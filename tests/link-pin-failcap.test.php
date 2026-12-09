<?php
/**
 * Unit test for the per-email failed-attempt cap on the email-link sign-in
 * (audit 2026-12-02 M1), no WordPress.
 *
 *   php tests/link-pin-failcap.test.php      (exit 0 only when every scenario passes)
 *
 * Loads the REAL includes/class-noodled-auth.php. Stubs: transients, a fake
 * $wpdb that holds one user row with a PIN, and the few WP helpers used.
 */

error_reporting( E_ALL & ~E_WARNING ); // setcookie() warns once output has started
define( 'ABSPATH', __DIR__ . '/' );
define( 'ARRAY_A', 'ARRAY_A' );
define( 'MINUTE_IN_SECONDS', 60 );
define( 'DAY_IN_SECONDS', 86400 );

function __( $s, $d = null ) { return $s; }
function sanitize_email( $s ) { return trim( (string) $s ); }
function sanitize_text_field( $s ) { return trim( (string) $s ); }
function current_time( $t, $g = false ) { return gmdate( 'Y-m-d H:i:s' ); }
function wp_generate_password( $n = 12, $s = true ) { return str_repeat( 'a', $n ); }
function add_action( ...$a ) {}
function is_ssl() { return false; }

$GLOBALS['T'] = [];
function get_transient( $k ) { return $GLOBALS['T'][ $k ] ?? false; }
function set_transient( $k, $v, $ttl = 0 ) { $GLOBALS['T'][ $k ] = $v; return true; }
function delete_transient( $k ) { unset( $GLOBALS['T'][ $k ] ); return true; }

class FakeWpdb {
	public $prefix = 'wp_';
	public $user   = [ 'id' => 1, 'email' => 'a@b.test', 'token' => '123456', 'token_expiry' => '2999-01-01 00:00:00', 'role' => 'member', 'display_name' => 'A' ];
	public $sessions = 0;
	public function prepare( $q, ...$a ) { return [ $q, $a ]; }
	public function get_row( $p, $out = null ) {
		[ $q, $a ] = $p;
		return ( $this->user['token'] !== null && $a[0] === $this->user['email'] && $a[1] === $this->user['token'] ) ? $this->user : null;
	}
	public function query( $p ) {
		[ $q, $a ] = $p;
		if ( strpos( $q, 'SET token = NULL, token_expiry = NULL WHERE email = %s' ) !== false && $a[0] === $this->user['email'] ) {
			$this->user['token'] = null; $this->user['token_expiry'] = null; return 1;
		}
		throw new Exception( 'unexpected query: ' . $q );
	}
	public function update( $t, $d, $w ) { foreach ( $d as $k => $v ) $this->user[ $k ] = $v; return 1; }
	public function insert( $t, $d ) { $this->sessions++; return 1; }
}
$GLOBALS['wpdb'] = new FakeWpdb();
$wpdb = $GLOBALS['wpdb'];

require __DIR__ . '/../includes/class-noodled-auth.php';

$fail = 0;
function check( $label, $ok ) { global $fail; echo ( $ok ? 'PASS ' : 'FAIL ' ) . $label . "\n"; if ( ! $ok ) $fail++; }

$ip = 1;
$guess = function ( $pin ) use ( &$ip ) {
	$_SERVER['REMOTE_ADDR'] = '10.0.0.' . ( $ip++ ); // a fresh IP each time, so the per-IP cap never trips
	return Noodled_Auth::login_with_pin( 'a@b.test', $pin, true );
};

for ( $i = 1; $i <= 9; $i++ ) $guess( '00000' . $i );
check( '9 failures keep the PIN alive', $wpdb->user['token'] === '123456' );
check( 'failure counter is 9', get_transient( 'noodled_pinlinkfail_' . md5( 'a@b.test' ) ) === 9 );

$r = $guess( '999999' );
check( '10th failure burns the PIN', $wpdb->user['token'] === null && $wpdb->user['token_expiry'] === null );
check( '10th failure clears the counter', get_transient( 'noodled_pinlinkfail_' . md5( 'a@b.test' ) ) === false );
check( '10th failure still answers 401', ( $r['status'] ?? 0 ) === 401 );
$r = $guess( '123456' );
check( 'the burned PIN no longer works', isset( $r['error'] ) );

// Success path unchanged: a correct link PIN logs in even after some failures.
$wpdb->user['token'] = '654321'; $wpdb->user['token_expiry'] = '2999-01-01 00:00:00';
$guess( '000000' ); $guess( '000001' );
$r = $guess( '654321' );
check( 'correct link PIN still logs in', ( $r['success'] ?? false ) === true && $wpdb->sessions === 1 );

// Typed-PIN path does not touch the link failure counter.
$GLOBALS['T'] = [];
Noodled_Auth::login_with_pin( 'a@b.test', '000000', false );
check( 'typed-PIN failures do not use the link counter', get_transient( 'noodled_pinlinkfail_' . md5( 'a@b.test' ) ) === false );

exit( $fail ? 1 : 0 );
