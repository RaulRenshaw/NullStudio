begin;

alter table public.product_reviews
  alter column rating type numeric(2,1)
  using rating::numeric(2,1);

create temp table tmp_seed_users on commit drop as
with auth_pool as (
  select
    id,
    coalesce(nullif(email, ''), format('cliente+%s@voidshop.local', row_number() over (order by created_at, id))) as email,
    row_number() over (order by created_at, id) as rn
  from auth.users
  where deleted_at is null
),
name_pool as (
  select *
  from unnest(array[
    'Lucas Martins',
    'Mariana Souza',
    'Rafael Lima',
    'Camila Fernandes',
    'Bruno Almeida',
    'Juliana Costa',
    'Thiago Rocha',
    'Amanda Ribeiro',
    'Felipe Gomes',
    'Larissa Carvalho',
    'Gabriel Dias',
    'Patricia Nunes',
    'Vinicius Moreira',
    'Beatriz Melo',
    'Diego Araujo',
    'Renata Barros',
    'Caio Teixeira',
    'Nathalia Freitas',
    'Leonardo Moura',
    'Priscila Batista',
    'Joao Pedro Alves',
    'Aline Cardoso',
    'Matheus Pires',
    'Bianca Rezende',
    'Gustavo Monteiro',
    'Leticia Farias',
    'Henrique Tavares',
    'Isabela Campos',
    'Daniel Vieira',
    'Carolina Neves',
    'Eduardo Braga',
    'Fernanda Duarte'
  ]) with ordinality as t(full_name, rn)
)
select
  a.id as user_id,
  a.email,
  n.full_name
from auth_pool a
join name_pool n on n.rn = a.rn
where a.rn <= 32;

insert into public.profiles (id, email, name, role, status)
select
  user_id,
  email,
  full_name,
  'Cliente',
  'Ativo'
from tmp_seed_users
on conflict (id) do update
set
  email = coalesce(nullif(public.profiles.email, ''), excluded.email),
  name = case
    when coalesce(trim(public.profiles.name), '') = '' then excluded.name
    else public.profiles.name
  end;

delete from public.product_reviews
where product_id in (select id from public.products);

create temp table tmp_seed_catalog (
  product_pattern text,
  sold_count integer,
  comments text[],
  ratings numeric[]
) on commit drop;

