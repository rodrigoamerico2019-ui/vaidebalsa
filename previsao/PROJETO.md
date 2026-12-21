# Previsão da Balsa — Vai de Balsa / Instituto Américo

> Documento-mãe do projeto. Registra o que foi decidido e por quê.
> Para continuar o projeto numa nova conversa com o Claude: peça para ele ler este arquivo primeiro.

Última atualização: 21/12/2026 · Versão do código: v0.2

---

## 0. ⚠️ Descoberta importante (21/12/2026): o site já tem metade disso

Ao subir esta pasta, encontramos no próprio site vaidebalsa.com.br (Supabase) dados que este projeto
planejava construir do zero:

| Já existe no site | Onde | O que significa para a previsão |
|---|---|---|
| **Espera oficial da AcquaVias, lida a cada 10 min** | Supabase (`espera_oficial_12h`, `espera_oficial_atual`) | É o **dado-alvo** do modelo, e já tem histórico desde ~23/11/2026. **Dispensa a anotação manual.** |
| **Esperas medidas pelos usuários** (Modo Fila) e fotos do mural | Supabase (`espera_12h`, tabela `posts`) | O "crowdsourcing" planejado para a v0.3 **já funciona**. |
| **Estimativa por tabela fixa** (tipo de dia × período × sentido) | `js/estimativa.js`, `js/planeje.js` | Faixas calibradas à mão. É a "linha de base" que o motor de previsão precisa **superar**, e provar com erro medido. |
| **Feriados e alta temporada** | `js/estimativa.js` | Mesma lista do `previsao.py`. Unificar numa fonte só. |

### Consequência: mudança de rota
1. **Não precisa do Postgres pago (US$ 6/mês) nem do formulário com PIN.** O motor deve ler o histórico
   direto do Supabase que o site já usa.
2. O que este projeto acrescenta de verdade:
   - **previsão das próximas horas** a partir do histórico real (e não de tabela fixa);
   - **margem de erro medida** (autoteste), comparando também com a tabela fixa atual;
   - **trânsito, vento e maré** como sinais extras.
3. **Para fazer essa ligação faltam:** o nome da tabela onde ficam as leituras oficiais da AcquaVias e uma
   chave de leitura do Supabase (cadastrada pelo Rodrigo como variável de ambiente, nunca no código).
   Os arquivos `supabase/*.sql` deste repositório estão vazios ("Arquivo removido"), então a estrutura
   precisa ser confirmada direto no painel do Supabase.
4. **Confirmar** se a leitura automática da espera publicada pela AcquaVias tem autorização da operadora.
   Uma parceria formal protege o projeto e abre acesso a mais dados (nº de balsas, paradas).

---

## 1. O que é

Um sistema que **prevê o tempo de fila da balsa Ilhabela ↔ São Sebastião** para as próximas horas,
sempre com **margem de erro visível e medida**, e mostra isso no site vaidebalsa.com.br.

**Por que existe:** o tempo de fila *atual* já é publicado pela Semil (site oficial, com câmeras).
Ninguém publica a **previsão** ("se sair às 14h, pega quanto de fila?"). Essa é a lacuna.

**Para que serve no negócio:**
- Utilidade real para turistas e moradores, que viram audiência do @vaidebalsa.
- Base para os **painéis físicos em comércios parceiros** (previsão + anúncio do parceiro).
- Receita dos anunciantes financia o Instituto Américo.

---

## 2. A lógica da previsão

**Fila = carros chegando − capacidade da travessia**

| Lado | O que mede | Fontes |
|---|---|---|
| Chegada (demanda) | Quantos carros vêm vindo | Trânsito nas estradas de acesso, calendário, pousadas |
| Capacidade | Quantos carros a balsa leva | Vento, maré, nº de balsas operando, Hora Marcada |

### Horizontes
- **Curto (0–3h):** fila atual + carros descendo a serra agora.
- **Longo (dias):** calendário + previsão do tempo + maré + histórico.

---

## 3. Fontes de dados

| Fonte | Status | Observação |
|---|---|---|
| **Fila real (anotação manual)** | ✅ Ativa (v0.2) | O dado mais importante: é o que o modelo aprende a prever. Anotar 3–5x por dia. |
| **Google Routes API** (trânsito) | ⏳ Falta a chave | SKU Pro: 5.000 chamadas grátis/mês. Config atual ≈ 4.860/mês. |
| **Clima** (Open-Meteo) | ✅ No código | Grátis só para uso não comercial. Com anunciantes, exige plano pago. |
| **Maré** (Open-Meteo Marine) | ✅ No código (opcional) | Maré baixa já impediu travessia de veículos pesados. |
| **Calendário** (feriados, Carnaval) | ✅ v0.2 | Atualizar a lista todo ano em `previsao.py`. |
| **Semil (fila oficial)** | 🤝 Buscar parceria | Pedir acesso formal. Não fazer raspagem do site sem autorização. |
| **Waze for Cities** | 🤝 Via Prefeitura | Sem API pública; só para órgãos de governo. Feed a cada 2 min. |
| **Apple Maps** | ❌ Descartado por ora | Acrescenta pouco ao Google. |
| **Pousadas parceiras** | 🔜 Futuro | Check-in/check-out preveem a fila de volta. |
| **Usuários (crowdsourcing)** | 🔜 v0.3 | "Entrei na fila / embarquei", ligado ao jogo Capitão da Balsa. **É o diferencial que ninguém copia.** |

---

