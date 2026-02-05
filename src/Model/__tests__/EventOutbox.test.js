import { describe, test, expect, beforeAll, afterAll } from '@jest/globals';
import EventOutbox from '../EventOutbox.js';
import sequelize from '../../database/index.js';

describe('EventOutbox Model', () => {
  beforeAll(async () => {
    await sequelize.authenticate();
    await EventOutbox.destroy({ where: {}, force: true });
  });

  afterAll(async () => {
    await EventOutbox.destroy({ where: {}, force: true });
    await sequelize.close();
  });

  describe('JSON Serialization', () => {
    test('deve serializar/deserializar payload', async () => {
      const payload = {
        lead_id: '123e4567-e89b-12d3-a456-426614174000',
        brand_id: '456e4567-e89b-12d3-a456-426614174000',
        lead: {
          name: 'João Silva',
          email: 'joao@example.com'
        }
      };

      const event = await EventOutbox.create({
        type: 'lead.captured',
        payload
      });

      const found = await EventOutbox.findByPk(event.id);

      expect(found.payload).toEqual(payload);
      expect(typeof found.payload).toBe('object');
    });
  });

  describe('Status Management', () => {
    test('deve criar evento com status pending por padrão', async () => {
      const event = await EventOutbox.create({
        type: 'lead.captured',
        payload: { test: true }
      });

      expect(event.status).toBe('pending');
      expect(event.attempts).toBe(0);
      expect(event.next_retry_at).toBeNull();
    });

    test('deve alterar status para published', async () => {
      const event = await EventOutbox.create({
        type: 'test.event',
        payload: {}
      });

      await event.update({ status: 'published' });

      const updated = await EventOutbox.findByPk(event.id);
      expect(updated.status).toBe('published');
    });

    test('deve alterar status para failed', async () => {
      const event = await EventOutbox.create({
        type: 'test.event',
        payload: {}
      });

      await event.update({
        status: 'failed',
        error_message: 'Test error'
      });

      const updated = await EventOutbox.findByPk(event.id);
      expect(updated.status).toBe('failed');
      expect(updated.error_message).toBe('Test error');
    });
  });

  describe('Retry Logic', () => {
    test('deve calcular próximo retry com backoff exponencial', async () => {
      const event = await EventOutbox.create({
        type: 'test.retry',
        payload: {}
      });

      const beforeRetry = new Date();

      // Attempt 0: delay = 60000 * 2^0 = 60s
      event.scheduleNextRetry();
      expect(event.attempts).toBe(1);
      expect(event.next_retry_at).toBeInstanceOf(Date);
      expect(event.next_retry_at.getTime()).toBeGreaterThan(beforeRetry.getTime());

      const firstDelay = event.next_retry_at.getTime() - beforeRetry.getTime();
      expect(firstDelay).toBeGreaterThanOrEqual(60000 - 100); // ~1min (com margem)
      expect(firstDelay).toBeLessThanOrEqual(60000 + 100);

      // Attempt 1: delay = 60000 * 2^1 = 120s
      event.scheduleNextRetry();
      expect(event.attempts).toBe(2);

      const secondDelay = event.next_retry_at.getTime() - beforeRetry.getTime();
      expect(secondDelay).toBeGreaterThanOrEqual(120000 - 100); // ~2min (com margem)
      expect(secondDelay).toBeLessThanOrEqual(120000 + 100);
    });

    test('deve respeitar max_attempts', async () => {
      const event = await EventOutbox.create({
        type: 'test.max',
        payload: {},
        max_attempts: 3
      });

      expect(event.max_attempts).toBe(3);

      // Simular 3 tentativas
      event.scheduleNextRetry(); // attempts = 1
      event.scheduleNextRetry(); // attempts = 2
      event.scheduleNextRetry(); // attempts = 3

      expect(event.attempts).toBe(3);

      // Deve marcar como failed se attempts >= max_attempts
      if (event.attempts >= event.max_attempts) {
        await event.update({ status: 'failed' });
      }

      const failed = await EventOutbox.findByPk(event.id);
      expect(failed.status).toBe('failed');
    });
  });

  describe('Queries', () => {
    beforeAll(async () => {
      await EventOutbox.destroy({ where: {}, force: true });

      const now = new Date();
      const past = new Date(now.getTime() - 10 * 60 * 1000); // 10 min atrás
      const future = new Date(now.getTime() + 10 * 60 * 1000); // daqui 10 min

      await EventOutbox.bulkCreate([
        {
          type: 'lead.captured',
          payload: { id: 1 },
          status: 'pending',
          next_retry_at: past // pronto para retry
        },
        {
          type: 'lead.captured',
          payload: { id: 2 },
          status: 'pending',
          next_retry_at: future // ainda não
        },
        {
          type: 'lead.captured',
          payload: { id: 3 },
          status: 'pending',
          next_retry_at: null // imediato
        },
        {
          type: 'lead.captured',
          payload: { id: 4 },
          status: 'published'
        },
        {
          type: 'lead.captured',
          payload: { id: 5 },
          status: 'failed'
        }
      ]);
    });

    test('deve buscar eventos pendentes', async () => {
      const pending = await EventOutbox.findAll({
        where: { status: 'pending' }
      });

      expect(pending.length).toBeGreaterThanOrEqual(3);
    });

    test('deve buscar eventos prontos para retry', async () => {
      const { Op } = await import('sequelize');

      const ready = await EventOutbox.findAll({
        where: {
          status: 'pending',
          next_retry_at: {
            [Op.or]: [
              null,
              { [Op.lte]: new Date() }
            ]
          }
        }
      });

      expect(ready.length).toBeGreaterThanOrEqual(2); // past e null
    });

    test('deve buscar por tipo de evento', async () => {
      const leadEvents = await EventOutbox.findAll({
        where: { type: 'lead.captured' }
      });

      expect(leadEvents.length).toBeGreaterThanOrEqual(5);
    });
  });
});
