<?php
if ( ! defined( 'ABSPATH' ) ) exit;

class Noodled_REST {

	private static $ns = 'noodled/v1';

	public static function init() {
		add_action( 'rest_api_init', [ __CLASS__, 'register_routes' ] );
		// Per-user note data must never be stored by a shared cache (CDN / host
		// page cache) or it could be served to another family member. Mark every
		// noodled REST response private + no-store at the server (the correct
		// layer); the client's cache-buster param stays as defence-in-depth.
		add_filter( 'rest_post_dispatch', [ __CLASS__, 'no_store_headers' ], 10, 3 );
	}

	public static function no_store_headers( $response, $server, $request ) {
		if ( $request instanceof \WP_REST_Request && strpos( (string) $request->get_route(), '/noodled/v1' ) === 0 ) {
			if ( $response instanceof \WP_REST_Response ) {
				$response->header( 'Cache-Control', 'private, no-store, no-cache, must-revalidate, max-age=0' );
				$response->header( 'Vary', 'Cookie' );
			}
		}
		return $response;
	}

	public static function register_routes() {
		$ns = self::$ns;
		$auth = [ 'permission_callback' => [ __CLASS__, 'check_auth' ] ];

		// Notebooks
		register_rest_route( $ns, '/notebooks', [
			[ 'methods' => 'GET',  'callback' => [ __CLASS__, 'get_notebooks' ], ] + $auth,
			[ 'methods' => 'POST', 'callback' => [ __CLASS__, 'create_notebook' ], ] + $auth,
		] );
		register_rest_route( $ns, '/notebooks/rename', [
			[ 'methods' => 'POST', 'callback' => [ __CLASS__, 'rename_notebook' ], ] + $auth,
		] );
		register_rest_route( $ns, '/notebooks/delete', [
			[ 'methods' => 'POST', 'callback' => [ __CLASS__, 'delete_notebook' ], ] + $auth,
		] );
		register_rest_route( $ns, '/notebooks/color', [
			[ 'methods' => 'POST', 'callback' => [ __CLASS__, 'set_notebook_color' ], ] + $auth,
		] );
		register_rest_route( $ns, '/notebooks/parent', [
			[ 'methods' => 'POST', 'callback' => [ __CLASS__, 'set_notebook_parent' ], ] + $auth,
		] );
		// Notebook sharing (owner-initiated, user-to-user)
		register_rest_route( $ns, '/notebooks/(?P<id>\d+)/shares', [
			[ 'methods' => 'GET',  'callback' => [ __CLASS__, 'notebook_shares' ], ] + $auth,
			[ 'methods' => 'POST', 'callback' => [ __CLASS__, 'notebook_share' ], ] + $auth,
		] );
		register_rest_route( $ns, '/notebooks/(?P<id>\d+)/unshare', [
			[ 'methods' => 'POST', 'callback' => [ __CLASS__, 'notebook_unshare' ], ] + $auth,
		] );

		// Notes
		register_rest_route( $ns, '/notes', [
			[ 'methods' => 'GET',  'callback' => [ __CLASS__, 'get_notes' ], ] + $auth,
			[ 'methods' => 'POST', 'callback' => [ __CLASS__, 'create_note' ], ] + $auth,
		] );
		register_rest_route( $ns, '/notes/(?P<id>\d+)', [
			[ 'methods' => 'GET',    'callback' => [ __CLASS__, 'get_note' ], ] + $auth,
			[ 'methods' => 'PUT',    'callback' => [ __CLASS__, 'update_note' ], ] + $auth,
			[ 'methods' => 'DELETE', 'callback' => [ __CLASS__, 'delete_note' ], ] + $auth,
		] );
		register_rest_route( $ns, '/notes/(?P<id>\d+)/move', [
			[ 'methods' => 'POST', 'callback' => [ __CLASS__, 'move_note' ], ] + $auth,
		] );
		register_rest_route( $ns, '/notes/(?P<id>\d+)/pin', [
			[ 'methods' => 'POST', 'callback' => [ __CLASS__, 'pin_note' ], ] + $auth,
		] );
		register_rest_route( $ns, '/notes/(?P<id>\d+)/revisions', [
			[ 'methods' => 'GET', 'callback' => [ __CLASS__, 'note_revisions' ], ] + $auth,
		] );
		register_rest_route( $ns, '/notes/(?P<id>\d+)/task-toggle', [
			[ 'methods' => 'POST', 'callback' => [ __CLASS__, 'toggle_task' ], ] + $auth,
		] );
		// Cross-note task agenda
		register_rest_route( $ns, '/tasks', [
			[ 'methods' => 'GET', 'callback' => [ __CLASS__, 'get_tasks' ], ] + $auth,
		] );
		// Note sharing (owner-initiated, user-to-user)
		register_rest_route( $ns, '/notes/(?P<id>\d+)/shares', [
			[ 'methods' => 'GET',  'callback' => [ __CLASS__, 'note_shares' ], ] + $auth,
			[ 'methods' => 'POST', 'callback' => [ __CLASS__, 'note_share_user' ], ] + $auth,
		] );
		register_rest_route( $ns, '/notes/(?P<id>\d+)/unshare', [
			[ 'methods' => 'POST', 'callback' => [ __CLASS__, 'note_unshare_user' ], ] + $auth,
		] );

		// Trash
		register_rest_route( $ns, '/trash', [
			[ 'methods' => 'GET',    'callback' => [ __CLASS__, 'get_trash' ], ] + $auth,
			[ 'methods' => 'DELETE', 'callback' => [ __CLASS__, 'empty_trash' ], ] + $auth,
		] );
		register_rest_route( $ns, '/trash/count', [
			[ 'methods' => 'GET', 'callback' => [ __CLASS__, 'trash_count' ], ] + $auth,
		] );
		register_rest_route( $ns, '/trash/(?P<id>\d+)/restore', [
			[ 'methods' => 'POST', 'callback' => [ __CLASS__, 'restore_note' ], ] + $auth,
		] );
		register_rest_route( $ns, '/trash/(?P<id>\d+)', [
			[ 'methods' => 'DELETE', 'callback' => [ __CLASS__, 'permanent_delete' ], ] + $auth,
		] );

		// Search
		register_rest_route( $ns, '/search', [
			[ 'methods' => 'GET', 'callback' => [ __CLASS__, 'search' ], ] + $auth,
		] );
		register_rest_route( $ns, '/backlinks', [
			[ 'methods' => 'GET', 'callback' => [ __CLASS__, 'backlinks' ], ] + $auth,
		] );
		register_rest_route( $ns, '/bodies', [
			[ 'methods' => 'GET', 'callback' => [ __CLASS__, 'note_bodies' ], ] + $auth,
		] );
		register_rest_route( $ns, '/titles', [
			[ 'methods' => 'GET', 'callback' => [ __CLASS__, 'note_titles' ], ] + $auth,
		] );

		// Attachments
		register_rest_route( $ns, '/attachments', [
			[ 'methods' => 'POST', 'callback' => [ __CLASS__, 'save_attachment' ], ] + $auth,
		] );
		register_rest_route( $ns, '/attachments/(?P<id>\d+)', [
			[ 'methods' => 'DELETE', 'callback' => [ __CLASS__, 'delete_attachment' ], ] + $auth,
		] );
		register_rest_route( $ns, '/attachments/reorder', [
			[ 'methods' => 'POST', 'callback' => [ __CLASS__, 'reorder_attachments' ], ] + $auth,
		] );
		register_rest_route( $ns, '/attachments/(?P<id>\d+)/alt', [
			[ 'methods' => 'POST', 'callback' => [ __CLASS__, 'set_attachment_alt' ], ] + $auth,
		] );
		// PDF search: text extracted in the browser, stored server side only.
		register_rest_route( $ns, '/attachments/(?P<id>\d+)/text', [
			[ 'methods' => 'POST', 'callback' => [ __CLASS__, 'set_attachment_text' ], ] + $auth,
		] );
		register_rest_route( $ns, '/attachments/unindexed', [
			[ 'methods' => 'GET', 'callback' => [ __CLASS__, 'unindexed_attachments' ], ] + $auth,
		] );
		register_rest_route( $ns, '/search/files', [
			[ 'methods' => 'GET', 'callback' => [ __CLASS__, 'search_files' ], ] + $auth,
		] );

		// Per-user Evernote import (each user imports their own .enex from the app)
		register_rest_route( $ns, '/import/evernote', [
			[ 'methods' => 'POST', 'callback' => [ __CLASS__, 'import_evernote' ], ] + $auth,
		] );

		// Full backup: export the user's own notes + attachments as a zip; import a zip back.
		register_rest_route( $ns, '/export', [
			[ 'methods' => 'GET', 'callback' => [ __CLASS__, 'export_backup' ], ] + $auth,
		] );
		register_rest_route( $ns, '/import/zip', [
			[ 'methods' => 'POST', 'callback' => [ __CLASS__, 'import_zip' ], ] + $auth,
		] );

		// Private file proxy: streams an attachment only to users who can read its
		// note. Cookie-authenticated (so it works in <img src>); files are never
		// served from a public URL. Internal access check, not check_auth.
		register_rest_route( $ns, '/file/(?P<id>\d+)', [
			[ 'methods' => 'GET', 'callback' => [ __CLASS__, 'serve_file' ], 'permission_callback' => '__return_true' ],
		] );

		// Config
		register_rest_route( $ns, '/config', [
			[ 'methods' => 'GET', 'callback' => [ __CLASS__, 'get_config' ], ] + $auth,
			[ 'methods' => 'PUT', 'callback' => [ __CLASS__, 'set_config' ], ] + $auth,
		] );

		// Web clipper. `/clip/setup` (authed) issues/rotates the per-user clip token
		// and returns the bookmarklet target. `/clip` is the intake the bookmarklet
		// POSTs to from any website, so it is token-authed (not cookie-authed: the
		// session cookie is SameSite=Lax and won't ride a cross-site POST) and is
		// CORS-open for that one route only.
		register_rest_route( $ns, '/clip/setup', [
			[ 'methods' => 'GET',  'callback' => [ __CLASS__, 'clip_setup' ], ] + $auth,
			[ 'methods' => 'POST', 'callback' => [ __CLASS__, 'clip_reset' ], ] + $auth,
		] );
		register_rest_route( $ns, '/clip', [
			[ 'methods' => 'POST', 'callback' => [ __CLASS__, 'clip_intake' ], 'permission_callback' => '__return_true' ],
		] );
		// Desktop drop-folder intake: same per-user clip token, but accepts a file
		// (base64) and makes one note per file (text → body, else → attachment).
		register_rest_route( $ns, '/clip/file', [
			[ 'methods' => 'POST', 'callback' => [ __CLASS__, 'clip_file_intake' ], 'permission_callback' => '__return_true' ],
		] );

		// Sync — admin only (shared GitHub repo is the admin desktop<->web pipeline)
		$admin_only = [ 'permission_callback' => function() { return current_user_can( 'manage_options' ); } ];
		register_rest_route( $ns, '/sync/status', [
			[ 'methods' => 'GET', 'callback' => [ __CLASS__, 'sync_status' ], ] + $auth,
		] );
		register_rest_route( $ns, '/sync/push', [
			[ 'methods' => 'POST', 'callback' => [ __CLASS__, 'sync_push' ], ] + $admin_only,
		] );
		register_rest_route( $ns, '/sync/pull', [
			[ 'methods' => 'POST', 'callback' => [ __CLASS__, 'sync_pull' ], ] + $admin_only,
		] );
		register_rest_route( $ns, '/sync/import', [
			[ 'methods' => 'POST', 'callback' => [ __CLASS__, 'sync_import' ], 'permission_callback' => function() { return current_user_can( 'manage_options' ); }, ],
		] );

		// Note sharing (public link)
		register_rest_route( $ns, '/notes/(?P<id>\d+)/share', [
			[ 'methods' => 'POST',   'callback' => [ __CLASS__, 'share_note_link' ], ] + $auth,
			[ 'methods' => 'DELETE', 'callback' => [ __CLASS__, 'unshare_note_link' ], ] + $auth,
		] );
		register_rest_route( $ns, '/shared/(?P<token>[a-zA-Z0-9]+)', [
			[ 'methods' => 'GET', 'callback' => [ __CLASS__, 'view_shared_note' ], 'permission_callback' => '__return_true', ],
		] );

		// AI assistant (summarize a note / ask across your notes). BYO-key, server-proxied.
		register_rest_route( $ns, '/ai/summarize', [
			[ 'methods' => 'POST', 'callback' => [ __CLASS__, 'ai_summarize' ], ] + $auth,
		] );
		register_rest_route( $ns, '/ai/ask', [
			[ 'methods' => 'POST', 'callback' => [ __CLASS__, 'ai_ask' ], ] + $auth,
		] );

		// Plaud sync. The Plaud token is site-wide (the owner's account), so only the
		// owner may list or import its recordings; members would otherwise copy the
		// owner's transcripts into their own notebook.
		$plaud_owner = [ 'permission_callback' => function() { return self::check_auth() && Noodled_Auth::is_owner(); } ];
		register_rest_route( $ns, '/plaud/sync', [
			[ 'methods' => 'POST', 'callback' => [ __CLASS__, 'plaud_sync' ], ] + $plaud_owner,
		] );
		register_rest_route( $ns, '/plaud/status', [
			[ 'methods' => 'GET', 'callback' => [ __CLASS__, 'plaud_status' ], ] + $plaud_owner,
		] );

		// Sharing
		register_rest_route( $ns, '/share', [
			[ 'methods' => 'POST', 'callback' => [ __CLASS__, 'share_notebook' ], ] + $auth,
		] );

		// Admin: user management. Owner-gated so it also works from the app (the
		// original admin's PIN session), not just a WP-logged-in administrator.
		$admin = [ 'permission_callback' => function() { return Noodled_Auth::is_owner(); } ];
		register_rest_route( $ns, '/admin/users', [
			[ 'methods' => 'GET',  'callback' => [ __CLASS__, 'admin_list_users' ], ] + $admin,
			[ 'methods' => 'POST', 'callback' => [ __CLASS__, 'admin_invite_user' ], ] + $admin,
		] );
		register_rest_route( $ns, '/admin/users/(?P<id>\d+)', [
			[ 'methods' => 'DELETE', 'callback' => [ __CLASS__, 'admin_delete_user' ], ] + $admin,
		] );
		register_rest_route( $ns, '/admin/users/(?P<id>\d+)/approve', [
			[ 'methods' => 'POST', 'callback' => [ __CLASS__, 'admin_approve_user' ], ] + $admin,
		] );
		register_rest_route( $ns, '/admin/permissions', [
			[ 'methods' => 'POST', 'callback' => [ __CLASS__, 'admin_set_permission' ], ] + $admin,
		] );
		register_rest_route( $ns, '/admin/users/(?P<id>\d+)/drop', [
			[ 'methods' => 'POST', 'callback' => [ __CLASS__, 'admin_set_drop' ], ] + $admin,
		] );
		register_rest_route( $ns, '/admin/users/(?P<id>\d+)/pin', [
			[ 'methods' => 'POST', 'callback' => [ __CLASS__, 'admin_send_pin' ], ] + $admin,
		] );
		register_rest_route( $ns, '/admin/landing', [
			[ 'methods' => 'DELETE', 'callback' => function() { delete_option( 'noodled_landing_html' ); return new \WP_REST_Response( true ); }, ] + $admin,
		] );
	}

