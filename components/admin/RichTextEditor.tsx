"use client";

import { useRef, useState, type ReactNode } from "react";
import { EditorContent, useEditor, useEditorState, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Image from "@tiptap/extension-image";
import { TableKit } from "@tiptap/extension-table";
import Youtube from "@tiptap/extension-youtube";
import { Placeholder } from "@tiptap/extensions";
import { uploadImageToMedia } from "@/lib/admin/upload";
import {
  IconImage,
  IconLink,
  IconList,
  IconListOrdered,
  IconQuote,
  IconRedo,
  IconTable,
  IconUndo,
  IconYoutube,
} from "./icons";

type Props = {
  /** HTML */
  value: string;
  onChange: (html: string) => void;
  /** Language of the text: sets the right font and spell-checking for Sinhala / Tamil */
  lang: "en" | "si" | "ta";
  /** Storage folder for images placed inside the text */
  folder: string;
  placeholder?: string;
  invalid?: boolean;
};

/**
 * Rich text editor (Tiptap): headings, bold, italic, lists, quotes, links,
 * images, tables and YouTube videos. Outputs HTML (cleaned again on the server).
 */
export default function RichTextEditor({ value, onChange, lang, folder, placeholder, invalid }: Props) {
  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3] },
        link: { openOnClick: false, autolink: true, defaultProtocol: "https" },
      }),
      Image.configure({ inline: false, allowBase64: false }),
      TableKit.configure({ table: { resizable: false } }),
      Youtube.configure({ nocookie: true, width: 640, height: 360, modestBranding: true }),
      Placeholder.configure({ placeholder: placeholder ?? "Start writing…" }),
    ],
    content: value,
    editorProps: {
      attributes: {
        lang,
        class: "article-body article-editor min-h-72 px-4 py-3 outline-none",
      },
    },
    onUpdate: ({ editor }) => onChange(editor.isEmpty ? "" : editor.getHTML()),
  });

  return (
    <div className={`overflow-clip rounded-xl border bg-panel ${invalid ? "border-red-400/70" : "border-line focus-within:border-gold"}`}>
      {editor && <Toolbar editor={editor} folder={folder} />}
      <EditorContent editor={editor} />
      {!editor && <div className="min-h-72" />}
    </div>
  );
}

