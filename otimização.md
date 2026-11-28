# Otimização — SANDRAcontas

> Plano gerado a partir do relatório de análise de 16/11/2026. Um item por vez.

**O que é:** Controle de despesas da Sandra: cartões, categorias, despesas fixas/parceladas/avulsas, parcelas pagas, dashboard e busca. Next.js 16 (Server Actions) + SQLite (`better-sqlite3`) + shadcn/ui + Recharts.

## Como usar

1. Escolha **um** item da lista abaixo (comece pelos 🔴/🟠).
2. Copie o prompt abaixo, troque `N` pelo número do item e envie ao Claude **com esta pasta aberta**.
3. Ao terminar, o item será marcado como `[x]` neste arquivo.

```text
Leia o arquivo otimização.md desta pasta e implemente o item N.

Antes de alterar qualquer arquivo:
1. Leia o código atual dos arquivos citados no item (ele pode ter mudado desde que este plano foi escrito).
2. Me diga, em poucas linhas, exatamente o que será modificado, em quais arquivos, e os efeitos colaterais
   (dados já salvos, deploy, compatibilidade, algo que deixará de funcionar).
3. Se o item tiver "Decisões", ou se algo estiver ambíguo, faça as perguntas e ESPERE minha resposta.
4. Só implemente depois que eu confirmar.

Depois de implementar:
- Rode o build/testes/lint que o projeto tiver e me mostre o resultado; se não houver teste, diga como você verificou.
- Marque o item como [x] neste otimização.md, com a data e um resumo de uma linha do que foi feito.
- Não faça commit nem deploy sem eu pedir.
```

## ✋ Pendências manuais (só você pode fazer)

- [ ] Não publicar no Railway antes do item 1.

## Itens

Legenda: 🔴 crítico · 🟠 importante · 🟡 melhoria · ℹ️ ideia

### [ ] 1. 🔴 Login antes de publicar

- **Problema:** Sem autenticação; Server Actions e `/api/expenses-data` ficam públicos quando publicado.
- **O que fazer:** Middleware com senha única (hash em variável de ambiente) + cookie assinado `httpOnly`, protegendo páginas, API e actions; ou manter só na rede local/Tailscale.
- **Arquivos:** `src/middleware.ts` (novo), `src/app/login/`, `src/app/actions.ts`
- **Decisões (perguntar antes):** Vai mesmo para o Railway ou fica na rede local? Uma senha compartilhada basta?

### [ ] 2. 🟠 Backup que funciona

- **Problema:** `backupDatabaseAction` ignora `DATABASE_PATH`, copia o arquivo com o banco aberto e guarda na mesma pasta.
- **O que fazer:** Usar `db.backup()` respeitando `DATABASE_PATH` e oferecer download do arquivo (e/ou export CSV/Excel).
- **Arquivos:** `src/app/actions.ts`, `src/lib/db.ts`, tela que chama o backup

### [ ] 3. 🟠 Banco persistente no Railway

- **Problema:** Sem volume montado, o SQLite some a cada deploy.
- **O que fazer:** Documentar/configurar volume em `DATABASE_PATH` (ex.: `/data/despesas.db`).
- **Arquivos:** `README.md`, configuração do Railway
- **Decisões (perguntar antes):** Depende da decisão do item 1.

### [ ] 4. 🟡 Remover `xlsx` vulnerável

- **Problema:** `xlsx@0.18.5` não é usado e tem vulnerabilidades conhecidas.
- **O que fazer:** `npm uninstall xlsx` (se o item 2 precisar de Excel, usar `exceljs`).
- **Arquivos:** `package.json`

### [ ] 5. 🟡 Validação de entrada

- **Problema:** Actions aceitam parcelas zero/negativas, mês 13 etc.
- **O que fazer:** Validar com `zod` em todas as actions.
- **Arquivos:** `src/app/actions.ts`

### [ ] 6. 🟡 Valores em centavos

- **Problema:** Valores em `REAL` (ponto flutuante) podem errar centavos em somas.
- **O que fazer:** Migrar para `INTEGER` em centavos com script de migração e conversão na leitura/escrita.
- **Arquivos:** `src/lib/db.ts`, `src/lib/db/*.ts`
- **Decisões (perguntar antes):** Fazer agora (mudança grande) ou só se aparecer erro de centavos?

### [ ] 7. 🟡 Migrações versionadas

- **Problema:** `try { ALTER TABLE } catch {}` esconde erros reais.
- **O que fazer:** Usar `PRAGMA user_version` com lista de migrações.
- **Arquivos:** `src/lib/db.ts`

### [ ] 8. 🟡 Quebrar `ExpenseManager.tsx` (75 KB)

- **Problema:** Componente gigante.
- **O que fazer:** Separar formulário, tabela, filtros e diálogos.
- **Arquivos:** `src/components/ExpenseManager.tsx`

---

## Histórico

| Data | Item | Resumo |
|---|---|---|
