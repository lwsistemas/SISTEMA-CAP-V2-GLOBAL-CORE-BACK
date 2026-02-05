import Role from '../Model/RoleModel.js';
import { NotFoundError } from '../exceptions/ApiError.js';

export class RoleRepository {
  async findAll() {
    return Role.findAll({
      order: [['name', 'ASC']],
    });
  }

  async findById(id) {
    const role = await Role.findByPk(id);

    if (!role) {
      throw new NotFoundError('Role não encontrado');
    }

    return role;
  }

  async findByName(name) {
    return Role.findOne({ where: { name } });
  }

  async create(roleData) {
    return Role.create(roleData);
  }

  async update(id, roleData) {
    const role = await this.findById(id);
    return role.update(roleData);
  }

  async delete(id) {
    const role = await this.findById(id);
    return role.destroy();
  }

  async addPermission(id, permission) {
    const role = await this.findById(id);
    const permissions = [...role.permissions, permission];
    return role.update({ permissions });
  }

  async removePermission(id, permission) {
    const role = await this.findById(id);
    const permissions = role.permissions.filter(p => p !== permission);
    return role.update({ permissions });
  }
}

export default new RoleRepository();
