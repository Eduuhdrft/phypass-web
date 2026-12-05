import { Role } from '../core/models/enums.model';
import { CpIconName } from '../shared/components/icon/icon.component';

/** Um item do menu principal. */
export interface NavItem {
  icon: CpIconName;
  label: string;
  route: string;
  /** Vazio significa visível para toda a equipe. */
  roles?: Role[];
  /**
   * Item financeiro: além do papel, depende da chave que o dono liga na
   * oficina. O papel sozinho não responde para o gerente.
   */
  finance?: boolean;
}

/**
 * Menu principal.
 *
 * A restrição por papel aqui é só para não oferecer um caminho que a pessoa não
 * pode seguir. Quem realmente barra o acesso é o backend, a cada requisição.
 */
export const NAV_ITEMS: NavItem[] = [
  { icon: 'gauge', label: 'Painel', route: '/painel' },
  { icon: 'helmet', label: 'Clientes', route: '/clientes' },
  { icon: 'moto', label: 'Motos', route: '/veiculos' },
  { icon: 'clipboard', label: 'Ordens de serviço', route: '/ordens' },
  { icon: 'wrench', label: 'Catálogo de serviços', route: '/servicos' },
  { icon: 'piston', label: 'Peças', route: '/pecas' },
  { icon: 'nut', label: 'Tipos de peça', route: '/tipos-de-peca' },
  { icon: 'chart', label: 'Financeiro', route: '/financeiro', roles: ['OWNER', 'MANAGER'], finance: true },
  { icon: 'receipt', label: 'Despesas', route: '/despesas', roles: ['OWNER', 'MANAGER'], finance: true },
  { icon: 'team', label: 'Equipe', route: '/equipe', roles: ['OWNER', 'MANAGER'] },
  { icon: 'garage', label: 'Minha oficina', route: '/oficina', roles: ['OWNER', 'MANAGER'] },
  { icon: 'user', label: 'Meu perfil', route: '/perfil' },
];
