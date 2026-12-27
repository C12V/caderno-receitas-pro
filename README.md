# Caderno de Receitas

Caderno de receitas em portugues que funciona direto no navegador e 100% offline. Ja vem com 8 receitas brasileiras de exemplo salvas no `localStorage`, editor completo, conversor de medidas e timers com alerta sonoro.

## Como usar na cozinha

### Ajuste de porcoes
Abra qualquer receita e use os botoes `-` e `+` ao lado do numero de porcoes. As quantidades dos ingredientes sao recalculadas na hora e exibidas em fracoes culinarias legiveis (`1/2`, `3/4`, `1 1/3`).

### Conversor rapido
Precisa saber quantas gramas tem uma xicara de farinha ou quantas colheres equivalem a 50 g de manteiga? Selecione o ingrediente, a unidade e a quantidade no painel de conversor.

### Modo Cozinha e checklist
Clique em **Modo Cozinha** no topo para ampliar o texto e esconder a barra lateral. Clique nas caixinhas ao lado de cada etapa para riscar o que ja foi feito.

### Timers simultaneos
Adicione quantos timers precisar (forno, molho, descanso da massa). Cada timer roda de forma independente e toca um bip sintetizado via Web Audio API quando chega a zero.

### Backup e restauracao
Use **Exportar JSON** para baixar suas receitas em um arquivo local e **Importar JSON** para restaurar em outro dispositivo. O importador valida o tamanho maximo e o formato dos dados antes de substituir a lista.

## Publicacao na Vercel e GitHub Pages

O aplicativo e 100% estatico (HTML, CSS e JavaScript puro), sem dependencias externas.

Na **Vercel**, o arquivo `vercel.json` na raiz ja aplica os headers de seguranca HTTP (CSP restritiva, HSTS, X-Frame-Options, X-Content-Type-Options, Referrer-Policy, Permissions-Policy, COOP e CORP). Basta importar o repositorio ou rodar `vercel --prod`.

No **GitHub Pages**, ative a publicacao usando o branch principal na raiz do repositorio.

## Verificacao

```bash
python3 tests/verify.py
```

## Licenca

MIT - 2026 Carlos.