## 4. Margem de erro (regra de ouro do projeto)

1. A previsão é a **mediana** de situações parecidas (mesmo sentido, mesmo tipo de dia, horário próximo).
2. A **faixa** "entre X e Y" é onde caíram **8 de cada 10** casos parecidos (percentis 10 e 90).
3. A **margem de erro é medida pelo próprio sistema**: ele prevê cada fila do passado usando só o que
   sabia 1 hora antes e compara com o que aconteceu. A página mostra o erro médio e quantas vezes a faixa acertou.
4. **Menos de 5 casos parecidos = não prevê.** Mostra "ainda aprendendo".
5. Confiança: baixa (<20 casos), média (20–49), alta (50+).

> Nunca publicar número exato sem faixa. Errar com faixa honesta gera confiança; errar com número "certinho" gera reclamação.

---

## 5. Arquitetura

```
[Coletor a cada 20 min] ──► [Banco Postgres: tabela "leituras"] ◄── [Formulário: fila real]
                                         │
                                         ▼
                           [Motor de previsão + autoteste]
                                         │
                     ┌───────────────────┼────────────────────┐
                     ▼                   ▼                    ▼
              Página /           API /api/previsao      (futuro) WhatsApp,
         (previsão + margem)     (JSON p/ site)          painéis, Instagram
```

- **Tabela única `leituras`** (momento, fonte, chave, valor, extra): toda fonte nova entra sem mudar o banco.
- Fonte nova = uma função em `coletor.py`. Rota nova = um item em `config.py`.

### Arquivos
| Arquivo | Função |
|---|---|
| `config.py` | Rotas, terminais, horários, chaves (via variáveis de ambiente) |
| `banco.py` | Gravação no SQLite (local) ou Postgres (servidor) |
| `coletor.py` | Coleta trânsito, clima e maré |
| `registrar_fila.py` | Anotar fila pelo terminal (uso local) |
| `previsao.py` | Motor de previsão, feriados e autoteste |
| `app.py` | Página, formulário com PIN e API |

---

## 6. Infraestrutura (Render)

| Serviço | Tipo | Custo/mês |
|---|---|---|
| Banco | Postgres Basic 256 MB | US$ 6 |
| Coletor | Cron job, `*/20 * * * *` | ~US$ 1 (mínimo) |
| Página | Web service grátis | US$ 0 (dorme sem acesso; 1ª abertura ~50s) |
| **Total** | | **≈ US$ 7** |

- **Não usar o Postgres grátis:** expira em 30 dias e o histórico da temporada se perde.
- Região: Virgínia (EUA), a mais próxima do Brasil entre as opções.
- Ao abrir para o público: trocar a página para o plano Starter (US$ 7, sempre ligado).

### Variáveis de ambiente (cadastradas pelo Rodrigo no painel do Render, nunca no código)
| Variável | Para quê |
|---|---|
| `DATABASE_URL` | Ligação com o banco (o Render preenche) |
| `GOOGLE_MAPS_API_KEY` | Trânsito do Google. Restringir à Routes API + alerta de orçamento |
| `ADMIN_PIN` | Protege o formulário de registro de fila |

---

## 7. Cuidados jurídicos e éticos

- **Termos do Google e da Apple** limitam o armazenamento de resultados. Antes de treinar modelo com
  histórico dessas fontes, revisar os termos, ou usá-las só para o "agora".
- **Semil:** buscar autorização/parceria antes de qualquer coleta automática do site oficial.
- **Open-Meteo:** uso comercial exige plano pago.
- **Aviso na página:** sempre orientar a conferir o tempo oficial da Semil antes de sair.
- **Câmeras próprias (se um dia houver):** LGPD. Borrar placas e rostos.

---

## 8. Roteiro

| Versão | Entrega | Status |
|---|---|---|
| v0.1 | Coletor (trânsito, clima, maré) + anotação manual | ✅ |
| v0.2 | Motor de previsão com faixa, confiança e autoteste + página + formulário com PIN | ✅ código pronto |
| v0.3 | **Ler o histórico do Supabase** (espera oficial + medidas) no lugar da anotação manual; autoteste comparando com a tabela fixa de `estimativa.js` | 🔜 próximo passo |
| v0.4 | Bloco de previsão no site vaidebalsa.com.br (só se o autoteste vencer a tabela fixa) | 🔜 |
| v0.5 | Usar trânsito e vento no ajuste da previsão | 🔜 (precisa de histórico) |
| v1.0 | Modelo de aprendizado de máquina + WhatsApp + painéis em comércios | 🔜 |

### Ações fora do código (Rodrigo)
- [ ] Criar chave Google (Routes API) com limite de gastos
- [ ] Cadastrar `ADMIN_PIN` no Render
- [ ] Informar o nome da tabela das leituras oficiais no Supabase e criar uma chave de leitura (só leitura)
- [ ] ~~Anotar a fila real à mão~~ → dispensado: o site já coleta a espera oficial a cada 10 min
- [ ] E-mail de parceria para Semil / Departamento Hidroviário
- [ ] E-mail para a Prefeitura (Waze for Cities), com o Instituto Américo como proponente

---

## 9. Verdades combinadas

1. Na primeira temporada **o modelo vai errar bastante**. Mostrar faixa, nunca número seco.
2. **Cada semana sem coletar na temporada é aprendizado perdido.**
3. O diferencial não é o dado do Google (qualquer um compra). É **parceria oficial + dados dos próprios usuários**.