	public static function check_auth(): bool {
		// Per-user note data must never be cached/shared between users. Magic-link
		// users aren't WP-logged-in, so WP won't add these automatically.
		nocache_headers();
		header( 'Cache-Control: no-store, no-cache, must-revalidate, private, max-age=0' );
		header( 'Vary: Cookie' );
		// A noodled identity is required: a WP admin or an app session. A WP login
		// below manage_options is not one, and would otherwise act as user 0, which
		// the name-based notebook lookups treat as "any owner".
		return Noodled_Auth::is_authenticated();
	}

	/**
	 * Verify the current user can access a note (read). Returns the note or null.
	 */
	private static function verify_note_access( int $note_id ): ?array {
		$note = Noodled_Notes::get_one( $note_id );
		if ( ! $note ) return null;
		$uid = self::current_user_id();
		if ( $uid <= 0 ) return null; // signed out / pending: no note is "yours"
		global $wpdb;
		$nb_id = (int) $wpdb->get_var( $wpdb->prepare(
			"SELECT notebook_id FROM {$wpdb->prefix}noodled_notes WHERE id = %d", $note_id
		) );
		// Access if you can read the notebook OR the note is shared with you.
		if ( $nb_id && Noodled_Notebooks::user_can_access( $uid, $nb_id ) ) return $note;
		if ( Noodled_Permissions::note_can_read( $uid, $note_id ) ) return $note;
		return null;
	}

	/**
	 * Verify the current user can write to a note. Returns the note or null.
	 */
	private static function verify_note_write( int $note_id ): ?array {
		$note = Noodled_Notes::get_one( $note_id );
		if ( ! $note ) return null;
		$uid = self::current_user_id();
		if ( $uid <= 0 ) return null;
		global $wpdb;
		$nb_id = (int) $wpdb->get_var( $wpdb->prepare(
			"SELECT notebook_id FROM {$wpdb->prefix}noodled_notes WHERE id = %d", $note_id
		) );
		// Write if you can write the notebook OR the note is shared with you for writing.
		if ( $nb_id && Noodled_Notebooks::user_can_write( $uid, $nb_id ) ) return $note;
		if ( Noodled_Permissions::note_can_write( $uid, $note_id ) ) return $note;
		return null;
	}

	/**
	 * Verify the user may MANAGE a note's placement/lifecycle (move, delete,
	 * pin, restore). Requires notebook-level write (owner or notebook share) —
	 * a note-level write share only grants content editing, not the right to
	 * move/delete the owner's note out from under them.
	 */
	private static function verify_note_manage( int $note_id ): ?array {
		$note = Noodled_Notes::get_one( $note_id );
		if ( ! $note ) return null;
		global $wpdb;
		$nb_id = (int) $wpdb->get_var( $wpdb->prepare(
			"SELECT notebook_id FROM {$wpdb->prefix}noodled_notes WHERE id = %d", $note_id
		) );
		if ( $nb_id && Noodled_Notebooks::user_can_write( self::current_user_id(), $nb_id ) ) return $note;
		return null;
	}

	/** Resolve an email to an existing noodled user ID, or 0 if none. */
	private static function resolve_user_id( string $email ): int {
		global $wpdb;
		$email = sanitize_email( $email );
		if ( ! is_email( $email ) ) return 0;
		return (int) $wpdb->get_var( $wpdb->prepare(
			"SELECT id FROM {$wpdb->prefix}noodled_users WHERE email = %s", $email
		) );
	}

	/** Does the current user own this notebook? */
	private static function owns_notebook( int $notebook_id ): bool {
		$uid = self::current_user_id();
		if ( $uid <= 0 ) return false; // owner_id 0 (unowned) is nobody's
		$nb = Noodled_Notebooks::get_by_id( $notebook_id );
		return $nb && (int) $nb['owner_id'] === $uid;
	}

	/** Does the current user own the notebook this note lives in? */
	private static function owns_note( int $note_id ): bool {
		global $wpdb;
		$nb_id = (int) $wpdb->get_var( $wpdb->prepare(
			"SELECT notebook_id FROM {$wpdb->prefix}noodled_notes WHERE id = %d", $note_id
		) );
		return $nb_id && self::owns_notebook( $nb_id );
	}

