/**
 * GESTÃO DO BLOG (`/admin/blog`) — CENTRAL INTELIGENTE DE OPERAÇÕES (SOLARIS)
 * ---------------------------------------------------------------------------
 * Criação e gestão editorial com proteção contra perda de dados (autosave local,
 * aviso de saída, beforeunload), confirmação e Desfazer para mudanças de
 * visibilidade pública, atalhos de teclado, prévia fiel ao tema Feira e SEO.
 */

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ChangeEvent,
  type KeyboardEvent,
} from "react";
import { createFileRoute } from "@tanstack/react-router";
import {
  AlertCircle,
  Archive,
  ArrowLeft,
  ArrowUpRight,
  Bold,
  BookOpenText,
  CheckCircle2,
  ChevronDown,
  Clock3,
  Edit3,
  Eye,
  FileText,
  Heading2,
  Heading3,
  HelpCircle,
  ImagePlus,
  Italic,
  Link2,
  List,
  ListOrdered,
  Loader2,
  Lock,
  MoreHorizontal,
  Plus,
  Quote,
  RefreshCcw,
  RotateCcw,
  Search,
  Send,
  Star,
  Trash2,
  Undo2,
  UserRound,
  X,
} from "lucide-react";

import { useAdminOutlet } from "@/components/admin/admin-context";
import { AdminShell } from "@/components/admin/admin-shell";
import { BlogCategoryBadge } from "@/components/blog/blog-post-card";
import { MarkdownContent } from "@/components/blog/markdown-content";
import { SITE_DOMAIN, SITE_NAME } from "@/config/site";
import {
  BLOG_CATEGORIES,
  BLOG_CATEGORY_BY_ID,
  BLOG_FIELD_LIMITS,
  countBlogWords,
  estimateReadingTimeMinutes,
  evaluateBlogPostPublishReadiness,
  getBlogStatusLabel,
  normalizeBlogSlug,
  parseTagsInput,
  type AdminBlogPostRecord,
  type BlogCategoryId,
  type BlogPostStatus,
} from "@/domain/blog";
import { formatDateBR } from "@/lib/format";
import { cn } from "@/lib/utils";
import {
  deleteAdminBlogDraft,
  saveAdminBlogPost,
  setAdminBlogPostStatus,
  uploadAdminMedia,
} from "@/services/admin-service";
import { migrateLegacyStorageKeys } from "@/lib/legacy-storage-migration";

export const Route = createFileRoute("/admin/blog")({
  component: AdminBlogRoute,
});

type BlogFilterTab = "all" | "published" | "draft" | "archived";
type AdminBlogSort = "recent_update" | "recent_publish" | "title_asc";
type EditorViewMode = "write" | "preview";
type RowActionKind = "publish" | "unpublish" | "archive" | "delete";

interface BlogFormState {
  requestId?: string;
  id?: string;
  expectedVersion?: number;
  existingStatus?: BlogPostStatus;
  existingPublishedAt?: string | null;
  slugManuallyEdited: boolean;
  title: string;
  slug: string;
  excerpt: string;
  contentMarkdown: string;
  category: BlogCategoryId;
  tagsText: string;
  coverImageUrl: string;
  coverImageAlt: string;
  authorName: string;
  seoTitle: string;
  seoDescription: string;
  featured: boolean;
}

interface StoredAutosaveDraft {
  readonly savedAt: string;
  readonly form: BlogFormState;
}

interface MarkdownHistoryEntry {
  readonly value: string;
  readonly start: number;
  readonly end: number;
}

interface FeedbackState {
  readonly kind: "error" | "success";
  readonly message: string;
  readonly publicSlug?: string;
  readonly undo?: {
    readonly postId: string;
    readonly expectedVersion: number;
    readonly previousStatus: BlogPostStatus;
    readonly title: string;
  };
}

const AUTOSAVE_PREFIX = "pescaoferta:admin:blog:autosave:";

const PRIMARY_ACTION_CLASS =
  "inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg bg-[#B9380D] px-3.5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#9C2E09] disabled:opacity-50 sm:min-h-9";

const SECONDARY_ACTION_CLASS =
  "inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg border border-border bg-card px-3 text-xs font-semibold text-foreground transition-colors hover:bg-secondary disabled:opacity-50 sm:min-h-9";

const INPUT_BASE_CLASS =
  "w-full rounded-lg border bg-background px-3 text-sm text-foreground placeholder:text-muted-foreground placeholder:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40";

const STATUS_DOT_CLASSES: Record<BlogPostStatus, string> = {
  published: "bg-saving",
  draft: "bg-amber",
  archived: "bg-muted-foreground",
};

const STATUS_BADGE_CLASSES: Record<BlogPostStatus, string> = {
  published: "bg-saving/15 text-foreground ring-saving/35",
  draft: "bg-amber/20 text-foreground ring-amber/40",
  archived: "bg-secondary text-foreground ring-border",
};

const FEIRA_PREVIEW_STYLE = {
  "--ground": "#F7F5EF",
  "--surface": "#FFFFFF",
  "--tint": "#F0EBDF",
  "--ink": "#0E2A1C",
  "--ink-soft": "#3F5A4A",
  "--ink-foreground": "#FFFFFF",
  "--line": "#E2DBCB",
  "--brand": "#0B6B3E",
  "--brand-deep": "#084F2E",
  "--on-brand": "#F4F8EE",
  "--pop": "#C5F02E",
  "--on-pop": "#0E2A1C",
  "--sky": "#A8DCEF",
  "--on-sky": "#0E2A1C",
  "--candy": "#FF9BD2",
  "--on-candy": "#0E2A1C",
  "--danger": "#B42318",
  backgroundColor: "#FFFFFF",
  color: "#0E2A1C",
} as CSSProperties;

function getAutosaveKey(postId?: string): string {
  return `${AUTOSAVE_PREFIX}${postId || "new"}`;
}

function serializeFormFields(form: BlogFormState): string {
  return JSON.stringify({
    title: form.title,
    slug: form.slug,
    excerpt: form.excerpt,
    contentMarkdown: form.contentMarkdown,
    category: form.category,
    tagsText: form.tagsText,
    coverImageUrl: form.coverImageUrl,
    coverImageAlt: form.coverImageAlt,
    authorName: form.authorName,
    seoTitle: form.seoTitle,
    seoDescription: form.seoDescription,
    featured: form.featured,
  });
}

function readAutosaveDraft(key: string): StoredAutosaveDraft | null {
  if (typeof window === "undefined") return null;
  try {
    migrateLegacyStorageKeys();
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredAutosaveDraft>;
    if (
      typeof parsed?.savedAt === "string" &&
      parsed.form &&
      typeof parsed.form.title === "string"
    ) {
      return parsed as StoredAutosaveDraft;
    }
    return null;
  } catch {
    return null;
  }
}

function writeAutosaveDraft(key: string, form: BlogFormState): void {
  if (typeof window === "undefined") return;
  try {
    const payload: StoredAutosaveDraft = {
      savedAt: new Date().toISOString(),
      form,
    };
    window.localStorage.setItem(key, JSON.stringify(payload));
  } catch {
    // Quota cheia ou modo privado: mantém o formulário intacto em memória.
  }
}

function clearAutosaveDraft(key: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(key);
  } catch {
    // Ignora indisponibilidade de storage.
  }
}

function formatTimeHHMM(iso: string): string {
  try {
    return new Date(iso).toLocaleTimeString("pt-BR", {
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
}

function makeEmptyForm(defaultAuthor: string): BlogFormState {
  return {
    requestId: globalThis.crypto.randomUUID(),
    slugManuallyEdited: false,
    title: "",
    slug: "",
    excerpt: "",
    contentMarkdown: "",
    category: "comprar-melhor",
    tagsText: "",
    coverImageUrl: "",
    coverImageAlt: "",
    authorName: defaultAuthor,
    seoTitle: "",
    seoDescription: "",
    featured: false,
  };
}

function formFromPost(post: AdminBlogPostRecord): BlogFormState {
  return {
    id: post.id,
    expectedVersion: post.version,
    existingStatus: post.status,
    existingPublishedAt: post.publishedAt,
    slugManuallyEdited: true,
    title: post.title,
    slug: post.slug,
    excerpt: post.excerpt,
    contentMarkdown: post.contentMarkdown,
    category: post.category,
    tagsText: post.tags.join(", "),
    coverImageUrl: post.coverImageUrl,
    coverImageAlt: post.coverImageAlt,
    authorName: post.authorName,
    seoTitle: post.seoTitle,
    seoDescription: post.seoDescription,
    featured: post.featured,
  };
}

const BLOG_FIELD_DOM_IDS: Record<string, string> = {
  title: "blog-title",
  slug: "blog-slug",
  category: "blog-category",
  authorName: "blog-author",
  excerpt: "blog-excerpt",
  contentMarkdown: "blog-content",
  coverImageUrl: "blog-cover-url",
  coverImageAlt: "blog-cover-alt",
  seoTitle: "blog-seo-title",
  seoDescription: "blog-seo-description",
};

function focusBlogField(field: string): void {
  const elementId = BLOG_FIELD_DOM_IDS[field];
  if (!elementId || typeof document === "undefined") return;
  window.requestAnimationFrame(() => {
    const el = document.getElementById(elementId);
    if (!el) return;
    el.scrollIntoView({ behavior: "smooth", block: "center" });
    el.focus();
  });
}

function readFileAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      const base64 = result.includes(",") ? result.slice(result.indexOf(",") + 1) : result;
      resolve(base64);
    };
    reader.onerror = () => reject(new Error("Não foi possível ler o arquivo de imagem."));
    reader.readAsDataURL(file);
  });
}

