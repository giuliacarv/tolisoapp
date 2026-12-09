import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useFormContext } from "react-hook-form";
import { Eye, EyeOff } from "lucide-react";
import { authInput, authLink } from "@/components/auth/auth-shell";
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import type { RegistrationFormValues } from "@/domain/account";

export function SignUpFields() {
  const form = useFormContext<RegistrationFormValues>();
  const [showPassword, setShowPassword] = useState(false);
  return (
    <>
      {" "}
      <FormField
        control={form.control}
        name="fullName"
        render={({ field }) => (
          <FormItem>
            <FormLabel className="text-fluid-xs font-medium text-foreground">Seu nome</FormLabel>
            <FormControl>
              <Input
                {...field}
                autoComplete="name"
                placeholder="Como você quer ser chamado?"
                maxLength={100}
                className={authInput}
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
      <FormField
        control={form.control}
        name="email"
        render={({ field }) => (
          <FormItem>
            <FormLabel className="text-fluid-xs font-medium text-foreground">E-mail</FormLabel>
            <FormControl>
              <Input
                {...field}
                type="email"
                inputMode="email"
                autoComplete="email"
                placeholder="voce@email.com"
                maxLength={255}
                className={authInput}
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
      <FormField
        control={form.control}
        name="password"
        render={({ field }) => (
          <FormItem>
            <FormLabel className="text-fluid-xs font-medium text-foreground">Senha</FormLabel>
            <div className="relative">
              <FormControl>
                <Input
                  {...field}
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  placeholder="Pelo menos 8 caracteres"
                  maxLength={128}
                  className={cn(authInput, "pr-12")}
                />
              </FormControl>
              <button
                type="button"
                onClick={() => setShowPassword((value) => !value)}
                aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
                aria-pressed={showPassword}
                className="absolute inset-y-0 right-0 grid w-11 place-items-center rounded-r-2xl text-muted-foreground transition-colors duration-200 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                {showPassword ? (
                  <EyeOff className="size-4" strokeWidth={1.75} aria-hidden />
                ) : (
                  <Eye className="size-4" strokeWidth={1.75} aria-hidden />
                )}
              </button>
            </div>
            <FormMessage />
          </FormItem>
        )}
      />
      <FormField
        control={form.control}
        name="confirmPassword"
        render={({ field }) => (
          <FormItem>
            <FormLabel className="text-fluid-xs font-medium text-foreground">
              Confirmar senha
            </FormLabel>
            <FormControl>
              <Input
                {...field}
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                placeholder="Repita a senha"
                maxLength={128}
                className={authInput}
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
      <FormField
        control={form.control}
        name="acceptTerms"
        render={({ field }) => (
          <FormItem className="space-y-2">
            <div className="flex items-start gap-3">
              <FormControl>
                <input
                  type="checkbox"
                  name={field.name}
                  ref={field.ref}
                  onBlur={field.onBlur}
                  checked={field.value}
                  onChange={(event) => field.onChange(event.target.checked)}
                  className="mt-1 size-5 shrink-0 cursor-pointer accent-primary focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
                />
              </FormControl>
              <FormLabel className="min-h-11 cursor-pointer text-sm font-normal leading-relaxed text-foreground">
                Li e aceito os termos de uso e a política de privacidade do pescapromo.com.
              </FormLabel>
            </div>
            <p className="flex flex-wrap gap-x-4 text-sm">
              <Link to="/termos" className={authLink}>
                Ler termos de uso
              </Link>
              <Link to="/privacidade" className={authLink}>
                Ler política de privacidade
              </Link>
            </p>
            <FormMessage />
          </FormItem>
        )}
      />
    </>
  );
}