	// ── User-to-user sharing (owner-initiated) ──

	public static function notebook_shares( \WP_REST_Request $req ): \WP_REST_Response {
		$nb_id = (int) $req['id'];
		if ( ! self::owns_notebook( $nb_id ) ) return new \WP_REST_Response( [], 403 );
		return new \WP_REST_Response( Noodled_Permissions::notebook_shares( $nb_id ) );
	}

	public static function notebook_share( \WP_REST_Request $req ): \WP_REST_Response {
		$nb_id = (int) $req['id'];
		if ( ! self::owns_notebook( $nb_id ) ) {
			return new \WP_REST_Response( [ 'error' => __( 'Only the owner can share this notebook', 'noodled' ) ], 403 );
		}
		$target = self::resolve_user_id( $req->get_param( 'email' ) );
		if ( ! $target ) {
			return new \WP_REST_Response( [ 'error' => __( 'No noodled user with that email — they need an account first.', 'noodled' ) ], 404 );
		}
		if ( $target === self::current_user_id() ) {
			return new \WP_REST_Response( [ 'error' => __( "That's your own account.", 'noodled' ) ], 400 );
		}
		$can_write = $req->get_param( 'access' ) === 'write';
		Noodled_Permissions::set( $target, $nb_id, true, $can_write );
		$nb = Noodled_Notebooks::get_by_id( $nb_id );
		$me = Noodled_Auth::get_current_user();
		Noodled_Auth::notify_share( $target, 'notebook', $nb['name'] ?? __( 'notebook', 'noodled' ), $me['name'] ?? '' );
		return new \WP_REST_Response( [ 'success' => true ] );
	}

	public static function notebook_unshare( \WP_REST_Request $req ): \WP_REST_Response {
		$nb_id = (int) $req['id'];
		if ( ! self::owns_notebook( $nb_id ) ) {
			return new \WP_REST_Response( [ 'error' => __( 'Only the owner can manage sharing', 'noodled' ) ], 403 );
		}
		$target = self::resolve_user_id( $req->get_param( 'email' ) );
		if ( $target ) {
			global $wpdb;
			$wpdb->delete( $wpdb->prefix . 'noodled_permissions', [ 'user_id' => $target, 'notebook_id' => $nb_id ] );
		}
		return new \WP_REST_Response( [ 'success' => true ] );
	}

	public static function note_shares( \WP_REST_Request $req ): \WP_REST_Response {
		$note_id = (int) $req['id'];
		if ( ! self::owns_note( $note_id ) ) return new \WP_REST_Response( [], 403 );
		return new \WP_REST_Response( Noodled_Permissions::note_shares( $note_id ) );
	}

	public static function note_share_user( \WP_REST_Request $req ): \WP_REST_Response {
		$note_id = (int) $req['id'];
		if ( ! self::owns_note( $note_id ) ) {
			return new \WP_REST_Response( [ 'error' => __( 'Only the owner can share this note', 'noodled' ) ], 403 );
		}
		$target = self::resolve_user_id( $req->get_param( 'email' ) );
		if ( ! $target ) {
			return new \WP_REST_Response( [ 'error' => __( 'No noodled user with that email — they need an account first.', 'noodled' ) ], 404 );
		}
		if ( $target === self::current_user_id() ) {
			return new \WP_REST_Response( [ 'error' => __( "That's your own account.", 'noodled' ) ], 400 );
		}
		$can_write = $req->get_param( 'access' ) === 'write';
		Noodled_Permissions::share_note( $note_id, $target, $can_write );
		$note = Noodled_Notes::get_one( $note_id );
		$me   = Noodled_Auth::get_current_user();
		Noodled_Auth::notify_share( $target, 'note', $note['title'] ?? __( 'note', 'noodled' ), $me['name'] ?? '' );
		return new \WP_REST_Response( [ 'success' => true ] );
	}

	public static function note_unshare_user( \WP_REST_Request $req ): \WP_REST_Response {
		$note_id = (int) $req['id'];
		if ( ! self::owns_note( $note_id ) ) {
			return new \WP_REST_Response( [ 'error' => __( 'Only the owner can manage sharing', 'noodled' ) ], 403 );
		}
		$target = self::resolve_user_id( $req->get_param( 'email' ) );
		if ( $target ) Noodled_Permissions::unshare_note( $note_id, $target );
		return new \WP_REST_Response( [ 'success' => true ] );
	}

	/**
	 * Get the current noodled user ID. Returns the noodled_users.id for magic-link users,
	 * or a synthetic negative ID for WP admins (based on WP user ID).
	 */
	private static function current_user_id(): int {
		$user = Noodled_Auth::get_current_user();
		if ( ! $user ) return 0;
		if ( $user['wp'] ?? false ) {
			// WP admin — use their noodled user row if exists, else auto-create one
			return self::ensure_wp_user( $user );
		}
		return $user['id'];
	}

	private static function ensure_wp_user( array $user ): int {
		global $wpdb;
		$row = $wpdb->get_row( $wpdb->prepare(
			"SELECT id FROM {$wpdb->prefix}noodled_users WHERE email = %s", $user['email']
		), ARRAY_A );
		if ( $row ) return (int) $row['id'];

		$wpdb->insert( $wpdb->prefix . 'noodled_users', [
			'email'        => $user['email'],
			'display_name' => $user['name'],
			'role'         => 'admin',
			'created_at'   => current_time( 'mysql', true ),
		] );
		$new_id = (int) $wpdb->insert_id;
		Noodled_Auth::seed_new_user( $new_id );
		return $new_id;
	}

	// ── Notebooks ──

	public static function get_notebooks(): \WP_REST_Response {
		$uid = self::current_user_id();
		return new \WP_REST_Response( Noodled_Notebooks::get_for_user( $uid ) );
	}

	public static function create_notebook( \WP_REST_Request $req ): \WP_REST_Response {
		$name = $req->get_param( 'name' );
		if ( empty( $name ) ) return new \WP_REST_Response( [ 'error' => __( 'Name required', 'noodled' ) ], 400 );
		return new \WP_REST_Response( Noodled_Notebooks::create( $name, self::current_user_id() ) );
	}

	public static function rename_notebook( \WP_REST_Request $req ): \WP_REST_Response {
		$old = $req->get_param( 'old_name' );
		$new = $req->get_param( 'new_name' );
		if ( ! $old || ! $new ) return new \WP_REST_Response( [ 'error' => __( 'Names required', 'noodled' ) ], 400 );
		$result = Noodled_Notebooks::rename( $old, $new, self::current_user_id() );
		if ( ! isset( $result['error'] ) ) {
			// Its notes now belong under the new folder name on GitHub: re-push them
			// (queue_push skips non-admin notebooks; cron handles the bulk).
			global $wpdb;
			$ids = $wpdb->get_col( $wpdb->prepare(
				"SELECT id FROM {$wpdb->prefix}noodled_notes WHERE notebook_id = %d AND deleted_at IS NULL", (int) $result['id']
			) );
			foreach ( $ids ?: [] as $nid ) Noodled_Sync::queue_push( (int) $nid );
		}
		return new \WP_REST_Response( $result );
	}

	public static function set_notebook_color( \WP_REST_Request $req ): \WP_REST_Response {
		$name  = (string) $req->get_param( 'name' );
		$color = (string) $req->get_param( 'color' );
		if ( ! $name ) return new \WP_REST_Response( [ 'error' => __( 'Name required', 'noodled' ) ], 400 );
		Noodled_Notebooks::set_color( self::current_user_id(), $name, $color );
		return new \WP_REST_Response( true );
	}

	public static function set_notebook_parent( \WP_REST_Request $req ): \WP_REST_Response {
		$name = (string) $req->get_param( 'name' );
		if ( ! $name ) return new \WP_REST_Response( [ 'error' => __( 'Name required', 'noodled' ) ], 400 );
		return new \WP_REST_Response( Noodled_Notebooks::set_parent( self::current_user_id(), $name, (string) $req->get_param( 'parent' ) ) );
	}

	public static function delete_notebook( \WP_REST_Request $req ): \WP_REST_Response {
		$name = $req->get_param( 'name' );
		if ( ! $name ) return new \WP_REST_Response( [ 'error' => __( 'Name required', 'noodled' ) ], 400 );
		$uid = self::current_user_id();
		$nb  = Noodled_Notebooks::get_by_name( $name, $uid );
		// Before the notebook row goes: the backup paths are resolved from it.
		if ( $nb && (int) $nb['owner_id'] === $uid ) Noodled_Sync::queue_notebook_delete( $nb );
		Noodled_Notebooks::delete( $name, $uid );
		return new \WP_REST_Response( true );
	}

	// ── Notes ──

	public static function get_notes( \WP_REST_Request $req ): \WP_REST_Response {
		$uid      = self::current_user_id();
		$notebook = $req->get_param( 'notebook' );

		if ( $notebook ) {
			$nb = Noodled_Notebooks::get_by_name( $notebook, $uid );
			if ( ! $nb ) $nb = Noodled_Notebooks::get_by_name( $notebook );
			if ( ! $nb || ! Noodled_Notebooks::user_can_access( $uid, (int) $nb['id'] ) ) {
				return new \WP_REST_Response( [] );
			}
			return new \WP_REST_Response( Noodled_Notes::get_all( (int) $nb['id'] ) );
		}

		// All notes from accessible notebooks...
		$accessible = Noodled_Notebooks::get_for_user( $uid );
		$all_notes  = [];
		$seen       = [];
		foreach ( $accessible as $nb ) {
			foreach ( Noodled_Notes::get_all( $nb['id'] ) as $n ) {
				$all_notes[] = $n;
				$seen[ $n['id'] ] = true;
			}
		}
		// ...plus notes shared directly with the user ("Shared with me").
		foreach ( Noodled_Permissions::shared_note_ids_for_user( $uid ) as $nid ) {
			if ( isset( $seen[ $nid ] ) ) continue;
			$n = Noodled_Notes::get_one( $nid );
			if ( $n ) {
				$n['shared'] = true;
				$all_notes[] = $n;
			}
		}
		usort( $all_notes, function( $a, $b ) {
			if ( $a['pinned'] !== $b['pinned'] ) return $b['pinned'] ? 1 : -1;
			return strcmp( $b['modified'] ?: $b['created'], $a['modified'] ?: $a['created'] );
		});
		return new \WP_REST_Response( $all_notes );
	}

