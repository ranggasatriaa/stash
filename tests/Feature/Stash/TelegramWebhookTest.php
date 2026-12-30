<?php

namespace Tests\Feature\Stash;

use App\Models\User;
use App\Stash\Models\Resource;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Queue;
use Tests\TestCase;

class TelegramWebhookTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        config(['stash.telegram' => ['token' => 't', 'secret' => 's3cret', 'chat_id' => '42', 'owner_email' => 'me@example.com']]);
        Http::fake();
        Queue::fake();
        User::factory()->create(['email' => 'me@example.com']);
    }

    private function tg(int $chat, string $text, string $secret = 's3cret')
    {
        return $this->postJson('/api/telegram/webhook', ['message' => ['chat' => ['id' => $chat], 'text' => $text]], ['X-Telegram-Bot-Api-Secret-Token' => $secret]);
    }

    public function test_saves_url_from_allowed_chat(): void
    {
        $this->tg(42, 'read later https://example.com/a?x=1.')->assertNoContent();
        $this->assertTrue(Resource::where('original_url', 'https://example.com/a?x=1')->exists());
    }

    public function test_hashtags_become_tags_and_leave_the_note(): void
    {
        $this->tg(42, 'https://example.com/a#section good demo #Tool #try #kopi')->assertNoContent();

        $resource = Resource::with('tags')->sole();
        $this->assertSame('https://example.com/a#section', $resource->original_url);
        $this->assertEqualsCanonicalizing(['tool-to-try', 'kopi'], $resource->tags->pluck('name')->all());
        $this->assertSame('good demo', $resource->personal_notes);
    }

    public function test_rejects_bad_secret_and_other_chats(): void
    {
        $this->tg(42, 'https://example.com', 'nope')->assertNotFound();
        $this->tg(99, 'https://example.com')->assertNoContent();
        $this->assertSame(0, Resource::count());
    }
}
