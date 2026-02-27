import React from 'react';
import { Package, DollarSign, Users, Factory, LayoutDashboard, MapPin, History, LogOut, ShoppingCart } from 'lucide-react';
import { NavLink } from '@/components/NavLink';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';

interface LayoutProps {
  children: React.ReactNode;
}

const navItems = [
  { path: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { path: '/estoque', icon: Package, label: 'Estoque' },
  { path: '/vendas', icon: ShoppingCart, label: 'Vendas' },
  { path: '/financeiro', icon: DollarSign, label: 'Financeiro' },
  { path: '/financeiro/historico', icon: History, label: 'Histórico' },
  { path: '/vendedores', icon: Users, label: 'Vendedores' },
  { path: '/fabricantes', icon: Factory, label: 'Fabricantes' },
  { path: '/locais', icon: MapPin, label: 'Locais' },
];

export const Layout: React.FC<LayoutProps> = ({ children }) => {
  const { signOut } = useAuth();

  return (
    <div className="flex min-h-screen bg-background">
      {/* Sidebar */}
      <aside className="fixed left-0 top-0 z-40 h-screen w-64 border-r border-border bg-sidebar">
        <div className="flex h-full flex-col">
          {/* Logo */}
          <div className="flex h-16 items-center gap-3 border-b border-border px-6">
            <div className="flex h-14 w-14 items-center justify-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-md border border-border bg-secondary/30 text-sm font-bold text-foreground">
                SG
              </div>
            </div>
            <div>
              <h1 className="font-bold text-foreground">Sistema para Gestao</h1>
              <p className="text-xs text-muted-foreground">Sistema para Gestao</p>
            </div>
          </div>

          {/* Navigation */}
          <nav className="flex-1 space-y-1 px-3 py-4">
            {navItems.map((item) => {
              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  className="nav-link"
                  activeClassName="active"
                  end
                >
                  <item.icon className="h-5 w-5" />
                  <span className="font-medium">{item.label}</span>
                </NavLink>
              );
            })}
          </nav>

          <div className="px-3 pb-4">
            <Button
              variant="outline"
              className="w-full gap-2"
              onClick={async () => { await signOut(); }}
            >
              <LogOut className="h-4 w-4" />
              Sair
            </Button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="ml-64 flex-1 p-8">
        {children}
      </main>
    </div>
  );
};