	public static function get_note( \WP_REST_Request $req ): \WP_REST_Response {
		$note = self::verify_note_access( (int) $req['id'] );
		if ( ! $note ) return new \WP_REST_Response( [ 'error' => __( 'Note not found', 'noodled' ) ], 404 );
		$note['attachments'] = Noodled_Attachments::get_for_note( (int) $req['id'] );
		return new \WP_REST_Response( $note );
	}

	/** Per-user Evernote .enex import from the app. */
	public static function import_evernote( \WP_REST_Request $req ): \WP_REST_Response {
		$files = $req->get_file_params();
		$f = $files['file'] ?? null;
		if ( ! $f || empty( $f['tmp_name'] ) || ( $f['error'] ?? 1 ) !== UPLOAD_ERR_OK ) {
			return new \WP_REST_Response( [ 'error' => __( 'No file uploaded', 'noodled' ) ], 400 );
		}
		if ( strtolower( pathinfo( $f['name'] ?? '', PATHINFO_EXTENSION ) ) !== 'enex' ) {
			return new \WP_REST_Response( [ 'error' => __( 'Please choose an Evernote .enex export file.', 'noodled' ) ], 400 );
		}
		return new \WP_REST_Response( Noodled_Evernote::import( $f['tmp_name'], self::current_user_id() ) );
	}

	/**
	 * Stream a zip backup of the caller's own notebooks → markdown (with frontmatter)
	 * plus each note's attachments under {slug}_files/, matching the desktop layout.
	 */
	public static function export_backup() {
		if ( ! class_exists( 'ZipArchive' ) ) { status_header( 500 ); esc_html_e( 'Zip support unavailable on this server.', 'noodled' ); exit; }
		$uid = self::current_user_id();
		if ( ! $uid ) { status_header( 403 ); exit; }
		@set_time_limit( 300 );

		$tmp = wp_tempnam( 'noodled-export' );
		$zip = new \ZipArchive();
		if ( $zip->open( $tmp, \ZipArchive::OVERWRITE ) !== true ) { status_header( 500 ); esc_html_e( 'Could not build archive.', 'noodled' ); exit; }

		$used = [];
		foreach ( Noodled_Notebooks::get_for_user( $uid ) as $nb ) {
			$folder = Noodled_Frontmatter::safe_filename( $nb['name'] ) ?: ( 'Notebook-' . $nb['id'] );
			foreach ( Noodled_Notes::get_all( (int) $nb['id'] ) as $row ) {
				$note = Noodled_Notes::get_one( (int) $row['id'] );
				if ( ! $note ) continue;
				$slug  = Noodled_Frontmatter::safe_filename( $note['slug'] ?: $note['title'] ) ?: ( 'note-' . $note['id'] );
				$key   = $folder . '/' . $slug;
				if ( isset( $used[ $key ] ) ) { $slug .= '-' . $note['id']; $key = $folder . '/' . $slug; }
				$used[ $key ] = true;
				$zip->addFromString( $folder . '/' . $slug . '.md', Noodled_Frontmatter::to_markdown( $note ) );
				foreach ( Noodled_Attachments::get_for_note( (int) $note['id'] ) as $att ) {
					$raw = Noodled_Attachments::get_raw( (int) $att['id'] );
					if ( $raw && ! empty( $raw['path'] ) && is_file( $raw['path'] ) ) {
						$zip->addFile( $raw['path'], $folder . '/' . $slug . '_files/' . Noodled_Frontmatter::safe_filename( $att['filename'] ) );
					}
				}
			}
		}
		$zip->close();

		while ( ob_get_level() ) { ob_end_clean(); }
		nocache_headers();
		header( 'Content-Type: application/zip' );
		header( 'Content-Disposition: attachment; filename="noodled-backup-' . gmdate( 'Y-m-d' ) . '.zip"' );
		header( 'Content-Length: ' . filesize( $tmp ) );
		readfile( $tmp );
		@unlink( $tmp );
		exit;
	}

	/** Restore notes from a backup/zip of .md files (folder name → notebook). */
	public static function import_zip( \WP_REST_Request $req ): \WP_REST_Response {
		if ( ! class_exists( 'ZipArchive' ) ) return new \WP_REST_Response( [ 'error' => __( 'Zip support unavailable', 'noodled' ) ], 500 );
		$files = $req->get_file_params();
		$f = $files['file'] ?? null;
		if ( ! $f || empty( $f['tmp_name'] ) || ( $f['error'] ?? 1 ) !== UPLOAD_ERR_OK ) {
			return new \WP_REST_Response( [ 'error' => __( 'No file uploaded', 'noodled' ) ], 400 );
		}
		$uid = self::current_user_id();
		$zip = new \ZipArchive();
		if ( $zip->open( $f['tmp_name'] ) !== true ) return new \WP_REST_Response( [ 'error' => __( 'Not a valid zip', 'noodled' ) ], 400 );

		$imported = 0;
		for ( $i = 0; $i < $zip->numFiles; $i++ ) {
			$name = $zip->getNameIndex( $i );
			if ( ! $name || strtolower( substr( $name, -3 ) ) !== '.md' ) continue;
			$content = $zip->getFromIndex( $i );
			if ( $content === false ) continue;
			$parts  = explode( '/', str_replace( '\\', '/', $name ) );
			$folder = count( $parts ) > 1 ? $parts[0] : __( 'Imported', 'noodled' );
			$parsed = Noodled_Frontmatter::from_markdown( $content );
			$title  = $parsed['title'] ?: pathinfo( $name, PATHINFO_FILENAME );
			$body   = $parsed['body'] ?: '';
			$res    = Noodled_Notes::create( $folder, $title, $body, $uid );
			if ( empty( $res['error'] ) ) {
				$imported++;
				Noodled_Sync::queue_push( (int) $res['id'] );
			}
		}
		$zip->close();
		return new \WP_REST_Response( [ 'imported' => $imported ] );
	}

	/**
	 * Stream a private attachment to a user who can read its note. The browser
	 * loads this in <img>/navigation with the session cookie; an attacker with
	 * the URL but no access (or no session) gets 403. Files are stored under a
	 * random subfolder and the uploads dir denies direct web access.
	 */
	public static function serve_file( \WP_REST_Request $req ) {
		$att = Noodled_Attachments::get_raw( (int) $req['id'] );
		if ( ! $att ) { status_header( 404 ); exit; }
		if ( ! self::verify_note_access( (int) $att['note_id'] ) ) { status_header( 403 ); exit; }

		$path = $att['path'];
		if ( ! $path || ! is_file( $path ) ) { status_header( 404 ); exit; }

		while ( ob_get_level() ) { ob_end_clean(); }
		$mime = $att['mime_type'] ?: 'application/octet-stream';
		// ?thumb=1: a 160px JPEG for the note list, cached next to the original
		// (the original is never touched). If resizing fails, serve the original.
		$thumb = $req->get_param( 'thumb' ) && preg_match( '#^image/(jpeg|png|webp|gif)$#', $mime );
		if ( $thumb ) {
			$t = $path . '.thumb.jpg';
			if ( ! is_file( $t ) ) {
				$ed = wp_get_image_editor( $path );
				if ( ! is_wp_error( $ed ) ) {
					$ed->resize( 160, 160, true );
					$ed->set_quality( 75 );
					$ed->save( $t, 'image/jpeg' );
				}
			}
			if ( is_file( $t ) ) {
				$path = $t;
				$mime = 'image/jpeg';
			} else {
				$thumb = false;
			}
		}
		// Any type that can run script when rendered inline gets sandboxed.
		$risky  = ( stripos( $mime, 'html' ) !== false || stripos( $mime, 'svg' ) !== false
			|| stripos( $mime, 'xml' ) !== false || stripos( $mime, 'text/' ) === 0 );
		// Only render genuinely safe types inline; everything else downloads.
		$inline = $risky
			|| strpos( $mime, 'image/' ) === 0
			|| strpos( $mime, 'audio/' ) === 0
			|| strpos( $mime, 'video/' ) === 0
			|| $mime === 'application/pdf';
		$fname  = str_replace( [ '"', "\r", "\n" ], '', $att['filename'] );
		$size   = filesize( $path );
		$mtime  = filemtime( $path );
		// Attachments are immutable (stored under a random subfolder, never rewritten),
		// so cache aggressively per the access-checked URL. Private = caches only in
		// the user's browser, never a shared proxy. Conditional 304 skips the readfile.
		$etag = '"' . md5( $att['id'] . '-' . $size . '-' . $mtime . ( $thumb ? '-thumb' : '' ) ) . '"';
		$inm  = isset( $_SERVER['HTTP_IF_NONE_MATCH'] ) ? trim( wp_unslash( $_SERVER['HTTP_IF_NONE_MATCH'] ) ) : '';
		header( 'Cache-Control: private, max-age=31536000, immutable' );
		header( 'ETag: ' . $etag );
		header( 'Last-Modified: ' . gmdate( 'D, d M Y H:i:s', $mtime ) . ' GMT' );
		if ( $inm === $etag ) { status_header( 304 ); exit; }
		header( 'Content-Type: ' . $mime );
		header( 'Content-Length: ' . $size );
		header( 'Content-Disposition: ' . ( $inline ? 'inline' : 'attachment' ) . '; filename="' . $fname . '"' );
		header( 'X-Content-Type-Options: nosniff' );
		// Neutralise stored HTML/SVG/XML/text so an uploaded file can't run scripts in our origin.
		if ( $risky ) {
			header( "Content-Security-Policy: sandbox allow-popups allow-top-navigation-by-user-activation; default-src 'none'; img-src 'self' data:; style-src 'unsafe-inline'; font-src data:;" );
		}
		readfile( $path );
		exit;
	}

