import { createFileRoute, redirect } from "@tanstack/react-router";

import { AdminLoginView } from "@/components/admin/admin-login-view";
import { buildNoIndexHead } from "@/lib/seo";
import { getAdminLoginState } from "@/services/admin-service";

export const Route = createFileRoute("/admin_/login")({
  head: () => buildNoIndexHead("Entrar no painel"),
  beforeLoad: async () => {
    const loginState = await getAdminLoginState();
    if (loginState.authenticated && loginState.authorized) {
      throw redirect({ to: "/admin" });
    }
    return { loginState };
  },
  component: AdminLoginRoute,
});

function AdminLoginRoute() {
  const { loginState } = Route.useRouteContext();
  return <AdminLoginView loginState={loginState} />;
}
