import React, { useMemo, useState } from "react";
import { useApp } from "@/contexts/AppContext";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { FinancialHistoryEntry, FinancialHistoryType } from "@/types";
import { ArrowDownRight, ArrowRightLeft, ArrowUpRight, History, Trash2 } from "lucide-react";

const typeLabels: Record<FinancialHistoryType, string> = {
  receita: "Receitas",
  lucro: "Lucros",
  material: "Material",
  transferencia: "Transferências",
  ajuste: "Ajustes",
};

type HistoryTab = "todos" | FinancialHistoryType;

const currency = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
  minimumFractionDigits: 2,
});

const dateFormatter = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

const FlowIcon: React.FC<{ flow: FinancialHistoryEntry["flow"] }> = ({ flow }) => {
  if (flow === "in") return <ArrowUpRight className="h-4 w-4 text-emerald-500" />;
  if (flow === "out") return <ArrowDownRight className="h-4 w-4 text-rose-500" />;
  return <ArrowRightLeft className="h-4 w-4 text-sky-500" />;
};

const flowClassName: Record<FinancialHistoryEntry["flow"], string> = {
  in: "text-emerald-500",
  out: "text-rose-500",
  transfer: "text-sky-500",
};

const typeBadgeClass: Record<HistoryTab, string> = {
  todos: "",
  receita: "bg-emerald-500/10 text-emerald-600",
  lucro: "bg-rose-500/10 text-rose-600",
  material: "bg-amber-500/10 text-amber-600",
  transferencia: "bg-sky-500/10 text-sky-600",
  ajuste: "bg-purple-500/10 text-purple-600",
};

export const HistoricoFinanceiro: React.FC = () => {
  const { financialHistory, clearFinancialHistory } = useApp();
  const [tab, setTab] = useState<HistoryTab>("todos");

  const handleClearHistory = () => {
    console.log("Limpando histórico financeiro...");
    clearFinancialHistory();
    console.log("Histórico financeiro limpo com sucesso.");
  };

  const filteredHistory = useMemo(() => {
    if (tab === "todos") return financialHistory;
    return financialHistory.filter((item) => item.type === tab);
  }, [financialHistory, tab]);

  const stats = useMemo(() => {
    return financialHistory.reduce(
      (acc, item) => {
        if (item.flow === "in") acc.in += item.value;
        if (item.flow === "out") acc.out += item.value;
        if (item.flow === "transfer") acc.transfer += item.value;
        return acc;
      },
      { in: 0, out: 0, transfer: 0 },
    );
  }, [financialHistory]);

  return (
    <div className="space-y-8 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Histórico Financeiro</h1>
          <p className="mt-1 text-muted-foreground">
            Todas as movimentações registradas, preservadas mesmo após a limpeza das métricas financeiras.
          </p>
        </div>
        {/* Botão de limpar histórico financeiro desativado temporariamente */}
        {false && (
          <div className="flex items-center gap-3">
            <Button
              size="sm"
              variant="ghost"
              className="gap-2 text-critical hover:bg-critical/10 border border-critical/10 rounded-md"
              onClick={handleClearHistory}
              disabled={financialHistory.length === 0}
              aria-label="Limpar histórico financeiro"
            >
              <Trash2 className="h-4 w-4" />
              Limpar histórico
            </Button>
          </div>
        )}
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card className="border-border/50">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Entradas</CardTitle>
            <ArrowUpRight className="h-4 w-4 text-emerald-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-emerald-600">{currency.format(stats.in)}</div>
            <p className="text-xs text-muted-foreground">Receitas e lançamentos positivos</p>
          </CardContent>
        </Card>

        <Card className="border-border/50">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Saídas</CardTitle>
            <ArrowDownRight className="h-4 w-4 text-rose-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-rose-600">{currency.format(stats.out)}</div>
            <p className="text-xs text-muted-foreground">Gastos de lucro ou material</p>
          </CardContent>
        </Card>

        <Card className="border-border/50">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Transferências</CardTitle>
            <ArrowRightLeft className="h-4 w-4 text-sky-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-sky-600">{currency.format(stats.transfer)}</div>
            <p className="text-xs text-muted-foreground">Movimentos entre caixas</p>
          </CardContent>
        </Card>
      </div>

      <Card className="border-border/50">
        <CardHeader className="space-y-2">
          <div className="flex items-center gap-3">
            <History className="h-5 w-5 text-muted-foreground" />
            <div>
              <CardTitle>Movimentações</CardTitle>
              <CardDescription>Filtro por tipo e visão consolidada por linha do tempo.</CardDescription>
            </div>
          </div>
          <Tabs value={tab} onValueChange={(value) => setTab(value as HistoryTab)}>
            <TabsList className="flex-wrap">
              <TabsTrigger value="todos">Todos</TabsTrigger>
              <TabsTrigger value="receita">Receitas</TabsTrigger>
              <TabsTrigger value="lucro">Lucros</TabsTrigger>
              <TabsTrigger value="material">Material</TabsTrigger>
              <TabsTrigger value="transferencia">Transferências</TabsTrigger>
              <TabsTrigger value="ajuste">Ajustes</TabsTrigger>
            </TabsList>
            <TabsContent value={tab} className="pt-4">
              <div className="rounded-lg border border-border/60">
                {filteredHistory.length === 0 ? (
                  <div className="p-8 text-center text-sm text-muted-foreground">
                    Nenhum registro encontrado para este filtro.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead className="w-[140px]">Data</TableHead>
                          <TableHead>Tipo</TableHead>
                          <TableHead>Descrição</TableHead>
                          <TableHead className="text-right">Valor</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {filteredHistory.map((item) => {
                          const dateLabel = dateFormatter.format(new Date(item.date));
                          const sign = item.flow === "out" ? "-" : item.flow === "in" ? "+" : "±";
                          const amountClass = flowClassName[item.flow];
                          return (
                            <TableRow key={item.id}>
                              <TableCell className="whitespace-nowrap text-muted-foreground">{dateLabel}</TableCell>
                              <TableCell>
                                <div className="flex items-center gap-2">
                                  <FlowIcon flow={item.flow} />
                                  <Badge variant="outline" className={typeBadgeClass[item.type] ?? ""}>
                                    {typeLabels[item.type] ?? "Outro"}
                                  </Badge>
                                </div>
                              </TableCell>
                              <TableCell>
                                <div className="font-medium text-foreground">{item.title}</div>
                                {item.description ? (
                                  <div className="text-sm text-muted-foreground">{item.description}</div>
                                ) : null}
                              </TableCell>
                              <TableCell className={`text-right font-semibold ${amountClass}`}>
                                {sign} {currency.format(item.value)}
                              </TableCell>
                            </TableRow>
                          );
                        })}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </div>
            </TabsContent>
          </Tabs>
        </CardHeader>
      </Card>
    </div>
  );
};

export default HistoricoFinanceiro;
