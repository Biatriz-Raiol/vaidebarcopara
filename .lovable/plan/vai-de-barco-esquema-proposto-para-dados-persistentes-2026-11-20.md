# Vai de Barco — esquema proposto para dados persistentes

## Situação atual e escopo
O app já usa dados persistentes no Lovable Cloud, com seis tabelas. A proposta é ampliar e reorganizar esse armazenamento nas dez tabelas solicitadas, preservando contas, compras e histórico existentes. **Nenhuma mudança no banco ou na interface será aplicada antes da aprovação deste esquema.**

O código atual está salvo no histórico Git. Esta proposta também será registrada em um novo commit; a sincronização com seu repositório depende da conexão Git configurada no projeto, cujo status não está disponível ao assistente. O Git salva o código, não uma cópia dos dados do banco, e não publica o app.

## Esquema proposto

### Campos comuns
- Todas as dez tabelas: `id` UUID, `created_at`, `updated_at` e `is_demo` booleano obrigatório, inicialmente `true` para evitar tratar registros não verificados como reais.
- Valores monetários: `numeric(12,2)`; moeda registrada como `currency`.
- Instantes: `timestamptz`; exibição no fuso `America/Belem`.
- `source`: origem da informação, como documento, URL ou referência fornecida pelo operador — não uma fonte oficial inventada.
- `valid_until`: prazo de validade da informação. Pode ficar vazio em demonstrações ou registros históricos sem comprovação; dados reais de horários e tarifas só poderão ser vendidos com fonte e validade preenchidas e vigentes.

| Tabela | Campos principais além dos comuns | Relações e finalidade |
|---|---|---|
| **operators** | `name`, `contact_email`, `contact_phone`, `active`, `pix_simulation_key`, `pix_merchant_name`, `pix_merchant_city`, `pix_expiration_seconds` | Empresa ou responsável pela operação. Configurações Pix são somente para simulação; nenhuma chave privada de pagamento fica aqui. |
| **vessels** | `operator_id`, `name`, **`capacity`**, `active` | Embarcação pertence a um operador; capacidade inteira maior que zero, sem limite fixo de 40 no código. |
| **ports** | `name`, `description`, `information`, `latitude`, `longitude`, `image_url`, `active` | Portos de origem e destino, informações e fotos para as telas e o mapa. |
| **routes** | `operator_id`, `origin_port_id`, `destination_port_id`, `name`, `information`, `active` | Trajeto em um sentido; ida e volta são rotas distintas. Origem e destino não podem ser iguais. |
| **trips** | `route_id`, `vessel_id`, `departure_at`, **`total_seats`**, `fare_id`, `status`, **`source`**, **`valid_until`** | Uma partida concreta, ligada à tarifa base. Total de vagas não pode superar a capacidade da embarcação. Vagas disponíveis derivam das reservas ativas, não de um número editável pelo cliente. |
| **fares** | `route_id`, `passenger_category`, `amount`, `currency`, `weekdays`, `valid_from`, **`source`**, **`valid_until`**, `active` | Tarifas por categoria e dias da semana. Cada viagem aponta para sua tarifa base; tarifas aplicáveis às outras categorias são selecionadas pela mesma rota, dia e validade. Não permitir tarifas ativas ambíguas para a mesma categoria e período. |
| **free_pass_rules** | `route_id`, `passenger_category`, `minimum_age`, `maximum_age`, `document_required`, `description`, `valid_from`, `source`, `valid_until`, `active` | Regras de gratuidade, sem idades ou condições fixas no código. `route_id` vazio indica regra geral. Descontos pagos ficam em `fares`. |
| **bookings** | `user_id`, `trip_id`, `seat_count`, `total_amount`, `currency`, `status`, `expires_at`, `idempotency_key` | Reserva de um usuário para uma viagem; mantém lugares durante o pagamento. Estados: pendente, confirmada, expirada ou cancelada. |
| **tickets** | `booking_id`, `fare_id`, `free_pass_rule_id`, `passenger_name`, `document`, `passenger_category`, `charged_amount`, `currency`, `fare_source`, `fare_valid_until`, `departure_source`, `departure_valid_until`, `code`, `status` | Um bilhete por passageiro. Guarda o valor cobrado e cópias da fonte/validade no momento da compra, preservando o histórico mesmo quando a tarifa mudar. |
| **payments** | `booking_id`, `method`, `provider`, `amount`, `currency`, `status`, `external_reference`, `pix_payload`, `expires_at`, `paid_at`, `idempotency_key` | Tentativas de pagamento de uma reserva. Pix simulado usa `provider = simulated` e obrigatoriamente `is_demo = true`. Não armazena segredos. |

