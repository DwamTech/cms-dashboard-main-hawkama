"use client";
import { withDisplayDigits } from "@/shared/lib/arabic-format";

import { Extension, type EditorEvents } from "@tiptap/core";
import { Highlight } from "@tiptap/extension-highlight";
import { Placeholder } from "@tiptap/extension-placeholder";
import { TextAlign } from "@tiptap/extension-text-align";
import {
  Color,
  FontFamily,
  FontSize,
  TextStyle,
} from "@tiptap/extension-text-style";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { useRef, useState } from "react";

import {
  clipboardImage,
  EditorImage,
  editorImageAccept,
  editorImageResponse,
  validateEditorImage,
  type EditorImageScope,
} from "./editor-image";
import styles from "./rich-text-editor.module.css";

type RichTextEditorProps = {
  value: string;
  onChange: (html: string) => void;
  invalid?: boolean;
  placeholder?: string;
  ariaLabel?: string;
  statusText?: string;
  imageScope: EditorImageScope;
};

const TextDirection = Extension.create({
  name: "textDirection",
  addGlobalAttributes() {
    return [
      {
        types: ["heading", "paragraph"],
        attributes: {
          dir: {
            default: null,
            parseHTML: (element) => element.getAttribute("dir"),
            renderHTML: (attributes) =>
              attributes.dir ? { dir: attributes.dir as string } : {},
          },
        },
      },
    ];
  },
});

const fonts = [{ label: "Cairo — عربي", value: "Cairo" }];
const fontSizes = [12, 14, 16, 18, 20, 24, 28, 30, 32, 36, 42, 48];

function ToolbarButton({
  label,
  title,
  active,
  disabled,
  onClick,
}: {
  label: string;
  title: string;
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      className={active ? styles.activeButton : undefined}
      title={title}
      aria-label={title}
      aria-pressed={active}
      disabled={disabled}
      onClick={onClick}
    >
      {label}
    </button>
  );
}

