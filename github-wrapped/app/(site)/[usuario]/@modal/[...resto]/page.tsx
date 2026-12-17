/**
 * Slot @modal em qualquer outra rota abaixo de /[usuario] (as telas): nada.
 *
 * Numa navegação no cliente, um slot paralelo que não casa com a nova URL
 * CONTINUA mostrando o que mostrava. Se alguém sair do modal por um <Link>
 * (e não pelo "voltar"), é esta página vazia que o fecha
 * (docs: parallel-routes, seção Modals).
 */
export default function ModalFechado() {
  return null;
}
