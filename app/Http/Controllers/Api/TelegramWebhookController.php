<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Stash\Exceptions\StashException;
use App\Stash\Resources\ResourceService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

/** Saves every http(s) URL in a Telegram message to the owner's Inbox; metadata is fetched by the queued enricher. */
class TelegramWebhookController extends Controller
{
    /** Short hashtags for the main categories; any other hashtag is saved as typed. */
    private const TAG_ALIASES = [
        'ref' => 'reference',
        'read' => 'read-later',
        'later' => 'read-later',
        'idea' => 'content-idea',
        'strategy' => 'marketing-strategy',
        'tool' => 'tool-to-try',
        'try' => 'tool-to-try',
    ];

    public function __invoke(Request $request, ResourceService $service)
    {
        $cfg = config('stash.telegram');
        $secret = (string) $cfg['secret'];
        if ($secret === '' || ! hash_equals($secret, (string) $request->header('X-Telegram-Bot-Api-Secret-Token'))) {
            abort(404);
        }

        $message = $request->input('message');
        $chatId = (string) data_get($message, 'chat.id');
        // Always 200 for strangers/non-text so Telegram doesn't retry, but do nothing.
        if ($chatId === '' || $chatId !== (string) $cfg['chat_id']) {
            return response()->noContent();
        }

        $text = (string) ($message['text'] ?? $message['caption'] ?? '');
        preg_match_all('~https?://[^\s<>"\']+~i', $text, $m);
        $urls = array_values(array_unique(array_map(fn ($u) => rtrim($u, '.,;:!?)]'), $m[0])));
        $user = User::where('email', $cfg['owner_email'])->first();
        if (! $user) {
            return response()->noContent();
        }
        if (! $urls) {
            $this->reply($chatId, 'Send me a link (http/https) and I will save it.');

            return response()->noContent();
        }

        $note = trim(str_replace($urls, '', $text)); // text around the link becomes personal notes
        $hashtag = '/(?<!\S)#([\p{L}\p{N}_-]+)/u';
        preg_match_all($hashtag, $note, $m);
        $tags = array_values(array_unique(array_map(fn ($t) => self::TAG_ALIASES[mb_strtolower($t)] ?? $t, $m[1])));
        $note = trim((string) preg_replace($hashtag, '', $note));
        $lines = [];
        foreach (array_slice($urls, 0, 10) as $url) {
            try {
                $r = $service->createFromUrl($user, ['url' => $url, 'personal_notes' => $note ?: null, 'tags' => $tags]);
                $lines[] = ($r['duplicates'] ? '⚠️ Saved (already had a similar one): ' : '✅ Saved: ').$url;
            } catch (StashException $e) {
                $lines[] = '❌ '.$e->getMessage().' '.$url;
            }
        }
        if ($tags) {
            $lines[] = 'Tags: '.implode(', ', $tags);
        }
        $this->reply($chatId, implode("\n", $lines)."\nTitle and preview are being fetched.");

        return response()->noContent();
    }

    private function reply(string $chatId, string $text): void
    {
        try {
            Http::timeout(5)->post("https://api.telegram.org/bot".config('stash.telegram.token').'/sendMessage', [
                'chat_id' => $chatId, 'text' => $text, 'disable_web_page_preview' => true,
            ]);
        } catch (\Throwable $e) {
            Log::warning('telegram.reply_failed', ['error' => class_basename($e)]); // never log the URL: it embeds the bot token
        }
    }
}