export function RichTextEditor({
  value,
  onChange,
  invalid,
  placeholder = "ابدأ كتابة الخبر هنا… يمكنك المزج بين العربية والإنجليزية وتنسيق المحتوى بحرية.",
  ariaLabel = "محرر محتوى الخبر",
  statusText = "حفظ تلقائي داخل النموذج بصيغة HTML آمنة",
  imageScope,
}: RichTextEditorProps) {
  const fileInput = useRef<HTMLInputElement>(null);
  const uploadInProgress = useRef(false);
  const [uploading, setUploading] = useState(false);
  const [imageError, setImageError] = useState("");
  const editor = useEditor({
    immediatelyRender: false,
    shouldRerenderOnTransaction: true,
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3, 4] },
        link: {
          openOnClick: false,
          autolink: true,
          defaultProtocol: "https",
          HTMLAttributes: { rel: "noopener noreferrer" },
        },
      }),
      TextStyle,
      Color,
      FontFamily,
      FontSize,
      Highlight.configure({ multicolor: true }),
      Placeholder.configure({
        placeholder,
      }),
      TextAlign.configure({
        types: ["heading", "paragraph"],
        alignments: ["left", "center", "right", "justify"],
      }),
      TextDirection,
      EditorImage,
    ],
    content: value || "<p></p>",
    editorProps: {
      handlePaste: (_view, event) => {
        const file = event.clipboardData && clipboardImage(event.clipboardData);
        if (!file) return false;
        void uploadImage(file);
        return true;
      },
      attributes: {
        class: styles.editorSurface ?? "",
        "aria-label": ariaLabel,
        spellcheck: "true",
      },
    },
    onUpdate: ({ editor: currentEditor }) => onChange(currentEditor.getHTML()),
  });

  async function uploadImage(file: File) {
    if (!editor || uploadInProgress.current) return;
    const validation = validateEditorImage(file);
    setImageError(validation ?? "");
    if (validation) return;

    uploadInProgress.current = true;
    setUploading(true);
    let bookmark = editor.state.selection.getBookmark();
    const mapPosition = ({ transaction }: EditorEvents["transaction"]) => {
      bookmark = bookmark.map(transaction.mapping);
    };
    editor.on("transaction", mapPosition);
    try {
      const body = new FormData();
      body.set("image", file);
      const response = await fetch(`/api/editor-images/${imageScope}`, {
        method: "POST",
        body,
      });
      if (!response.ok) {
        if (response.status === 401)
          setImageError("انتهت الجلسة. سجّل الدخول وحاول مجددًا.");
        else if (response.status === 413 || response.status === 422)
          setImageError(
            "تعذّر قبول الصورة. استخدم PNG أو JPEG أو WebP حتى ٥ ميغابايت و٤٠٠٠ بكسل لكل ضلع.",
          );
        else setImageError("تعذّر رفع الصورة. حاول مجددًا.");
        return;
      }
      const payload = editorImageResponse.parse(
        (await response.json()).data,
      ).data;
      if (editor.isDestroyed) return;
      const { to } = bookmark.resolve(editor.state.doc);
      if (
        !editor
          .chain()
          .focus()
          .insertContentAt(to, {
            type: "editorImage",
            attrs: {
              src: payload.url,
              width: payload.width,
              height: payload.height,
            },
          })
          .run()
      )
        setImageError("تعذّر إدراج الصورة في هذا الموضع.");
    } catch {
      setImageError("تعذّر رفع الصورة. حاول مجددًا.");
    } finally {
      editor.off("transaction", mapPosition);
      uploadInProgress.current = false;
      setUploading(false);
    }
  }

  if (!editor) {
    return <div className={styles.editorLoading}>جارٍ تجهيز المحرر…</div>;
  }

  const setLink = () => {
    const current = editor.getAttributes("link").href as string | undefined;
    const href = window.prompt("أدخل رابطًا آمنًا", current ?? "https://");
    if (href === null) return;
    if (href.trim() === "") {
      editor.chain().focus().extendMarkRange("link").unsetLink().run();
      return;
    }
    editor
      .chain()
      .focus()
      .extendMarkRange("link")
      .setLink({ href: href.trim() })
      .run();
  };

  const text = editor.getText().trim();
  const words = text === "" ? 0 : text.split(/\s+/u).length;
  const textStyle = editor.getAttributes("textStyle");
  const direction =
    editor.getAttributes(editor.isActive("heading") ? "heading" : "paragraph")
      .dir ?? "";

  return (
    <div
      className={styles.editorShell}
      data-invalid={invalid ? "true" : "false"}
    >
      <div className={styles.toolbar} role="toolbar" aria-label="أدوات التنسيق">
        <div className={styles.toolbarGroup}>
          <ToolbarButton
            label="إضافة صورة"
            title="إضافة صورة"
            disabled={uploading}
            onClick={() => fileInput.current?.click()}
          />
          <input
            ref={fileInput}
            hidden
            type="file"
            accept={editorImageAccept}
            aria-label="اختيار صورة للمحتوى"
            onChange={(event) => {
              const file = event.currentTarget.files?.[0];
              event.currentTarget.value = "";
              if (file) void uploadImage(file);
            }}
          />
          {editor.isActive("editorImage") && (
            <input
              className={styles.altText}
              aria-label="وصف الصورة"
              placeholder="وصف الصورة"
              maxLength={250}
              value={editor.getAttributes("editorImage").alt ?? ""}
              onChange={(event) =>
                editor.commands.updateAttributes("editorImage", {
                  alt: event.target.value,
                })
              }
            />
          )}
        </div>
        <div className={styles.toolbarGroup}>
          <ToolbarButton
            label="↶"
            title="تراجع"
            disabled={!editor.can().chain().focus().undo().run()}
            onClick={() => editor.chain().focus().undo().run()}
          />
          <ToolbarButton
            label="↷"
            title="إعادة"
            disabled={!editor.can().chain().focus().redo().run()}
            onClick={() => editor.chain().focus().redo().run()}
          />
        </div>

        <div className={styles.toolbarGroup}>
          <select
            aria-label="نوع الفقرة"
            value={
              editor.isActive("heading", { level: 2 })
                ? "h2"
                : editor.isActive("heading", { level: 3 })
                  ? "h3"
                  : editor.isActive("heading", { level: 4 })
                    ? "h4"
                    : "p"
            }
            onChange={(event) => {
              const block = event.target.value;
              if (block === "p") editor.chain().focus().setParagraph().run();
              else
                editor
                  .chain()
                  .focus()
                  .toggleHeading({
                    level: Number(block.slice(1)) as 2 | 3 | 4,
                  })
                  .run();
            }}
          >
            <option value="p">نص عادي</option>
            <option value="h2">عنوان رئيسي</option>
            <option value="h3">عنوان فرعي</option>
            <option value="h4">عنوان صغير</option>
          </select>
          <select
            aria-label="نوع الخط"
            value={textStyle.fontFamily ?? ""}
            onChange={(event) => {
              if (event.target.value)
                editor.chain().focus().setFontFamily(event.target.value).run();
              else editor.chain().focus().unsetFontFamily().run();
            }}
          >
            <option value="">الخط الافتراضي</option>
            {fonts.map((font) => (
              <option value={font.value} key={font.value}>
                {font.label}
              </option>
            ))}
          </select>
          <select
            aria-label="حجم الخط"
            value={textStyle.fontSize ?? ""}
            onChange={(event) => {
              if (event.target.value)
                editor.chain().focus().setFontSize(event.target.value).run();
              else editor.chain().focus().unsetFontSize().run();
            }}
          >
            <option value="">حجم الخط</option>
            {fontSizes.map((size) => (
              <option key={size} value={`${size}px`}>
                {size}
              </option>
            ))}
          </select>
        </div>

        <div className={styles.toolbarGroup}>
          <ToolbarButton
            label="B"
            title="عريض"
            active={editor.isActive("bold")}
            onClick={() => editor.chain().focus().toggleBold().run()}
          />
          <ToolbarButton
            label="I"
            title="مائل"
            active={editor.isActive("italic")}
            onClick={() => editor.chain().focus().toggleItalic().run()}
          />
          <ToolbarButton
            label="U"
            title="تحته خط"
            active={editor.isActive("underline")}
            onClick={() => editor.chain().focus().toggleUnderline().run()}
          />
          <ToolbarButton
            label="S"
            title="يتوسطه خط"
            active={editor.isActive("strike")}
            onClick={() => editor.chain().focus().toggleStrike().run()}
          />
          <label className={styles.colorControl} title="لون النص">
            A
            <input
              type="color"
              defaultValue="#163b33"
              aria-label="لون النص"
              onInput={(event) =>
                editor.chain().focus().setColor(event.currentTarget.value).run()
              }
            />
          </label>
          <label className={styles.colorControl} title="لون التمييز">
            ▰
            <input
              type="color"
              defaultValue="#fff0a8"
              aria-label="لون التمييز"
              onInput={(event) =>
                editor
                  .chain()
                  .focus()
                  .toggleHighlight({ color: event.currentTarget.value })
                  .run()
              }
            />
          </label>
        </div>

        <div className={styles.toolbarGroup}>
          {(
            [
              ["يمين", "right", "≡"],
              ["توسيط", "center", "≣"],
              ["يسار", "left", "≡"],
              ["ضبط", "justify", "☷"],
            ] as const
          ).map(([title, alignment, label]) => (
            <ToolbarButton
              key={alignment}
              label={label}
              title={`محاذاة ${title}`}
              active={editor.isActive({ textAlign: alignment })}
              onClick={() =>
                editor.chain().focus().setTextAlign(alignment).run()
              }
            />
          ))}
          <select
            aria-label="اتجاه الكتابة"
            value={direction}
            onChange={(event) => {
              const dir = event.target.value || null;
              editor
                .chain()
                .focus()
                .updateAttributes("paragraph", { dir })
                .updateAttributes("heading", { dir })
                .run();
            }}
          >
            <option value="">اتجاه الكتابة</option>
            <option value="auto">تلقائي</option>
            <option value="rtl">من اليمين لليسار</option>
            <option value="ltr">من اليسار لليمين</option>
          </select>
        </div>

        <div className={styles.toolbarGroup}>
          <ToolbarButton
            label="• قائمة"
            title="قائمة نقطية"
            active={editor.isActive("bulletList")}
            onClick={() => editor.chain().focus().toggleBulletList().run()}
          />
          <ToolbarButton
            label="1. قائمة"
            title="قائمة رقمية"
            active={editor.isActive("orderedList")}
            onClick={() => editor.chain().focus().toggleOrderedList().run()}
          />
          <ToolbarButton
            label="❝"
            title="اقتباس"
            active={editor.isActive("blockquote")}
            onClick={() => editor.chain().focus().toggleBlockquote().run()}
          />
          <ToolbarButton
            label="🔗"
            title="إضافة أو تعديل رابط"
            active={editor.isActive("link")}
            onClick={setLink}
          />
          <ToolbarButton
            label="―"
            title="فاصل أفقي"
            onClick={() => editor.chain().focus().setHorizontalRule().run()}
          />
          <ToolbarButton
            label="Tx"
            title="مسح التنسيق"
            onClick={() =>
              editor.chain().focus().clearNodes().unsetAllMarks().run()
            }
          />
        </div>
      </div>

      <EditorContent editor={editor} />

      <footer className={styles.editorStatus}>
        {imageError ? (
          <span role="alert">{imageError}</span>
        ) : (
          <span role="status">
            {uploading ? "جارٍ رفع الصورة…" : statusText}
          </span>
        )}
        <span>
          {words.toLocaleString(withDisplayDigits("ar-EG"))} كلمة ·{" "}
          {text.length.toLocaleString(withDisplayDigits("ar-EG"))} حرف
        </span>
      </footer>
    </div>
  );
}
