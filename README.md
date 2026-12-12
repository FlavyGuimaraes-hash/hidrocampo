# HidroCampo

Caderno de campo digital para monitoramento da qualidade da água, com cálculo de clorofila-a e enquadramento na Resolução CONAMA nº 357/2005.

Desenvolvido no contexto do Mestrado Profissional em Rede Nacional em Gestão e Regulação de Recursos Hídricos (ProfÁgua/UEMA), a partir da aula de campo e laboratório no estuário do Rio Paciência (São Luís, MA).

## Funcionalidades

- **Pontos de amostragem:** cadastro com coordenadas, tipo de água (doce, salobra ou salina) e uso do GPS do aparelho.
- **Caderno de campo:** registro de coletas com data, maré, período, temperatura, salinidade, pH, oxigênio dissolvido, saturação de O₂, condutividade, transparência (Secchi), observações e fotos.
- **Calculadora de clorofila-a:** método espectrofotométrico de Strickland e Parsons (1963), com leituras em 630, 645, 665 e 750 nm e passo a passo do cálculo.
- **Enquadramento CONAMA nº 357/2005:** semáforo por parâmetro (atende, não atende, sem padrão), conforme o tipo de água.
- **Estado trófico indicativo** a partir da clorofila-a.
- **Mapa** dos pontos com situação da última coleta.
- **Histórico e gráficos** por ponto, com comparação entre pontos.
- **Exportação** em CSV, PDF e backup JSON.
- **Modo offline**, modo claro e escuro.

## Equação da clorofila-a

```
Cl-a (µg/L) = [11,6 · A665 − (1,31 · A645 + 0,14 · A630 + A750)] × V1 / (V2 · L)
```

| Símbolo | Significado |
|---|---|
| A630, A645, A665, A750 | Absorbâncias nos comprimentos de onda indicados |
| V1 | Volume de acetona a 90% (mL) |
| V2 | Volume de água filtrada (L) |
| L | Caminho óptico da cubeta (cm) |

> Confira a equação do seu protocolo, pois existem variações do método (por exemplo, a correção de turbidez com A750).

## Dados de exemplo

Campanha de 15/10/2026 (estiagem, maré de quadratura), no Rio Paciência:

| Ponto | Local | Clorofila-a (µg/L) |
|---|---|---|
| P1 | Beira-Rio (água doce) | 0,974 |
| P2 | Porto do Mocajituba (água salobra) | 2,517 |

## Tecnologias

- React + TypeScript
- Tailwind CSS
- Leaflet (mapa com OpenStreetMap)
- Recharts (gráficos)
- Armazenamento local (localStorage), com Supabase previsto para autenticação e sincronização

## Como executar

Pré-requisitos: Node.js 18 ou superior.

```bash
npm install
npm run dev
```

Para gerar a versão de produção:

```bash
npm run build
```

## Variáveis de ambiente

Quando o Supabase for ativado, copie `.env.example` para `.env` e preencha:

```
VITE_SUPABASE_URL=
VITE_SUPABASE_ANON_KEY=
```

Nunca publique o arquivo `.env` nem a chave `service_role`.

## Aviso

Os limites da Resolução CONAMA nº 357/2005 usados no app são valores de referência. Confirme na resolução vigente antes de usar os resultados em laudos ou relatórios oficiais. A classificação de estado trófico é indicativa e exige mais variáveis (como fósforo total) para um diagnóstico confiável.

## Referências

- BRASIL. CONAMA. Resolução nº 357, de 17 de março de 2005.
- STRICKLAND, J. D. H.; PARSONS, T. R. A practical handbook of seawater analysis. Ottawa: Fisheries Research Board of Canada, 1963.
- CARVALHO, M. do C. et al. Manual de cianobactérias planctônicas. São Paulo: CETESB, 2013.

## Autoria

Flaviane Guimarães dos Santos e Gabrielle Diniz Silva
Disciplina Hidrologia e Qualidade da Água, ProfÁgua/UEMA, 2026.
Orientação: Prof.ª Dra. Andrea Christina Gomes de Azevedo Cutrim.
