<?php
/**
 * Unit test for "user 0 owns nothing" (audit N3, 2026-11-29), no WordPress.
 *
 *   php tests/owner-zero.test.php      (exit 0 only when every scenario passes)
 *
 * A signed-out visitor (or a pending user) resolves to user id 0, and notebooks
 * from old imports can have owner_id 0. The public /file/{id} proxy checks
 * access as the current user, so 0 === 0 used to make every unowned notebook's
 * attachments downloadable by anyone.
 *
 * Loads the REAL includes/class-noodled-notebooks.php and
 * includes/class-noodled-rest.php. Stubs: Noodled_Permissions (with a stray grant
 * row for user 0, to show the guard does not depend on the grant tables),
 * Noodled_Notes::get_one, Noodled_Auth::get_current_user, and a fake $wpdb that
 * answers the two queries these checks issue. The private verify_note_* and
 * owns_notebook helpers are called through reflection.
 */

define( 'ABSPATH', __DIR__ . '/' );
define( 'ARRAY_A', 'ARRAY_A' );

function __( $s, $d = null ) { return $s; }

// notebook id => owner_id; note id => notebook id
$GLOBALS['NB']    = [ 1 => 0, 2 => 5 ];
$GLOBALS['NOTES'] = [ 10 => 1, 20 => 2 ];

class FakeWpdb {
	public $prefix = 'wp_';
	public function prepare( $q, ...$a ) { return [ $q, $a ]; }
	public function get_row( $p, $out = null ) {
		[ $q, $a ] = $p;
		if ( strpos( $q, 'noodled_notebooks WHERE id = %d' ) !== false ) {
			$id = (int) $a[0];
			return isset( $GLOBALS['NB'][ $id ] ) ? [ 'id' => $id, 'owner_id' => (string) $GLOBALS['NB'][ $id ], 'name' => 'nb' . $id ] : null;
		}
		throw new Exception( 'unexpected get_row: ' . $q );
	}
	public function get_var( $p ) {
		[ $q, $a ] = $p;
		if ( strpos( $q, 'SELECT notebook_id FROM wp_noodled_notes WHERE id = %d' ) !== false ) return $GLOBALS['NOTES'][ (int) $a[0] ] ?? null;
		throw new Exception( 'unexpected get_var: ' . $q );
	}
}
$GLOBALS['wpdb'] = new FakeWpdb();

class Noodled_Permissions {
	// user id => notebook ids / note ids with a grant. The user-0 rows should
	// never exist, but must not grant anything if they do.
	public static $nb_grants   = [ 0 => [ 2 ], 7 => [ 1 ] ];
	public static $note_grants = [ 0 => [ 20 ] ];
	public static function can_read( ?array $u, int $nb ): bool { return in_array( $nb, self::$nb_grants[ $u['id'] ] ?? [], true ); }
	public static function can_write( ?array $u, int $nb ): bool { return self::can_read( $u, $nb ); }
	public static function note_can_read( int $uid, int $note ): bool { return in_array( $note, self::$note_grants[ $uid ] ?? [], true ); }
	public static function note_can_write( int $uid, int $note ): bool { return self::note_can_read( $uid, $note ); }
}
class Noodled_Notes {
	public static function get_one( int $id ): ?array { return isset( $GLOBALS['NOTES'][ $id ] ) ? [ 'id' => $id ] : null; }
}
class Noodled_Auth {
	public static $user = null;
	public static function get_current_user(): ?array { return self::$user; }
}

require dirname( __DIR__ ) . '/includes/class-noodled-notebooks.php';
require dirname( __DIR__ ) . '/includes/class-noodled-rest.php';

// ── Tiny runner ──

$results = [];
function ok( $cond, $msg ) { if ( ! $cond ) throw new Exception( $msg ); }
function scenario( $name, $fn ) {
	global $results;
	try { $fn(); $results[] = [ $name, null ]; echo "PASS  $name\n"; }
	catch ( Throwable $e ) { $results[] = [ $name, $e->getMessage() ]; echo "FAIL  $name\n      " . $e->getMessage() . "\n"; }
}
function rest( string $method, ...$args ) {
	$m = new ReflectionMethod( 'Noodled_REST', $method );
	$m->setAccessible( true );
	return $m->invoke( null, ...$args );
}
function as_user( ?int $id ) { Noodled_Auth::$user = $id === null ? null : [ 'id' => $id, 'role' => 'member', 'wp' => false ]; }

scenario( 'user 0 cannot read or write an unowned (owner_id 0) notebook', function () {
	ok( ! Noodled_Notebooks::user_can_access( 0, 1 ), 'user_can_access(0, owner 0) is true' );
	ok( ! Noodled_Notebooks::user_can_write( 0, 1 ), 'user_can_write(0, owner 0) is true' );
} );

scenario( 'user 0 gets nothing from a stray grant row', function () {
	ok( ! Noodled_Notebooks::user_can_access( 0, 2 ), 'user 0 read notebook 2 through a grant' );
	ok( ! Noodled_Notebooks::user_can_write( 0, 2 ), 'user 0 wrote notebook 2 through a grant' );
} );

scenario( 'real owners and grants still work', function () {
	ok( Noodled_Notebooks::user_can_access( 5, 2 ), 'owner 5 lost read on own notebook' );
	ok( Noodled_Notebooks::user_can_write( 5, 2 ), 'owner 5 lost write on own notebook' );
	ok( Noodled_Notebooks::user_can_access( 7, 1 ), 'user 7 lost a granted read' );
	ok( ! Noodled_Notebooks::user_can_access( 5, 1 ), 'owner 5 can read an unowned notebook without a grant' );
} );

scenario( 'signed-out visitor: verify_note_* refuse notes in unowned and owned notebooks', function () {
	as_user( null );
	foreach ( [ 10, 20 ] as $note ) {
		ok( rest( 'verify_note_access', $note ) === null, "verify_note_access($note) allowed a visitor" );
		ok( rest( 'verify_note_write', $note ) === null, "verify_note_write($note) allowed a visitor" );
		ok( rest( 'verify_note_manage', $note ) === null, "verify_note_manage($note) allowed a visitor" );
	}
	ok( ! rest( 'owns_notebook', 1 ), 'owns_notebook(owner 0) true for a visitor' );
	ok( ! rest( 'owns_note', 10 ), 'owns_note(in owner 0 notebook) true for a visitor' );
} );

scenario( 'signed-in owner still reads and manages their own note', function () {
	as_user( 5 );
	ok( rest( 'verify_note_access', 20 ) !== null, 'owner lost read' );
	ok( rest( 'verify_note_write', 20 ) !== null, 'owner lost write' );
	ok( rest( 'verify_note_manage', 20 ) !== null, 'owner lost manage' );
	ok( rest( 'owns_notebook', 2 ), 'owner does not own own notebook' );
	ok( rest( 'verify_note_access', 10 ) === null, 'owner 5 can read a note in an unowned notebook' );
} );

// ── Summary ──

$failed = count( array_filter( $results, static fn( $r ) => $r[1] ) );
echo "\n" . ( count( $results ) - $failed ) . " passed, {$failed} failed (" . count( $results ) . " scenarios)\n";
exit( $failed ? 1 : 0 );