function AdminBlogRoute() {
  const { snapshot, refresh, onSwitchLocalPersona, switchingPersona } = useAdminOutlet();
  const defaultAuthor =
    snapshot.operator.displayName || snapshot.operator.email || "Equipe Editorial";

  const [activeTab, setActiveTab] = useState<BlogFilterTab>("all");
  const [categoryFilter, setCategoryFilter] = useState<BlogCategoryId | "all">("all");
  const [sortBy, setSortBy] = useState<AdminBlogSort>("recent_update");
  const [searchQuery, setSearchQuery] = useState("");

  const [editorOpen, setEditorOpen] = useState(false);
  const [editorView, setEditorView] = useState<EditorViewMode>("write");
  const [seoOpen, setSeoOpen] = useState(false);
  const [form, setForm] = useState<BlogFormState>(() => makeEmptyForm(defaultAuthor));
  const [initialSnapshot, setInitialSnapshot] = useState<string>(() =>
    serializeFormFields(makeEmptyForm(defaultAuthor)),
  );
  const [recoveredDraft, setRecoveredDraft] = useState<StoredAutosaveDraft | null>(null);
  const [pendingDiscardConfirm, setPendingDiscardConfirm] = useState(false);
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);

  const [savingIntent, setSavingIntent] = useState<BlogPostStatus | null>(null);
  const [busyPostId, setBusyPostId] = useState<string | null>(null);
  const [pendingRowAction, setPendingRowAction] = useState<{
    readonly post: AdminBlogPostRecord;
    readonly action: RowActionKind;
  } | null>(null);
  const [openMenuPostId, setOpenMenuPostId] = useState<string | null>(null);

  const [uploadingCover, setUploadingCover] = useState(false);
  const [coverPreviewError, setCoverPreviewError] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [attemptedPublish, setAttemptedPublish] = useState(false);
  const [feedback, setFeedback] = useState<FeedbackState | null>(null);
  const [canUndoMarkdown, setCanUndoMarkdown] = useState(false);

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const writeTabRef = useRef<HTMLButtonElement | null>(null);
  const previewTabRef = useRef<HTMLButtonElement | null>(null);
  const markdownUndoStackRef = useRef<MarkdownHistoryEntry[]>([]);
  const lastActionWasToolbarRef = useRef(false);

  const posts = snapshot.blogPosts;

  const isDirty = useMemo(
    () => editorOpen && serializeFormFields(form) !== initialSnapshot,
    [editorOpen, form, initialSnapshot],
  );

  const autosaveKey = getAutosaveKey(form.id);

  const tabCounts = useMemo(() => {
    let published = 0;
    let draft = 0;
    let archived = 0;
    for (const post of posts) {
      if (post.status === "published") published += 1;
      else if (post.status === "archived") archived += 1;
      else draft += 1;
    }
    return { all: posts.length, published, draft, archived };
  }, [posts]);

  const filteredPosts = useMemo(() => {
    const needle = searchQuery.trim().toLowerCase();
    const matched = posts.filter((post) => {
      if (activeTab !== "all" && post.status !== activeTab) return false;
      if (categoryFilter !== "all" && post.category !== categoryFilter) return false;
      if (!needle) return true;
      const categoryLabel = BLOG_CATEGORY_BY_ID[post.category]?.label ?? "";
      return [post.title, post.slug, post.excerpt, post.authorName, categoryLabel, ...post.tags]
        .join(" ")
        .toLowerCase()
        .includes(needle);
    });

    return [...matched].sort((a, b) => {
      if (sortBy === "title_asc") {
        return a.title.localeCompare(b.title, "pt-BR");
      }
      if (sortBy === "recent_publish") {
        const aTime = a.publishedAt ?? a.updatedAt;
        const bTime = b.publishedAt ?? b.updatedAt;
        return bTime.localeCompare(aTime);
      }
      return b.updatedAt.localeCompare(a.updatedAt);
    });
  }, [posts, activeTab, categoryFilter, searchQuery, sortBy]);

  const derivedSlug = normalizeBlogSlug(form.slug || form.title);
  const parsedTags = useMemo(() => parseTagsInput(form.tagsText), [form.tagsText]);
  const rawTagEntriesCount = useMemo(
    () =>
      form.tagsText
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean).length,
    [form.tagsText],
  );
  const wordCount = useMemo(() => countBlogWords(form.contentMarkdown), [form.contentMarkdown]);
  const readingMinutes = useMemo(
    () => estimateReadingTimeMinutes(form.contentMarkdown),
    [form.contentMarkdown],
  );

  const publishIssues = useMemo(
    () =>
      evaluateBlogPostPublishReadiness({
        title: form.title,
        slug: derivedSlug,
        excerpt: form.excerpt,
        contentMarkdown: form.contentMarkdown,
        category: form.category,
        authorName: form.authorName,
        coverImageUrl: form.coverImageUrl,
        coverImageAlt: form.coverImageAlt,
      }),
    [form, derivedSlug],
  );

  const isEditingLockedForEditor =
    Boolean(form.id) &&
    !snapshot.operator.canPublish &&
    (form.existingStatus !== "draft" || Boolean(form.existingPublishedAt));

  // Autosave local sempre que o editor estiver aberto com alterações pendentes
  useEffect(() => {
    if (!editorOpen || !isDirty) return undefined;
    const timer = window.setTimeout(() => {
      writeAutosaveDraft(autosaveKey, form);
    }, 450);
    return () => window.clearTimeout(timer);
  }, [autosaveKey, editorOpen, form, isDirty]);

  // Protege contra recarregar ou fechar a aba com texto não salvo
  useEffect(() => {
    if (!editorOpen || !isDirty) return undefined;
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [editorOpen, isDirty]);

  // Fecha menu de ações ao clicar fora
  useEffect(() => {
    if (!openMenuPostId) return undefined;
    const handlePointerDown = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      if (target?.closest("[data-blog-row-menu]")) return;
      setOpenMenuPostId(null);
    };
    document.addEventListener("mousedown", handlePointerDown);
    return () => document.removeEventListener("mousedown", handlePointerDown);
  }, [openMenuPostId]);

  function clearFieldError(field: string) {
    setFieldErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  }

  function resetEditorAuxState() {
    setFieldErrors({});
    setAttemptedPublish(false);
    setPendingDiscardConfirm(false);
    setCoverPreviewError(false);
    setLastSavedAt(null);
    setSeoOpen(false);
    markdownUndoStackRef.current = [];
    lastActionWasToolbarRef.current = false;
    setCanUndoMarkdown(false);
  }

  function openNewPostEditor() {
    const empty = makeEmptyForm(defaultAuthor);
    const key = getAutosaveKey(undefined);
    const stored = readAutosaveDraft(key);
    const emptySerialized = serializeFormFields(empty);

    setFeedback(null);
    setPendingRowAction(null);
    setOpenMenuPostId(null);
    resetEditorAuxState();
    setEditorView("write");
    setForm(empty);
    setInitialSnapshot(emptySerialized);
    setRecoveredDraft(
      stored && serializeFormFields(stored.form) !== emptySerialized ? stored : null,
    );
    setEditorOpen(true);

    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "auto" });
      focusBlogField("title");
    }
  }

  function openEditPostEditor(post: AdminBlogPostRecord) {
    const loaded = formFromPost(post);
    const key = getAutosaveKey(post.id);
    const stored = readAutosaveDraft(key);
    const loadedSerialized = serializeFormFields(loaded);

    setFeedback(null);
    setPendingRowAction(null);
    setOpenMenuPostId(null);
    resetEditorAuxState();
    setEditorView("write");
    setForm(loaded);
    setInitialSnapshot(loadedSerialized);
    setRecoveredDraft(
      stored && serializeFormFields(stored.form) !== loadedSerialized ? stored : null,
    );
    setEditorOpen(true);

    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "auto" });
      focusBlogField("title");
    }
  }

  const closeEditorImmediately = useCallback(() => {
    setPendingDiscardConfirm(false);
    setRecoveredDraft(null);
    setEditorOpen(false);
  }, []);

  const requestCloseEditor = useCallback(() => {
    if (isDirty) {
      setPendingDiscardConfirm(true);
      return;
    }
    closeEditorImmediately();
  }, [closeEditorImmediately, isDirty]);

  function handleConfirmDiscardAndClose() {
    clearAutosaveDraft(autosaveKey);
    closeEditorImmediately();
  }

  function handleRestoreAutosave() {
    if (!recoveredDraft) return;
    setForm((prev) => ({
      ...recoveredDraft.form,
      id: prev.id,
      expectedVersion: prev.expectedVersion,
      existingStatus: prev.existingStatus,
      existingPublishedAt: prev.existingPublishedAt,
      requestId: prev.requestId,
    }));
    setRecoveredDraft(null);
    setFeedback({
      kind: "success",
      message: "Rascunho local restaurado. Clique em Salvar rascunho para gravar no servidor.",
    });
  }

  function handleDismissAutosave() {
    clearAutosaveDraft(autosaveKey);
    setRecoveredDraft(null);
  }

  function pushMarkdownUndo(value: string, start: number, end: number) {
    markdownUndoStackRef.current = [
      ...markdownUndoStackRef.current.slice(-49),
      { value, start, end },
    ];
    lastActionWasToolbarRef.current = true;
    setCanUndoMarkdown(true);
  }

  function handleUndoMarkdown() {
    const entry = markdownUndoStackRef.current.pop();
    setCanUndoMarkdown(markdownUndoStackRef.current.length > 0);
    if (!entry) return;
    lastActionWasToolbarRef.current = markdownUndoStackRef.current.length > 0;
    setForm((prev) => ({ ...prev, contentMarkdown: entry.value }));
    const textarea = textareaRef.current;
    if (textarea) {
      window.requestAnimationFrame(() => {
        textarea.focus();
        textarea.setSelectionRange(entry.start, entry.end);
      });
    }
  }

  function applyMarkdownSnippet(before: string, after = "", placeholder = "texto") {
    const textarea = textareaRef.current;
    const currentValue = form.contentMarkdown;
    if (!textarea) {
      pushMarkdownUndo(currentValue, currentValue.length, currentValue.length);
      setForm((prev) => ({
        ...prev,
        contentMarkdown: `${prev.contentMarkdown}${prev.contentMarkdown ? "\n" : ""}${before}${placeholder}${after}`,
      }));
      clearFieldError("contentMarkdown");
      return;
    }
    const start = textarea.selectionStart ?? currentValue.length;
    const end = textarea.selectionEnd ?? start;
    pushMarkdownUndo(currentValue, start, end);
    const selected = currentValue.slice(start, end) || placeholder;
    const nextContent =
      currentValue.slice(0, start) + before + selected + after + currentValue.slice(end);
    setForm((prev) => ({ ...prev, contentMarkdown: nextContent }));
    clearFieldError("contentMarkdown");
    window.requestAnimationFrame(() => {
      textarea.focus();
      const cursorStart = start + before.length;
      textarea.setSelectionRange(cursorStart, cursorStart + selected.length);
    });
  }

  function handleMarkdownKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (!(event.ctrlKey || event.metaKey)) return;
    const key = event.key.toLowerCase();
    if (key === "b") {
      event.preventDefault();
      applyMarkdownSnippet("**", "**", "texto em destaque");
    } else if (key === "i") {
      event.preventDefault();
      applyMarkdownSnippet("*", "*", "ênfase");
    } else if (
      key === "z" &&
      !event.shiftKey &&
      lastActionWasToolbarRef.current &&
      markdownUndoStackRef.current.length > 0
    ) {
      event.preventDefault();
      handleUndoMarkdown();
    }
  }

  function handleEditorTabKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
      event.preventDefault();
      const next: EditorViewMode = editorView === "write" ? "preview" : "write";
      setEditorView(next);
      window.requestAnimationFrame(() => {
        (next === "write" ? writeTabRef : previewTabRef).current?.focus();
      });
    } else if (event.key === "Home") {
      event.preventDefault();
      setEditorView("write");
      window.requestAnimationFrame(() => writeTabRef.current?.focus());
    } else if (event.key === "End") {
      event.preventDefault();
      setEditorView("preview");
      window.requestAnimationFrame(() => previewTabRef.current?.focus());
    }
  }

  async function handleCoverUpload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setFeedback(null);
    setUploadingCover(true);
    try {
      const base64Data = await readFileAsBase64(file);
      const result = await uploadAdminMedia({
        data: {
          base64Data,
          declaredMimeType: file.type || undefined,
          altText: form.coverImageAlt.trim() || form.title.trim() || "Imagem de capa do artigo",
        },
      });
      if (result.kind !== "ok") {
        setFeedback({ kind: "error", message: result.message });
        return;
      }
      setCoverPreviewError(false);
      clearFieldError("coverImageUrl");
      setForm((prev) => ({
        ...prev,
        coverImageUrl: result.data.dataUrlOrPublicUrl,
        coverImageAlt: prev.coverImageAlt || prev.title || "Imagem de capa do artigo",
      }));
      setFeedback({
        kind: "success",
        message: "Imagem enviada. Revise o texto alternativo antes de publicar.",
      });
    } catch (error) {
      setFeedback({
        kind: "error",
        message:
          error instanceof Error ? error.message : "Não foi possível enviar a imagem de capa.",
      });
    } finally {
      setUploadingCover(false);
    }
  }

  function navigateToIssueField(field: string) {
    setEditorView("write");
    if (field === "seoTitle" || field === "seoDescription") {
      setSeoOpen(true);
    }
    focusBlogField(field);
  }

  const handleSavePost = useCallback(
    async (targetStatus: BlogPostStatus) => {
      setFeedback(null);
      setFieldErrors({});
      setPendingDiscardConfirm(false);

      if (targetStatus === "published") {
        setAttemptedPublish(true);
      }

      if (!form.title.trim()) {
        setFieldErrors({ title: "Informe o título do artigo." });
        setFeedback({ kind: "error", message: "Informe o título do artigo." });
        focusBlogField("title");
        return;
      }

      if (derivedSlug.length < 3) {
        const msg = "Informe um título ou endereço com pelo menos 3 caracteres alfanuméricos.";
        setFieldErrors({ slug: msg });
        setFeedback({ kind: "error", message: msg });
        focusBlogField("slug");
        return;
      }

      if (targetStatus === "published") {
        if (!snapshot.operator.canPublish) {
          setFeedback({
            kind: "error",
            message: "Somente o perfil Gestor (Owner) pode publicar artigos no /blog.",
          });
          return;
        }
        if (publishIssues.length > 0) {
          const nextErrors: Record<string, string> = {};
          for (const issue of publishIssues) {
            nextErrors[issue.field] = issue.message;
          }
          setFieldErrors(nextErrors);
          const first = publishIssues[0];
          setFeedback({ kind: "error", message: first.message });
          setEditorView("write");
          if (first.field === "seoTitle" || first.field === "seoDescription") {
            setSeoOpen(true);
          }
          focusBlogField(first.field);
          return;
        }
      }

      setSavingIntent(targetStatus);
      try {
        const result = await saveAdminBlogPost({
          data: {
            requestId: form.id ? undefined : form.requestId,
            id: form.id,
            expectedVersion: form.expectedVersion,
            title: form.title.trim(),
            slug: derivedSlug,
            excerpt: form.excerpt.trim(),
            contentMarkdown: form.contentMarkdown,
            category: form.category,
            tags: parsedTags,
            coverImageUrl: form.coverImageUrl.trim(),
            coverImageAlt: form.coverImageAlt.trim(),
            authorName: form.authorName.trim() || defaultAuthor,
            seoTitle: form.seoTitle.trim(),
            seoDescription: form.seoDescription.trim(),
            featured: form.featured,
            status: targetStatus,
          },
        });

        if (result.kind !== "ok") {
          if (result.kind === "validation" && result.fieldErrors) {
            setFieldErrors(result.fieldErrors);
            const firstField = Object.keys(result.fieldErrors)[0];
            if (firstField) {
              setEditorView("write");
              if (firstField === "seoTitle" || firstField === "seoDescription") {
                setSeoOpen(true);
              }
              focusBlogField(firstField);
            }
          }
          setFeedback({ kind: "error", message: result.message });
          return;
        }

        const saved = result.data;
        const previousKey = getAutosaveKey(form.id);
        const savedKey = getAutosaveKey(saved.id);
        clearAutosaveDraft(previousKey);
        clearAutosaveDraft(savedKey);
        setRecoveredDraft(null);

        const nextForm = formFromPost(saved);
        setForm(nextForm);
        setInitialSnapshot(serializeFormFields(nextForm));
        setLastSavedAt(saved.updatedAt);
        await refresh(true);

        if (saved.status === "draft") {
          // Mantém o editor aberto para não interromper a redação
          setFeedback({
            kind: "success",
            message: `Rascunho "${saved.title}" salvo com sucesso.`,
          });
        } else {
          setEditorOpen(false);
          setFeedback({
            kind: "success",
            message:
              saved.status === "published"
                ? `Artigo "${saved.title}" publicado em /blog/${saved.slug}.`
                : `Artigo "${saved.title}" arquivado.`,
            publicSlug: saved.status === "published" ? saved.slug : undefined,
          });
        }
      } catch (error) {
        setFeedback({
          kind: "error",
          message:
            error instanceof Error
              ? error.message
              : "Não foi possível salvar o artigo. Seus campos foram preservados.",
        });
      } finally {
        setSavingIntent(null);
      }
    },
    [
      defaultAuthor,
      derivedSlug,
      form,
      parsedTags,
      publishIssues,
      refresh,
      snapshot.operator.canPublish,
    ],
  );

  // Atalhos globais do editor: Ctrl/Cmd+S salva rascunho; Esc fecha com proteção
  useEffect(() => {
    const handleKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") {
        if (openMenuPostId) {
          setOpenMenuPostId(null);
          return;
        }
        if (pendingRowAction) {
          setPendingRowAction(null);
          return;
        }
        if (pendingDiscardConfirm) {
          setPendingDiscardConfirm(false);
          return;
        }
        if (editorOpen) {
          requestCloseEditor();
        }
        return;
      }

      if (
        editorOpen &&
        (event.ctrlKey || event.metaKey) &&
        event.key.toLowerCase() === "s" &&
        !isEditingLockedForEditor &&
        savingIntent === null
      ) {
        event.preventDefault();
        void handleSavePost("draft");
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [
    editorOpen,
    handleSavePost,
    isEditingLockedForEditor,
    openMenuPostId,
    pendingDiscardConfirm,
    pendingRowAction,
    requestCloseEditor,
    savingIntent,
  ]);

  function requestRowAction(post: AdminBlogPostRecord, action: RowActionKind) {
    setOpenMenuPostId(null);
    if (action === "publish") {
      const readiness = evaluateBlogPostPublishReadiness({
        title: post.title,
        slug: post.slug,
        excerpt: post.excerpt,
        contentMarkdown: post.contentMarkdown,
        category: post.category,
        authorName: post.authorName,
        coverImageUrl: post.coverImageUrl,
        coverImageAlt: post.coverImageAlt,
      });
      if (readiness.length > 0) {
        openEditPostEditor(post);
        const nextErrors: Record<string, string> = {};
        for (const issue of readiness) {
          nextErrors[issue.field] = issue.message;
        }
        setAttemptedPublish(true);
        setFieldErrors(nextErrors);
        setFeedback({
          kind: "error",
          message: `Complete os requisitos antes de publicar: ${readiness[0].message}`,
        });
        focusBlogField(readiness[0].field);
        return;
      }
    }
    setPendingRowAction({ post, action });
  }

  async function executeQuickStatusChange(
    post: AdminBlogPostRecord,
    nextStatus: BlogPostStatus,
    allowUndo = true,
  ) {
    setFeedback(null);
    setBusyPostId(post.id);
    try {
      const result = await setAdminBlogPostStatus({
        data: {
          id: post.id,
          expectedVersion: post.version,
          status: nextStatus,
        },
      });
      if (result.kind !== "ok") {
        setFeedback({ kind: "error", message: result.message });
        return;
      }
      setPendingRowAction(null);
      await refresh(true);
      setFeedback({
        kind: "success",
        message:
          nextStatus === "published"
            ? `Artigo "${result.data.title}" publicado em /blog/${result.data.slug}.`
            : nextStatus === "archived"
              ? `Artigo "${result.data.title}" arquivado e retirado do /blog.`
              : `Artigo "${result.data.title}" movido para rascunho.`,
        publicSlug: nextStatus === "published" ? result.data.slug : undefined,
        undo: allowUndo
          ? {
              postId: result.data.id,
              expectedVersion: result.data.version,
              previousStatus: post.status,
              title: result.data.title,
            }
          : undefined,
      });
    } catch (error) {
      setFeedback({
        kind: "error",
        message: error instanceof Error ? error.message : "Não foi possível atualizar o status.",
      });
    } finally {
      setBusyPostId(null);
    }
  }

  async function handleUndoStatusChange() {
    const undo = feedback?.undo;
    if (!undo) return;
    setBusyPostId(undo.postId);
    try {
      const result = await setAdminBlogPostStatus({
        data: {
          id: undo.postId,
          expectedVersion: undo.expectedVersion,
          status: undo.previousStatus,
        },
      });
      if (result.kind !== "ok") {
        setFeedback({ kind: "error", message: result.message });
        return;
      }
      await refresh(true);
      setFeedback({
        kind: "success",
        message: `Alteração desfeita. "${result.data.title}" voltou para ${getBlogStatusLabel(result.data.status).toLowerCase()}.`,
      });
    } catch (error) {
      setFeedback({
        kind: "error",
        message: error instanceof Error ? error.message : "Não foi possível desfazer a alteração.",
      });
    } finally {
      setBusyPostId(null);
    }
  }

  async function executeDeleteDraft(post: AdminBlogPostRecord) {
    setFeedback(null);
    setBusyPostId(post.id);
    try {
      const result = await deleteAdminBlogDraft({
        data: { id: post.id, expectedVersion: post.version },
      });
      if (result.kind !== "ok") {
        setFeedback({ kind: "error", message: result.message });
        return;
      }
      clearAutosaveDraft(getAutosaveKey(post.id));
      setPendingRowAction(null);
      if (form.id === post.id) {
        setEditorOpen(false);
      }
      await refresh(true);
      setFeedback({ kind: "success", message: `Rascunho "${post.title}" excluído.` });
    } catch (error) {
      setFeedback({
        kind: "error",
        message: error instanceof Error ? error.message : "Não foi possível excluir o rascunho.",
      });
    } finally {
      setBusyPostId(null);
    }
  }

  const effectiveSeoTitle = (form.seoTitle || form.title).trim();
  const effectiveSeoDescription = (form.seoDescription || form.excerpt).trim();
  const showNormalizedSlugHint = Boolean(derivedSlug) && derivedSlug !== form.slug.trim();

  const formattingGroups = [
    {
      name: "Estrutura",
      items: [
        {
          label: "Subtítulo H2",
          icon: Heading2,
          run: () => applyMarkdownSnippet("\n## ", "\n", "Subtítulo da seção"),
        },
        {
          label: "Subtítulo H3",
          icon: Heading3,
          run: () => applyMarkdownSnippet("\n### ", "\n", "Tópico"),
        },
        {
          label: "Citação",
          icon: Quote,
          run: () => applyMarkdownSnippet("\n> ", "\n", "Ponto importante"),
        },
      ],
    },
    {
      name: "Ênfase e links",
      items: [
        {
          label: "Negrito (Ctrl+B)",
          icon: Bold,
          run: () => applyMarkdownSnippet("**", "**", "texto em destaque"),
        },
        {
          label: "Itálico (Ctrl+I)",
          icon: Italic,
          run: () => applyMarkdownSnippet("*", "*", "ênfase"),
        },
        {
          label: "Link seguro",
          icon: Link2,
          run: () => applyMarkdownSnippet("[", "](/ofertas)", "ver ofertas"),
        },
      ],
    },
    {
      name: "Listas",
      items: [
        {
          label: "Lista com marcadores",
          icon: List,
          run: () => applyMarkdownSnippet("\n- ", "\n", "Item da lista"),
        },
        {
          label: "Lista numerada",
          icon: ListOrdered,
          run: () => applyMarkdownSnippet("\n1. ", "\n", "Primeiro passo"),
        },
      ],
    },
  ] as const;

  return (
    <AdminShell
      operator={snapshot.operator}
      metrics={snapshot.metrics}
      onSwitchLocalPersona={onSwitchLocalPersona}
      switchingPersona={switchingPersona}
      title="Blog editorial"
      subtitle="Crie, revise e publique artigos do Manual do Liso diretamente para /blog."
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <a
            href="/blog"
            target="_blank"
            rel="noopener noreferrer"
            className={SECONDARY_ACTION_CLASS}
          >
            Ver /blog
            <ArrowUpRight className="size-3.5" aria-hidden />
          </a>
          {editorOpen ? (
            <button
              type="button"
              onClick={requestCloseEditor}
              aria-label="Voltar à lista de artigos"
              className={SECONDARY_ACTION_CLASS}
            >
              <ArrowLeft className="size-3.5" aria-hidden />
              Voltar à lista
            </button>
          ) : (
            <button type="button" onClick={openNewPostEditor} className={PRIMARY_ACTION_CLASS}>
              <Plus className="size-3.5" strokeWidth={2.5} aria-hidden />
              Novo artigo
            </button>
          )}
        </div>
      }
    >
      <div className="space-y-6">
        {/* Feedback global com Desfazer e link de conferência em nova aba */}
        {feedback ? (
          <div
            role={feedback.kind === "error" ? "alert" : "status"}
            aria-live="polite"
            className={cn(
              "flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm",
              feedback.kind === "error"
                ? "border-destructive/35 bg-destructive/10 text-destructive"
                : "border-saving/35 bg-saving/10 text-foreground",
            )}
          >
            <p className="flex items-start gap-2 font-medium">
              {feedback.kind === "error" ? (
                <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
              ) : (
                <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-saving" aria-hidden />
              )}
              <span>{feedback.message}</span>
            </p>
            <div className="flex flex-wrap items-center gap-2">
              {feedback.publicSlug ? (
                <a
                  href={`/blog/${feedback.publicSlug}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={SECONDARY_ACTION_CLASS}
                >
                  Abrir artigo
                  <ArrowUpRight className="size-3.5" aria-hidden />
                </a>
              ) : null}
              {feedback.undo ? (
                <button
                  type="button"
                  disabled={busyPostId !== null}
                  onClick={() => void handleUndoStatusChange()}
                  className={SECONDARY_ACTION_CLASS}
                >
                  <Undo2 className="size-3.5" aria-hidden />
                  Desfazer
                </button>
              ) : null}
              <button
                type="button"
                onClick={() => setFeedback(null)}
                aria-label="Fechar aviso"
                className="grid size-11 place-items-center rounded-md text-current/80 hover:bg-background/60 hover:text-current sm:size-8"
              >
                <X className="size-4" aria-hidden />
              </button>
            </div>
          </div>
        ) : null}

        {/* Visão dedicada do editor (oculta a lista para foco e sem CTAs concorrentes) */}
        {editorOpen ? (
          <section
            aria-label={form.id ? "Editar artigo do blog" : "Criar novo artigo do blog"}
            className="rounded-xl border border-border bg-card shadow-sm"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-lg font-bold tracking-[-0.02em] text-foreground">
                    {form.id ? "Editar artigo" : "Novo artigo"}
                  </h2>
                  {form.existingStatus ? (
                    <span
                      className={cn(
                        "inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-xs font-semibold ring-1 ring-inset",
                        STATUS_BADGE_CLASSES[form.existingStatus],
                      )}
                    >
                      <span
                        aria-hidden
                        className={cn(
                          "size-1.5 rounded-full",
                          STATUS_DOT_CLASSES[form.existingStatus],
                        )}
                      />
                      {getBlogStatusLabel(form.existingStatus)}
                    </span>
                  ) : null}
                  {isDirty ? (
                    <span className="text-xs font-medium text-muted-foreground">
                      · Alterações não salvas (rascunho local ativo)
                    </span>
                  ) : lastSavedAt ? (
                    <span className="text-xs font-medium text-muted-foreground">
                      · Salvo às {formatTimeHHMM(lastSavedAt)}
                    </span>
                  ) : null}
                </div>
                <p className="mt-1 text-xs text-muted-foreground">
                  Formatação simples com títulos, listas, citações e links seguros. Somente artigos
                  publicados aparecem em{" "}
                  <code className="rounded bg-secondary px-1.5 py-0.5 font-mono text-xs">
                    /blog
                  </code>
                  . Atalho:{" "}
                  <kbd className="rounded bg-secondary px-1 py-0.5 font-mono text-xs">Ctrl+S</kbd>{" "}
                  salva rascunho.
                </p>
              </div>
            </div>

            {/* Banner de recuperação de autosave local */}
            {recoveredDraft ? (
              <div
                role="status"
                className="flex flex-wrap items-center justify-between gap-3 border-b border-amber/35 bg-amber/15 px-5 py-3 text-xs text-foreground"
              >
                <p className="font-medium">
                  Encontramos alterações locais não salvas de{" "}
                  <strong>{formatTimeHHMM(recoveredDraft.savedAt)}</strong>. Deseja restaurar esse
                  rascunho?
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleRestoreAutosave}
                    className={PRIMARY_ACTION_CLASS}
                  >
                    Restaurar rascunho local
                  </button>
                  <button
                    type="button"
                    onClick={handleDismissAutosave}
                    className={SECONDARY_ACTION_CLASS}
                  >
                    Descartar cópia local
                  </button>
                </div>
              </div>
            ) : null}

            {/* Confirmação de descarte ao tentar sair com texto não salvo */}
            {pendingDiscardConfirm ? (
              <div
                role="alert"
                className="flex flex-wrap items-center justify-between gap-3 border-b border-destructive/35 bg-destructive/10 px-5 py-3 text-xs text-foreground"
              >
                <p className="font-semibold text-destructive">
                  Você tem alterações não salvas neste artigo. Deseja salvar como rascunho ou
                  descartar?
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setPendingDiscardConfirm(false)}
                    className={SECONDARY_ACTION_CLASS}
                  >
                    Continuar editando
                  </button>
                  {!isEditingLockedForEditor ? (
                    <button
                      type="button"
                      disabled={savingIntent !== null}
                      onClick={() => void handleSavePost("draft")}
                      className={PRIMARY_ACTION_CLASS}
                    >
                      Salvar rascunho agora
                    </button>
                  ) : null}
                  <button
                    type="button"
                    onClick={handleConfirmDiscardAndClose}
                    className="inline-flex min-h-11 items-center justify-center rounded-lg border border-destructive/40 bg-destructive px-3 text-xs font-semibold text-destructive-foreground hover:opacity-95 sm:min-h-9"
                  >
                    Descartar alterações
                  </button>
                </div>
              </div>
            ) : null}

            {isEditingLockedForEditor ? (
              <div
                role="alert"
                className="mx-5 mt-4 flex items-center gap-2 rounded-lg border border-amber/35 bg-amber/15 px-3.5 py-2.5 text-xs text-foreground"
              >
                <Lock className="size-4 shrink-0" aria-hidden />
                <span>
                  Este artigo já foi publicado. Somente o perfil <strong>Gestor (Owner)</strong>{" "}
                  pode editar ou alterar o status de artigos publicados/arquivados.
                </span>
              </div>
            ) : null}

            <div className="grid gap-6 p-5 lg:grid-cols-[minmax(0,1fr)_21rem]">
              {/* Coluna principal: título, slug/categoria, resumo e corpo */}
              <div className="min-w-0 space-y-5">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <label htmlFor="blog-title" className="text-xs font-semibold text-foreground">
                      Título do artigo *
                    </label>
                    <span className="text-xs tabular-nums text-muted-foreground">
                      {form.title.length}/{BLOG_FIELD_LIMITS.title}
                    </span>
                  </div>
                  <input
                    id="blog-title"
                    type="text"
                    maxLength={BLOG_FIELD_LIMITS.title}
                    value={form.title}
                    aria-invalid={Boolean(fieldErrors.title) || undefined}
                    aria-describedby={fieldErrors.title ? "blog-title-error" : undefined}
                    onChange={(event) => {
                      const nextTitle = event.target.value;
                      clearFieldError("title");
                      setForm((prev) => ({
                        ...prev,
                        title: nextTitle,
                        slug: prev.slugManuallyEdited ? prev.slug : normalizeBlogSlug(nextTitle),
                      }));
                    }}
                    placeholder="Ex.: 7 sinais de que aquela promoção não é tão boa quanto parece"
                    className={cn(
                      INPUT_BASE_CLASS,
                      "mt-1.5 min-h-11 sm:min-h-10",
                      fieldErrors.title ? "border-destructive" : "border-border",
                    )}
                  />
                  {fieldErrors.title ? (
                    <p
                      id="blog-title-error"
                      role="alert"
                      className="mt-1.5 text-xs font-medium text-destructive"
                    >
                      {fieldErrors.title}
                    </p>
                  ) : null}
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <div className="flex min-h-8 items-center justify-between gap-2">
                      <label htmlFor="blog-slug" className="text-xs font-semibold text-foreground">
                        Endereço da página *
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          clearFieldError("slug");
                          setForm((prev) => ({
                            ...prev,
                            slug: normalizeBlogSlug(prev.title),
                            slugManuallyEdited: false,
                          }));
                        }}
                        className="inline-flex min-h-11 items-center gap-1 rounded px-2 text-xs font-semibold text-foreground underline decoration-muted-foreground/60 underline-offset-2 hover:decoration-foreground sm:min-h-8"
                      >
                        <RefreshCcw className="size-3.5" aria-hidden />
                        Gerar do título
                      </button>
                    </div>
                    <div
                      className={cn(
                        "mt-1.5 flex min-h-11 items-center rounded-lg border bg-background focus-within:ring-2 focus-within:ring-ring/40 sm:min-h-10",
                        fieldErrors.slug ? "border-destructive" : "border-border",
                      )}
                    >
                      <span className="select-none border-r border-border px-2.5 font-mono text-xs text-muted-foreground">
                        /blog/
                      </span>
                      <input
                        id="blog-slug"
                        type="text"
                        maxLength={BLOG_FIELD_LIMITS.slug}
                        value={form.slug}
                        aria-invalid={Boolean(fieldErrors.slug) || undefined}
                        aria-describedby={fieldErrors.slug ? "blog-slug-error" : undefined}
                        onChange={(event) => {
                          clearFieldError("slug");
                          setForm((prev) => ({
                            ...prev,
                            slug: event.target.value,
                            slugManuallyEdited: true,
                          }));
                        }}
                        placeholder="sinais-falsa-promocao"
                        className="min-h-11 min-w-0 flex-1 bg-transparent px-2.5 font-mono text-xs text-foreground placeholder:text-muted-foreground placeholder:opacity-100 focus:outline-none sm:min-h-10"
                      />
                    </div>
                    {showNormalizedSlugHint ? (
                      <p className="mt-1 text-xs text-muted-foreground">
                        Endereço ajustado: <code className="font-mono">/blog/{derivedSlug}</code>
                      </p>
                    ) : null}
                    {fieldErrors.slug ? (
                      <p
                        id="blog-slug-error"
                        role="alert"
                        className="mt-1.5 text-xs font-medium text-destructive"
                      >
                        {fieldErrors.slug}
                      </p>
                    ) : null}
                  </div>

                  <div>
                    <div className="flex min-h-8 items-center justify-between gap-2">
                      <label
                        htmlFor="blog-category"
                        className="text-xs font-semibold text-foreground"
                      >
                        Categoria editorial *
                      </label>
                    </div>
                    <div className="relative mt-1.5">
                      <select
                        id="blog-category"
                        value={form.category}
                        aria-invalid={Boolean(fieldErrors.category) || undefined}
                        aria-describedby={fieldErrors.category ? "blog-category-error" : undefined}
                        onChange={(event) => {
                          clearFieldError("category");
                          setForm((prev) => ({
                            ...prev,
                            category: event.target.value as BlogCategoryId,
                          }));
                        }}
                        className={cn(
                          INPUT_BASE_CLASS,
                          "min-h-11 appearance-none pr-9 sm:min-h-10",
                          fieldErrors.category ? "border-destructive" : "border-border",
                        )}
                      >
                        {BLOG_CATEGORIES.map((category) => (
                          <option key={category.id} value={category.id}>
                            {category.label}
                          </option>
                        ))}
                      </select>
                      <ChevronDown
                        aria-hidden
                        className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                      />
                    </div>
                    {fieldErrors.category ? (
                      <p
                        id="blog-category-error"
                        role="alert"
                        className="mt-1.5 text-xs font-medium text-destructive"
                      >
                        {fieldErrors.category}
                      </p>
                    ) : null}
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between gap-2">
                    <label htmlFor="blog-excerpt" className="text-xs font-semibold text-foreground">
                      Resumo factual *
                    </label>
                    <span className="text-xs tabular-nums text-muted-foreground">
                      {form.excerpt.length}/{BLOG_FIELD_LIMITS.excerpt}
                    </span>
                  </div>
                  <textarea
                    id="blog-excerpt"
                    rows={3}
                    maxLength={BLOG_FIELD_LIMITS.excerpt}
                    value={form.excerpt}
                    aria-invalid={Boolean(fieldErrors.excerpt) || undefined}
                    aria-describedby={fieldErrors.excerpt ? "blog-excerpt-error" : undefined}
                    onChange={(event) => {
                      clearFieldError("excerpt");
                      setForm((prev) => ({ ...prev, excerpt: event.target.value }));
                    }}
                    placeholder="Resumo direto exibido nos cards do /blog e nos resultados de busca (mín. 20 caracteres para publicar)."
                    className={cn(
                      INPUT_BASE_CLASS,
                      "mt-1.5 py-2.5",
                      fieldErrors.excerpt ? "border-destructive" : "border-border",
                    )}
                  />
                  {fieldErrors.excerpt ? (
                    <p
                      id="blog-excerpt-error"
                      role="alert"
                      className="mt-1.5 text-xs font-medium text-destructive"
                    >
                      {fieldErrors.excerpt}
                    </p>
                  ) : null}
                </div>

                {/* Área de redação e prévia sem aninhamento de card */}
                <div
                  className={cn(
                    "border-y bg-background/50",
                    fieldErrors.contentMarkdown ? "border-destructive" : "border-border",
                  )}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-secondary/35 px-3 py-2">
                    <div
                      role="tablist"
                      aria-label="Modo do editor"
                      onKeyDown={handleEditorTabKeyDown}
                      className="inline-flex rounded-lg bg-card p-0.5 ring-1 ring-border"
                    >
                      <button
                        ref={writeTabRef}
                        id="tab-blog-write"
                        type="button"
                        role="tab"
                        aria-selected={editorView === "write"}
                        aria-controls="panel-blog-write"
                        tabIndex={editorView === "write" ? 0 : -1}
                        onClick={() => setEditorView("write")}
                        className={cn(
                          "inline-flex min-h-10 items-center gap-1.5 rounded-md px-3 text-xs font-semibold transition-colors sm:min-h-8",
                          editorView === "write"
                            ? "bg-foreground text-background"
                            : "text-muted-foreground hover:text-foreground",
                        )}
                      >
                        <Edit3 className="size-3.5" aria-hidden />
                        Escrever
                      </button>
                      <button
                        ref={previewTabRef}
                        id="tab-blog-preview"
                        type="button"
                        role="tab"
                        aria-selected={editorView === "preview"}
                        aria-controls="panel-blog-preview"
                        tabIndex={editorView === "preview" ? 0 : -1}
                        onClick={() => setEditorView("preview")}
                        className={cn(
                          "inline-flex min-h-10 items-center gap-1.5 rounded-md px-3 text-xs font-semibold transition-colors sm:min-h-8",
                          editorView === "preview"
                            ? "bg-foreground text-background"
                            : "text-muted-foreground hover:text-foreground",
                        )}
                      >
                        <Eye className="size-3.5" aria-hidden />
                        Prévia
                      </button>
                    </div>

                    {editorView === "write" ? (
                      <div
                        role="toolbar"
                        aria-label="Formatação do texto"
                        className="flex flex-wrap items-center gap-1"
                      >
                        {formattingGroups.map((group, groupIndex) => (
                          <div key={group.name} className="flex items-center gap-0.5">
                            {groupIndex > 0 ? (
                              <span
                                aria-hidden
                                className="mx-1 hidden h-5 w-px bg-border sm:inline-block"
                              />
                            ) : null}
                            {group.items.map((tool) => {
                              const Icon = tool.icon;
                              return (
                                <button
                                  key={tool.label}
                                  type="button"
                                  title={tool.label}
                                  aria-label={tool.label}
                                  onClick={tool.run}
                                  className="grid min-h-11 min-w-11 place-items-center rounded-md text-foreground/80 transition-colors hover:bg-card hover:text-foreground sm:min-h-9 sm:min-w-9"
                                >
                                  <Icon className="size-4" aria-hidden />
                                </button>
                              );
                            })}
                          </div>
                        ))}
                        <span
                          aria-hidden
                          className="mx-1 hidden h-5 w-px bg-border sm:inline-block"
                        />
                        <button
                          type="button"
                          title="Desfazer última formatação (Ctrl+Z)"
                          aria-label="Desfazer última formatação"
                          disabled={!canUndoMarkdown}
                          onClick={handleUndoMarkdown}
                          className="grid min-h-11 min-w-11 place-items-center rounded-md text-foreground/80 transition-colors hover:bg-card hover:text-foreground disabled:opacity-35 sm:min-h-9 sm:min-w-9"
                        >
                          <Undo2 className="size-4" aria-hidden />
                        </button>
                      </div>
                    ) : null}
                  </div>

                  {editorView === "write" ? (
                    <div
                      id="panel-blog-write"
                      role="tabpanel"
                      aria-labelledby="tab-blog-write"
                      className="p-3.5"
                    >
                      <label htmlFor="blog-content" className="sr-only">
                        Conteúdo do artigo
                      </label>
                      <textarea
                        ref={textareaRef}
                        id="blog-content"
                        rows={15}
                        maxLength={BLOG_FIELD_LIMITS.contentMarkdown}
                        value={form.contentMarkdown}
                        aria-invalid={Boolean(fieldErrors.contentMarkdown) || undefined}
                        aria-describedby={
                          fieldErrors.contentMarkdown ? "blog-content-error" : undefined
                        }
                        onKeyDown={handleMarkdownKeyDown}
                        onChange={(event) => {
                          lastActionWasToolbarRef.current = false;
                          clearFieldError("contentMarkdown");
                          setForm((prev) => ({ ...prev, contentMarkdown: event.target.value }));
                        }}
                        placeholder={
                          "Escreva o artigo usando subtítulos e listas simples.\n\n## Como conferir se o desconto vale a pena\nExplique os critérios de forma direta e verificável.\n\n- Compare o preço final com frete\n- Leia as condições do cupom"
                        }
                        className="w-full resize-y bg-transparent font-mono text-sm leading-relaxed text-foreground placeholder:text-muted-foreground placeholder:opacity-100 focus:outline-none"
                      />
                    </div>
                  ) : (
                    <div
                      id="panel-blog-preview"
                      role="tabpanel"
                      aria-labelledby="tab-blog-preview"
                      style={FEIRA_PREVIEW_STYLE}
                      className="p-5 sm:p-7"
                    >
                      {form.coverImageUrl && !coverPreviewError ? (
                        <img
                          src={form.coverImageUrl}
                          alt={form.coverImageAlt || form.title || "Capa"}
                          className="mb-5 max-h-64 w-full rounded-2xl object-cover"
                        />
                      ) : null}
                      <div className="flex flex-col gap-3 border-b border-[var(--line)] pb-5">
                        <BlogCategoryBadge category={form.category} />
                        <h3 className="text-2xl font-extrabold leading-tight tracking-[-0.02em] text-[var(--ink)] sm:text-3xl">
                          {form.title || "Título do artigo"}
                        </h3>
                        {form.excerpt ? (
                          <p className="text-pretty text-sm leading-relaxed text-[var(--ink-soft)]">
                            {form.excerpt}
                          </p>
                        ) : null}
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-semibold text-[var(--ink-soft)]">
                          <span className="inline-flex items-center gap-1.5 text-[var(--ink)]">
                            <UserRound className="size-3.5 text-[var(--brand)]" aria-hidden />
                            Por {form.authorName.trim() || defaultAuthor}
                          </span>
                          {readingMinutes > 0 ? (
                            <span className="inline-flex items-center gap-1">
                              <Clock3 className="size-3.5" aria-hidden />
                              {readingMinutes} min de leitura
                            </span>
                          ) : null}
                        </div>
                      </div>
                      <div className="mt-6 max-w-[68ch]">
                        {form.contentMarkdown.trim() ? (
                          <MarkdownContent markdown={form.contentMarkdown} />
                        ) : (
                          <p className="text-sm text-[var(--ink-soft)]">
                            Comece a escrever na aba Escrever para visualizar a prévia formatada.
                          </p>
                        )}
                      </div>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-secondary/30 px-3.5 py-2 text-xs text-muted-foreground">
                    <details className="group">
                      <summary className="inline-flex min-h-9 cursor-pointer list-none items-center gap-1.5 font-medium text-foreground hover:underline [&::-webkit-details-marker]:hidden sm:min-h-7">
                        <HelpCircle className="size-3.5 text-muted-foreground" aria-hidden />
                        Guia rápido de formatação
                      </summary>
                      <ul className="mt-2 space-y-1 pb-1 font-mono text-xs text-muted-foreground">
                        <li>
                          <code>## Subtítulo</code> — cria seção no índice do artigo
                        </li>
                        <li>
                          <code>**negrito**</code> e <code>*itálico*</code> — destaque no texto
                        </li>
                        <li>
                          <code>- item</code> ou <code>1. passo</code> — listas organizadas
                        </li>
                        <li>
                          <code>&gt; aviso</code> — caixa de destaque editorial
                        </li>
                        <li>
                          <code>[ver ofertas](/ofertas)</code> — link interno ou HTTPS seguro
                        </li>
                      </ul>
                    </details>
                    <span className="font-medium tabular-nums text-foreground">
                      {wordCount} {wordCount === 1 ? "palavra" : "palavras"}
                      {readingMinutes > 0 ? ` · ${readingMinutes} min de leitura` : ""}
                    </span>
                  </div>
                </div>
                {fieldErrors.contentMarkdown ? (
                  <p
                    id="blog-content-error"
                    role="alert"
                    className="-mt-3 text-xs font-medium text-destructive"
                  >
                    {fieldErrors.contentMarkdown}
                  </p>
                ) : null}
              </div>

              {/* Coluna lateral com divisores limpos (sem cards aninhados) */}
              <div className="space-y-5 lg:border-l lg:border-border lg:pl-6">
                {/* Bloco 1: Metadados */}
                <div className="space-y-3">
                  <p className="text-xs font-bold uppercase tracking-[0.06em] text-muted-foreground">
                    Metadados editoriais
                  </p>

                  <div>
                    <label htmlFor="blog-author" className="text-xs font-semibold text-foreground">
                      Autor *
                    </label>
                    <input
                      id="blog-author"
                      type="text"
                      maxLength={BLOG_FIELD_LIMITS.authorName}
                      value={form.authorName}
                      aria-invalid={Boolean(fieldErrors.authorName) || undefined}
                      aria-describedby={fieldErrors.authorName ? "blog-author-error" : undefined}
                      onChange={(event) => {
                        clearFieldError("authorName");
                        setForm((prev) => ({ ...prev, authorName: event.target.value }));
                      }}
                      placeholder="Nome real do autor ou equipe"
                      className={cn(
                        INPUT_BASE_CLASS,
                        "mt-1 min-h-11 text-xs sm:min-h-9",
                        fieldErrors.authorName ? "border-destructive" : "border-border",
                      )}
                    />
                    {fieldErrors.authorName ? (
                      <p
                        id="blog-author-error"
                        role="alert"
                        className="mt-1 text-xs font-medium text-destructive"
                      >
                        {fieldErrors.authorName}
                      </p>
                    ) : null}
                  </div>

                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <label htmlFor="blog-tags" className="text-xs font-semibold text-foreground">
                        Tags (separadas por vírgula)
                      </label>
                      <span
                        className={cn(
                          "text-xs tabular-nums",
                          rawTagEntriesCount > BLOG_FIELD_LIMITS.maxTags
                            ? "font-semibold text-destructive"
                            : "text-muted-foreground",
                        )}
                      >
                        {parsedTags.length}/{BLOG_FIELD_LIMITS.maxTags}
                      </span>
                    </div>
                    <input
                      id="blog-tags"
                      type="text"
                      value={form.tagsText}
                      onChange={(event) =>
                        setForm((prev) => ({ ...prev, tagsText: event.target.value }))
                      }
                      placeholder="frete, parcelamento, black friday"
                      className={cn(
                        INPUT_BASE_CLASS,
                        "mt-1 min-h-11 border-border text-xs sm:min-h-9",
                      )}
                    />
                    {rawTagEntriesCount > BLOG_FIELD_LIMITS.maxTags ? (
                      <p role="alert" className="mt-1 text-xs font-medium text-destructive">
                        Limite de {BLOG_FIELD_LIMITS.maxTags} tags atingido; apenas as primeiras{" "}
                        {BLOG_FIELD_LIMITS.maxTags} serão salvas.
                      </p>
                    ) : null}
                    {parsedTags.length > 0 ? (
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {parsedTags.map((tag) => (
                          <span
                            key={tag}
                            className="rounded-full bg-secondary px-2.5 py-0.5 text-xs font-medium text-foreground ring-1 ring-border"
                          >
                            #{tag}
                          </span>
                        ))}
                      </div>
                    ) : null}
                  </div>

                  <label className="flex min-h-11 cursor-pointer items-center gap-2.5 text-xs font-medium text-foreground sm:min-h-9">
                    <input
                      id="blog-featured"
                      type="checkbox"
                      checked={form.featured}
                      onChange={(event) =>
                        setForm((prev) => ({ ...prev, featured: event.target.checked }))
                      }
                      className="size-4 rounded border-border accent-[#B9380D]"
                    />
                    Destacar no topo do /blog
                  </label>
                </div>

                {/* Bloco 2: Capa opcional com thumbnail + remover */}
                <div className="space-y-3 border-t border-border pt-4">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-bold uppercase tracking-[0.06em] text-muted-foreground">
                      Imagem de capa (opcional)
                    </p>
                    <label className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-md border border-border bg-background px-2.5 text-xs font-semibold text-foreground hover:bg-secondary focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2 sm:min-h-8">
                      {uploadingCover ? (
                        <Loader2 className="size-3.5 animate-spin" aria-hidden />
                      ) : (
                        <ImagePlus className="size-3.5" aria-hidden />
                      )}
                      {uploadingCover ? "Enviando…" : "Enviar"}
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={(event) => void handleCoverUpload(event)}
                        disabled={uploadingCover}
                        className="sr-only"
                      />
                    </label>
                  </div>

                  {form.coverImageUrl.trim() ? (
                    <div className="space-y-2">
                      {coverPreviewError ? (
                        <p
                          role="alert"
                          className="rounded-lg border border-destructive/35 bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive"
                        >
                          Não foi possível carregar essa imagem. Confira a URL informada.
                        </p>
                      ) : (
                        <div className="aspect-video w-full overflow-hidden rounded-lg bg-secondary ring-1 ring-border">
                          <img
                            src={form.coverImageUrl.trim()}
                            alt={form.coverImageAlt || form.title || "Prévia da capa"}
                            onError={() => setCoverPreviewError(true)}
                            onLoad={() => setCoverPreviewError(false)}
                            className="h-full w-full object-cover"
                          />
                        </div>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setCoverPreviewError(false);
                          clearFieldError("coverImageUrl");
                          clearFieldError("coverImageAlt");
                          setForm((prev) => ({ ...prev, coverImageUrl: "", coverImageAlt: "" }));
                        }}
                        className="inline-flex min-h-10 items-center gap-1 text-xs font-semibold text-destructive hover:underline sm:min-h-8"
                      >
                        <Trash2 className="size-3.5" aria-hidden />
                        Remover capa
                      </button>
                    </div>
                  ) : null}

                  <div>
                    <label
                      htmlFor="blog-cover-url"
                      className="text-xs font-semibold text-foreground"
                    >
                      URL da imagem (HTTPS ou /caminho)
                    </label>
                    <input
                      id="blog-cover-url"
                      type="text"
                      maxLength={BLOG_FIELD_LIMITS.coverImageUrl}
                      value={form.coverImageUrl}
                      aria-invalid={Boolean(fieldErrors.coverImageUrl) || undefined}
                      aria-describedby={
                        fieldErrors.coverImageUrl ? "blog-cover-url-error" : undefined
                      }
                      onChange={(event) => {
                        setCoverPreviewError(false);
                        clearFieldError("coverImageUrl");
                        setForm((prev) => ({ ...prev, coverImageUrl: event.target.value }));
                      }}
                      placeholder="https://... ou /og-pescaoferta.jpg"
                      className={cn(
                        INPUT_BASE_CLASS,
                        "mt-1 min-h-11 text-xs sm:min-h-9",
                        fieldErrors.coverImageUrl ? "border-destructive" : "border-border",
                      )}
                    />
                    {fieldErrors.coverImageUrl ? (
                      <p
                        id="blog-cover-url-error"
                        role="alert"
                        className="mt-1 text-xs font-medium text-destructive"
                      >
                        {fieldErrors.coverImageUrl}
                      </p>
                    ) : null}
                  </div>

                  <div>
                    <label
                      htmlFor="blog-cover-alt"
                      className="text-xs font-semibold text-foreground"
                    >
                      Descrição acessível da imagem {form.coverImageUrl.trim() ? "*" : "(opcional)"}
                    </label>
                    <textarea
                      id="blog-cover-alt"
                      rows={2}
                      maxLength={BLOG_FIELD_LIMITS.coverImageAlt}
                      value={form.coverImageAlt}
                      aria-invalid={Boolean(fieldErrors.coverImageAlt) || undefined}
                      aria-describedby={
                        fieldErrors.coverImageAlt ? "blog-cover-alt-error" : undefined
                      }
                      onChange={(event) => {
                        clearFieldError("coverImageAlt");
                        setForm((prev) => ({ ...prev, coverImageAlt: event.target.value }));
                      }}
                      placeholder="Descreva o que aparece na imagem para leitores de tela"
                      className={cn(
                        INPUT_BASE_CLASS,
                        "mt-1 py-2 text-xs",
                        fieldErrors.coverImageAlt ? "border-destructive" : "border-border",
                      )}
                    />
                    {fieldErrors.coverImageAlt ? (
                      <p
                        id="blog-cover-alt-error"
                        role="alert"
                        className="mt-1 text-xs font-medium text-destructive"
                      >
                        {fieldErrors.coverImageAlt}
                      </p>
                    ) : null}
                  </div>
                </div>

                {/* Bloco 3: SEO avançado (sem card aninhado) */}
                <details
                  open={seoOpen}
                  onToggle={(event) => setSeoOpen(event.currentTarget.open)}
                  className="border-t border-border pt-4"
                >
                  <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between text-xs font-bold uppercase tracking-[0.06em] text-muted-foreground hover:text-foreground [&::-webkit-details-marker]:hidden sm:min-h-8">
                    <span>SEO e prévia no Google (opcional)</span>
                    <ChevronDown
                      aria-hidden
                      className={cn("size-4 transition-transform", seoOpen && "rotate-180")}
                    />
                  </summary>
                  <div className="mt-3 space-y-3">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <label
                          htmlFor="blog-seo-title"
                          className="text-xs font-semibold text-foreground"
                        >
                          Título SEO
                        </label>
                        <span
                          className={cn(
                            "text-xs tabular-nums",
                            effectiveSeoTitle.length > 60
                              ? "font-semibold text-destructive"
                              : "text-muted-foreground",
                          )}
                        >
                          {effectiveSeoTitle.length}/60 ideal
                        </span>
                      </div>
                      <input
                        id="blog-seo-title"
                        type="text"
                        maxLength={BLOG_FIELD_LIMITS.seoTitle}
                        value={form.seoTitle}
                        aria-invalid={Boolean(fieldErrors.seoTitle) || undefined}
                        aria-describedby={fieldErrors.seoTitle ? "blog-seo-title-error" : undefined}
                        onChange={(event) => {
                          clearFieldError("seoTitle");
                          setForm((prev) => ({ ...prev, seoTitle: event.target.value }));
                        }}
                        placeholder={form.title || "Usa o título principal por padrão"}
                        className={cn(
                          INPUT_BASE_CLASS,
                          "mt-1 min-h-11 text-xs sm:min-h-9",
                          fieldErrors.seoTitle ? "border-destructive" : "border-border",
                        )}
                      />
                      {fieldErrors.seoTitle ? (
                        <p
                          id="blog-seo-title-error"
                          role="alert"
                          className="mt-1 text-xs font-medium text-destructive"
                        >
                          {fieldErrors.seoTitle}
                        </p>
                      ) : null}
                    </div>
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <label
                          htmlFor="blog-seo-description"
                          className="text-xs font-semibold text-foreground"
                        >
                          Descrição SEO
                        </label>
                        <span
                          className={cn(
                            "text-xs tabular-nums",
                            effectiveSeoDescription.length > 160
                              ? "font-semibold text-destructive"
                              : "text-muted-foreground",
                          )}
                        >
                          {effectiveSeoDescription.length}/160 ideal
                        </span>
                      </div>
                      <textarea
                        id="blog-seo-description"
                        rows={2}
                        maxLength={BLOG_FIELD_LIMITS.seoDescription}
                        value={form.seoDescription}
                        aria-invalid={Boolean(fieldErrors.seoDescription) || undefined}
                        aria-describedby={
                          fieldErrors.seoDescription ? "blog-seo-description-error" : undefined
                        }
                        onChange={(event) => {
                          clearFieldError("seoDescription");
                          setForm((prev) => ({ ...prev, seoDescription: event.target.value }));
                        }}
                        placeholder={form.excerpt || "Usa o resumo factual por padrão"}
                        className={cn(
                          INPUT_BASE_CLASS,
                          "mt-1 py-2 text-xs",
                          fieldErrors.seoDescription ? "border-destructive" : "border-border",
                        )}
                      />
                      {fieldErrors.seoDescription ? (
                        <p
                          id="blog-seo-description-error"
                          role="alert"
                          className="mt-1 text-xs font-medium text-destructive"
                        >
                          {fieldErrors.seoDescription}
                        </p>
                      ) : null}
                    </div>
                    <div className="rounded-lg bg-secondary/45 p-3 text-xs">
                      <p className="truncate font-semibold text-foreground">
                        {effectiveSeoTitle || "Título do artigo"} | {SITE_NAME}
                      </p>
                      <p className="mt-0.5 truncate font-mono text-xs text-muted-foreground">
                        {SITE_DOMAIN}/blog/{derivedSlug || "endereco-do-artigo"}
                      </p>
                      <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                        {effectiveSeoDescription ||
                          `Resumo editorial exibido nos buscadores para ${SITE_NAME}.`}
                      </p>
                    </div>
                  </div>
                </details>

                {/* Bloco 4: Lista progressiva e clicável de prontidão */}
                <div className="space-y-2 border-t border-border pt-4">
                  <p className="flex items-center gap-1.5 text-xs font-bold text-foreground">
                    {publishIssues.length === 0 ? (
                      <>
                        <CheckCircle2 className="size-4 text-saving" aria-hidden />
                        Pronto para publicar no /blog
                      </>
                    ) : (
                      <>
                        <AlertCircle
                          className={cn(
                            "size-4",
                            attemptedPublish ? "text-destructive" : "text-muted-foreground",
                          )}
                          aria-hidden
                        />
                        {attemptedPublish
                          ? `Faltam ${publishIssues.length} itens para publicar`
                          : `Requisitos para publicar (${publishIssues.length})`}
                      </>
                    )}
                  </p>
                  {publishIssues.length > 0 ? (
                    <ul className="space-y-1">
                      {publishIssues.map((issue) => (
                        <li key={issue.field}>
                          <button
                            type="button"
                            onClick={() => navigateToIssueField(issue.field)}
                            className={cn(
                              "flex min-h-10 w-full items-center rounded-md px-2 py-1 text-left text-xs underline-offset-2 hover:bg-secondary/60 hover:underline sm:min-h-8",
                              attemptedPublish
                                ? "font-medium text-destructive"
                                : "text-muted-foreground",
                            )}
                          >
                            • {issue.message}
                          </button>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-xs text-muted-foreground">
                      Todos os requisitos editoriais e de acessibilidade foram atendidos.
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Barra sticky de ações do editor */}
            <div className="sticky bottom-0 z-20 flex flex-wrap items-center justify-between gap-3 rounded-b-xl border-t border-border bg-card/95 px-5 py-3.5 backdrop-blur-sm">
              <p className="text-xs text-muted-foreground">
                {snapshot.operator.canPublish
                  ? "Como Gestor (Owner), você pode salvar rascunho ou publicar imediatamente."
                  : "Como Editor, você pode salvar rascunhos para revisão e publicação pelo Gestor."}
              </p>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={savingIntent !== null || isEditingLockedForEditor}
                  aria-busy={savingIntent === "draft"}
                  onClick={() => void handleSavePost("draft")}
                  className={SECONDARY_ACTION_CLASS}
                >
                  {savingIntent === "draft" ? (
                    <Loader2 className="size-3.5 animate-spin" aria-hidden />
                  ) : (
                    <FileText className="size-3.5" aria-hidden />
                  )}
                  Salvar rascunho
                </button>

                {snapshot.operator.canPublish ? (
                  <button
                    type="button"
                    disabled={savingIntent !== null}
                    aria-busy={savingIntent === "published"}
                    onClick={() => void handleSavePost("published")}
                    className={PRIMARY_ACTION_CLASS}
                  >
                    {savingIntent === "published" ? (
                      <Loader2 className="size-3.5 animate-spin" aria-hidden />
                    ) : (
                      <Send className="size-3.5" aria-hidden />
                    )}
                    {form.existingStatus === "published"
                      ? "Salvar e manter publicado"
                      : "Publicar no /blog"}
                  </button>
                ) : null}
              </div>
            </div>
          </section>
        ) : (
          /* Lista de artigos cadastrados (somente visível quando editor está fechado) */
          <section className="rounded-xl border border-border bg-card">
            <h2 className="sr-only">Lista de artigos</h2>
            <div className="flex flex-col gap-3 border-b border-border p-4 lg:flex-row lg:items-center lg:justify-between">
              <div
                role="group"
                aria-label="Filtrar artigos por status"
                className="flex flex-wrap gap-1.5"
              >
                {(
                  [
                    { id: "all", label: "Todos", count: tabCounts.all },
                    { id: "published", label: "Publicados", count: tabCounts.published },
                    { id: "draft", label: "Rascunhos", count: tabCounts.draft },
                    { id: "archived", label: "Arquivados", count: tabCounts.archived },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    aria-pressed={activeTab === tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={cn(
                      "inline-flex min-h-11 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-colors sm:min-h-9",
                      activeTab === tab.id
                        ? "bg-foreground text-background"
                        : "bg-secondary/75 text-foreground/85 hover:bg-secondary hover:text-foreground",
                    )}
                  >
                    <span>{tab.label}</span>
                    <span className="rounded bg-background/20 px-1.5 py-0.5 text-xs tabular-nums">
                      {tab.count}
                    </span>
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="relative min-w-[220px] flex-1 sm:w-72 sm:flex-initial">
                  <Search
                    className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                    aria-hidden
                  />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(event) => setSearchQuery(event.target.value)}
                    placeholder="Buscar por título, slug ou tag…"
                    aria-label="Buscar artigos cadastrados"
                    className={cn(
                      INPUT_BASE_CLASS,
                      "min-h-11 border-border pl-9 pr-3 text-xs sm:min-h-9",
                    )}
                  />
                </div>

                <div className="relative">
                  <select
                    aria-label="Filtrar por categoria"
                    value={categoryFilter}
                    onChange={(event) =>
                      setCategoryFilter(event.target.value as BlogCategoryId | "all")
                    }
                    className={cn(
                      INPUT_BASE_CLASS,
                      "min-h-11 appearance-none border-border pl-3 pr-8 text-xs font-medium sm:min-h-9",
                    )}
                  >
                    <option value="all">Todas as categorias</option>
                    {BLOG_CATEGORIES.map((category) => (
                      <option key={category.id} value={category.id}>
                        {category.label}
                      </option>
                    ))}
                  </select>
                  <ChevronDown
                    aria-hidden
                    className="pointer-events-none absolute right-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground"
                  />
                </div>

                <div className="relative">
                  <select
                    aria-label="Ordenar artigos"
                    value={sortBy}
                    onChange={(event) => setSortBy(event.target.value as AdminBlogSort)}
                    className={cn(
                      INPUT_BASE_CLASS,
                      "min-h-11 appearance-none border-border pl-3 pr-8 text-xs font-medium sm:min-h-9",
                    )}
                  >
                    <option value="recent_update">Última atualização</option>
                    <option value="recent_publish">Publicação mais recente</option>
                    <option value="title_asc">Título (A–Z)</option>
                  </select>
                  <ChevronDown
                    aria-hidden
                    className="pointer-events-none absolute right-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground"
                  />
                </div>
              </div>
            </div>

            {filteredPosts.length === 0 ? (
              <div className="px-6 py-12 text-center">
                <span
                  aria-hidden
                  className="mx-auto grid size-12 place-items-center rounded-xl bg-secondary text-muted-foreground"
                >
                  <BookOpenText className="size-5" />
                </span>
                <h3 className="mt-4 text-base font-bold text-foreground">
                  {posts.length === 0
                    ? "Nenhum artigo criado ainda"
                    : "Nenhum artigo encontrado com esses filtros"}
                </h3>
                <p className="mx-auto mt-1 max-w-md text-xs text-muted-foreground">
                  {posts.length === 0
                    ? "Comece criando o primeiro artigo do Manual do Liso. Rascunhos ficam privados até a publicação."
                    : "Limpe a busca ou troque de filtro para ver os demais artigos."}
                </p>
                <div className="mt-5 flex justify-center gap-2">
                  {posts.length === 0 ? (
                    <button
                      type="button"
                      onClick={openNewPostEditor}
                      className={PRIMARY_ACTION_CLASS}
                    >
                      <Plus className="size-3.5" aria-hidden />
                      Criar primeiro artigo
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setActiveTab("all");
                        setCategoryFilter("all");
                        setSearchQuery("");
                        setSortBy("recent_update");
                      }}
                      className={SECONDARY_ACTION_CLASS}
                    >
                      Limpar filtros
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <ul className="divide-y divide-border">
                {filteredPosts.map((post) => {
                  const isBusy = busyPostId === post.id;
                  const canDeleteDraft = post.status === "draft" && post.publishedAt === null;
                  const canEditPost =
                    snapshot.operator.canPublish ||
                    (post.status === "draft" && post.publishedAt === null);
                  const rowConfirm =
                    pendingRowAction?.post.id === post.id ? pendingRowAction.action : null;
                  const hasSecondaryMenu =
                    post.status === "published" ||
                    (snapshot.operator.canPublish && post.status !== "archived") ||
                    canDeleteDraft;
                  const menuOpen = openMenuPostId === post.id;

                  return (
                    <li key={post.id} className="p-4 sm:px-5">
                      <article className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                        <div className="min-w-0 flex-1 space-y-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={cn(
                                "inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-xs font-semibold ring-1 ring-inset",
                                STATUS_BADGE_CLASSES[post.status],
                              )}
                            >
                              <span
                                aria-hidden
                                className={cn(
                                  "size-1.5 rounded-full",
                                  STATUS_DOT_CLASSES[post.status],
                                )}
                              />
                              {getBlogStatusLabel(post.status)}
                            </span>
                            <span className="inline-flex items-center rounded-md bg-secondary px-2 py-0.5 text-xs font-medium text-foreground">
                              {BLOG_CATEGORY_BY_ID[post.category]?.label ?? post.category}
                            </span>
                            {post.featured ? (
                              <span className="inline-flex items-center gap-1 rounded-md bg-amber/20 px-2 py-0.5 text-xs font-semibold text-foreground ring-1 ring-inset ring-amber/40">
                                <Star className="size-3" aria-hidden />
                                Destaque
                              </span>
                            ) : null}
                            <span className="font-mono text-xs text-muted-foreground">
                              /blog/{post.slug}
                            </span>
                          </div>

                          <h3 className="text-[15px] font-bold leading-snug text-foreground">
                            {post.title}
                          </h3>

                          {post.excerpt ? (
                            <p className="line-clamp-2 max-w-3xl text-xs leading-relaxed text-muted-foreground">
                              {post.excerpt}
                            </p>
                          ) : null}

                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                            <span>Por {post.authorName || "Sem autor"}</span>
                            {(() => {
                              const mins =
                                estimateReadingTimeMinutes(post.contentMarkdown) ||
                                post.readingTimeMinutes;
                              return mins > 0 ? (
                                <span className="inline-flex items-center gap-1">
                                  <Clock3 className="size-3.5" aria-hidden />
                                  {mins} min
                                </span>
                              ) : null;
                            })()}
                            <span>Revisão {post.version}</span>
                            {post.publishedAt ? (
                              <span>Publicado em {formatDateBR(post.publishedAt)}</span>
                            ) : (
                              <span>Atualizado em {formatDateBR(post.updatedAt)}</span>
                            )}
                          </div>
                        </div>

                        {/* No máximo 2 ações diretas + menu Mais ações */}
                        <div className="flex flex-wrap items-center gap-2 lg:shrink-0">
                          {canEditPost ? (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => openEditPostEditor(post)}
                              className={SECONDARY_ACTION_CLASS}
                            >
                              <Edit3 className="size-3.5" aria-hidden />
                              Editar
                            </button>
                          ) : null}

                          {snapshot.operator.canPublish && post.status !== "published" ? (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => requestRowAction(post, "publish")}
                              className={PRIMARY_ACTION_CLASS}
                            >
                              {isBusy ? (
                                <Loader2 className="size-3.5 animate-spin" aria-hidden />
                              ) : (
                                <Send className="size-3.5" aria-hidden />
                              )}
                              Publicar
                            </button>
                          ) : null}

                          {hasSecondaryMenu ? (
                            <div className="relative" data-blog-row-menu>
                              <button
                                type="button"
                                disabled={isBusy}
                                aria-haspopup="menu"
                                aria-expanded={menuOpen}
                                aria-label={`Mais ações para ${post.title}`}
                                onClick={() =>
                                  setOpenMenuPostId((prev) => (prev === post.id ? null : post.id))
                                }
                                className={SECONDARY_ACTION_CLASS}
                              >
                                <MoreHorizontal className="size-4" aria-hidden />
                                Mais ações
                              </button>

                              {menuOpen ? (
                                <div
                                  role="menu"
                                  aria-label={`Ações para ${post.title}`}
                                  className="absolute right-0 top-full z-30 mt-1.5 min-w-48 rounded-lg border border-border bg-popover p-1.5 shadow-lg"
                                >
                                  {post.status === "published" ? (
                                    <a
                                      role="menuitem"
                                      href={`/blog/${post.slug}`}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      onClick={() => setOpenMenuPostId(null)}
                                      className="flex min-h-10 w-full items-center justify-between gap-2 rounded-md px-2.5 text-xs font-medium text-popover-foreground hover:bg-secondary sm:min-h-8"
                                    >
                                      <span>Ver no blog</span>
                                      <ArrowUpRight className="size-3.5" aria-hidden />
                                    </a>
                                  ) : null}

                                  {snapshot.operator.canPublish && post.status === "published" ? (
                                    <button
                                      type="button"
                                      role="menuitem"
                                      onClick={() => requestRowAction(post, "unpublish")}
                                      className="flex min-h-10 w-full items-center gap-2 rounded-md px-2.5 text-left text-xs font-medium text-popover-foreground hover:bg-secondary sm:min-h-8"
                                    >
                                      <RotateCcw className="size-3.5" aria-hidden />
                                      Despublicar
                                    </button>
                                  ) : null}

                                  {snapshot.operator.canPublish ? (
                                    <button
                                      type="button"
                                      role="menuitem"
                                      onClick={() => requestRowAction(post, "archive")}
                                      className="flex min-h-10 w-full items-center gap-2 rounded-md px-2.5 text-left text-xs font-medium text-destructive hover:bg-destructive/10 sm:min-h-8"
                                    >
                                      <Archive className="size-3.5" aria-hidden />
                                      Arquivar
                                    </button>
                                  ) : null}

                                  {canDeleteDraft ? (
                                    <button
                                      type="button"
                                      role="menuitem"
                                      onClick={() => requestRowAction(post, "delete")}
                                      className="flex min-h-10 w-full items-center gap-2 rounded-md px-2.5 text-left text-xs font-medium text-destructive hover:bg-destructive/10 sm:min-h-8"
                                    >
                                      <Trash2 className="size-3.5" aria-hidden />
                                      Excluir rascunho
                                    </button>
                                  ) : null}
                                </div>
                              ) : null}
                            </div>
                          ) : null}
                        </div>
                      </article>

                      {/* Barra de confirmação contextual antes de alterar visibilidade pública ou excluir */}
                      {rowConfirm ? (
                        <div
                          role="alert"
                          className={cn(
                            "mt-3 flex flex-wrap items-center justify-between gap-3 rounded-lg border px-3.5 py-2.5 text-xs",
                            rowConfirm === "publish"
                              ? "border-saving/35 bg-saving/10 text-foreground"
                              : "border-destructive/35 bg-destructive/10 text-foreground",
                          )}
                        >
                          <p className="font-medium">
                            {rowConfirm === "publish"
                              ? `Publicar "${post.title}" agora? O artigo ficará visível imediatamente em /blog/${post.slug}.`
                              : rowConfirm === "unpublish"
                                ? `Retirar "${post.title}" do ar? O endereço /blog/${post.slug} deixará de exibir este artigo até nova publicação.`
                                : rowConfirm === "archive"
                                  ? `Arquivar "${post.title}"? O artigo sairá do /blog e do sitemap, mantendo histórico no painel.`
                                  : `Excluir permanentemente o rascunho "${post.title}"? Esta ação não pode ser desfeita.`}
                          </p>
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => setPendingRowAction(null)}
                              className={SECONDARY_ACTION_CLASS}
                            >
                              Cancelar
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => {
                                if (rowConfirm === "delete") {
                                  void executeDeleteDraft(post);
                                } else if (rowConfirm === "publish") {
                                  void executeQuickStatusChange(post, "published");
                                } else if (rowConfirm === "unpublish") {
                                  void executeQuickStatusChange(post, "draft");
                                } else {
                                  void executeQuickStatusChange(post, "archived");
                                }
                              }}
                              className={
                                rowConfirm === "publish"
                                  ? PRIMARY_ACTION_CLASS
                                  : "inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg bg-destructive px-3.5 text-xs font-semibold text-destructive-foreground hover:opacity-95 disabled:opacity-50 sm:min-h-9"
                              }
                            >
                              {isBusy ? (
                                <Loader2 className="size-3.5 animate-spin" aria-hidden />
                              ) : null}
                              {rowConfirm === "publish"
                                ? "Confirmar publicação"
                                : rowConfirm === "unpublish"
                                  ? "Confirmar retorno a rascunho"
                                  : rowConfirm === "archive"
                                    ? "Confirmar arquivamento"
                                    : "Sim, excluir"}
                            </button>
                          </div>
                        </div>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        )}
      </div>
    </AdminShell>
  );
}
