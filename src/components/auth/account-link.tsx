import { useAccount } from "@/hooks/use-account";
import { UserRound } from "lucide-react";

export function AccountLink({
  className,
  authenticatedClassName,
  onClick,
}: {
  className?: string;
  authenticatedClassName?: string;
  onClick?: () => void;
}) {
  const account = useAccount();
  const isAuthenticated = Boolean(account.data?.user);

  return (
    <a
      className={isAuthenticated ? (authenticatedClassName ?? className) : className}
      href={isAuthenticated ? "/minha-conta" : "/entrar"}
      onClick={onClick}
    >
      {isAuthenticated ? (
        <UserRound className="h-4 w-4 shrink-0" strokeWidth={1.9} aria-hidden />
      ) : null}
      <span>{account.isPending ? "Conta" : isAuthenticated ? "Minha conta" : "Entrar"}</span>
    </a>
  );
}
