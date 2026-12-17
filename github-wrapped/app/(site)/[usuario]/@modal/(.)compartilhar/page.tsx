import { Suspense } from "react";
import { Compartilhar, CompartilharCarregando } from "@/components/Compartilhar";
import { Modal } from "@/components/Modal";

/**
 * Rota INTERCEPTADA: `(.)compartilhar` captura /[usuario]/compartilhar
 * quando a navegação vem de dentro do app e a renderiza no slot @modal,
 * por cima da página atual — a URL muda, então o link continua compartilhável.
 */
export default function CompartilharModal({ params }: PageProps<"/[usuario]/compartilhar">) {
  return (
    <Modal>
      <Suspense fallback={<CompartilharCarregando />}>
        <Compartilhar params={params} />
      </Suspense>
    </Modal>
  );
}