insert into tmp_seed_catalog (product_pattern, sold_count, comments, ratings)
values
  (
    '%Attack Shark X11%',
    228,
    array[
      'Os 49g fazem diferença de verdade. A mira fica mais solta e o sensor 3395 responde muito bem no flick.',
      'Usei no trabalho e no Valorant. A pegada ficou firme e a bateria segurou varios dias sem pedir carga.',
      'Gostei da leveza e do clique dos Kailh 8.0. So precisei de um dia para acostumar com o formato.',
      'O rastreamento e muito preciso e nao percebi atraso nem no bluetooth nem no 2.4G.',
      'Para quem gosta de mouse leve, esse X11 entrega bem. O sensor segura DPI alto sem perder controle.',
      'A base desliza bem e a pegada nao cansa em sessao longa. O peso baixo ajuda demais na rotina.',
      'A bateria me surpreendeu. Passei a semana inteira entre notebook e PC sem carregar.',
      'O formato encaixou melhor na minha mao do que eu esperava e o clique lateral ficou facil de acionar.',
      'Com o PAW3395 a leitura ficou consistente ate em movimentos rapidos. Nao senti tremida no cursor.',
      'Leve, agil e com boa autonomia. No escritorio ele ficou pratico por causa da conexao tripla.',
      'A pegada simetrica agradou bastante e a resposta dos switches deixa o clique bem definido.',
      'Comparado ao meu mouse antigo, senti ganho real de precisao e menos cansaco no punho.',
      'O peso baixo melhora muito para jogo competitivo, mas continua confortavel para uso diario.',
      'O sensor segurou bem no mousepad de tecido e a troca entre bluetooth e dongle foi tranquila.',
      'Nao ficou artificialmente leve. Ainda passa sensacao de produto solido, com deslize rapido e boa bateria.'
    ],
    array[4, 4, 4, 4, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5]
  ),
  (
    '%Ajazz AJ139 Pro%',
    184,
    array[
      'O formato simetrico ficou muito bom para fingertip e claw. O sensor 3395 passa seguranca em jogo rapido.',
      'Os 59g ajudam bastante em partidas longas e o dock facilita demais na hora de recarregar.',
      'Pegada confortavel, clique firme e rastreamento muito limpo. Pelo preco, entrega acima do esperado.',
      'Troquei de um modelo bem mais caro e nao senti perda na precisao. O AJ139 Pro e bem acertado.',
      'O dock/base deixa a mesa organizada e evita ficar procurando cabo. Para uso diario foi um acerto.',
      'Conforto excelente para mao media. A curvatura lateral ajuda a firmar a pegada sem forcar os dedos.',
      'A resposta do sensor ficou estavel em DPI alto e a bateria nao drenou rapido mesmo com uso frequente.',
      'Gostei porque ele equilibra leveza com estrutura firme. Nao passa sensacao de plastico fraco.',
      'No CS a leitura ficou precisa e sem micro cortes. O clique principal responde rapido.',
      'O encaixe na mao foi imediato e o peso ajudou bastante na consistencia da mira.',
      'A base de recarga e pratica e o mouse continua leve mesmo com bateria interna.',
      'Usei para trabalho e jogo. O scroll ficou controlado e os botoes laterais sao faceis de localizar.',
      'Boa autonomia e sensor confiavel. O ponto alto para mim foi a pegada, que ficou natural por horas.',
      'A proposta de entregar desempenho de topo por menos faz sentido. O mouse e rapido, leve e confortavel.'
    ],
    array[4, 4, 4, 4, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5]
  ),
  (
    '%TUF Gaming Mouse Pad%',
    142,
    array[
      'O tecido tem deslizamento liso e previsivel. Melhorou meu controle de sensi baixa sem ficar lento.',
      'A costura nas bordas ficou bem feita e nao incomoda o punho. A base realmente nao escorrega.',
      'Derrubei cafe perto dele e o revestimento ajudou bastante na limpeza. Ponto forte na durabilidade.',
      'O mouse desliza com consistencia e o tamanho large deu espaco de sobra para braco e teclado.',
      'Gostei do equilibrio entre velocidade e controle. Funciona bem tanto para jogo quanto para trabalho.',
      'A base de borracha fixa bem na mesa e o acabamento parece resistente ao uso diario.',
      'O tecido sedoso deixa o movimento suave sem perder precisao. Ficou muito bom com sensor optico.',
      'As bordas reforcadas passam sensacao de produto duravel e nao vi sinal de desfiar ate agora.',
      'Para quem joga com movimentos amplos, o tamanho ajuda bastante. O pad fica estavel na mesa inteira.',
      'O nano coating faz diferenca para sujeira e pequenos respingos. Foi um dos motivos da compra.',
      'Achei o toque da superficie bem agradavel e a leitura do mouse ficou uniforme do centro ate as bordas.',
      'Nao e so bonito. A fixacao na mesa, a costura dupla e o deslizamento justificam bem a escolha.'
    ],
    array[4, 4, 4, 4, 5, 5, 5, 5, 5, 5, 5, 5]
  ),
  (
    '%Monitor Light Bar%',
    316,
    array[
      'A luz vai para a mesa e nao rebate na tela. O conforto visual melhorou bastante no fim do dia.',
      'Instalei em dois minutos e o monitor continuou com a mesa limpa. A ausencia de reflexo foi o que mais gostei.',
      'Uso para estudar a noite e cansa menos a vista do que luminaria comum apontada para o monitor.',
      'A iluminacao fica bem distribuida no teclado e no caderno sem ocupar espaco na bancada.',
      'O tom de luz ajuda muito em leitura e escrita. Ficou pratico para home office e estudo.',
      'Meu setup ganhou luz na medida certa sem brilho direto na tela. A proposta da light bar funciona mesmo.',
      'Gostei da ergonomia. Ela ilumina a area de trabalho sem criar sombra forte no teclado.',
      'O encaixe no monitor ficou firme e o design minimalista combinou bem com a mesa.',
      'Depois que comecei a usar, parei de acender a luz principal do quarto para trabalhar no computador.',
      'A mesa fica organizada e a iluminacao da area de trabalho fica uniforme. Resolveu bem meu problema de reflexo.',
      'Faz diferenca em longas horas no PC. O conforto visual melhora porque a tela nao recebe claridade direta.',
      'A luz nao vaza tanto para o ambiente e fica concentrada onde preciso, em cima do desk.',
      'Para quem trabalha a noite, essa barra ajuda a manter o ambiente mais agradavel sem cansar os olhos.',
      'Achei melhor do que luminaria lateral porque nao rouba espaco e ainda evita reflexo no monitor.',
      'A instalacao foi simples e a iluminacao da mesa ficou mais funcional para escrever e mexer no teclado.',
      'Conforto visual, mesa limpa e luz bem direcionada. Foi um dos upgrades mais uteis do meu setup.'
    ],
    array[4, 4, 4, 4, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5]
  ),
  (
    '%Fita LED Branco Quente%',
    94,
    array[
      'A luz fica realmente continua, sem os pontinhos aparentes. No painel da TV o acabamento ficou muito melhor.',
      'O branco quente deixou o quarto mais aconchegante e a iluminacao indireta ficou elegante.',
      'Gostei da uniformidade da luz COB. Para marcenaria e decoracao ela entrega visual bem mais limpo.',
      'Instalei embaixo do armario e o resultado ficou sofisticado. A luz espalha de forma bem homogênea.',
      'A temperatura de cor 3000K deixa o ambiente confortavel para relaxar sem parecer amarelada demais.',
      'Usei na cabeceira e a fita criou um clima muito agradavel. O efeito continuo faz bastante diferenca.',
      'A praticidade de ligar direto na tomada facilitou muito a instalacao no meu projeto.',
      'Para decoracao, essa fita passa visual premium porque nao fica marcando os LEDs individualmente.',
      'A luz uniforme valorizou o painel da sala e deu um ar mais acolhedor ao ambiente.',
      'Mesmo em area umida ela ficou segura e o acabamento blindado transmite mais confianca.',
      'Boa para quem quer ambiente aconchegante e iluminacao linear de verdade, sem falhas visiveis.'
    ],
    array[4, 4, 4, 5, 5, 5, 5, 5, 5, 5, 5]
  ),
  (
    '%Power Bank Turbo i2GO%',
    274,
    array[
      'A autonomia e excelente. Consegui passar uma viagem curta carregando celular e fone sem ficar na mao.',
      'O carregamento rapido de 20W realmente aparece no dia a dia, principalmente quando preciso sair com pressa.',
      'Os 20000mAh rendem bastante e o display ajuda a saber exatamente quanta carga ainda resta.',
      'Levei para uma viagem de onibus e segurou bem dois aparelhos. A capacidade faz diferenca fora de casa.',
      'Gostei de ter mais de uma porta. Facilita quando preciso carregar celular e acessorio ao mesmo tempo.',
      'O tamanho continua razoavel para mochila e a autonomia compensa bem para quem passa o dia fora.',
      'O Power Delivery entrega recarga mais rapida que meus bancos antigos. Para rotina corrida ajudou bastante.',
      'Usei em aeroporto, hotel e carro. O power bank manteve o celular sempre pronto e o display e util.',
      'A capacidade bate com a proposta. Nao precisei procurar tomada em viagem curta de trabalho.',
      'Boa opcao para quem usa GPS, camera e streaming fora de casa. A energia dura bastante.',
      'O corpo parece resistente e o carregamento ficou consistente em iPhone e Android aqui em casa.',
      'O visor digital facilita muito porque nao preciso adivinhar o nivel de bateria por LEDs.',
      'Para viagem e evento longo ele resolve. Aguenta varias recargas parciais sem drama.',
      'A combinacao de autonomia alta com carga rapida foi o principal motivo da compra e funcionou bem.',
      'Capacidade realista para o tamanho, recarga veloz e boa tranquilidade para dias corridos longe da tomada.'
    ],
    array[4, 4, 4, 4, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5]
  );

