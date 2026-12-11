"use client";

import { useEditor, EditorContent, Extension } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Underline from "@tiptap/extension-underline";
import TextAlign from "@tiptap/extension-text-align";
import Highlight from "@tiptap/extension-highlight";
import { TextStyle } from "@tiptap/extension-text-style";
import Color from "@tiptap/extension-color";
import Link from "@tiptap/extension-link";
import Image from "@tiptap/extension-image";
import {
  Bold,
  Italic,
  Underline as UnderlineIcon,
  Strikethrough,
  AlignLeft,
  AlignCenter,
  AlignRight,
  AlignJustify,
  List,
  ListOrdered,
  Quote,
  Code,
  Undo,
  Redo,
  Highlighter,
  Link as LinkIcon,
  Image as ImageIcon,
  Heading1,
  Heading2,
  Heading3,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useCallback, useEffect } from "react";

// Styling lives in globals.css (".rk-*"): this project does not load Tailwind utilities.

interface ReachKeyboardProps {
  content?: string;
  onChange?: (content: string) => void;
  placeholder?: string;
  className?: string;
  editable?: boolean;
  initialValue?: string;
  minHeight?: number;
}

const BackgroundColor = Extension.create({
  name: "backgroundColor",
  addGlobalAttributes() {
    return [
      {
        types: ["textStyle"],
        attributes: {
          backgroundColor: {
            default: null,
            parseHTML: (element) => element.style.backgroundColor,
            renderHTML: (attributes: Record<string, unknown>) => {
              if (!attributes.backgroundColor) return {};
              return {
                style: `background-color: ${attributes.backgroundColor}`,
              };
            },
          },
        },
      },
    ];
  },
});

interface MenuButtonProps {
  onClick: () => void;
  isActive?: boolean;
  children: React.ReactNode;
  disabled?: boolean;
  title?: string;
}

const MenuButton: React.FC<MenuButtonProps> = ({
  onClick,
  isActive = false,
  children,
  disabled = false,
  title,
}) => (
  <button
    type="button"
    onClick={onClick}
    disabled={disabled}
    title={title}
    aria-label={title}
    aria-pressed={isActive}
    className={cn("rk-btn", isActive && "is-active")}
  >
    {children}
  </button>
);

const Divider = () => <span className="rk-divider" aria-hidden />;

