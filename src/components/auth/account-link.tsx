import { useAccount } from "@/hooks/use-account";

export function AccountLink({ className, onClick }: { className?: string; onClick?: () => void }) {
  const account = useAccount();
  return (
    <a
      className={className}
      href={account.data?.user ? "/minha-conta" : "/entrar"}
      onClick={onClick}
    >
      {account.isPending ? "Conta" : account.data?.user ? "Minha conta" : "Entrar"}
    </a>
  );
}
