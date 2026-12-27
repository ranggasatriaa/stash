<?php

namespace Tests\Feature\Stash;

use App\Http\Resources\ResourceJson;
use App\Stash\Jobs\EnrichResourceMetadata;
use App\Stash\Models\Resource;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Queue;
use Tests\Support\StashTesting;
use Tests\TestCase;

/** Standalone notes: no URL required, never enriched, type is locked. */
class NoteResourceTest extends TestCase
{
    use RefreshDatabase, StashTesting;

    protected function setUp(): void
    {
        parent::setUp();
        $this->setUpStash();
    }

    public function test_note_saves_without_url_and_is_not_enriched(): void
    {
        Queue::fake();
        $user = $this->owner();

        $this->actingAs($user)->post('/resources', [
            'type' => 'note',
            'title' => 'Meeting',
            'personal_notes' => "## Agenda\n\n- [ ] item",
            'tags' => ['Work'],
        ])->assertSessionHasNoErrors();

        $note = Resource::where('user_id', $user->id)->sole();
        $this->assertSame('note', $note->type->value);
        $this->assertNull($note->original_url);
        $this->assertSame("## Agenda\n\n- [ ] item", $note->personal_notes);
        $this->assertSame('ready', $note->metadata_status->value);
        Queue::assertNotPushed(EnrichResourceMetadata::class);

        // Untitled fallback, and a source URL stays attribution only.
        $this->actingAs($user)->post('/resources', ['type' => 'note', 'url' => 'https://example.com/x'])->assertSessionHasNoErrors();
        $second = Resource::where('user_id', $user->id)->where('title', 'Untitled note')->sole();
        $this->assertSame('https://example.com/x', $second->original_url);
        $this->assertNull($second->normalized_url_hash);
        Queue::assertNotPushed(EnrichResourceMetadata::class);

        // Clearing the URL is allowed for notes.
        $this->actingAs($user)->patch("/resources/{$second->id}", ['url' => ''])->assertSessionHasNoErrors();
        $this->assertNull($second->fresh()->original_url);
    }

    public function test_single_form_needs_one_field_and_infers_the_type(): void
    {
        Queue::fake();
        $user = $this->owner();

        $this->actingAs($user)->post('/resources', [])->assertSessionHasErrors('_error');
        $this->actingAs($user)->post('/resources', ['title' => '  ', 'tags' => []])->assertSessionHasErrors('_error');
        $this->assertSame(0, Resource::count());

        $this->actingAs($user)->post('/resources', ['url' => 'https://example.com/a'])->assertSessionHasNoErrors();
        $this->actingAs($user)->post('/resources', ['tags' => ['Later']])->assertSessionHasNoErrors();
        $this->actingAs($user)->post('/resources', ['personal_notes' => 'Just text'])->assertSessionHasNoErrors();

        $link = Resource::where('type', 'link')->sole();
        $this->assertSame('unread', $link->reading_status->value, 'everything except notes starts unread');
        $notes = Resource::where('type', 'note')->get();
        $this->assertCount(2, $notes);
        $this->assertTrue($notes->every(fn ($n) => $n->reading_status === null));
    }

    public function test_note_cards_get_a_plain_text_excerpt(): void
    {
        $this->assertSame('Agenda Ship notes see docs', ResourceJson::plainExcerpt("## Agenda\n\n- [ ] Ship **notes**\n> see [docs](https://x.y)"));
        $this->assertNull(ResourceJson::plainExcerpt(null));

        Queue::fake();
        $user = $this->owner();
        $this->actingAs($user)->post('/resources', ['type' => 'note', 'title' => 'N', 'personal_notes' => '# Hello']);
        $this->actingAs($user)->get('/library')->assertInertia(fn ($page) => $page->where('resources.data.0.excerpt', 'Hello'));
    }

    public function test_links_still_need_a_url_and_notes_keep_their_type(): void
    {
        Queue::fake();
        $user = $this->owner();

        $this->actingAs($user)->post('/resources', ['type' => 'link', 'title' => 'No URL'])->assertSessionHasErrors('url');

        $this->actingAs($user)->post('/resources', ['type' => 'note', 'title' => 'N']);
        $note = Resource::where('user_id', $user->id)->sole();
        $this->actingAs($user)->patch("/resources/{$note->id}", ['type' => 'link'])->assertSessionHasErrors('type');

        $link = $this->resource($user);
        $this->actingAs($user)->patch("/resources/{$link->id}", ['type' => 'note'])->assertSessionHasErrors('type');
    }
}
