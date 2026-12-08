/**
 * GESTÃO DE IMAGENS AUTORIZADAS E GALERIA — EDITOR DE OFERTAS
 * ---------------------------------------------------------------------------
 * Permite definir imagem principal, adicionar imagens por URL HTTPS autorizada,
 * fazer upload seguro (JPEG/PNG/WebP até 5 MB validado no servidor), reordenar
 * galeria, informar texto alternativo e confirmar direitos de uso editorial.
 */

import { useRef, useState } from "react";
import { ArrowLeft, ArrowRight, CheckCircle2, ImagePlus, Star, Trash2, Upload } from "lucide-react";

import { isAllowedImageUrl } from "@/domain/admin/offer-validation";
import { cn } from "@/lib/utils";

interface MediaManagerProps {
  readonly imageUrl: string;
  readonly imageAlt: string;
  readonly imageRightsConfirmed: boolean;
  readonly gallery: readonly string[];
  readonly onChange: (patch: {
    imageUrl?: string;
    imageAlt?: string;
    imageRightsConfirmed?: boolean;
    gallery?: string[];
  }) => void;
  readonly onUploadFile?: (input: {
    base64Data: string;
    declaredMimeType: string;
    altText: string;
  }) => Promise<{ ok: true; url: string } | { ok: false; message: string }>;
}