### Relações
````text
operators ──< vessels
operators ──< routes >── ports (origem e destino)
routes ──< fares
routes ──< free_pass_rules
routes ──< trips >── vessels
fares ──< trips
trips ──< bookings >── usuário
bookings ──< tickets >── fares / free_pass_rules
bookings ──< payments
````

`profiles` continua guardando os nomes das contas. `bookings.user_id` usa UUID do usuário, sem criar nova tabela de perfis nem alterar o login. A localização das embarcações continua em `posicoes`, com ligação adicional à nova embarcação, `is_demo` e indicação de origem da posição. Isso preserva o mapa sem misturar movimento simulado com localização real.

## Demonstração, fontes e validade
- Migrar o conteúdo existente como **demonstração**, incluindo passagens e Pix simulados; preços e horários informados anteriormente não serão apresentados como verificados por um operador.
- Mostrar exatamente **“dados de demonstração”** junto às viagens, bilhetes, pagamentos e posições de demonstração. Exibir um aviso geral enquanto a lista apresentada for de demonstração; listas mistas também identificarão cada registro.
- Separar consultas de demonstração e reais. Impedir que reserva, viagem, embarcação, tarifa e pagamento de ambientes diferentes sejam combinados.
- Pix simulado nunca confirma uma reserva real. Pagamento real não faz parte desta implementação: sem integração real, viagens reais não terão botão de confirmação simulada.
- Manter visíveis as compras antigas, mesmo com horários e tarifas já vencidos. Bloquear somente novas reservas de partidas já encerradas, informações reais vencidas ou viagens sem vagas.
- Não inventar operadores, fontes, validades ou novos horários. Quando faltar informação real, manter como demonstração ou mostrar que não há viagens disponíveis.

## Retirada dos dados fixos
- Destinos, nomes de portos, coordenadas, horários, preços, capacidade, condições de gratuidade e fotos passam a vir do banco.
- Remover a associação de imagens aos nomes “Cotijuba” e “Combu” no código; guardar a referência da foto no porto correspondente.
- Centralizar o mapa nos portos e posições retornados, sem coordenadas fixas de Belém.
- Origem e destino dos trajetos vêm de `ports`, sem montar textos assumindo sempre Belém.
- Chave fictícia, nome/cidade do recebedor e prazo do Pix simulado vêm das configurações do operador; o código apenas formata o QR e o copia-e-cola.
- Preservar textos da interface, estilos, formatos de moeda/data, algoritmos e valores de protocolos: esses não são cadastros comerciais e não precisam virar registros do banco.

## Migração e segurança — detalhes técnicos
1. Criar as novas tabelas de forma aditiva, com índices, relacionamentos, permissões explícitas e RLS. Não apagar ou renomear as tabelas atuais.
2. Importar os dados existentes com vínculos de migração rastreáveis (`legacy_id` nas entidades correspondentes), mantendo identificadores, usuários e histórico quando possível. Não atribuir origens e prazos fictícios a dados antigos.
3. Catálogos podem ser lidos por usuários autenticados; cada usuário lê apenas suas reservas, bilhetes e pagamentos. Sem concessões de escrita direta para clientes. Manutenção operacional fica restrita ao acesso privilegiado verificado; não incluir painel administrativo nesta etapa.
4. Evoluir `comprar_passagem` para reservar/confirmar e emitir bilhetes por funções transacionais. Bloquear concorrência por viagem, validar tarifa/gratuidade no banco, impedir sobrelotação e confirmações duplicadas. Reservas vencidas deixam de ocupar vagas ao calcular disponibilidade, sem depender de uma limpeza periódica.
5. Restringir `simular_passo` às posições de demonstração. Criar funções protegidas para confirmação Pix simulada, sem aceitar preço, proprietário ou confirmação real enviados pelo cliente.
6. Adaptar consultas e telas existentes ao novo esquema, mantendo as telas separadas dos arquivos de navegação e o mapa carregado de forma compatível com o app atual.
7. Só marcar as estruturas antigas como descontinuadas quando as leituras e compras já usarem as novas; preservar acesso ao histórico durante a transição.

## Verificação antes de concluir a implementação
- Testes de capacidade, reserva concorrente, valor derivado da tarifa, validade/fonte, gratuidade, isolamento entre usuários, separação demo/real e pagamento idempotente.
- Testes com os valores já solicitados: Cotijuba R$ 10 em dias úteis / R$ 15 no fim de semana; Combu R$ 12 todos os dias; horários existentes preservados como demonstração.
- Conferir migração e contagens do histórico no banco e testar compra → Pix simulado → bilhete em “Minhas passagens”, além do mapa e do aviso de demonstração, no celular e computador.
- Revisar títulos e descrições de cada página e salvar a implementação em Git. Publicação será uma ação separada.

**Resultado desta etapa:** esquema para sua aprovação. As dez tabelas, a retirada de dados fixos e o aviso serão implementados somente após aprovar o plano.