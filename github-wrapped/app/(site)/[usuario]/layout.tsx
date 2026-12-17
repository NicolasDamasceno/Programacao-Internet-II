/**
 * Layout de /[usuario]: recebe o slot paralelo `@modal` além de `children`.
 * Navegando DENTRO do app para /<usuario>/compartilhar, a rota interceptada
 * @modal/(.)compartilhar aparece no slot `modal`, por cima da tela atual.
 * Abrindo o link direto (ou dando F5), entra a página completa
 * compartilhar/page.tsx e o slot cai no default.tsx (vazio).
 */
export default function UsuarioLayout({ children, modal }: LayoutProps<"/[usuario]">) {
  return (
    <>
      {children}
      {modal}
    </>
  );
}