	public static function create_note( \WP_REST_Request $req ): \WP_REST_Response {
		$uid      = self::current_user_id();
		$notebook = $req->get_param( 'notebook' ) ?: 'General';
		$title    = $req->get_param( 'title' ) ?: __( 'Untitled Note', 'noodled' );
		$body     = $req->get_param( 'body' ) ?: '';
		$result   = Noodled_Notes::create( $notebook, $title, $body, $uid );
		// GitHub sync is an admin-only desktop<->web pipeline: queue_push only
		// backs up notes in admin-owned notebooks, never members' notes.
		if ( ! isset( $result['error'] ) ) {
			Noodled_Sync::queue_push( (int) $result['id'] );
		}
		return new \WP_REST_Response( $result );
	}

	public static function update_note( \WP_REST_Request $req ): \WP_REST_Response {
		if ( ! self::verify_note_write( (int) $req['id'] ) ) {
			return new \WP_REST_Response( [ 'error' => __( 'Access denied', 'noodled' ) ], 403 );
		}
		// Optimistic-concurrency guard: if the caller tells us which version it
		// last saw and the stored note has moved on (another device/tab saved),
		// don't silently clobber — hand the current server copy back so the client
		// can ask the user. `force` overrides (the "keep mine" path).
		$base  = (string) $req->get_param( 'base_modified' );
		$force = (bool) $req->get_param( 'force' );
		if ( $base !== '' && ! $force ) {
			$cur = Noodled_Notes::get_one( (int) $req['id'] );
			// A full "Y-m-d H:i:s" base (the `mtime` field) compares to the second;
			// a shorter one (older cached clients, queued offline edits) keeps the
			// old minute comparison.
			$len = strlen( $base ) >= 19 ? 19 : 16;
			if ( $cur && substr( (string) ( $cur['mtime'] ?? '' ), 0, $len ) !== substr( $base, 0, $len ) ) {
				return new \WP_REST_Response( [ 'conflict' => true, 'server' => $cur ] );
			}
		}
		$data = [];
		if ( $req->get_param( 'title' ) !== null ) $data['title'] = $req->get_param( 'title' );
		if ( $req->get_param( 'body' ) !== null )  $data['body']  = $req->get_param( 'body' );
		// A forced save or a restore always snapshots (no throttle), with its reason.
		$snap   = $force ? 'conflict' : ( $req->get_param( 'snapshot' ) ? 'restore' : '' );
		$result = Noodled_Notes::update( (int) $req['id'], $data, $snap );
		if ( ! isset( $result['error'] ) ) {
			Noodled_Sync::queue_push( (int) $req['id'] );
		}
		return new \WP_REST_Response( $result );
	}

	public static function note_revisions( \WP_REST_Request $req ): \WP_REST_Response {
		$id = (int) $req['id'];
		if ( ! self::verify_note_access( $id ) ) {
			return new \WP_REST_Response( [ 'error' => __( 'Note not found', 'noodled' ) ], 404 );
		}
		return new \WP_REST_Response( Noodled_Notes::get_revisions( $id ) );
	}

	// Every open/done checklist item across the notebooks + notes the user can read.
	public static function get_tasks(): \WP_REST_Response {
		$uid     = self::current_user_id();
		$nb_ids  = array_map( static fn( $nb ) => (int) $nb['id'], Noodled_Notebooks::get_for_user( $uid ) );
		$note_ids = Noodled_Permissions::shared_note_ids_for_user( $uid );
		return new \WP_REST_Response( Noodled_Notes::tasks_for( $nb_ids, $note_ids ) );
	}

	public static function toggle_task( \WP_REST_Request $req ): \WP_REST_Response {
		$id = (int) $req['id'];
		if ( ! self::verify_note_write( $id ) ) {
			return new \WP_REST_Response( [ 'error' => __( 'Access denied', 'noodled' ) ], 403 );
		}
		$result = Noodled_Notes::toggle_task( $id, (int) $req->get_param( 'idx' ) );
		if ( ! isset( $result['error'] ) ) Noodled_Sync::queue_push( $id );
		return new \WP_REST_Response( $result );
	}

	public static function delete_note( \WP_REST_Request $req ): \WP_REST_Response {
		if ( ! self::verify_note_manage( (int) $req['id'] ) ) {
			return new \WP_REST_Response( [ 'error' => __( 'Access denied', 'noodled' ) ], 403 );
		}
		// Get note info before deleting for GitHub sync
		if ( Noodled_GitHub::is_configured() ) {
			$note = Noodled_Notes::get_one( (int) $req['id'] );
			if ( $note && $note['notebook'] ) {
				global $wpdb;
				$row = $wpdb->get_row( $wpdb->prepare(
					"SELECT sha, gh_path FROM {$wpdb->prefix}noodled_notes WHERE id = %d", (int) $req['id']
				), ARRAY_A );
				if ( $row && $row['sha'] ) {
					$gone = Noodled_Sync::delete_from_github( $note['notebook'], $note['title'], $row['sha'], (string) $row['gh_path'] );
					// The file is gone: forget its sha so restoring the note re-uploads it
					// (push_note would otherwise see "already in sync").
					if ( ! empty( $gone['success'] ) ) {
						$wpdb->update( "{$wpdb->prefix}noodled_notes", [ 'sha' => '' ], [ 'id' => (int) $req['id'] ] );
					}
				}
			}
		}
		Noodled_Notes::soft_delete( (int) $req['id'] );
		return new \WP_REST_Response( true );
	}

	public static function move_note( \WP_REST_Request $req ): \WP_REST_Response {
		if ( ! self::verify_note_manage( (int) $req['id'] ) ) {
			return new \WP_REST_Response( [ 'error' => __( 'Access denied', 'noodled' ) ], 403 );
		}
		$to = $req->get_param( 'notebook' );
		if ( ! $to ) return new \WP_REST_Response( [ 'error' => __( 'Target notebook required', 'noodled' ) ], 400 );
		$result = Noodled_Notes::move( (int) $req['id'], $to, self::current_user_id() );
		if ( ! isset( $result['error'] ) ) Noodled_Sync::queue_push( (int) $req['id'] );
		return new \WP_REST_Response( $result );
	}

	public static function pin_note( \WP_REST_Request $req ): \WP_REST_Response {
		if ( ! self::verify_note_manage( (int) $req['id'] ) ) {
			return new \WP_REST_Response( [ 'error' => __( 'Access denied', 'noodled' ) ], 403 );
		}
		$result = Noodled_Notes::toggle_pin( (int) $req['id'] );
		if ( ! isset( $result['error'] ) ) Noodled_Sync::queue_push( (int) $req['id'] );
		return new \WP_REST_Response( $result );
	}

	// ── Trash ──

	private static function accessible_notebook_ids(): array {
		$uid = self::current_user_id();
		$nbs = Noodled_Notebooks::get_for_user( $uid );
		return array_map( function( $nb ) { return (int) $nb['id']; }, $nbs );
	}

	public static function get_trash(): \WP_REST_Response {
		$nb_ids = self::accessible_notebook_ids();
		return new \WP_REST_Response( Noodled_Notes::get_trash( $nb_ids ) );
	}

	public static function trash_count(): \WP_REST_Response {
		$nb_ids = self::accessible_notebook_ids();
		return new \WP_REST_Response( Noodled_Notes::trash_count( $nb_ids ) );
	}

	public static function restore_note( \WP_REST_Request $req ): \WP_REST_Response {
		if ( ! self::verify_note_manage( (int) $req['id'] ) ) {
			return new \WP_REST_Response( [ 'error' => __( 'Access denied', 'noodled' ) ], 403 );
		}
		$result = Noodled_Notes::restore( (int) $req['id'], self::current_user_id() );
		if ( ! isset( $result['error'] ) ) Noodled_Sync::queue_push( (int) $req['id'] );
		return new \WP_REST_Response( $result );
	}

	public static function permanent_delete( \WP_REST_Request $req ): \WP_REST_Response {
		if ( ! self::verify_note_manage( (int) $req['id'] ) ) {
			return new \WP_REST_Response( [ 'error' => __( 'Access denied', 'noodled' ) ], 403 );
		}
		Noodled_Notes::permanent_delete( (int) $req['id'] );
		return new \WP_REST_Response( true );
	}

	public static function empty_trash(): \WP_REST_Response {
		$nb_ids = self::accessible_notebook_ids();
		Noodled_Notes::empty_trash( $nb_ids );
		return new \WP_REST_Response( true );
	}

	// ── Search ──

	public static function search( \WP_REST_Request $req ): \WP_REST_Response {
		$q = $req->get_param( 'q' ) ?: '';
		// Optional filters (search box tokens notebook:, modified:Nd, tag:). The tag
		// is validated in Noodled_Notes::search(); everything is bound by prepare().
		$filters = [
			'notebook' => sanitize_text_field( (string) $req->get_param( 'notebook' ) ),
			'days'     => max( 0, (int) $req->get_param( 'days' ) ),
			'tag'      => (string) $req->get_param( 'tag' ),
		];
		$has_filter = $filters['notebook'] !== '' || $filters['days'] > 0 || $filters['tag'] !== '';
		if ( strlen( $q ) < 2 ) {
			if ( ! $has_filter ) return new \WP_REST_Response( [] );
			$q = '';
		}
		$nb_ids   = self::accessible_notebook_ids();
		$note_ids = Noodled_Permissions::shared_note_ids_for_user( self::current_user_id() );
		return new \WP_REST_Response( Noodled_Notes::search( $q, $nb_ids, $note_ids, $filters ) );
	}

