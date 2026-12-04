// Fictional sample data. Coordinates sit over a real cemetery in São Paulo so the satellite view makes sense.
export function seedData(now = Date.now()) {
  const hoursFromNow = (h) => new Date(now + h * 3600e3).toISOString();
  const daysAgo = (d) => new Date(now - d * 86400e3).toISOString().slice(0, 10);
  const square = (id, name, south, west, north, east) => ({
    id, cemeteryId: 'cem1', name, polygon: [[south, west], [south, east], [north, east], [north, west]],
  });

  return {
    meta: { catalogVersion: 1 },
    cemeteries: [
      { id: 'cem1', name: 'Cemitério Jardim da Saudade', address: 'Rua de Exemplo, 1600, São Paulo', lat: -23.54915, lng: -46.65745, overlay: null },
    ],
    sections: [
      square('qa', 'Quadra A', -23.5500, -46.6580, -23.5495, -46.6572),
      square('qb', 'Quadra B', -23.5508, -46.6580, -23.5503, -46.6572),
      square('qc', 'Quadra C', -23.5508, -46.6570, -23.5503, -46.6562),
    ],
    graves: [
      { id: 'jz1', cemeteryId: 'cem1', sectionId: 'qa', street: 'Alameda das Flores', number: '12', lat: -23.54976, lng: -46.65765, accuracyM: 2, careUntil: '2027-06-30' },
      { id: 'jz2', cemeteryId: 'cem1', sectionId: 'qb', street: 'Alameda dos Ipês', number: '48', lat: -23.55056, lng: -46.65742, accuracyM: 3, careUntil: null },
      { id: 'jz3', cemeteryId: 'cem1', sectionId: 'qc', street: 'Rua da Paz', number: '7', lat: -23.55048, lng: -46.65648, accuracyM: 4, careUntil: null },
    ],
    deceased: [
      {
        id: 'mariaap', name: 'Maria Aparecida dos Santos', birthDate: '1941-03-12', deathDate: daysAgo(5), photo: null,
        epitaph: 'Seu jeito de cuidar continua em cada um de nós.',
        bio: 'Professora por trinta e cinco anos, mãe de quatro filhos e avó de nove netos.\nCuidava do jardim todas as manhãs e fazia bolo de fubá aos domingos.',
        graveId: 'jz1', premium: true, published: true, gallery: ['/img/alameda.jpg', '/img/flores-mesa.jpg', '/img/vela.jpg'],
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
      { id: 'ev1', deceasedId: 'josecar', kind: 'wake', startsAt: hoursFromNow(20), durationMin: 240, place: 'Sala Ipê, Capela Jardim da Saudade', lat: -23.54915, lng: -46.65745, streamUrl: null },
      { id: 'ev2', deceasedId: 'josecar', kind: 'burial', startsAt: hoursFromNow(25), durationMin: 60, place: 'Cemitério Jardim da Saudade, Quadra B, número 48', lat: -23.55056, lng: -46.65742, streamUrl: null },
    ],
    catalog: [
      plan('pl1', 'Individual', 'Para uma pessoa, sem dependentes.', 2990, 0, 0, 90, false,
        'Funeral completo\nRemoção em até 50 km\nVelório de até 24 horas\nCoroa de flores\nAtendimento 24 horas'),
      plan('pl2', 'Família', 'Titular e até seis dependentes.', 5990, 900, 6, 90, true,
        'Tudo do Individual para cada pessoa\nTranslado em até 200 km\nTanatopraxia\nHomenagem online por um ano'),
      plan('pl3', 'Família ampliada', 'Inclui pais e sogros.', 8990, 1200, 10, 120, false,
        'Tudo do Família\nCremação ou sepultamento à escolha\nTranslado nacional\nApoio com cartório e INSS'),
      item('pk1', 'package', 'Essencial', 'O necessário, com dignidade.', 289000, 'once', false,
        'Urna padrão\nPreparação do corpo\nVelório de até 12 horas\nRemoção em até 30 km\nOrientação da documentação'),
      { ...item('pk2', 'package', 'Tradicional', 'O mais escolhido pelas famílias.', 549000, 'once', true,
        'Urna envernizada\nTanatopraxia\nVelório de até 24 horas\nCoroa de flores\nRemoção em até 50 km\nCartório resolvido pela equipe'), includedAddonIds: ['ad5'] },
      { ...item('pk3', 'package', 'Superior', 'Cerimônia completa e sem preocupação.', 1190000, 'once', false,
        'Urna de madeira nobre\nTanatopraxia e ornamentação\nSala ampla por até 24 horas\nDuas coroas de flores\nCerimonialista\nTransmissão ao vivo'), includedAddonIds: ['ad4', 'ad5', 'ad6'] },
      item('ad1', 'addon', 'Cremação', 'Inclui a urna para as cinzas.', 320000, 'once'),
      item('ad2', 'addon', 'Translado', 'Cobrado pela distância da rota.', 450, 'km'),
      item('ad3', 'addon', 'Coroa de flores extra', 'Faixa com a mensagem da família.', 39000, 'once'),
      item('ad4', 'addon', 'Transmissão ao vivo', 'Para quem não pode estar presente.', 29000, 'once'),
      item('ad5', 'addon', 'Tanatopraxia', 'Conservação para velórios longos ou translado.', 89000, 'once'),
      item('ad6', 'addon', 'Cerimonialista', 'Conduz a despedida do começo ao fim.', 69000, 'once'),
      item('fl1', 'flowers', 'Coroa Serenidade', 'Flores brancas e folhagem, faixa inclusa.', 32000, 'once', true, '', '/img/coroa.jpg'),
      item('fl2', 'flowers', 'Coroa Saudade', 'Rosas, lírios e crisântemos.', 48000, 'once', false, '', '/img/flores-mesa.jpg'),
      item('fl3', 'flowers', 'Arranjo de mesa', 'Para o velório ou para a casa da família.', 18000, 'once', false, '', '/img/sala-velorio.jpg'),
      item('cr1', 'care', 'Cuidado do jazigo', 'Limpeza mensal, flores e foto pelo WhatsApp.', 8900, 'month'),
      item('tr1', 'tribute', 'Homenagem completa', 'Galeria de fotos na página por um ano.', 14900, 'year'),
      item('tr2', 'tribute', 'Placa de bronze com QR', 'Para a lápide, leva direto à homenagem.', 39000, 'once'),
      item('tr3', 'tribute', 'Vídeo de homenagem', 'Fotos da família com música, pronto para compartilhar.', 19000, 'once'),
      item('sp1', 'support', 'Assessoria depois da despedida', 'Certidões, pensão no INSS, seguros e bancos.', 69000, 'once'),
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
  return { id, kind, name, summary, includes, priceCents, unit, dependentCents: null, maxDependents: null, waitingDays: null, includedAddonIds: [], photo, featured, active: true };
}

function plan(id, name, summary, priceCents, dependentCents, maxDependents, waitingDays, featured, includes) {
  return { ...item(id, 'plan', name, summary, priceCents, 'month', featured, includes), dependentCents, maxDependents, waitingDays };
}
