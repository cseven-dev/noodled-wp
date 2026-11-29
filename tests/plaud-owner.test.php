<?php
/**
 * Unit test for the Plaud route permissions (audit N2, 2026-11-29), no WordPress.
 *
 *   php tests/plaud-owner.test.php      (exit 0 only when every scenario passes)
 *
 * Loads the REAL includes/class-noodled-rest.php, runs register_routes() against a
 * stub register_rest_route() that records every route, then calls the recorded
 * permission_callback of /plaud/sync and /plaud/status as a signed-out visitor, a
 * signed-in member and the owner. The Plaud token is site-wide (the owner's Plaud
 * account), so only the owner may use these routes. A normal member route
 * (/notes) is checked too, so the test shows members still pass check_auth.
 */

ob_start(); // check_auth() sends headers; keep CLI output from blocking them.

define( 'ABSPATH', __DIR__ . '/' );

// ── WordPress stubs ──

$GLOBALS['routes'] = [];
function register_rest_route( $ns, $route, $args ) { $GLOBALS['routes'][ $route ] = $args; }
function add_action( ...$a ) {}
function add_filter( ...$a ) {}
function nocache_headers() {}
function is_user_logged_in() { return false; }
function current_user_can( $cap ) { return false; }
function __( $s, $d = null ) { return $s; }

class Noodled_Auth {
	public static $user  = null;   // null = signed out
	public static $owner = false;
	public static function is_authenticated(): bool { return self::$user !== null; }
	public static function is_owner(): bool { return self::$owner; }
	public static function get_current_user(): ?array { return self::$user; }
}

// NOODLED_REST=<path> runs the scenarios against another copy (e.g. the pre-fix file).
require getenv( 'NOODLED_REST' ) ?: dirname( __DIR__ ) . '/includes/class-noodled-rest.php';
Noodled_REST::register_routes();

// ── Tiny runner ──

$results = [];
function ok( $cond, $msg ) { if ( ! $cond ) throw new Exception( $msg ); }
function scenario( $name, $fn ) {
	global $results;
	try { $fn(); $results[] = [ $name, null ]; echo "PASS  $name\n"; }
	catch ( Throwable $e ) { $results[] = [ $name, $e->getMessage() ]; echo "FAIL  $name\n      " . $e->getMessage() . "\n"; }
}
function allowed( string $route, string $method ): bool {
	$entries = $GLOBALS['routes'][ $route ] ?? null;
	if ( ! $entries ) throw new Exception( "route $route not registered" );
	foreach ( $entries as $e ) {
		if ( strtoupper( $e['methods'] ) === $method ) return (bool) call_user_func( $e['permission_callback'] );
	}
	throw new Exception( "route $route has no $method handler" );
}
function as_visitor() { Noodled_Auth::$user = null; Noodled_Auth::$owner = false; }
function as_member()  { Noodled_Auth::$user = [ 'id' => 7, 'role' => 'member', 'wp' => false ]; Noodled_Auth::$owner = false; }
function as_owner()   { Noodled_Auth::$user = [ 'id' => 1, 'role' => 'admin', 'wp' => false ]; Noodled_Auth::$owner = true; }

scenario( 'signed-out visitor cannot sync or read Plaud status', function () {
	as_visitor();
	ok( ! allowed( '/plaud/sync', 'POST' ), '/plaud/sync allowed a visitor' );
	ok( ! allowed( '/plaud/status', 'GET' ), '/plaud/status allowed a visitor' );
} );

scenario( 'signed-in member cannot sync or read Plaud status', function () {
	as_member();
	ok( ! allowed( '/plaud/sync', 'POST' ), '/plaud/sync allowed a member' );
	ok( ! allowed( '/plaud/status', 'GET' ), '/plaud/status allowed a member' );
} );

scenario( 'an owner flag without a session is still refused', function () {
	Noodled_Auth::$user = null; Noodled_Auth::$owner = true;
	ok( ! allowed( '/plaud/sync', 'POST' ), '/plaud/sync allowed is_owner() without check_auth()' );
} );

scenario( 'owner can sync and read Plaud status', function () {
	as_owner();
	ok( allowed( '/plaud/sync', 'POST' ), '/plaud/sync refused the owner' );
	ok( allowed( '/plaud/status', 'GET' ), '/plaud/status refused the owner' );
} );

scenario( 'members still pass ordinary signed-in routes', function () {
	as_member();
	ok( allowed( '/notes', 'GET' ), '/notes refused a member' );
	as_visitor();
	ok( ! allowed( '/notes', 'GET' ), '/notes allowed a visitor' );
} );

// ── Summary ──

$failed = count( array_filter( $results, static fn( $r ) => $r[1] ) );
echo "\n" . ( count( $results ) - $failed ) . " passed, {$failed} failed (" . count( $results ) . " scenarios)\n";
exit( $failed ? 1 : 0 );
