<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * Stash becomes one dump for everything: articles merge into links, every
 * resource except notes tracks read/unread (starting unread), and the
 * read-later flag is gone. Down restores the schema; the article/link
 * distinction and read-later flags cannot be restored.
 */
return new class extends Migration
{
    public function up(): void
    {
        DB::statement('ALTER TABLE resources DROP CONSTRAINT resources_reading_check');
        DB::statement('ALTER TABLE resources DROP CONSTRAINT resources_type_check');
        DB::statement('DROP INDEX IF EXISTS resources_read_later_idx');

        DB::statement("UPDATE resources SET type = 'link' WHERE type = 'article'");
        DB::statement("UPDATE resources SET reading_status = 'unread' WHERE type <> 'note' AND reading_status IS NULL");
        DB::statement("UPDATE resources SET reading_status = NULL, read_at = NULL WHERE type = 'note'");
        DB::statement('ALTER TABLE resources DROP COLUMN read_later');
        DB::statement("UPDATE saved_views SET section = 'unread' WHERE section = 'read-later'");

        DB::statement("ALTER TABLE resources ADD CONSTRAINT resources_type_check CHECK (type IN ('link','image','video','note'))");
        DB::statement("ALTER TABLE resources ADD CONSTRAINT resources_reading_check CHECK (
            (type <> 'note' AND reading_status IN ('unread','read'))
            OR (type = 'note' AND reading_status IS NULL AND read_at IS NULL)
        )");
        DB::statement("CREATE INDEX resources_unread_idx ON resources (user_id, created_at) WHERE reading_status = 'unread'");
    }

    public function down(): void
    {
        DB::statement('ALTER TABLE resources DROP CONSTRAINT resources_reading_check');
        DB::statement('ALTER TABLE resources DROP CONSTRAINT resources_type_check');
        DB::statement('DROP INDEX IF EXISTS resources_unread_idx');

        DB::statement('ALTER TABLE resources ADD COLUMN read_later boolean NOT NULL DEFAULT false');
        DB::statement('UPDATE resources SET reading_status = NULL, read_at = NULL');
        DB::statement("UPDATE saved_views SET section = 'read-later' WHERE section = 'unread'");

        DB::statement("ALTER TABLE resources ADD CONSTRAINT resources_type_check CHECK (type IN ('link','image','article','video','note'))");
        DB::statement("ALTER TABLE resources ADD CONSTRAINT resources_reading_check CHECK (
            (type = 'article' AND reading_status IN ('unread','read'))
            OR (type <> 'article' AND reading_status IS NULL AND read_later = false AND read_at IS NULL)
        )");
        DB::statement('CREATE INDEX resources_read_later_idx ON resources (user_id, created_at) WHERE read_later = true');
    }
};