function Toolbar({ editor, folder }: { editor: Editor; folder: string }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  const s = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      h2: e.isActive("heading", { level: 2 }),
      h3: e.isActive("heading", { level: 3 }),
      bold: e.isActive("bold"),
      italic: e.isActive("italic"),
      underline: e.isActive("underline"),
      bullet: e.isActive("bulletList"),
      ordered: e.isActive("orderedList"),
      quote: e.isActive("blockquote"),
      link: e.isActive("link"),
      table: e.isActive("table"),
      canUndo: e.can().undo(),
      canRedo: e.can().redo(),
    }),
  });

  function setLink() {
    const previous = editor.getAttributes("link").href as string | undefined;
    const url = window.prompt("Link address (leave empty to remove the link)", previous ?? "https://");
    if (url === null) return;
    if (url.trim() === "" || url.trim() === "https://") {
      editor.chain().focus().extendMarkRange("link").unsetLink().run();
      return;
    }
    editor.chain().focus().extendMarkRange("link").setLink({ href: url.trim() }).run();
  }

  function addYoutube() {
    const url = window.prompt("YouTube video link (e.g. https://www.youtube.com/watch?v=…)");
    if (!url) return;
    const ok = editor.chain().focus().setYoutubeVideo({ src: url.trim() }).run();
    if (!ok) setError("That doesn’t look like a YouTube link.");
  }

  async function addImage(file: File) {
    setError("");
    setUploading(true);
    try {
      const src = await uploadImageToMedia(file, folder);
      const alt = window.prompt("Short description of the image (helps Google and blind readers)", "") ?? "";
      editor.chain().focus().setImage({ src, alt }).run();
    } catch (e) {
      setError((e as Error).message || "Upload failed");
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="sticky top-[3.5rem] z-10 border-b border-line bg-panel-2/95 backdrop-blur lg:top-0">
      <div className="flex flex-wrap items-center gap-0.5 p-1.5">
        <Btn label="Heading" active={s.h2} onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}>
          <span className="text-xs font-bold">H2</span>
        </Btn>
        <Btn label="Sub-heading" active={s.h3} onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}>
          <span className="text-xs font-bold">H3</span>
        </Btn>
        <Sep />
        <Btn label="Bold" active={s.bold} onClick={() => editor.chain().focus().toggleBold().run()}>
          <span className="font-bold">B</span>
        </Btn>
        <Btn label="Italic" active={s.italic} onClick={() => editor.chain().focus().toggleItalic().run()}>
          <span className="font-serif italic">I</span>
        </Btn>
        <Btn label="Underline" active={s.underline} onClick={() => editor.chain().focus().toggleUnderline().run()}>
          <span className="underline">U</span>
        </Btn>
        <Btn label="Link" active={s.link} onClick={setLink}>
          <IconLink width={18} height={18} />
        </Btn>
        <Sep />
        <Btn label="Bullet list" active={s.bullet} onClick={() => editor.chain().focus().toggleBulletList().run()}>
          <IconList width={18} height={18} />
        </Btn>
        <Btn label="Numbered list" active={s.ordered} onClick={() => editor.chain().focus().toggleOrderedList().run()}>
          <IconListOrdered width={18} height={18} />
        </Btn>
        <Btn label="Quote" active={s.quote} onClick={() => editor.chain().focus().toggleBlockquote().run()}>
          <IconQuote width={18} height={18} />
        </Btn>
        <Sep />
        <Btn label={uploading ? "Uploading image…" : "Image"} onClick={() => fileRef.current?.click()} disabled={uploading}>
          {uploading ? <span className="h-4 w-4 animate-spin rounded-full border-2 border-cream/30 border-t-gold" /> : <IconImage width={18} height={18} />}
        </Btn>
        <Btn
          label="Table"
          active={s.table}
          onClick={() => editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()}
        >
          <IconTable width={18} height={18} />
        </Btn>
        <Btn label="YouTube video" onClick={addYoutube}>
          <IconYoutube width={18} height={18} />
        </Btn>
        <Sep />
        <Btn label="Undo" onClick={() => editor.chain().focus().undo().run()} disabled={!s.canUndo}>
          <IconUndo width={18} height={18} />
        </Btn>
        <Btn label="Redo" onClick={() => editor.chain().focus().redo().run()} disabled={!s.canRedo}>
          <IconRedo width={18} height={18} />
        </Btn>
      </div>

      {s.table && (
        <div className="flex flex-wrap gap-1 border-t border-line px-1.5 py-1.5 text-xs">
          <TableBtn onClick={() => editor.chain().focus().addRowAfter().run()}>+ Row</TableBtn>
          <TableBtn onClick={() => editor.chain().focus().addColumnAfter().run()}>+ Column</TableBtn>
          <TableBtn onClick={() => editor.chain().focus().deleteRow().run()}>− Row</TableBtn>
          <TableBtn onClick={() => editor.chain().focus().deleteColumn().run()}>− Column</TableBtn>
          <TableBtn onClick={() => editor.chain().focus().toggleHeaderRow().run()}>Header row</TableBtn>
          <TableBtn danger onClick={() => editor.chain().focus().deleteTable().run()}>Delete table</TableBtn>
        </div>
      )}

      {error && (
        <p className="border-t border-line px-3 py-1.5 text-xs text-red-300" role="alert">
          {error}
        </p>
      )}

      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) addImage(file);
          e.target.value = "";
        }}
      />
    </div>
  );
}

function Btn({ label, active, disabled, onClick, children }: { label: string; active?: boolean; disabled?: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={active}
      disabled={disabled}
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      className={`grid h-9 min-w-9 place-items-center rounded-lg px-1.5 transition-colors disabled:opacity-35 ${
        active ? "bg-gold/20 text-gold-light" : "text-cream/80 hover:bg-cream/10 hover:text-cream"
      }`}
    >
      {children}
    </button>
  );
}

function TableBtn({ onClick, danger, children }: { onClick: () => void; danger?: boolean; children: ReactNode }) {
  return (
    <button
      type="button"
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      className={`rounded-full border border-line px-2.5 py-1 ${danger ? "text-red-300" : "text-cream/80 hover:text-cream"}`}
    >
      {children}
    </button>
  );
}

const Sep = () => <span className="mx-1 h-6 w-px bg-line" aria-hidden />;