create temp table tmp_seed_reviews on commit drop as
with matched_products as (
  select
    p.id as product_id,
    p.name as product_name,
    c.sold_count,
    c.comments,
    c.ratings,
    array_length(c.comments, 1) as total_comments
  from public.products p
  join tmp_seed_catalog c on p.name ilike c.product_pattern
),
comment_rows as (
  select
    mp.product_id,
    mp.product_name,
    mp.sold_count,
    mp.total_comments,
    comment_text,
    comment_ord,
    mp.ratings[comment_ord] as rating_value
  from matched_products mp
  cross join lateral unnest(mp.comments) with ordinality as comment_list(comment_text, comment_ord)
),
ranked_users as (
  select
    mp.product_id,
    tu.user_id,
    row_number() over (
      partition by mp.product_id
      order by md5(mp.product_id || tu.user_id::text)
    ) as user_ord
  from matched_products mp
  cross join tmp_seed_users tu
)
select
  cr.product_id,
  ru.user_id,
  cr.rating_value as rating,
  cr.comment_text as text,
  cr.sold_count,
  now()
    - make_interval(
        days => ((cr.total_comments - cr.comment_ord) * 4 + ((cr.comment_ord * 7) % 9) + 2)::int,
        hours => (((cr.comment_ord * 13) % 23))::int
      ) as created_at
from comment_rows cr
join ranked_users ru
  on ru.product_id = cr.product_id
 and ru.user_ord = cr.comment_ord;

insert into public.product_reviews (product_id, user_id, rating, text, created_at)
select
  product_id,
  user_id,
  rating,
  text,
  created_at
from tmp_seed_reviews;

update public.products p
set
  rating = stats.avg_rating,
  reviews_count = stats.review_count,
  sold_count = stats.sold_count
from (
  select
    sr.product_id,
    round(avg(sr.rating), 1) as avg_rating,
    count(*)::integer as review_count,
    max(sr.sold_count) as sold_count
  from tmp_seed_reviews sr
  group by sr.product_id
) stats
where p.id = stats.product_id;

commit;
