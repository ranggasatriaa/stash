import { TaskItem, TaskList } from '@tiptap/extension-list';
import { TableKit } from '@tiptap/extension-table';
import { Placeholder } from '@tiptap/extensions';
import { Markdown } from '@tiptap/markdown';
import { EditorContent, useEditor, useEditorState } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import {
    Bold,
    Code2,
    Heading2,
    Heading3,
    Italic,
    Link2,
    List,
    ListChecks,
    ListOrdered,
    Quote,
    Redo2,
    Strikethrough,
    Undo2,
} from 'lucide-react';
import { useEffect, useRef } from 'react';
import type { Editor } from '@tiptap/react';
import type { LucideIcon } from 'lucide-react';

/**
 * WYSIWYG notes editor. Markdown in, Markdown out, so search, AI summaries,
 * the Obsidian export and <Markdown> rendering keep working unchanged.
 */
export function NoteEditor({
    value,
    onChange,
    labelledBy,
    placeholder = 'Write your note…',
    minHeight = 140,
}: {
    value: string;
    onChange: (markdown: string) => void;
    labelledBy?: string;
    placeholder?: string;
    minHeight?: number;
}) {
    // The last Markdown we emitted, so outside resets reload the editor but our own edits don't.
    const emitted = useRef(value);
    const editor = useEditor({
        extensions: [
            StarterKit.configure({
                link: {
                    openOnClick: false,
                    HTMLAttributes: { rel: 'noopener noreferrer nofollow' },
                },
            }),
            TaskList,
            TaskItem.configure({ nested: true }),
            TableKit,
            Placeholder.configure({ placeholder }),
            Markdown,
        ],
        content: value,
        contentType: 'markdown',
        editorProps: {
            attributes: {
                class: 'nb-markdown nb-note-editor__content',
                role: 'textbox',
                'aria-multiline': 'true',
                ...(labelledBy ? { 'aria-labelledby': labelledBy } : {}),
                style: `min-height:${minHeight}px`,
            },
        },
        onUpdate: ({ editor: e }) => {
            const md = e.isEmpty ? '' : e.getMarkdown();
            emitted.current = md;
            onChange(md);
        },
    });

    useEffect(() => {
        if (!editor || value === emitted.current) return;
        emitted.current = value;
        editor.commands.setContent(value, {
            contentType: 'markdown',
            emitUpdate: false,
        });
    }, [editor, value]);

    return (
        <div className="nb-note-editor">
            {editor && <Toolbar editor={editor} />}
            <EditorContent editor={editor} />
        </div>
    );
}

function Toolbar({ editor }: { editor: Editor }) {
    const s = useEditorState({
        editor,
        selector: ({ editor: e }) => ({
            bold: e.isActive('bold'),
            italic: e.isActive('italic'),
            strike: e.isActive('strike'),
            h2: e.isActive('heading', { level: 2 }),
            h3: e.isActive('heading', { level: 3 }),
            bullet: e.isActive('bulletList'),
            ordered: e.isActive('orderedList'),
            task: e.isActive('taskList'),
            quote: e.isActive('blockquote'),
            code: e.isActive('codeBlock'),
            link: e.isActive('link'),
            undo: e.can().undo(),
            redo: e.can().redo(),
        }),
    });
    const c = () => editor.chain().focus();

    const setLink = () => {
        if (s.link) {
            c().extendMarkRange('link').unsetLink().run();
            return;
        }
        const href = window.prompt('Link URL', 'https://')?.trim();
        if (href && /^https?:\/\//i.test(href)) {
            c().extendMarkRange('link').setLink({ href }).run();
        }
    };

    const buttons: [string, LucideIcon, boolean, () => void, boolean?][] = [
        ['Bold', Bold, s.bold, () => c().toggleBold().run()],
        ['Italic', Italic, s.italic, () => c().toggleItalic().run()],
        [
            'Strikethrough',
            Strikethrough,
            s.strike,
            () => c().toggleStrike().run(),
        ],
        [
            'Heading',
            Heading2,
            s.h2,
            () => c().toggleHeading({ level: 2 }).run(),
        ],
        [
            'Subheading',
            Heading3,
            s.h3,
            () => c().toggleHeading({ level: 3 }).run(),
        ],
        ['Bullet list', List, s.bullet, () => c().toggleBulletList().run()],
        [
            'Numbered list',
            ListOrdered,
            s.ordered,
            () => c().toggleOrderedList().run(),
        ],
        ['Checklist', ListChecks, s.task, () => c().toggleTaskList().run()],
        ['Quote', Quote, s.quote, () => c().toggleBlockquote().run()],
        ['Code block', Code2, s.code, () => c().toggleCodeBlock().run()],
        ['Link', Link2, s.link, setLink],
        ['Undo', Undo2, false, () => c().undo().run(), !s.undo],
        ['Redo', Redo2, false, () => c().redo().run(), !s.redo],
    ];

    return (
        <div
            className="nb-note-editor__toolbar"
            role="toolbar"
            aria-label="Formatting"
        >
            {buttons.map(([label, Icon, active, run, disabled]) => (
                <button
                    key={label}
                    type="button"
                    className="nb-note-editor__btn"
                    aria-label={label}
                    title={label}
                    aria-pressed={active}
                    disabled={disabled}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={run}
                >
                    <Icon aria-hidden="true" />
                </button>
            ))}
        </div>
    );
}
