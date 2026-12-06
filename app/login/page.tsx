import Image from "next/image";
import { Button } from "../_components/ui/button";
import { LogInIcon } from "lucide-react";
import { SignInButton } from "@clerk/nextjs";
import { redirect } from "next/navigation";
import { getAuthProviderName, getCurrentUserId } from "../_lib/auth";
import { LOCAL_USERS } from "../_lib/auth/local-users";
import { signInLocal } from "./_actions/local-auth";

const LoginPage = async () => {
  const userId = await getCurrentUserId();
  if (userId) {
    redirect("/");
  }
  return (
    <div className="grid h-full grid-cols-2">
      {/* ESQUERDA */}
      <div className="mx-auto flex h-full max-w-[550px] flex-col justify-center p-8">
        <Image
          src="/logo.svg"
          width={173}
          height={39}
          alt="Finance AI"
          className="mb-8"
        />
        <h1 className="mb-3 text-4xl font-bold">Bem-vindo</h1>
        <p className="mb-8 text-muted-foreground">
          A Finance AI é uma plataforma de gestão financeira que utiliza IA para
          monitorar suas movimentações, e oferecer insights personalizados,
          facilitando o controle do seu orçamento.
        </p>
        {getAuthProviderName() === "local" ? (
          <div className="space-y-3">
            <p className="text-sm text-yellow-500">
              Autenticação local (somente desenvolvimento/testes). Escolha um
              usuário de teste:
            </p>
            {LOCAL_USERS.map((user) => (
              <form key={user.id} action={signInLocal}>
                <input type="hidden" name="userId" value={user.id} />
                <Button type="submit" variant="outline" className="w-full">
                  <LogInIcon className="mr-2" />
                  Entrar como {user.name}
                  {user.subscriptionPlan === "premium" ? " (premium)" : ""}
                </Button>
              </form>
            ))}
          </div>
        ) : (
          <SignInButton>
            <Button variant="outline">
              <LogInIcon className="mr-2" />
              Fazer login ou criar conta
            </Button>
          </SignInButton>
        )}
      </div>
      {/* DIREITA */}
      <div className="relative h-full w-full">
        <Image
          src="/login.png"
          alt="Faça login"
          fill
          className="object-cover"
        />
      </div>
    </div>
  );
};

export default LoginPage;
