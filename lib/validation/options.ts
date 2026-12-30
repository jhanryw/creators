// Separado do schema para o formulário não carregar o Zod antes do envio.
export const FOLLOWER_RANGES = [
  'Até 1.000', '1.001 a 5.000', '5.001 a 10.000', '10.001 a 30.000', '30.001 a 50.000', '50.001 a 100.000', 'Acima de 100.000',
] as const;
