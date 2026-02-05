import { models } from '../database/index.js';
import { Sequelize } from 'sequelize';

const { Op } = Sequelize;

class DashboardRepository {
  /**
   * Obter resumo de clientes
   */
  async getClientsSummary(hierarchyContext = {}) {
    // Filtro hierárquico
    const baseWhere = {};

    // Manager: vê apenas clientes dos agentes do seu time
    if (hierarchyContext?.level === 'manager' && hierarchyContext.teamIds?.length > 0) {
      // TODO: Buscar user_ids dos agentes do time para filtrar
      baseWhere.assigned_agent_id = { [Op.in]: [] }; // Temporário: retorna vazio
    }
    // Agent: vê apenas seus próprios clientes
    else if (hierarchyContext?.level === 'agent' && hierarchyContext.userId) {
      baseWhere.assigned_agent_id = hierarchyContext.userId;
    }

    const total = await models.Client.count({ where: baseWhere });

    // TODO: Implementar relacionamento Client -> AgentProfile quando campo estiver no banco
    const emTimes = 0; // await models.Client.count({ where: { assigned_agent_id: { [Op.ne]: null } } });

    const descartados = await models.Client.count({
      where: { ...baseWhere, status: 'churned' }
    });

    // Contagem por status
    const porStatus = await models.Client.findAll({
      attributes: [
        'status',
        [Sequelize.fn('COUNT', Sequelize.col('id')), 'count']
      ],
      where: baseWhere,
      group: ['status'],
      raw: true
    });

    return {
      total,
      emTimes,
      descartados,
      porStatus: porStatus.reduce((acc, item) => {
        acc[item.status] = parseInt(item.count);
        return acc;
      }, {})
    };
  }

  /**
   * Obter resumo de times
   */
  async getTeamsSummary(hierarchyContext = {}) {
    // Filtro hierárquico
    const whereClause = { status: 'active' };

    // Manager: vê apenas seus times
    if (hierarchyContext?.level === 'manager' && hierarchyContext.teamIds?.length > 0) {
      whereClause.id = { [Op.in]: hierarchyContext.teamIds };
    }
    // Agent: vê apenas seu time
    else if (hierarchyContext?.level === 'agent' && hierarchyContext.teamIds?.length > 0) {
      whereClause.id = { [Op.in]: hierarchyContext.teamIds };
    }
    // Agent sem time: não vê nenhum time
    else if (hierarchyContext?.level === 'agent') {
      whereClause.id = -1; // Nenhum time
    }

    const totalAtivos = await models.Team.count({
      where: whereClause
    });

    const totalInativos = await models.Team.count({
      where: {
        status: 'inactive',
        ...(hierarchyContext?.level === 'manager' && hierarchyContext.teamIds?.length > 0
          ? { id: { [Op.in]: hierarchyContext.teamIds } }
          : hierarchyContext?.level === 'agent' && hierarchyContext.teamIds?.length > 0
          ? { id: { [Op.in]: hierarchyContext.teamIds } }
          : hierarchyContext?.level === 'agent'
          ? { id: -1 }
          : {})
      }
    });

    // Distribuição de times com agentes e clientes
    const distribuicao = await models.Team.findAll({
      attributes: [
        'id',
        'name',
        [
          Sequelize.literal('(SELECT COUNT(*) FROM agent_profiles WHERE agent_profiles.team_id = Team.id AND agent_profiles.deleted_at IS NULL)'),
          'totalAgentes'
        ],
        // TODO: Implementar contagem de clientes quando relacionamento Client -> AgentProfile existir
        [Sequelize.literal('0'), 'totalClientes']
      ],
      where: whereClause,
      raw: true
    });

    return {
      totalAtivos,
      totalInativos,
      distribuicao: distribuicao.map(team => ({
        id: team.id,
        nome: team.name,
        agentes: parseInt(team.totalAgentes) || 0,
        clientes: parseInt(team.totalClientes) || 0
      }))
    };
  }

