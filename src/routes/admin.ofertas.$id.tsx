/**
 * ROTA DO EDITOR INTELIGENTE DE OFERTA (`/admin/ofertas/$id`)
 * ---------------------------------------------------------------------------
 * Conecta o `OfferEditor` às funções de servidor, com salvamento seguro,
 * controle otimista de versão, revisão, publicação atômica idempotente e
 * fluxo contínuo "Salvar e próximo".
 */

import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";

import { useAdminOutlet } from "@/components/admin/admin-context";
import { AdminShell } from "@/components/admin/admin-shell";
import { OfferEditor } from "@/components/admin/offer-editor";
import {
  duplicateOfferDraft,
  enrichDraftMissingFields,
  publishOfferDraft,
  reviewOfferDraft,
  saveOfferDraft,
  uploadAdminMedia,
} from "@/services/admin-service";

export const Route = createFileRoute("/admin/ofertas/$id")({
  component: AdminOfferEditorRoute,
});

function AdminOfferEditorRoute() {
  const { id } = Route.useParams();
  const { snapshot, refresh, onSwitchLocalPersona, switchingPersona } = useAdminOutlet();
  const navigate = useNavigate();

  const draft = snapshot.drafts.find((d) => d.id === id) ?? null;

  if (!draft) {
    return (
      <AdminShell
        operator={snapshot.operator}
        metrics={snapshot.metrics}
        onSwitchLocalPersona={onSwitchLocalPersona}
        switchingPersona={switchingPersona}
        title="Rascunho não encontrado"
        subtitle="O cadastro solicitado não existe ou foi arquivado."
      >
        <div className="rounded-lg border border-border bg-card p-6 shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
          <p className="text-sm text-muted-foreground">
            Não encontramos um rascunho com o identificador <code className="font-mono">{id}</code>.
          </p>
          <div className="mt-4 flex gap-2">
            <Link
              to="/admin/ofertas"
              className="inline-flex min-h-9 items-center rounded-lg bg-primary px-4 text-xs font-semibold text-primary-foreground"
            >
              Voltar para ofertas
            </Link>
            <Link
              to="/admin/captura"
              className="inline-flex min-h-9 items-center rounded-lg border border-border bg-card px-4 text-xs font-semibold text-foreground"
            >
              Ir para captura
            </Link>
          </div>
        </div>
      </AdminShell>
    );
  }

  const existingPublicOffer = draft.publicId
    ? (snapshot.publishedOffers.find((o) => o.id === draft.publicId) ?? null)
    : null;

  const pendingDrafts = snapshot.drafts.filter(
    (d) => d.id !== draft.id && d.status !== "archived" && d.status !== "published",
  );
  const nextDraft = pendingDrafts[0] ?? null;

  return (
    <AdminShell
      operator={snapshot.operator}
      metrics={snapshot.metrics}
      onSwitchLocalPersona={onSwitchLocalPersona}
      switchingPersona={switchingPersona}
      title="Cadastro inteligente"
      subtitle="Preencha ou corrija apenas o necessário, confira na prévia privada e publique com segurança."
      actions={
        <Link
          to="/admin/ofertas"
          className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-border bg-card px-3 text-xs font-semibold text-foreground hover:bg-secondary/70"
        >
          <ArrowLeft className="size-3.5" aria-hidden />
          Voltar à fila
        </Link>
      }
    >
      <OfferEditor
        key={draft.id}
        draft={draft}
        existingPublicOffer={existingPublicOffer}
        stores={snapshot.stores}
        categories={snapshot.categories}
        canonicalProducts={snapshot.canonicalProducts}
        operator={snapshot.operator}
        distributionSettings={snapshot.workspaceSettings.distribution}
        defaultOfferExpiryDays={snapshot.workspaceSettings.editorial.defaultOfferExpiryDays}
        hasNextInQueue={Boolean(nextDraft)}
        onReload={() => void refresh()}
        onSave={async (input) => {
          const res = await saveOfferDraft({
            data: {
              id: draft.id,
              expectedVersion: input.expectedVersion,
              observedEditingMs: input.observedEditingMs,
              saveWithoutAffiliateGeneration: input.saveWithoutAffiliateGeneration,
              payload: input.payload,
              resolvedConflictFields: input.resolvedConflictFields,
              acceptedAiFields: input.acceptedAiFields,
              rejectedAiFields: input.rejectedAiFields,
              catalogProductId: input.catalogProductId,
            },
          });
          if (res.kind !== "ok") {
            return { ok: false, kind: res.kind, message: res.message };
          }
          // The mutation response confirms persistence even if the subsequent read fails.
          // The layout keeps the editor mounted and offers a separate reload action.
          await refresh().catch(() => {});
          return { ok: true, draft: res.data };
        }}
        onSaveAndNext={
          nextDraft
            ? async () => {
                await navigate({ to: "/admin/ofertas/$id", params: { id: nextDraft.id } });
              }
            : undefined
        }
        onConfirmReview={async (input) => {
          const res = await reviewOfferDraft({
            data: {
              draftId: draft.id,
              expectedVersion: draft.version,
              sourceUrl: input.sourceUrl,
              permissionReference: input.permissionReference,
              checks: input.checks,
              notes: input.notes,
              observedReviewMs: input.observedReviewMs,
            },
          });
          if (res.kind !== "ok") return { ok: false, message: res.message };
          await refresh();
          return { ok: true };
        }}
        onPublish={async () => {
          const requestId = `pub-${draft.id}-v${draft.version}-${Date.now()}`;
          const res = await publishOfferDraft({
            data: {
              draftId: draft.id,
              expectedDraftVersion: draft.version,
              expectedPublicVersion: existingPublicOffer?.publicVersion ?? null,
              requestId,
            },
          });
          if (res.kind !== "ok") return { ok: false, message: res.message };
          await refresh(true);
          return { ok: true };
        }}
        onReextractMissing={async () => {
          const res = await enrichDraftMissingFields({
            data: { draftId: draft.id, useAi: false },
          });
          if (res.kind !== "ok") return { ok: false, message: res.message };
          await refresh();
          return { ok: true, message: res.data.message };
        }}
        onRunAiEnrichment={async () => {
          const res = await enrichDraftMissingFields({
            data: { draftId: draft.id, useAi: true },
          });
          if (res.kind !== "ok") return { ok: false, message: res.message };
          await refresh();
          return { ok: true, message: res.data.message };
        }}
        onDuplicate={async () => {
          const res = await duplicateOfferDraft({ data: { sourceDraftId: draft.id } });
          if (res.kind === "ok") {
            await refresh();
            await navigate({ to: "/admin/ofertas/$id", params: { id: res.data.id } });
          }
        }}
        onUploadMedia={async (input) => {
          const res = await uploadAdminMedia({
            data: {
              draftId: draft.id,
              base64Data: input.base64Data,
              declaredMimeType: input.declaredMimeType,
              altText: input.altText,
            },
          });
          if (res.kind !== "ok") return { ok: false, message: res.message };
          return { ok: true, url: res.data.dataUrlOrPublicUrl };
        }}
      />
    </AdminShell>
  );
}
