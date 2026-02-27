import React, { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";

export const Login: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { signIn, session, error, loading: authLoading } = useAuth();

  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState("");
  const [formLoading, setFormLoading] = useState(false);

  useEffect(() => {
    if (authLoading) return;
    if (session) {
      const redirectTo = (location.state as any)?.from?.pathname ?? "/dashboard";
      navigate(redirectTo, { replace: true });
    }
  }, [session, location.state, navigate, authLoading]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!email || !senha) {
      setErro("Preencha email e senha.");
      return;
    }

    setErro("");
    setFormLoading(true);
    const ok = await signIn(email, senha);
    setFormLoading(false);

    if (!ok) {
      setErro(error ?? "Não foi possível entrar. Confira suas credenciais.");
      return;
    }

    const redirectTo = (location.state as any)?.from?.pathname ?? "/dashboard";
    navigate(redirectTo, { replace: true });
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex items-center justify-center p-6">
      <div className="w-full max-w-4xl overflow-hidden rounded-xl border border-border/50 card-gradient">
        <div className="grid grid-cols-1 md:grid-cols-2">
          <div className="min-h-[220px] bg-secondary/20 p-6 md:min-h-[520px] md:p-8 flex items-center justify-center">
            <div className="flex h-28 w-28 items-center justify-center rounded-xl border border-border bg-secondary/30 text-3xl font-bold text-foreground">
              SG
            </div>
          </div>

          <div className="p-6 md:p-10 space-y-6">
            <div>
              <h1 className="text-2xl font-bold">Bem-vindo</h1>
              <p className="text-sm text-muted-foreground">
                Faça login para acessar o sistema.
              </p>
            </div>

            <form className="space-y-4" onSubmit={handleSubmit}>
              {/* Usuário */}
              <div className="space-y-1">
                <label className="text-sm text-muted-foreground">
                  Email
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className={`w-full rounded-md border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2
                    ${
                      !email && erro
                        ? "border-red-500 focus:ring-red-500"
                        : "border-border focus:ring-ring"
                    }`}
                  placeholder="Digite seu email"
                  autoComplete="email"
                />
              </div>

              {/* Senha */}
              <div className="space-y-1">
                <label className="text-sm text-muted-foreground">
                  Senha
                </label>
                <input
                  type="password"
                  value={senha}
                  onChange={(e) => setSenha(e.target.value)}
                  className={`w-full rounded-md border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2
                    ${
                      !senha && erro
                        ? "border-red-500 focus:ring-red-500"
                        : "border-border focus:ring-ring"
                    }`}
                  placeholder="Digite sua senha"
                  autoComplete="current-password"
                />
              </div>

              {/* Aviso estético */}
              {erro && (
                <p className="text-sm text-red-500 bg-red-500/10 px-3 py-2 rounded-md">
                  ⚠️ {erro}
                </p>
              )}

              <Button type="submit" className="w-full" disabled={formLoading}>
                {formLoading ? "Entrando..." : "Entrar no sistema"}
              </Button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};