export function ReachKeyboard({
  content = "",
  onChange,
  placeholder = "Start writing...",
  className,
  editable = true,
  initialValue = "",
  minHeight = 220,
}: ReachKeyboardProps) {
  const editor = useEditor({
    immediatelyRender: false,
    // Tiptap v3 no longer re-renders on every transaction; the toolbar's active states need it.
    shouldRerenderOnTransaction: true,
    extensions: [
      StarterKit.configure({
        bulletList: {
          keepMarks: true,
          keepAttributes: false,
        },
        orderedList: {
          keepMarks: true,
          keepAttributes: false,
        },
        // StarterKit v3 bundles these; they are added below with their own options.
        underline: false,
        link: false,
      }),
      Underline,
      TextAlign.configure({
        types: ["paragraph", "heading"],
      }),
      Highlight.configure({
        multicolor: true,
      }),
      TextStyle,
      Color,
      BackgroundColor,
      Link.configure({
        openOnClick: false,
      }),
      Image.configure({
        inline: true,
        allowBase64: true,
      }),
    ],
    content: initialValue || content,
    editable,
    onUpdate: ({ editor }) => {
      onChange?.(editor.getHTML());
    },
    editorProps: {
      attributes: {
        class: "rk-prose",
        "data-placeholder": placeholder,
      },
    },
  });

  useEffect(() => {
    if (editor && initialValue && editor.isEmpty) {
      editor.commands.setContent(initialValue);
    }
  }, [editor, initialValue]);

  const addLink = () => {
    const url = window.prompt("Enter URL:");
    if (url) {
      editor?.chain().focus().extendMarkRange("link").setLink({ href: url }).run();
    }
  };

  const addImage = () => {
    const url = window.prompt("Enter image URL:");
    if (url) {
      editor?.chain().focus().setImage({ src: url }).run();
    }
  };

  const handleContainerClick = useCallback(
    (e: React.MouseEvent) => {
      const target = e.target as HTMLElement;
      if (
        target.classList.contains("editor-container") ||
        target.classList.contains("ProseMirror")
      ) {
        editor?.chain().focus().run();
      }
    },
    [editor],
  );

  if (!editor) {
    return <div className={cn("rk rk--loading", className)} style={{ minHeight: minHeight + 48 }} />;
  }

  if (!editable) {
    return (
      <div className={cn("rich-content", className)}>
        <EditorContent editor={editor} />
      </div>
    );
  }

  return (
    <div
      className={cn("editor-container rk", className)}
      onClick={handleContainerClick}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          handleContainerClick(e as unknown as React.MouseEvent);
        }
      }}
      role="textbox"
      tabIndex={0}
      aria-label="Rich text editor"
    >
      {/* Toolbar */}
      <div className="rk-toolbar">
        <div className="rk-toolbar__row">
          <MenuButton
            title="Bold"
            onClick={() => editor?.chain().focus().toggleBold().run()}
            isActive={editor?.isActive("bold")}
          >
            <Bold size={16} />
          </MenuButton>
          <MenuButton
            title="Italic"
            onClick={() => editor?.chain().focus().toggleItalic().run()}
            isActive={editor?.isActive("italic")}
          >
            <Italic size={16} />
          </MenuButton>
          <MenuButton
            title="Underline"
            onClick={() => editor?.chain().focus().toggleUnderline().run()}
            isActive={editor?.isActive("underline")}
          >
            <UnderlineIcon size={16} />
          </MenuButton>
          <MenuButton
            title="Strikethrough"
            onClick={() => editor?.chain().focus().toggleStrike().run()}
            isActive={editor?.isActive("strike")}
          >
            <Strikethrough size={16} />
          </MenuButton>
          <MenuButton
            title="Highlight"
            onClick={() => editor?.chain().focus().toggleHighlight().run()}
            isActive={editor?.isActive("highlight")}
          >
            <Highlighter size={16} />
          </MenuButton>

          <Divider />

          <MenuButton
            title="Heading 1"
            onClick={() => editor?.chain().focus().toggleHeading({ level: 1 }).run()}
            isActive={editor?.isActive("heading", { level: 1 })}
          >
            <Heading1 size={16} />
          </MenuButton>
          <MenuButton
            title="Heading 2"
            onClick={() => editor?.chain().focus().toggleHeading({ level: 2 }).run()}
            isActive={editor?.isActive("heading", { level: 2 })}
          >
            <Heading2 size={16} />
          </MenuButton>
          <MenuButton
            title="Heading 3"
            onClick={() => editor?.chain().focus().toggleHeading({ level: 3 }).run()}
            isActive={editor?.isActive("heading", { level: 3 })}
          >
            <Heading3 size={16} />
          </MenuButton>

          <Divider />

          <MenuButton
            title="Align left"
            onClick={() => editor?.chain().focus().setTextAlign("left").run()}
            isActive={editor?.isActive({ textAlign: "left" })}
          >
            <AlignLeft size={16} />
          </MenuButton>
          <MenuButton
            title="Align center"
            onClick={() => editor?.chain().focus().setTextAlign("center").run()}
            isActive={editor?.isActive({ textAlign: "center" })}
          >
            <AlignCenter size={16} />
          </MenuButton>
          <MenuButton
            title="Align right"
            onClick={() => editor?.chain().focus().setTextAlign("right").run()}
            isActive={editor?.isActive({ textAlign: "right" })}
          >
            <AlignRight size={16} />
          </MenuButton>
          <MenuButton
            title="Justify"
            onClick={() => editor?.chain().focus().setTextAlign("justify").run()}
            isActive={editor?.isActive({ textAlign: "justify" })}
          >
            <AlignJustify size={16} />
          </MenuButton>

          <Divider />

          <MenuButton
            title="Bullet list"
            onClick={() => editor?.chain().focus().toggleBulletList().run()}
            isActive={editor?.isActive("bulletList")}
          >
            <List size={16} />
          </MenuButton>
          <MenuButton
            title="Numbered list"
            onClick={() => editor?.chain().focus().toggleOrderedList().run()}
            isActive={editor?.isActive("orderedList")}
          >
            <ListOrdered size={16} />
          </MenuButton>
          <MenuButton
            title="Quote"
            onClick={() => editor?.chain().focus().toggleBlockquote().run()}
            isActive={editor?.isActive("blockquote")}
          >
            <Quote size={16} />
          </MenuButton>
          <MenuButton
            title="Code block"
            onClick={() => editor?.chain().focus().toggleCodeBlock().run()}
            isActive={editor?.isActive("codeBlock")}
          >
            <Code size={16} />
          </MenuButton>

          <Divider />

          <MenuButton title="Insert link" onClick={addLink} isActive={editor?.isActive("link")}>
            <LinkIcon size={16} />
          </MenuButton>
          <MenuButton title="Insert image" onClick={addImage}>
            <ImageIcon size={16} />
          </MenuButton>

          <Divider />

          <MenuButton
            title="Undo"
            onClick={() => editor?.chain().focus().undo().run()}
            disabled={!editor?.can().undo()}
          >
            <Undo size={16} />
          </MenuButton>
          <MenuButton
            title="Redo"
            onClick={() => editor?.chain().focus().redo().run()}
            disabled={!editor?.can().redo()}
          >
            <Redo size={16} />
          </MenuButton>
        </div>
      </div>

      {/* Editor content */}
      <div className="rk-body" style={{ minHeight }}>
        <EditorContent editor={editor} placeholder={placeholder} />
      </div>
    </div>
  );
}
