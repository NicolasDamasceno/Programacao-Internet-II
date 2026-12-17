/**
 * ============================================================
 * As regras do hexágono, EXECUTÁVEIS.
 * ------------------------------------------------------------
 * Camada 2 da escada de enforcement do INVARIANTES.md (A1): a
 * direção de dependência deixou de ser texto e virou teste.
 * Rode:  npm run arch
 *
 *   domain/        <- application/ <- infra/        (adaptadores de saída)
 *                                  <- presentation/ (adaptadores de entrada)
 *
 * As setas só apontam para DENTRO. O núcleo (domain + application)
 * não importa nenhum pacote npm: nem express, nem Prisma, nem zod,
 * nem argon2/jsonwebtoken. Tecnologia é detalhe de adaptador.
 *
 * Histórico: na trilha ARQ estas regras vigiavam routes/controllers/
 * services/repositories. A Atividade "Arquitetura Hexagonal" trocou
 * as pastas pelos papéis do hexágono e as regras acompanharam —
 * mais estritas, nunca mais frouxas (ver IA.md).
 * ============================================================
 */
module.exports = {
  forbidden: [
    {
      name: "dominio-nao-depende-de-ninguem",
      comment:
        "domain/ é o centro do hexágono: não importa de application/, infra/, presentation/ nem de pacote npm algum. Precisa de algo externo? Declare uma porta em application/<contexto>/portas/ e implemente em infra/.",
      severity: "error",
      from: { path: "^src/domain" },
      to: { path: "^src/(?!domain)|^node_modules" },
    },
    {
      name: "aplicacao-so-conhece-o-dominio",
      comment:
        "Casos de uso e portas conhecem só o domínio. Importar infra/ ou presentation/ (ou express, Prisma, zod, argon2...) é pular a porta e acoplar o núcleo a uma tecnologia.",
      severity: "error",
      from: { path: "^src/application" },
      to: { path: "^src/(infra|presentation|app\\.ts|server\\.ts)|^node_modules" },
    },
    {
      name: "infra-nao-conhece-a-web",
      comment:
        "Adaptador de saída implementa porta; não sabe que existe HTTP. Nada de presentation/, express ou multer em infra/.",
      severity: "error",
      from: { path: "^src/infra" },
      to: { path: "^src/(presentation|app\\.ts|server\\.ts)|^node_modules/(express|multer)" },
    },
    {
      name: "entrada-nao-conhece-a-saida",
      comment:
        "Adaptador de entrada fala com o núcleo pelos casos de uso. Só composicao.ts (a raiz de composição) pode instanciar adaptadores de infra/.",
      severity: "error",
      from: { path: "^src/presentation", pathNot: "^src/presentation/composicao\\.ts$" },
      to: { path: "^src/infra|^node_modules/(@prisma|\\.prisma|better-sqlite3|argon2|jsonwebtoken)" },
    },
    {
      name: "rotas-so-ligam-fios",
      comment:
        "Uma rota declara método + caminho + validar(schema) + controller. Se ela importa caso de uso ou domínio, lógica está se escondendo na rota.",
      severity: "error",
      from: { path: "^src/presentation/rotas" },
      to: { path: "^src/(application|domain|infra)" },
    },
    {
      name: "so-repositorios-importam-o-driver",
      comment:
        "Acesso a dados mora em src/infra/repositorios. Qualquer outro arquivo que importe a conexão (src/infra/database), o driver ou o Prisma Client pulou a porta e acoplou-se ao motor de persistência.",
      severity: "error",
      // src/infra/database.ts é a própria conexão: ele PRECISA importar o driver.
      from: { path: "^src/(?!infra/repositorios/)", pathNot: "^src/infra/database\\.ts$" },
      to: { path: "^src/infra/database|^node_modules/(better-sqlite3|@prisma|\\.prisma)" },
    },
  ],
  options: {
    doNotFollow: { path: "node_modules" },
    tsPreCompilationDeps: true,
    tsConfig: { fileName: "tsconfig.json" },
  },
};
