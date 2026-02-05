import { DataTypes, Model } from 'sequelize';

/**
 * JobQueue Model - Fallback quando Redis/Bull está indisponível
 *
 * Garante que jobs críticos nunca se percam mesmo com Redis down
 */
export default class JobQueue extends Model {
  static init(sequelize) {
    super.init(
      {
        id: {
          type: DataTypes.BIGINT,
          autoIncrement: true,
          primaryKey: true,
        },
        queue_name: {
          type: DataTypes.STRING(100),
          allowNull: false,
          comment: 'Nome da fila (ex: lead-distribution, notifications)',
        },
        job_type: {
          type: DataTypes.STRING(100),
          allowNull: false,
          comment: 'Tipo do job (ex: distribute-lead, send-email)',
        },
        payload: {
          type: DataTypes.JSON,
          allowNull: false,
          comment: 'Dados do job em JSON',
        },
        status: {
          type: DataTypes.ENUM('pending', 'processing', 'completed', 'failed', 'dead'),
          defaultValue: 'pending',
          allowNull: false,
        },
        priority: {
          type: DataTypes.INTEGER,
          defaultValue: 0,
          allowNull: false,
          comment: 'Maior = mais prioritário',
        },
        attempts: {
          type: DataTypes.INTEGER,
          defaultValue: 0,
          allowNull: false,
        },
        max_attempts: {
          type: DataTypes.INTEGER,
          defaultValue: 3,
          allowNull: false,
        },
        error_message: {
          type: DataTypes.TEXT,
          allowNull: true,
        },
        error_stack: {
          type: DataTypes.TEXT,
          allowNull: true,
        },
        started_at: {
          type: DataTypes.DATE,
          allowNull: true,
        },
        completed_at: {
          type: DataTypes.DATE,
          allowNull: true,
        },
        failed_at: {
          type: DataTypes.DATE,
          allowNull: true,
        },
        scheduled_for: {
          type: DataTypes.DATE,
          allowNull: true,
          comment: 'Agendamento futuro (delayed jobs)',
        },
        timeout_ms: {
          type: DataTypes.INTEGER,
          defaultValue: 60000, // 1 minuto
          comment: 'Timeout em milissegundos',
        },
        metadata: {
          type: DataTypes.JSON,
          allowNull: true,
          comment: 'Metadados adicionais (user_id, ip, etc)',
        },
      },
      {
        sequelize,
        tableName: 'job_queue',
        timestamps: true,
        underscored: true,
        createdAt: 'created_at',
        updatedAt: 'updated_at',
        paranoid: false, // Não usa soft delete
        indexes: [
          { fields: ['queue_name'] },
          { fields: ['job_type'] },
          { fields: ['status'] },
          { fields: ['priority', 'created_at'] },
          { fields: ['scheduled_for'] },
          { fields: ['created_at'] },
        ],
      }
    );

    return this;
  }

  static associate(models) {
    // Sem associações por enquanto
  }

  /**
   * Marca job como processando
   */
  async markAsProcessing() {
    this.status = 'processing';
    this.started_at = new Date();
    this.attempts += 1;
    await this.save();
  }

  /**
   * Marca job como completado
   */
  async markAsCompleted() {
    this.status = 'completed';
    this.completed_at = new Date();
    await this.save();
  }

  /**
   * Marca job como falhado
   */
  async markAsFailed(error) {
    this.status = this.attempts >= this.max_attempts ? 'dead' : 'failed';
    this.failed_at = new Date();
    this.error_message = error.message;
    this.error_stack = error.stack;
    await this.save();
  }

  /**
   * Verifica se job expirou (timeout)
   */
  isTimedOut() {
    if (!this.started_at || this.status !== 'processing') {
      return false;
    }
    const elapsed = Date.now() - new Date(this.started_at).getTime();
    return elapsed > this.timeout_ms;
  }

  /**
   * Verifica se job pode ser reprocessado
   */
  canRetry() {
    return this.attempts < this.max_attempts;
  }
}