	public static function backlinks( \WP_REST_Request $req ): \WP_REST_Response {
		$title    = (string) $req->get_param( 'title' );
		$nb_ids   = self::accessible_notebook_ids();
		$note_ids = Noodled_Permissions::shared_note_ids_for_user( self::current_user_id() );
		return new \WP_REST_Response( Noodled_Notes::backlinks( $title, $nb_ids, $note_ids ) );
	}

	public static function note_bodies( \WP_REST_Request $req ): \WP_REST_Response {
		$nb_ids   = self::accessible_notebook_ids();
		$note_ids = Noodled_Permissions::shared_note_ids_for_user( self::current_user_id() );
		return new \WP_REST_Response( Noodled_Notes::bodies( $nb_ids, $note_ids ) );
	}

	// Title index across every note the user can open (same scope pair as search()).
	public static function note_titles( \WP_REST_Request $req ): \WP_REST_Response {
		$nb_ids   = self::accessible_notebook_ids();
		$note_ids = Noodled_Permissions::shared_note_ids_for_user( self::current_user_id() );
		return new \WP_REST_Response( Noodled_Notes::titles( $nb_ids, $note_ids ) );
	}

	// ── Attachments ──

	public static function save_attachment( \WP_REST_Request $req ): \WP_REST_Response {
		$note_id  = (int) $req->get_param( 'note_id' );
		$filename = $req->get_param( 'filename' );
		$data     = $req->get_param( 'data' );
		if ( ! $note_id || ! $filename || ! $data ) {
			return new \WP_REST_Response( [ 'error' => __( 'Missing parameters', 'noodled' ) ], 400 );
		}
		if ( ! self::verify_note_write( $note_id ) ) {
			return new \WP_REST_Response( [ 'error' => __( 'Access denied', 'noodled' ) ], 403 );
		}
		return new \WP_REST_Response( Noodled_Attachments::save( $note_id, $filename, $data ) );
	}

	public static function delete_attachment( \WP_REST_Request $req ): \WP_REST_Response {
		// Verify ownership via the attachment's note
		global $wpdb;
		$att = $wpdb->get_row( $wpdb->prepare(
			"SELECT note_id FROM {$wpdb->prefix}noodled_attachments WHERE id = %d", (int) $req['id']
		), ARRAY_A );
		if ( ! $att || ! self::verify_note_write( (int) $att['note_id'] ) ) {
			return new \WP_REST_Response( [ 'error' => __( 'Access denied', 'noodled' ) ], 403 );
		}
		Noodled_Attachments::delete( (int) $req['id'] );
		return new \WP_REST_Response( true );
	}

	public static function reorder_attachments( \WP_REST_Request $req ): \WP_REST_Response {
		$note_id = (int) $req->get_param( 'note_id' );
		$ids     = (array) $req->get_param( 'ids' );
		if ( ! $note_id || ! self::verify_note_write( $note_id ) ) {
			return new \WP_REST_Response( [ 'error' => __( 'Access denied', 'noodled' ) ], 403 );
		}
		Noodled_Attachments::reorder( $note_id, array_map( 'intval', $ids ) );
		return new \WP_REST_Response( true );
	}

	public static function set_attachment_alt( \WP_REST_Request $req ): \WP_REST_Response {
		$id      = (int) $req['id'];
		$note_id = Noodled_Attachments::note_id_of( $id );
		if ( ! $note_id || ! self::verify_note_write( $note_id ) ) {
			return new \WP_REST_Response( [ 'error' => __( 'Access denied', 'noodled' ) ], 403 );
		}
		Noodled_Attachments::set_alt( $id, (string) $req->get_param( 'alt' ) );
		return new \WP_REST_Response( true );
	}

	// Store a PDF's extracted text: write access to its note, PDF only, never on a locked note.
	public static function set_attachment_text( \WP_REST_Request $req ): \WP_REST_Response {
		$id      = (int) $req['id'];
		$note_id = Noodled_Attachments::note_id_of( $id );
		$note    = $note_id ? self::verify_note_write( $note_id ) : null;
		if ( ! $note ) {
			return new \WP_REST_Response( [ 'error' => __( 'Access denied', 'noodled' ) ], 403 );
		}
		if ( str_starts_with( (string) ( $note['body'] ?? '' ), 'noodled:enc:v1:' ) ) {
			return new \WP_REST_Response( [ 'error' => __( 'Locked notes are not indexed.', 'noodled' ) ], 400 );
		}
		$r = Noodled_Attachments::set_text( $id, (string) $req->get_param( 'text' ) );
		return new \WP_REST_Response( $r, isset( $r['error'] ) ? 400 : 200 );
	}

	// PDFs not yet indexed, in notes the caller can write (scope pair, then a per-row write check).
	public static function unindexed_attachments(): \WP_REST_Response {
		$nb_ids   = self::accessible_notebook_ids();
		$note_ids = Noodled_Permissions::shared_note_ids_for_user( self::current_user_id() );
		$out      = [];
		$can      = [];
		foreach ( Noodled_Attachments::unindexed( $nb_ids, $note_ids ) as $a ) {
			$nid = $a['note_id'];
			if ( ! isset( $can[ $nid ] ) ) $can[ $nid ] = (bool) self::verify_note_write( $nid );
			if ( $can[ $nid ] ) $out[] = $a;
		}
		return new \WP_REST_Response( $out );
	}

	// Attachment-text hits with a snippet, same scope pair as search().
	public static function search_files( \WP_REST_Request $req ): \WP_REST_Response {
		$q = trim( (string) $req->get_param( 'q' ) );
		if ( mb_strlen( $q ) < 3 ) return new \WP_REST_Response( [] );
		$nb_ids   = self::accessible_notebook_ids();
		$note_ids = Noodled_Permissions::shared_note_ids_for_user( self::current_user_id() );
		return new \WP_REST_Response( Noodled_Attachments::search_text( $q, $nb_ids, $note_ids ) );
	}

	// ── Config (per-user) ──

	private static function config_key(): string {
		return 'noodled_config_' . self::current_user_id();
	}

	public static function get_config(): \WP_REST_Response {
		$config = get_option( self::config_key(), [ 'theme' => 'dark' ] );
		return new \WP_REST_Response( $config );
	}

	public static function set_config( \WP_REST_Request $req ): \WP_REST_Response {
		$key   = sanitize_key( $req->get_param( 'key' ) );
		$value = $req->get_param( 'value' );
		$config = get_option( self::config_key(), [ 'theme' => 'dark' ] );
		$config[ $key ] = $value;
		update_option( self::config_key(), $config );
		return new \WP_REST_Response( $config );
	}

	// ── Web clipper ──

	// token -> user_id map, kept in a single option so the public intake can
	// resolve a token without scanning every user's config.
	private static function clip_tokens(): array {
		$m = get_option( 'noodled_clip_tokens', [] );
		return is_array( $m ) ? $m : [];
	}

	private static function clip_token_for( int $uid, bool $rotate = false ): string {
		$config = get_option( self::config_key(), [] );
		$token  = $config['clip_token'] ?? '';
		if ( $token && ! $rotate ) return $token;

		$map = self::clip_tokens();
		if ( $token ) unset( $map[ $token ] );          // drop the old token on rotate
		$token = wp_generate_password( 40, false );      // url-safe-ish, no symbols
		$config['clip_token'] = $token;
		update_option( self::config_key(), $config );
		$map[ $token ] = $uid;
		update_option( 'noodled_clip_tokens', $map );
		return $token;
	}

	public static function clip_setup(): \WP_REST_Response {
		$uid = self::current_user_id();
		return new \WP_REST_Response( [
			'token'    => self::clip_token_for( $uid ),
			'endpoint' => rest_url( self::$ns . '/clip' ),
		] );
	}

	public static function clip_reset(): \WP_REST_Response {
		$uid = self::current_user_id();
		return new \WP_REST_Response( [
			'token'    => self::clip_token_for( $uid, true ),
			'endpoint' => rest_url( self::$ns . '/clip' ),
		] );
	}

	public static function clip_intake( \WP_REST_Request $req ): \WP_REST_Response {
		// WordPress core sends CORS headers for REST routes (it echoes the request
		// Origin), and the bookmarklet posts form-encoded (a "simple" request), so
		// no preflight and no manual CORS handling is needed here.
		$token = (string) $req->get_param( 'token' );
		$map   = self::clip_tokens();
		$uid   = isset( $map[ $token ] ) ? (int) $map[ $token ] : 0;
		if ( ! $token || ! $uid ) {
			return new \WP_REST_Response( [ 'error' => __( 'Invalid clip token', 'noodled' ) ], 401 );
		}

		// Light rate limit per token (a leaked token can't spam-create notes).
		$rk = 'noodled_clip_' . md5( $token );
		$n  = (int) get_transient( $rk );
		if ( $n >= 60 ) return new \WP_REST_Response( [ 'error' => __( 'Too many clips, try later', 'noodled' ) ], 429 );
		set_transient( $rk, $n + 1, HOUR_IN_SECONDS );

		$title = trim( (string) $req->get_param( 'title' ) );
		$url   = trim( (string) $req->get_param( 'url' ) );
		$text  = (string) $req->get_param( 'text' );
		$url   = ( $url && filter_var( $url, FILTER_VALIDATE_URL ) ) ? $url : '';

		if ( $title === '' ) $title = $url !== '' ? wp_parse_url( $url, PHP_URL_HOST ) : __( 'Web clip', 'noodled' );

		// Build a plain-markdown body: source link, clipped time, then the selection
		// (kept as text — never raw HTML — so a clip can't inject markup).
		$lines = [];
		if ( $url !== '' )  $lines[] = '[' . self::clip_line( $title ) . '](' . esc_url_raw( $url ) . ')';
		$lines[] = '*' . sprintf( /* translators: %s: date and time the page was clipped */ __( 'Clipped %s', 'noodled' ), current_time( 'Y-m-d H:i' ) ) . '*';
		if ( $text !== '' ) { $lines[] = ''; $lines[] = sanitize_textarea_field( $text ); }
		$body = implode( "\n", $lines ) . "\n";

		$result = Noodled_Notes::create( __( 'Web Clips', 'noodled' ), $title, $body, $uid );
		if ( isset( $result['error'] ) ) {
			return new \WP_REST_Response( [ 'error' => $result['error'] ], 500 );
		}
		if ( class_exists( 'Noodled_Sync' ) && ! empty( $result['id'] ) ) {
			Noodled_Sync::queue_push( (int) $result['id'] );
		}
		return new \WP_REST_Response( [ 'ok' => true, 'id' => $result['id'] ?? 0 ] );
	}

