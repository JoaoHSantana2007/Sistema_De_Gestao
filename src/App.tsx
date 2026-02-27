import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate, useLocation } from "react-router-dom";
import { AppProvider } from "@/contexts/AppContext";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import { Layout } from "@/components/Layout";
import { Dashboard } from "@/pages/Dashboard";
import { Estoque } from "@/pages/Estoque";
import { Financeiro } from "@/pages/Financeiro";
import { Vendas } from "@/pages/Vendas";
import { Vendedores } from "@/pages/Vendedores";
import { Fabricantes } from "@/pages/Fabricantes";
import { Locais } from "@/pages/Locais";
import { Login } from "@/pages/Login";
import { HistoricoFinanceiro } from "@/pages/HistoricoFinanceiro";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { session, loading } = useAuth();
  const location = useLocation();

  if (loading) return null;
  if (!session) return <Navigate to="/login" replace state={{ from: location }} />;
  return <>{children}</>;
};

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <AuthProvider>
        <AppProvider>
          <Toaster />
          <Sonner />
          <BrowserRouter>
            <Routes>
              <Route path="/" element={<Login />} />
              <Route path="/login" element={<Login />} />
              <Route
                path="*"
                element={
                  <ProtectedRoute>
                    <Layout>
                      <Routes>
                        <Route path="/dashboard" element={<Dashboard />} />
                        <Route path="/estoque" element={<Estoque />} />
                        <Route path="/financeiro" element={<Financeiro />} />
                        <Route
                          path="/financeiro/historico"
                          element={<HistoricoFinanceiro />}
                        />
                        <Route path="/vendas" element={<Vendas />} />
                        <Route path="/vendedores" element={<Vendedores />} />
                        <Route path="/fabricantes" element={<Fabricantes />} />
                        <Route path="/locais" element={<Locais />} />
                        <Route path="*" element={<NotFound />} />
                      </Routes>
                    </Layout>
                  </ProtectedRoute>
                }
              />
            </Routes>
          </BrowserRouter>
        </AppProvider>
      </AuthProvider>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
