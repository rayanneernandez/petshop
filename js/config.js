/* =====================================================
   EDITE AQUI os dados do seu pet shop.
   Tudo abaixo é EXEMPLO: troque antes de publicar.
   ===================================================== */
window.LOJA = {
  // DDI + DDD + número, só dígitos
  whatsapp: '5500000000000',
  telefone: '(00) 00000-0000',
  endereco: 'Rua Exemplo, 123, Bairro, Cidade',
  horario: 'Terça a sábado, das 9h às 18h',
  // dias sem atendimento: 0 = domingo, 1 = segunda ... 6 = sábado
  fechado: [0, 1],

  // preços em reais: [pequeno, médio, grande]
  servicos: [
    { id: 'banho', foto: 's-banho', nome: 'Banho e escovação', texto: 'Dois xampus, secagem com calma e escova até a raiz.', preco: [65, 85, 120] },
    { id: 'higienica', foto: 's-higienica', nome: 'Banho e tosa higiênica', texto: 'Patas, barriga e rosto aparados, com o banho incluso.', preco: [85, 105, 145] },
    { id: 'tesoura', foto: 's-tesoura', nome: 'Tosa na tesoura', texto: 'Corte à mão, no formato que combina com a raça. Banho incluso.', preco: [130, 160, 220] },
    { id: 'maquina', foto: 's-maquina', nome: 'Tosa na máquina', texto: 'Pelo curto e por igual, com acabamento na tesoura. Banho incluso.', preco: [110, 135, 185] },
    { id: 'desembolo', foto: 's-desembolo', nome: 'Desembolo', texto: 'Nó por nó, sem puxar. Se o melhor for tosar, a gente avisa antes.', preco: [50, 70, 100] },
    { id: 'hidratacao', foto: 's-hidratacao', nome: 'Hidratação', texto: 'Máscara de dez minutos para pelo seco ou opaco.', preco: [40, 50, 65] },
  ],

  // foto = nome do arquivo na pasta fotos/, sem o .webp
  produtos: [
    { id: 'xampu', foto: 'xampu', alt: 'Frasco âmbar com válvula na bancada do banheiro', nome: 'Xampu de aveia', texto: 'Pele sensível, 500 ml', preco: 48 },
    { id: 'escova', foto: 'escova', alt: 'Escova de madeira com cerdas de metal', nome: 'Escova de cerdas', texto: 'Para pelo médio e longo', preco: 62 },
    { id: 'bandana', foto: 'bandana', alt: 'Cachorro preto e branco com bandana vermelha', nome: 'Bandana Juba', texto: 'Algodão, três tamanhos', preco: 35 },
    { id: 'petisco', foto: 'petisco', alt: 'Biscoitos em formato de osso', nome: 'Biscoito de frango', texto: 'Assado, 100 g', preco: 29 },
  ],
};
