/**
 * Paciente como o domínio (e a API) o conhece: camelCase, `active`
 * booleano. O formato do banco (snake_case, 0/1) nunca chega aqui —
 * a tradução é do adaptador em infra/repositorios/.
 *
 * Os nomes dos campos são os do contrato público da API (e do
 * frontend em public/): mudar um deles é mudar o contrato.
 */
export type Paciente = {
  readonly id: number;
  readonly name: string;
  readonly birthDate: string;
  readonly nationalId: string;
  readonly photoUrl: string | null;
  readonly active: boolean;
};
