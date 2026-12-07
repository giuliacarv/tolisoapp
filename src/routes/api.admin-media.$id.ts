import { createFileRoute } from "@tanstack/react-router";
import { requireAdminOperator } from "@/services/admin-auth.server";
import { adminDatabaseClient } from "@/services/admin-repository.server";
import { readOperationsState } from "@/services/admin-store.server";

export const Route = createFileRoute("/api/admin-media/$id")({
  server: {
    handlers: {
      GET: async ({ params }) => {
        const headers = {
          "Cache-Control": "private, no-store",
          "Referrer-Policy": "no-referrer",
          "X-Content-Type-Options": "nosniff",
        };
        try {
          await requireAdminOperator();
          const media = (await readOperationsState()).media.find((item) => item.id === params.id);
          if (!media?.objectPath)
            return new Response("Imagem não encontrada.", { status: 404, headers });
          const { data, error } = await adminDatabaseClient()
            .storage.from("catalog-editorial")
            .download(media.objectPath);
          if (error || !data) return new Response("Imagem indisponível.", { status: 404, headers });
          return new Response(data, { headers: { ...headers, "Content-Type": media.mimeType } });
        } catch {
          return new Response("Acesso negado.", { status: 403, headers });
        }
      },
    },
  },
});