export function MediaManager({
  imageUrl,
  imageAlt,
  imageRightsConfirmed,
  gallery,
  onChange,
  onUploadFile,
}: MediaManagerProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [newUrl, setNewUrl] = useState("");
  const [feedback, setFeedback] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const [uploading, setUploading] = useState(false);

  const allImages = [
    ...(imageUrl.trim() ? [imageUrl.trim()] : []),
    ...gallery.filter((u) => u.trim() && u.trim() !== imageUrl.trim()),
  ];

  function handleAddUrl() {
    const trimmed = newUrl.trim();
    if (!trimmed) return;
    if (!isAllowedImageUrl(trimmed)) {
      setFeedback({
        kind: "error",
        text: "Informe uma URL de imagem HTTPS válida (sem espaços ou credenciais).",
      });
      return;
    }
    if (!imageUrl.trim()) {
      onChange({ imageUrl: trimmed });
    } else if (!allImages.includes(trimmed)) {
      onChange({ gallery: [...gallery, trimmed].slice(0, 8) });
    }
    setNewUrl("");
    setFeedback({ kind: "ok", text: "Imagem adicionada à galeria." });
  }

  async function handleFileSelected(file: File | undefined) {
    if (!file || !onUploadFile) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setFeedback({
        kind: "error",
        text: "Formato não permitido. Envie apenas JPEG, PNG ou WebP (SVG/HTML são bloqueados).",
      });
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setFeedback({
        kind: "error",
        text: "Arquivo maior que 5 MB. Reduza a imagem antes do envio.",
      });
      return;
    }

    setUploading(true);
    setFeedback(null);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result ?? ""));
        reader.onerror = () => reject(new Error("Falha ao ler arquivo local."));
        reader.readAsDataURL(file);
      });

      const result = await onUploadFile({
        base64Data: dataUrl,
        declaredMimeType: file.type,
        altText: imageAlt,
      });

      if (!result.ok) {
        setFeedback({ kind: "error", text: result.message });
        return;
      }

      if (!imageUrl.trim()) {
        onChange({ imageUrl: result.url });
      } else {
        onChange({ gallery: [...gallery, result.url].slice(0, 8) });
      }
      setFeedback({ kind: "ok", text: "Imagem validada e enviada com sucesso." });
    } catch (err) {
      setFeedback({
        kind: "error",
        text: err instanceof Error ? err.message : "Erro ao processar o upload.",
      });
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  function promoteToMain(url: string) {
    const others = allImages.filter((item) => item !== url);
    onChange({ imageUrl: url, gallery: others });
  }

  function removeImage(url: string) {
    const remaining = allImages.filter((item) => item !== url);
    onChange({
      imageUrl: remaining[0] ?? "",
      gallery: remaining.slice(1),
    });
  }

  function moveGalleryItem(indexInAll: number, direction: -1 | 1) {
    const target = indexInAll + direction;
    if (target < 0 || target >= allImages.length) return;
    const copy = [...allImages];
    [copy[indexInAll], copy[target]] = [copy[target], copy[indexInAll]];
    onChange({
      imageUrl: copy[0] ?? "",
      gallery: copy.slice(1),
    });
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-2">
        <div className="min-w-0 basis-full sm:min-w-48 sm:flex-1 sm:basis-auto">
          <label htmlFor="admin-media-url" className="block text-xs font-semibold text-foreground">
            Adicionar imagem por URL HTTPS autorizada
          </label>
          <input
            id="admin-media-url"
            type="url"
            value={newUrl}
            onChange={(e) => setNewUrl(e.target.value)}
            placeholder="https://..."
            className="mt-1 h-10 w-full rounded-lg border border-input bg-card px-3 text-sm text-foreground"
          />
        </div>
        <button
          type="button"
          onClick={handleAddUrl}
          className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-border bg-card px-3.5 text-xs font-semibold text-foreground hover:bg-secondary/70"
        >
          <ImagePlus className="size-4" aria-hidden />
          Adicionar URL
        </button>
        {onUploadFile ? (
          <>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={(e) => void handleFileSelected(e.target.files?.[0])}
            />
            <button
              type="button"
              disabled={uploading}
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-secondary px-3.5 text-xs font-semibold text-foreground hover:bg-secondary/80"
            >
              <Upload className="size-4" aria-hidden />
              {uploading ? "Validando…" : "Enviar arquivo"}
            </button>
          </>
        ) : null}
      </div>

      {feedback ? (
        <p
          role={feedback.kind === "error" ? "alert" : "status"}
          className={cn(
            "rounded-lg px-3 py-2 text-xs font-semibold",
            feedback.kind === "error"
              ? "bg-destructive/10 text-destructive"
              : "bg-saving/10 text-saving",
          )}
        >
          {feedback.text}
        </p>
      ) : null}

      {allImages.length > 0 ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {allImages.map((url, idx) => {
            const isMain = idx === 0;
            return (
              <div
                key={`${url}-${idx}`}
                className={cn(
                  "overflow-hidden rounded-lg border bg-background p-2",
                  isMain ? "border-primary ring-1 ring-primary/30" : "border-border",
                )}
              >
                <div className="relative aspect-[4/3] overflow-hidden rounded-lg bg-secondary">
                  <img
                    src={url}
                    alt={imageAlt || `Imagem ${idx + 1}`}
                    className="h-full w-full object-cover"
                  />
                  {isMain ? (
                    <span className="absolute left-1.5 top-1.5 inline-flex items-center gap-1 rounded-full bg-primary px-2 py-0.5 text-[0.65rem] font-semibold text-primary-foreground">
                      <Star className="size-3" aria-hidden />
                      Principal
                    </span>
                  ) : null}
                </div>
                <div className="mt-2 flex items-center justify-between gap-1">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveGalleryItem(idx, -1)}
                      aria-label="Mover imagem para a esquerda"
                      className="grid size-7 place-items-center rounded-lg border border-border bg-card text-foreground disabled:opacity-40"
                    >
                      <ArrowLeft className="size-3.5" aria-hidden />
                    </button>
                    <button
                      type="button"
                      disabled={idx === allImages.length - 1}
                      onClick={() => moveGalleryItem(idx, 1)}
                      aria-label="Mover imagem para a direita"
                      className="grid size-7 place-items-center rounded-lg border border-border bg-card text-foreground disabled:opacity-40"
                    >
                      <ArrowRight className="size-3.5" aria-hidden />
                    </button>
                  </div>
                  <div className="flex items-center gap-1">
                    {!isMain ? (
                      <button
                        type="button"
                        onClick={() => promoteToMain(url)}
                        className="rounded-lg border border-border bg-card px-2 py-1 text-[0.6875rem] font-semibold text-foreground hover:bg-secondary/70"
                      >
                        Usar principal
                      </button>
                    ) : null}
                    <button
                      type="button"
                      onClick={() => removeImage(url)}
                      aria-label="Remover imagem"
                      className="grid size-7 place-items-center rounded-lg border border-border bg-card text-destructive hover:bg-destructive/10"
                    >
                      <Trash2 className="size-3.5" aria-hidden />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="rounded-lg border border-dashed border-border bg-secondary/40 px-4 py-6 text-center text-xs text-muted-foreground">
          Nenhuma imagem selecionada ainda. Cole uma URL HTTPS autorizada ou envie um arquivo JPEG,
          PNG ou WebP (até 5 MB).
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor="admin-media-alt" className="block text-xs font-semibold text-foreground">
            Descrição alternativa (acessibilidade)
          </label>
          <input
            id="admin-media-alt"
            type="text"
            value={imageAlt}
            onChange={(e) => onChange({ imageAlt: e.target.value })}
            placeholder="Ex.: Fone Bluetooth preto dobrável com estojo"
            className="mt-1 h-10 w-full rounded-lg border border-input bg-card px-3 text-sm text-foreground"
          />
        </div>
        <div className="flex items-end">
          <label className="flex min-h-9 w-full cursor-pointer items-center gap-2.5 rounded-lg border border-border bg-background px-3 py-2 text-xs font-semibold text-foreground">
            <input
              type="checkbox"
              checked={imageRightsConfirmed}
              onChange={(e) => onChange({ imageRightsConfirmed: e.target.checked })}
              className="size-4 accent-[var(--sol)]"
            />
            <CheckCircle2 className="size-4 shrink-0 text-saving" aria-hidden />
            <span>Confirmo que a imagem tem permissão de uso editorial</span>
          </label>
        </div>
      </div>
    </div>
  );
}