	// Collapse a clipped title to a single safe line for the markdown link text.
	private static function clip_line( string $s ): string {
		$s = preg_replace( '/[\r\n\[\]]+/', ' ', $s );
		return trim( preg_replace( '/\s+/', ' ', $s ) );
	}

	// Desktop drop-folder intake. Same per-user clip token as the bookmarklet,
	// but takes a base64 file and makes one note per file: text files become the
	// note body; everything else is attached (via the hardened attachment
	// pipeline, which enforces the allowlist, 10 MB cap and content sniffing).
	public static function clip_file_intake( \WP_REST_Request $req ): \WP_REST_Response {
		$token = (string) $req->get_param( 'token' );
		$map   = self::clip_tokens();
		$uid   = isset( $map[ $token ] ) ? (int) $map[ $token ] : 0;
		if ( ! $token || ! $uid ) {
			return new \WP_REST_Response( [ 'error' => __( 'Invalid clip token', 'noodled' ) ], 401 );
		}

		$rk = 'noodled_clipf_' . md5( $token );
		$n  = (int) get_transient( $rk );
		if ( $n >= 120 ) return new \WP_REST_Response( [ 'error' => __( 'Too many uploads, try later', 'noodled' ) ], 429 );
		set_transient( $rk, $n + 1, HOUR_IN_SECONDS );

		$filename = ltrim( sanitize_file_name( (string) $req->get_param( 'filename' ) ), '.' );
		$notebook = trim( (string) $req->get_param( 'notebook' ) );
		if ( $notebook === '' ) $notebook = __( 'Inbox', 'noodled' );
		$data_b64 = (string) $req->get_param( 'data' );
		if ( $filename === '' || $data_b64 === '' ) {
			return new \WP_REST_Response( [ 'error' => __( 'filename and data are required', 'noodled' ) ], 400 );
		}

		$ext       = strtolower( pathinfo( $filename, PATHINFO_EXTENSION ) );
		$base      = pathinfo( $filename, PATHINFO_FILENAME ) ?: $filename;
		$text_exts = [ 'md', 'markdown', 'txt', 'csv', 'tsv', 'log' ];

		// Text files → the note body (no attachment).
		if ( in_array( $ext, $text_exts, true ) ) {
			$raw = base64_decode( $data_b64, true );
			if ( $raw === false ) return new \WP_REST_Response( [ 'error' => __( 'Invalid base64 data', 'noodled' ) ], 400 );
			if ( strlen( $raw ) > 1048576 ) return new \WP_REST_Response( [ 'error' => __( 'Text file too large (max 1 MB)', 'noodled' ) ], 413 );
			$body   = wp_check_invalid_utf8( $raw, true );
			$result = Noodled_Notes::create( $notebook, $base, $body, $uid );
			if ( isset( $result['error'] ) ) return new \WP_REST_Response( [ 'error' => $result['error'] ], 500 );
			if ( class_exists( 'Noodled_Sync' ) && ! empty( $result['id'] ) ) Noodled_Sync::queue_push( (int) $result['id'] );
			return new \WP_REST_Response( [ 'ok' => true, 'id' => $result['id'] ?? 0, 'attached' => false ] );
		}

		// Everything else → a note titled with the filename, file attached.
		$note = Noodled_Notes::create( $notebook, $filename, '', $uid );
		if ( isset( $note['error'] ) ) return new \WP_REST_Response( [ 'error' => $note['error'] ], 500 );
		$note_id = (int) ( $note['id'] ?? 0 );

		$att = Noodled_Attachments::save( $note_id, $filename, $data_b64 );
		if ( isset( $att['error'] ) ) {
			// Roll back the empty note so a rejected file leaves nothing behind.
			if ( $note_id ) Noodled_Notes::permanent_delete( $note_id );
			return new \WP_REST_Response( [ 'error' => $att['error'] ], 422 );
		}
		if ( class_exists( 'Noodled_Sync' ) && $note_id ) Noodled_Sync::queue_push( $note_id );
		return new \WP_REST_Response( [ 'ok' => true, 'id' => $note_id, 'attached' => true ] );
	}

	// ── Sync ──

	public static function sync_status(): \WP_REST_Response {
		// This route is readable by any authenticated member, so expose only the
		// non-sensitive state to non-admins. The GitHub owner/repo/branch and
		// token-present flag are admin-only config and must not leak.
		$out = [
			'initialized' => Noodled_GitHub::is_configured(),
			'time'        => get_option( 'noodled_last_sync' ),
		];
		if ( current_user_can( 'manage_options' ) ) {
			$cfg = Noodled_Settings::get();
			/* translators: shown to an admin when a GitHub sync field has no value */
			$empty = __( '(empty)', 'noodled' );
			$out['owner']     = $cfg['github_owner'] ?: $empty;
			$out['repo']      = $cfg['github_repo'] ?: $empty;
			$out['branch']    = $cfg['github_branch'] ?: $empty;
			$out['has_token'] = ! empty( $cfg['github_token'] );
			// Backup health: notes not on GitHub yet, and why the failing ones fail.
			$out['unsynced']  = Noodled_Sync::unsynced_count();
			$out['failed']    = Noodled_Sync::failed_pushes();
		}
		return new \WP_REST_Response( $out );
	}

	// "Push all": queue every note in an admin-owned notebook (members' notes are
	// never backed up), push a first batch now and leave the rest to cron.
	public static function sync_push(): \WP_REST_Response {
		if ( ! Noodled_GitHub::is_configured() ) {
			return new \WP_REST_Response( [ 'error' => __( 'GitHub not configured', 'noodled' ) ] );
		}

		$queued = Noodled_Sync::queue_all();
		$result = Noodled_Sync::drain();

		update_option( 'noodled_last_sync', current_time( 'mysql', true ) );
		return new \WP_REST_Response( [
			'success'   => true,
			'queued'    => $queued,
			'pushed'    => $result['pushed'],
			'remaining' => $result['remaining'],
		] );
	}

	public static function sync_pull(): \WP_REST_Response {
		if ( ! Noodled_GitHub::is_configured() ) {
			$cfg = Noodled_Settings::get();
			return new \WP_REST_Response( [
				/* translators: 1: configured GitHub owner/org, or "empty"; 2: token state, "missing" or "set" */
				'error' => sprintf(
					/* translators: 1: GitHub owner setting, 2: GitHub token setting */
					__( 'GitHub not configured. Owner: %1$s, Token: %2$s', 'noodled' ),
					$cfg['github_owner'] ?: __( 'empty', 'noodled' ),
					empty( $cfg['github_token'] ) ? __( 'missing', 'noodled' ) : __( 'set', 'noodled' )
				),
			] );
		}
		$result = Noodled_Sync::full_import();
		if ( ! isset( $result['error'] ) ) {
			update_option( 'noodled_last_sync', current_time( 'mysql', true ) );
		}
		return new \WP_REST_Response( $result );
	}

	public static function sync_import(): \WP_REST_Response {
		if ( ! Noodled_GitHub::is_configured() ) {
			return new \WP_REST_Response( [ 'error' => __( 'GitHub not configured', 'noodled' ) ] );
		}
		$result = Noodled_Sync::full_import();
		return new \WP_REST_Response( $result );
	}

	// ── Note Sharing ──

	public static function share_note_link( \WP_REST_Request $req ): \WP_REST_Response {
		$note_id = (int) $req['id'];
		// Only the owner may mint a public link for a note.
		if ( ! self::owns_note( $note_id ) ) {
			return new \WP_REST_Response( [ 'error' => __( 'Only the owner can create a public link', 'noodled' ) ], 403 );
		}
		$note = Noodled_Notes::get_one( $note_id );
		if ( ! $note ) return new \WP_REST_Response( [ 'error' => __( 'Note not found', 'noodled' ) ], 404 );

		// Generate or retrieve share token
		global $wpdb;
		$row = $wpdb->get_row( $wpdb->prepare(
			"SELECT meta_json FROM {$wpdb->prefix}noodled_notes WHERE id = %d", $note_id
		), ARRAY_A );
		$meta = json_decode( $row['meta_json'] ?? '{}', true ) ?: [];

		// Mint a token (and 30-day expiry) on first share, or re-mint when the
		// existing one has lapsed, so a leaked link stops working on its own.
		$expired = empty( $meta['share_expires'] ) || (int) $meta['share_expires'] < time();
		if ( empty( $meta['share_token'] ) || $expired ) {
			$meta['share_token']   = wp_generate_password( 16, false );
			$meta['share_expires'] = time() + 30 * DAY_IN_SECONDS;
			$wpdb->update( $wpdb->prefix . 'noodled_notes', [
				'meta_json' => wp_json_encode( $meta ),
			], [ 'id' => $note_id ] );
		}

		$url = rest_url( 'noodled/v1/shared/' . $meta['share_token'] );
		return new \WP_REST_Response( [ 'url' => $url, 'token' => $meta['share_token'], 'expires' => (int) $meta['share_expires'] ] );
	}

