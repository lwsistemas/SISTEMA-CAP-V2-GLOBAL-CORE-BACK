import { menuStructure } from '../Config/menu.js';

export class MenuService {
  /**
   * Constrói o menu baseado nas permissões do usuário
   * @param {Array} userPermissions - Array de permissões do usuário
   * @returns {Array} Menu filtrado
   */
  buildMenuForUser(userPermissions) {
    // Se não tiver permissões, retorna menu vazio
    if (!userPermissions || userPermissions.length === 0) {
      return [];
    }

    // Filtra o menu baseado nas permissões
    const filteredMenu = this.filterMenuByPermissions(menuStructure, userPermissions);

    return filteredMenu;
  }

  /**
   * Filtra menu recursivamente baseado nas permissões
   * @param {Array} menuItems - Itens do menu
   * @param {Array} permissions - Permissões do usuário
   * @returns {Array} Menu filtrado
   */
  filterMenuByPermissions(menuItems, permissions) {
    const filtered = [];

    for (const item of menuItems) {
      // Verifica se o usuário tem a permissão necessária
      if (this.hasPermission(item.permission, permissions)) {
        const filteredItem = { ...item };

        // Se tiver children, filtra recursivamente
        if (item.children && item.children.length > 0) {
          const filteredChildren = this.filterMenuByPermissions(item.children, permissions);

          // Só adiciona o item pai se tiver pelo menos 1 filho visível
          if (filteredChildren.length > 0) {
            filteredItem.children = filteredChildren;
            filtered.push(filteredItem);
          }
        } else {
          // Item sem children, adiciona direto
          filtered.push(filteredItem);
        }
      }
    }

    return filtered;
  }

  /**
   * Verifica se o usuário possui a permissão necessária
   * @param {String} requiredPermission - Permissão necessária
   * @param {Array} userPermissions - Permissões do usuário
   * @returns {Boolean}
   */
  hasPermission(requiredPermission, userPermissions) {
    // Se não requer permissão, libera
    if (!requiredPermission) {
      return true;
    }

    // Verifica se tem a permissão específica ou wildcard
    return (
      userPermissions.includes(requiredPermission) ||
      userPermissions.includes('*') ||
      userPermissions.includes('admin_access')
    );
  }

  /**
   * Retorna lista de todas as permissões disponíveis no sistema
   * @returns {Array} Lista de permissões
   */
  getAllPermissions() {
    const permissions = new Set();

    const extractPermissions = (items) => {
      for (const item of items) {
        if (item.permission) {
          permissions.add(item.permission);
        }
        if (item.children) {
          extractPermissions(item.children);
        }
      }
    };

    extractPermissions(menuStructure);
    return Array.from(permissions).sort();
  }

  /**
   * Retorna menu completo (para admin visualizar estrutura)
   * @returns {Array} Menu completo
   */
  getFullMenu() {
    return menuStructure;
  }
}

export default new MenuService();