  /**
   * Obter resumo de agentes
   */
  async getAgentsSummary(hierarchyContext = {}) {
    // Filtro hierárquico
    let baseWhere = {};

    // Manager: vê apenas agentes do seu time
    if (hierarchyContext?.level === 'manager' && hierarchyContext.teamIds?.length > 0) {
      baseWhere = { team_id: { [Op.in]: hierarchyContext.teamIds } };
    }
    // Agent: vê apenas a si mesmo + dados do gerente e time
    else if (hierarchyContext?.level === 'agent' && hierarchyContext.agentProfileId) {
      baseWhere = { id: hierarchyContext.agentProfileId };

      // Buscar dados do time e gerente do agent
      const agentProfile = await models.AgentProfile.findOne({
        where: { id: hierarchyContext.agentProfileId },
        attributes: ['id', 'agent_code', 'team_id'],
        include: [
          {
            model: models.Team,
            as: 'team',
            attributes: ['id', 'name', 'description', 'manager_id'],
            include: [
              {
                model: models.User,
                as: 'manager',
                attributes: ['id', 'full_name', 'email', 'phone']
              }
            ]
          }
        ]
      });

      // Contar colegas no mesmo time
      const colegasNoTime = agentProfile?.team_id
        ? await models.AgentProfile.count({
            where: {
              team_id: agentProfile.team_id,
              id: { [Op.ne]: hierarchyContext.agentProfileId } // Excluir ele mesmo
            }
          })
        : 0;

      return {
        totalCadastrados: 1, // Ele mesmo
        alocados: agentProfile?.team_id ? 1 : 0,
        semTime: agentProfile?.team_id ? 0 : 1,
        performance: [],
        // Dados extras para agent
        meuTime: agentProfile?.team ? {
          id: agentProfile.team.id,
          nome: agentProfile.team.name,
          descricao: agentProfile.team.description,
          totalColegas: colegasNoTime,
          totalAgentes: colegasNoTime + 1 // Colegas + ele mesmo
        } : null,
        meuGerente: agentProfile?.team?.manager ? {
          id: agentProfile.team.manager.id,
          nome: agentProfile.team.manager.full_name,
          email: agentProfile.team.manager.email,
          telefone: agentProfile.team.manager.phone
        } : null
      };
    }

    const totalCadastrados = await models.AgentProfile.count({ where: baseWhere });

    // Alocados
    const alocadosWhere = hierarchyContext?.level === 'manager' && hierarchyContext.teamIds?.length > 0
      ? { ...baseWhere }
      : { team_id: { [Op.ne]: null } };

    const alocados = await models.AgentProfile.count({ where: alocadosWhere });

    // Sem time
    const semTimeWhere = hierarchyContext?.level === 'manager' && hierarchyContext.teamIds?.length > 0
      ? { ...baseWhere, team_id: null }
      : { team_id: null };

    const semTime = await models.AgentProfile.count({ where: semTimeWhere });

    // TODO: Implementar performance quando relacionamento Client -> AgentProfile existir
    const performance = [];

    return {
      totalCadastrados,
      alocados,
      semTime,
      performance
    };
  }

  /**
   * Obter resumo financeiro
   */
  async getFinancialSummary(month = null, year = null) {
    const currentDate = new Date();
    const targetMonth = month || currentDate.getMonth() + 1;
    const targetYear = year || currentDate.getFullYear();

    // Entrada mensal (pagamentos recebidos) - status = 'paid'
    const entradaMensal = await models.Transaction.sum('final_value', {
      where: {
        type: { [Op.in]: ['payment', 'bonus'] },
        status: 'paid',
        paid_at: {
          [Op.and]: [
            Sequelize.where(Sequelize.fn('MONTH', Sequelize.col('paid_at')), targetMonth),
            Sequelize.where(Sequelize.fn('YEAR', Sequelize.col('paid_at')), targetYear)
          ]
        }
      }
    }) || 0;

    // Saída mensal (reembolsos, estornos, multas) - status = 'paid' ou 'refunded'
    const saidaMensal = await models.Transaction.sum('final_value', {
      where: {
        type: { [Op.in]: ['refund', 'chargeback', 'penalty'] },
        status: { [Op.in]: ['paid', 'refunded'] },
        paid_at: {
          [Op.and]: [
            Sequelize.where(Sequelize.fn('MONTH', Sequelize.col('paid_at')), targetMonth),
            Sequelize.where(Sequelize.fn('YEAR', Sequelize.col('paid_at')), targetYear)
          ]
        }
      }
    }) || 0;

    // Contratos fechados (ativos)
    const contratosFechados = await models.Contract.count({
      where: { status: 'active' }
    });

    // Valor total dos contratos ativos
    const valorContratos = await models.Contract.sum('value', {
      where: { status: 'active' }
    }) || 0;

    return {
      entradaMensal: parseFloat(entradaMensal).toFixed(2),
      saidaMensal: parseFloat(saidaMensal).toFixed(2),
      saldo: parseFloat(entradaMensal - saidaMensal).toFixed(2),
      contratosFechados,
      valorContratos: parseFloat(valorContratos).toFixed(2),
      periodo: {
        mes: targetMonth,
        ano: targetYear
      }
    };
  }

  /**
   * Obter resumo completo do dashboard
   */
  async getDashboardSummary(filters = {}, hierarchyContext = {}) {
    const { month, year } = filters;

    const [clientes, times, agentes, financeiro] = await Promise.all([
      this.getClientsSummary(hierarchyContext),
      this.getTeamsSummary(hierarchyContext),
      this.getAgentsSummary(hierarchyContext),
      this.getFinancialSummary(month, year, hierarchyContext)
    ]);

    return {
      clientes,
      times,
      agentes,
      financeiro
    };
  }
}

export default new DashboardRepository();
