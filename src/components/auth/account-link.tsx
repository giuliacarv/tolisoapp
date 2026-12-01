import { useAccount } from "@/hooks/use-account";

export function AccountLink({ className }: { className?: string }) {
  const account = useAccount();
  return (
    <a className={className} href={account.data?.user ? "/minha-conta" : "/entrar"}>
      {account.isPending ? "Conta" : account.data?.user ? "Minha conta" : "Entrar"}
    </a>
  );
}
