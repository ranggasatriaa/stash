<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Validator;

/**
 * Shared validation for the single save form (web + API). Every field is
 * optional, but at least one must be filled. The type follows the content:
 * a file is an image/video, a URL is a link, anything else is a note.
 */
class StoreResourceRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    /** @return array<string, mixed> */
    public function rules(): array
    {
        $maxKb = (int) ceil(max((int) config('stash.uploads.max_bytes'), (int) config('stash.videos.max_bytes')) / 1024);
        $posterKb = (int) ceil((int) config('stash.videos.poster_max_bytes') / 1024);

        return [
            'file' => ['nullable', 'file', 'max:'.$maxKb],
            'poster' => ['nullable', 'file', 'max:'.$posterKb],
            'url' => ['nullable', 'string', 'max:4096'],
            'type' => ['nullable', 'string', 'in:link,note'],
            'title' => ['nullable', 'string', 'max:500'],
            'description' => ['nullable', 'string', 'max:5000'],
            'personal_notes' => ['nullable', 'string', 'max:100000'],
            'tags' => ['nullable', 'array', 'max:50'],
            'tags.*' => ['string', 'max:64'],
            'project_id' => ['nullable', 'string', 'size:26'],
            'reading_status' => ['nullable', 'string', 'in:unread,read'],
        ];
    }

    /** @return list<callable> */
    public function after(): array
    {
        return [function (Validator $v) {
            $filled = $this->hasFile('file') || collect(['url', 'title', 'description', 'personal_notes', 'tags', 'project_id'])
                ->contains(fn (string $k) => filled(is_array($this->input($k)) ? array_filter($this->input($k)) : trim((string) $this->input($k))));
            if (! $filled) {
                $v->errors()->add('_error', 'Fill in at least one field: a URL, a file, a title or a note.');
            }
        }];
    }

    /** @return array<string, string> */
    public function messages(): array
    {
        $mb = round(max((int) config('stash.uploads.max_bytes'), (int) config('stash.videos.max_bytes')) / 1048576, 1);

        return [
            'file.max' => "The file must be at most {$mb} MB.",
            'file.uploaded' => "The upload failed. The file must be at most {$mb} MB.",
        ];
    }

    /** @return array<string, mixed> */
    public function payload(): array
    {
        return $this->safe()->except(['file', 'poster']);
    }
}
