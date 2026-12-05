// Fictional sample data over the real layout of Cemitério da Saudade, Piracicaba (SP).
import { SAUDADE_OUTLINE, SAUDADE_PATHS, SAUDADE_SECTIONS, SAUDADE_GRAVES } from './seed-cemetery.js';

const GATE = [-22.7279421, -47.6333593];
const OFFICE = [-22.7282, -47.6336];

// Illustrative plots for sale, a few metres off real paths.
const SALE_SPOTS = [
  ['Travessa D', -22.73021, -47.63492, 890000],
  ['Travessa E', -22.72982, -47.63500, 1250000],
  ['Travessa G', -22.72900, -47.63424, 690000],
];

function sectionAt(lat, lng) {
  const i = SAUDADE_SECTIONS.findIndex((ring) => {
    let inside = false;
    for (let a = 0, b = ring.length - 1; a < ring.length; b = a++) {
      const [ya, xa] = ring[a];
      const [yb, xb] = ring[b];
      if ((ya > lat) !== (yb > lat) && lng < ((xb - xa) * (lat - ya)) / (yb - ya) + xa) inside = !inside;
    }
    return inside;
  });
  return i >= 0 ? `q${i + 1}` : null;
}

export function seedData(now = Date.now()) {
  const hoursFromNow = (h) => new Date(now + h * 3600e3).toISOString();
  const daysAgo = (d) => new Date(now - d * 86400e3).toISOString().slice(0, 10);
  const [g1, g2, g3] = SAUDADE_GRAVES;

  return {
    meta: { catalogVersion: 1 },
    cemeteries: [
      {
        id: 'cem1', name: 'Cemitério da Saudade', address: 'Piracicaba, SP', lat: GATE[0], lng: GATE[1], overlay: null,
        hours: 'Todos os dias, das 7h às 18h. Em Finados, das 6h às 19h.',
        rules: 'Flores naturais são bem-vindas; vasos com água parada não são permitidos.\nCarros só entram com autorização da administração.\nCadeira de rodas disponível na administração, sem custo.\nReformas e placas no túmulo precisam de autorização prévia.',
        outline: SAUDADE_OUTLINE,
        paths: SAUDADE_PATHS,
        pois: [
          { kind: 'gate', name: 'Portão de entrada', lat: GATE[0], lng: GATE[1] },
          { kind: 'office', name: 'Administração e velório', lat: OFFICE[0], lng: OFFICE[1] },
          { kind: 'restroom', name: 'Banheiros', lat: -22.72845, lng: -47.63375 },
          { kind: 'water', name: 'Torneira para flores', lat: -22.72965, lng: -47.63445 },
          { kind: 'landmark', name: 'Praça central', lat: -22.73013, lng: -47.63564 },
          { kind: 'parking', name: 'Estacionamento na rua', lat: -22.72775, lng: -47.63330 },
        ],
      },
    ],
    sections: SAUDADE_SECTIONS.map((polygon, i) => ({ id: `q${i + 1}`, cemeteryId: 'cem1', name: `Quadra ${i + 1}`, polygon })),
    graves: [
      { id: 'jz1', cemeteryId: 'cem1', sectionId: 'q3', street: 'Travessa C', number: '12', lat: g1[0], lng: g1[1], accuracyM: 2, careUntil: '2027-06-30' },
      { id: 'jz2', cemeteryId: 'cem1', sectionId: 'q5', street: 'Travessa F', number: '48', lat: g2[0], lng: g2[1], accuracyM: 3, careUntil: null },
      ...SALE_SPOTS.map(([street, lat, lng, priceCents], i) => ({
        id: `jv${i + 1}`, cemeteryId: 'cem1', sectionId: sectionAt(lat, lng), street, number: `${101 + i * 7}`, lat, lng, accuracyM: 3, careUntil: null, forSaleCents: priceCents,
      })),
      { id: 'jz3', cemeteryId: 'cem1', sectionId: 'q7', street: 'Travessa G', number: '7', lat: g3[0], lng: g3[1], accuracyM: 4, careUntil: null },
    ],
    deceased: [
      {
        id: 'mariaap', name: 'Maria Aparecida dos Santos', birthDate: '1941-03-12', deathDate: daysAgo(5), photo: null,
        epitaph: 'Seu jeito de cuidar continua em cada um de nós.',
        bio: 'Professora por trinta e cinco anos, mãe de quatro filhos e avó de nove netos.\nCuidava do jardim todas as manhãs e fazia bolo de fubá aos domingos.',
        graveId: 'jz1', premium: true, published: true, gallery: ['/img/alameda.jpg', '/img/flores-mesa.jpg', '/img/vela.jpg'],
        // Sample key from RFC 4122's example UUID: nobody receives it.
        familyPix: '123e4567-e89b-12d3-a456-426614174000', familyPixName: 'Família Santos (exemplo)',
      },
      {
        id: 'josecar', name: 'José Carlos Oliveira', birthDate: '1956-08-02', deathDate: daysAgo(0), photo: null,
        epitaph: 'Amigo de todos e torcedor apaixonado.',
        bio: 'Marceneiro, pescador nas horas vagas e contador de histórias. Deixa a esposa, Ana, dois filhos e muitos amigos.',
        graveId: 'jz2', premium: false, published: true, gallery: [],
      },
      {
        id: 'antonio', name: 'Antônio Ribeiro Lima', birthDate: '1933-01-20', deathDate: '2019-05-10', photo: null,
        epitaph: '', bio: 'Ferroviário aposentado.', graveId: 'jz3', premium: false, published: true, gallery: [],
      },
    ],
    ceremonies: [
      { id: 'ev1', deceasedId: 'josecar', kind: 'wake', startsAt: hoursFromNow(20), durationMin: 240, place: 'Sala Ipê, velório do Cemitério da Saudade', lat: OFFICE[0], lng: OFFICE[1],
        streamUrl: '/img/capela.jpg', streamAccess: 'password', streamPassword: 'saudade', replayDays: '7', liveWall: true },
      { id: 'ev2', deceasedId: 'josecar', kind: 'burial', startsAt: hoursFromNow(25), durationMin: 60, place: 'Cemitério da Saudade, Quadra 5, Travessa F, número 48', lat: g2[0], lng: g2[1],
        streamUrl: '/img/capela.jpg', streamAccess: 'public', streamPassword: null, replayDays: '0', liveWall: false },
      { id: 'ev3', deceasedId: 'mariaap', kind: 'wake', startsAt: hoursFromNow(-100), durationMin: 240, place: 'Sala Jacarandá, velório do Cemitério da Saudade', lat: OFFICE[0], lng: OFFICE[1],
        streamUrl: '/img/capela.jpg', streamAccess: 'link', streamPassword: null, replayDays: '30', liveWall: true },
      { id: 'ev4', deceasedId: 'mariaap', kind: 'mass', startsAt: hoursFromNow(50), durationMin: 60, place: 'Paróquia de Exemplo, Piracicaba', lat: null, lng: null,
        streamUrl: '/img/capela.jpg', streamAccess: 'password', streamPassword: 'maria', replayDays: '30', liveWall: true },
    ],
    catalog: [
      plan('pl1', 'Individual', 'Para uma pessoa, sem dependentes.', 2990, 0, 0, 90, false,
        'Funeral completo\nRemoção em até 50 km\nVelório de até 24 horas\nCoroa de flores\nAtendimento 24 horas'),
      plan('pl2', 'Família', 'Titular e até seis dependentes.', 5990, 900, 6, 90, true,
        'Tudo do Individual para cada pessoa\nTranslado em até 200 km\nTanatopraxia\nHomenagem online por um ano'),
      plan('pl3', 'Família ampliada', 'Inclui pais e sogros.', 8990, 1200, 10, 120, false,
        'Tudo do Família\nCremação ou sepultamento à escolha\nTranslado nacional\nApoio com cartório e INSS'),
      { ...item('pk0', 'package', 'Cremação direta', 'Sem velório e sem cerimônia, pelo menor preço.', 249000, 'once', false,
        'Busca em até 30 km\nCremação sem velório e sem cerimônia\nUrna simples para as cinzas\nCertidão de óbito resolvida pela equipe\nCinzas entregues em casa ou retiradas na funerária'), includedAddonIds: ['ad1', 'ad9'] },
      item('pk1', 'package', 'Essencial', 'O necessário, com dignidade.', 289000, 'once', false,
        'Urna padrão\nPreparação do corpo\nVelório de até 12 horas\nRemoção em até 30 km\nOrientação da documentação'),
      { ...item('pk2', 'package', 'Tradicional', 'O mais escolhido pelas famílias.', 549000, 'once', true,
        'Urna envernizada\nTanatopraxia\nVelório de até 24 horas\nCoroa de flores\nRemoção em até 50 km\nCartório resolvido pela equipe'), includedAddonIds: ['ad5'] },
      { ...item('pk3', 'package', 'Superior', 'Cerimônia completa e sem preocupação.', 1190000, 'once', false,
        'Urna de madeira nobre\nTanatopraxia e ornamentação\nSala ampla por até 24 horas\nDuas coroas de flores\nCerimonialista\nTransmissão profissional'), includedAddonIds: ['ad7', 'ad5', 'ad6'] },
      item('ad1', 'addon', 'Cremação', 'Inclui a urna para as cinzas.', 320000, 'once'),
      item('ad2', 'addon', 'Translado', 'Cobrado pela distância da rota.', 450, 'km'),
      item('ad3', 'addon', 'Coroa de flores extra', 'Faixa com a mensagem da família.', 39000, 'once'),
      { ...item('ad4', 'addon', 'Transmissão pelo celular', 'Uma câmera fixa, link privado e gravação por 7 dias.', 19000, 'once', false,
        'Uma câmera fixa em tripé\nLink privado para mandar pelo WhatsApp\nGravação disponível por 7 dias\nMural de mensagens na página'), group: 'stream' },
      { ...item('ad7', 'addon', 'Transmissão profissional', 'Duas câmeras, operador no local e senha.', 59000, 'once', true,
        'Duas câmeras e microfone na fala\nOperador da equipe no local\nSenha para assistir, se a família quiser\nInternet de reserva por 4G\nGravação disponível por 30 dias\nPausa da câmera nos momentos íntimos'), group: 'stream' },
      item('ad8', 'addon', 'Vídeo da cerimônia editado', 'Entregue em até três dias, para guardar.', 29000, 'once', false,
        'Cortes dos melhores momentos\nLink para baixar em alta qualidade\nCópia num pendrive com caixa'),
      item('ad9', 'addon', 'Entrega das cinzas em casa', 'Levamos a urna até a família, em até 50 km.', 12000, 'once'),
      item('ad5', 'addon', 'Tanatopraxia', 'Conservação para velórios longos ou translado.', 89000, 'once'),
      item('ad6', 'addon', 'Cerimonialista', 'Conduz a despedida do começo ao fim.', 69000, 'once'),
      item('fl1', 'flowers', 'Coroa Serenidade', 'Flores brancas e folhagem, faixa inclusa.', 32000, 'once', true, '', '/img/coroa.jpg'),
      item('fl2', 'flowers', 'Coroa Saudade', 'Rosas, lírios e crisântemos.', 48000, 'once', false, '', '/img/coroa-saudade.jpg'),
      item('fl3', 'flowers', 'Arranjo de mesa', 'Para o velório ou para a casa da família.', 18000, 'once', false, '', '/img/arranjo-mesa.jpg'),
      { ...item('pp1', 'petpackage', 'Cremação coletiva', 'Qualquer porte. As cinzas não voltam.', 29000, 'once', false,
        'Busca em casa ou na clínica, em até 30 km\nCremação junto com outros animais\nCertificado com o nome do pet\nAs cinzas vão para um jardim de memória'), excludedAddonIds: ['pa2', 'pa5', 'pa6', 'pa9'] },
      { ...item('pp2', 'petpackage', 'Individual, até 15 kg', 'Gatos e cães pequenos. As cinzas voltam para você.', 69000, 'once', true,
        'Busca em casa ou na clínica, em até 30 km\nCremação só do seu pet\nPlaqueta numerada do começo ao fim\nFotos e aviso em cada etapa\nUrna simples e certificado\nCinzas prontas em até 5 dias úteis'), includedAddonIds: [] },
      { ...item('pp3', 'petpackage', 'Individual, de 15 a 45 kg', 'Cães médios e grandes. As cinzas voltam para você.', 89000, 'once', false,
        'Tudo da cremação até 15 kg\nEquipe de dois na remoção'), includedAddonIds: [] },
      { ...item('pp4', 'petpackage', 'Individual, acima de 45 kg', 'Cães gigantes. Animais de grande porte, sob consulta.', 129000, 'once', false,
        'Tudo da cremação até 45 kg\nVeículo próprio para porte grande'), includedAddonIds: [] },
      item('pa1', 'petaddon', 'Despedida na sala pet', '30 minutos para a família se despedir, antes da cremação.', 19000, 'once'),
      item('pa2', 'petaddon', 'Acompanhar a cremação', 'Presencial ou por vídeo ao vivo, para ter certeza.', 15000, 'once'),
      item('pa3', 'petaddon', 'Patinha em argila', 'Molde da patinha feito com cuidado antes da cremação.', 12000, 'once'),
      item('pa4', 'petaddon', 'Mecha de pelo', 'Guardada num frasquinho de vidro.', 6000, 'once'),
      item('pa5', 'petaddon', 'Urna de madeira com foto', 'No lugar da urna simples.', 26000, 'once'),
      item('pa6', 'petaddon', 'Pingente com cinzas', 'Prata, com um pouco das cinzas e o nome gravado.', 29000, 'once'),
      item('pa7', 'petaddon', 'Pedra de jardim gravada', 'Com o nome e as datas, para o quintal ou um vaso.', 18000, 'once'),
      item('pa8', 'petaddon', 'Busca fora do horário comercial', 'À noite, fim de semana e feriado.', 15000, 'once'),
      item('pa9', 'petaddon', 'Entrega das cinzas em casa', 'Em até 30 km.', 8000, 'once'),
      item('pl4', 'petplan', 'Plano Pet', 'Cremação individual paga em mensalidades, para um pet.', 2490, 'month', false,
        'Cremação individual até 45 kg, com busca\nUrna simples e certificado\nPatinha em argila\nCarência de 90 dias\nCada pet a mais custa outra mensalidade'),
      item('cr1', 'care', 'Cuidado do jazigo', 'Limpeza todo mês, flores frescas e foto pelo WhatsApp.', 8900, 'month', false,
        'Limpeza da lápide uma vez por mês\nFlores naturais da estação\nFoto do túmulo pelo WhatsApp depois de cada visita\nFlores extras em datas que a família marcar'),
      item('tr1', 'tribute', 'Homenagem completa', 'Galeria com até 30 fotos na página, renovada por ano.', 14900, 'year', false,
        'Galeria com até 30 fotos\nA família edita a história e as fotos\nPágina continua no ar depois do primeiro ano, só sem a galeria, se não renovar'),
      item('tr2', 'tribute', 'Placa de bronze com QR', 'Para a lápide, leva direto à homenagem.', 39000, 'once', false,
        'Bronze fundido, 10 × 10 cm\nFixação na lápide incluída\nPronta em até 15 dias'),
      item('tr3', 'tribute', 'Vídeo de homenagem', 'Fotos da família com música, pronto para compartilhar.', 19000, 'once', false,
        'Até 3 minutos e 40 fotos\nMúsica escolhida pela família\nUma rodada de ajustes\nPronto em até 3 dias'),
      item('tr4', 'tribute', 'Árvore em memória', 'Uma muda nativa plantada no nome de quem partiu.', 12000, 'once', false,
        'Muda nativa plantada em área de reflorestamento\nCertificado com o nome, para guardar ou imprimir\nO nome aparece na página da homenagem'),
      item('sp1', 'support', 'Assessoria depois da despedida', 'Certidões, pensão no INSS, seguros e bancos, por 60 dias.', 69000, 'once', false,
        'Acompanhamento por 60 dias\nLista dos documentos de cada pedido\nPedido da pensão por morte no Meu INSS\nAviso a bancos e seguradoras\nTaxas de cartório pagas à parte'),
      item('sp2', 'support', 'Acolhimento com psicóloga', 'Sessão de 50 minutos, por vídeo ou presencial.', 18000, 'once', false,
        'Psicóloga parceira com experiência em luto\nPrimeira conversa em até 7 dias\nPor vídeo ou no consultório'),
      item('sp3', 'support', 'Grupo de apoio ao luto', 'Roda de conversa gratuita, uma vez por mês, com psicóloga.', 0, 'once', false,
        'Aberto a qualquer pessoa, com ou sem plano\nPrimeiro sábado do mês, às 10h, na capela\nTambém por vídeo, para quem mora longe\nNinguém precisa falar se não quiser'),
    ],
    members: [
      {
        id: 'as1', name: 'Rosa Exemplo de Almeida', cpf: '52998224725', birthDate: '1958-04-17', number: '000123', planId: 'pl2',
        startDate: '2025-02-10', dependents: 'Carlos Exemplo de Almeida; 2025-02-10\nLúcia Exemplo de Almeida; 2026-11-20',
        paidUntil: new Date(now + 20 * 86400e3).toISOString().slice(0, 10),
      },
    ],
    messages: [
      { id: 'm1', deceasedId: 'mariaap', kind: 'message', author: 'Fernanda, neta', text: 'Vó, obrigada pelos abraços e pelas tardes no jardim.', status: 'approved', createdAt: hoursFromNow(-30) },
      { id: 'm2', deceasedId: 'mariaap', kind: 'candle', author: 'Paulo', text: '', status: 'approved', createdAt: hoursFromNow(-20) },
      { id: 'm3', deceasedId: 'mariaap', kind: 'message', author: 'Ex-aluno', text: 'A senhora me ensinou a ler. Gratidão para sempre.', status: 'pending', createdAt: hoursFromNow(-2) },
    ],
    requests: [],
  };
}

function item(id, kind, name, summary, priceCents, unit, featured = false, includes = '', photo = null) {
  return { id, kind, name, summary, includes, priceCents, unit, group: '', dependentCents: null, maxDependents: null, waitingDays: null, includedAddonIds: [], excludedAddonIds: [], photo, featured, active: true };
}

function plan(id, name, summary, priceCents, dependentCents, maxDependents, waitingDays, featured, includes) {
  return { ...item(id, 'plan', name, summary, priceCents, 'month', featured, includes), dependentCents, maxDependents, waitingDays };
}