	/**
	 * Owner-only: revoke a note's public share link so a leaked URL can be killed.
	 */
	public static function unshare_note_link( \WP_REST_Request $req ): \WP_REST_Response {
		$note_id = (int) $req['id'];
		if ( ! self::owns_note( $note_id ) ) {
			return new \WP_REST_Response( [ 'error' => __( 'Only the owner can revoke a public link', 'noodled' ) ], 403 );
		}
		global $wpdb;
		$row = $wpdb->get_row( $wpdb->prepare(
			"SELECT meta_json FROM {$wpdb->prefix}noodled_notes WHERE id = %d", $note_id
		), ARRAY_A );
		if ( ! $row ) return new \WP_REST_Response( [ 'error' => __( 'Note not found', 'noodled' ) ], 404 );

		$meta = json_decode( $row['meta_json'] ?? '{}', true ) ?: [];
		unset( $meta['share_token'], $meta['share_expires'] );
		$wpdb->update( $wpdb->prefix . 'noodled_notes', [
			'meta_json' => wp_json_encode( $meta ),
		], [ 'id' => $note_id ] );

		return new \WP_REST_Response( [ 'success' => true ] );
	}

	public static function view_shared_note( \WP_REST_Request $req ): \WP_REST_Response {
		$token = sanitize_text_field( $req['token'] );
		global $wpdb;
		$row = $wpdb->get_row( $wpdb->prepare(
			"SELECT * FROM {$wpdb->prefix}noodled_notes WHERE meta_json LIKE %s AND deleted_at IS NULL",
			'%"share_token":"' . $wpdb->esc_like( $token ) . '"%'
		), ARRAY_A );

		if ( ! $row ) return new \WP_REST_Response( [ 'error' => __( 'Note not found or link expired', 'noodled' ) ], 404 );

		// LIKE is a substring scan, so confirm the token matches exactly and is
		// unexpired before disclosing the body.
		$meta = json_decode( $row['meta_json'] ?? '{}', true ) ?: [];
		$valid = ! empty( $meta['share_token'] ) && hash_equals( (string) $meta['share_token'], $token );
		$live  = ! empty( $meta['share_expires'] ) && (int) $meta['share_expires'] >= time();
		if ( ! $valid || ! $live ) {
			return new \WP_REST_Response( [ 'error' => __( 'Note not found or link expired', 'noodled' ) ], 404 );
		}

		return new \WP_REST_Response( [
			'title' => $row['title'],
			'body'  => $row['body'],
			'modified' => $row['modified_at'],
		] );
	}

	// ── AI assistant ──

	public static function ai_summarize( \WP_REST_Request $req ): \WP_REST_Response {
		$note = self::verify_note_access( (int) $req->get_param( 'note_id' ) );
		if ( ! $note ) {
			return new \WP_REST_Response( [ 'error' => __( 'Access denied', 'noodled' ) ], 403 );
		}
		$r = $req->get_param( 'digest' ) ? Noodled_AI::digest( $note ) : Noodled_AI::summarize( $note );
		return new \WP_REST_Response( $r, isset( $r['error'] ) ? 400 : 200 );
	}

	public static function ai_ask( \WP_REST_Request $req ): \WP_REST_Response {
		$q = trim( (string) $req->get_param( 'q' ) );
		if ( $q === '' ) {
			return new \WP_REST_Response( [ 'error' => __( 'Ask a question first.', 'noodled' ) ], 400 );
		}
		$nb_ids   = self::accessible_notebook_ids();
		$note_ids = Noodled_Permissions::shared_note_ids_for_user( self::current_user_id() );
		$notes    = Noodled_Notes::ask_candidates( $q, $nb_ids, $note_ids );
		$r = Noodled_AI::ask( $q, $notes );
		return new \WP_REST_Response( $r, isset( $r['error'] ) ? 400 : 200 );
	}

	// ── Plaud ──

	public static function plaud_status(): \WP_REST_Response {
		return new \WP_REST_Response( [
			'configured' => Noodled_Plaud::is_configured(),
		] );
	}

	public static function plaud_sync(): \WP_REST_Response {
		$uid    = self::current_user_id();
		$result = Noodled_Plaud::sync( $uid );
		return new \WP_REST_Response( $result );
	}

	// ── Sharing ──

	public static function share_notebook( \WP_REST_Request $req ): \WP_REST_Response {
		$uid         = self::current_user_id();
		$notebook_id = (int) $req->get_param( 'notebook_id' );
		$email       = sanitize_email( $req->get_param( 'email' ) );
		$can_write   = (bool) $req->get_param( 'can_write' );

		// Verify ownership
		$nb = Noodled_Notebooks::get_by_id( $notebook_id );
		if ( ! $nb || (int) $nb['owner_id'] !== $uid ) {
			return new \WP_REST_Response( [ 'error' => __( 'You can only share notebooks you own', 'noodled' ) ], 403 );
		}

		// Find target user
		global $wpdb;
		$target = $wpdb->get_row( $wpdb->prepare(
			"SELECT id FROM {$wpdb->prefix}noodled_users WHERE email = %s", $email
		), ARRAY_A );

		if ( ! $target ) {
			// Auto-invite them
			$result = Noodled_Auth::invite_user( $email );
			if ( isset( $result['error'] ) ) return new \WP_REST_Response( $result );
			$target_id = $result['id'];
		} else {
			$target_id = (int) $target['id'];
		}

		Noodled_Permissions::set( $target_id, $notebook_id, true, $can_write );
		// Notify existing users (auto-invited users get a login PIN email instead).
		if ( $target ) {
			$me = Noodled_Auth::get_current_user();
			Noodled_Auth::notify_share( $target_id, 'notebook', $nb['name'], $me['name'] ?? '' );
		}
		return new \WP_REST_Response( [ 'success' => true, 'shared_with' => $email ] );
	}

	// ── Admin: User & Permission Management ──

	/** List all users (for the in-app owner user manager), with drop-folder state. */
	public static function admin_list_users(): \WP_REST_Response {
		$users = Noodled_Auth::get_all_users();
		foreach ( $users as &$u ) {
			$u['id']   = (int) $u['id'];
			$u['drop'] = $u['role'] === 'member' && Noodled_Notebooks::drop_folder_active( (int) $u['id'] );
		}
		return new \WP_REST_Response( $users );
	}

	public static function admin_invite_user( \WP_REST_Request $req ): \WP_REST_Response {
		$email  = $req->get_param( 'email' );
		$name   = $req->get_param( 'name' ) ?: '';
		$role   = $req->get_param( 'role' ) ?: 'member';
		$result = Noodled_Auth::invite_user( $email, $name, $role );
		// Optionally drop them straight into a shared drop folder at invite time.
		if ( ! isset( $result['error'] ) && $req->get_param( 'drop' ) && ! empty( $result['id'] ) ) {
			Noodled_Notebooks::set_drop_folder( (int) $result['id'], self::current_user_id(), true );
		}
		return new \WP_REST_Response( $result );
	}

	public static function admin_delete_user( \WP_REST_Request $req ): \WP_REST_Response {
		Noodled_Auth::delete_user( (int) $req['id'] );
		return new \WP_REST_Response( true );
	}

	public static function admin_approve_user( \WP_REST_Request $req ): \WP_REST_Response {
		$result = Noodled_Auth::approve_user( (int) $req['id'] );
		$status = isset( $result['error'] ) ? 404 : 200;
		return new \WP_REST_Response( $result, $status );
	}

	public static function admin_set_permission( \WP_REST_Request $req ): \WP_REST_Response {
		$user_id     = (int) $req->get_param( 'user_id' );
		$notebook_id = (int) $req->get_param( 'notebook_id' );
		$type        = $req->get_param( 'type' );
		$value       = (bool) $req->get_param( 'value' );

		// Get current permissions
		global $wpdb;
		$perm = $wpdb->get_row( $wpdb->prepare(
			"SELECT * FROM {$wpdb->prefix}noodled_permissions WHERE user_id = %d AND notebook_id = %d",
			$user_id, $notebook_id
		), ARRAY_A );

		$can_read  = $perm ? (bool) $perm['can_read'] : false;
		$can_write = $perm ? (bool) $perm['can_write'] : false;

		if ( $type === 'read' )  $can_read  = $value;
		if ( $type === 'write' ) $can_write = $value;
		if ( $can_write ) $can_read = true; // Writing implies reading

		Noodled_Permissions::set( $user_id, $notebook_id, $can_read, $can_write );
		return new \WP_REST_Response( [ 'success' => true ] );
	}

	/** Toggle a member's shared drop folder (shared read+write with the acting admin). */
	public static function admin_set_drop( \WP_REST_Request $req ): \WP_REST_Response {
		$member_id = (int) $req['id'];
		$enabled   = (bool) $req->get_param( 'enabled' );
		$result    = Noodled_Notebooks::set_drop_folder( $member_id, self::current_user_id(), $enabled );
		$status    = isset( $result['error'] ) ? 400 : 200;
		return new \WP_REST_Response( $result, $status );
	}

	/** Issue + email a login PIN to a member, returning the PIN for the admin to relay. */
	public static function admin_send_pin( \WP_REST_Request $req ): \WP_REST_Response {
		$result = Noodled_Auth::admin_send_pin( (int) $req['id'] );
		$status = isset( $result['error'] ) ? 400 : 200;
		return new \WP_REST_Response( $result, $status );
	}
}
