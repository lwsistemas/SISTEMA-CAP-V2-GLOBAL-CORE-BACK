-- Sincronizar todas as tabelas com os modelos

-- client_interactions
ALTER TABLE client_interactions 
ADD COLUMN IF NOT EXISTS interaction_type ENUM('call', 'email', 'whatsapp', 'meeting', 'sms', 'chat', 'video_call', 'note', 'other') NOT NULL DEFAULT 'note',
ADD COLUMN IF NOT EXISTS direction ENUM('inbound', 'outbound') DEFAULT 'outbound',
ADD COLUMN IF NOT EXISTS subject VARCHAR(255),
ADD COLUMN IF NOT EXISTS description TEXT,
ADD COLUMN IF NOT EXISTS outcome ENUM('successful', 'no_answer', 'voicemail', 'busy', 'scheduled', 'rejected', 'interested', 'not_interested', 'callback_requested', 'other'),
ADD COLUMN IF NOT EXISTS sentiment ENUM('positive', 'neutral', 'negative'),
ADD COLUMN IF NOT EXISTS duration_minutes INT,
ADD COLUMN IF NOT EXISTS scheduled_at DATETIME,
ADD COLUMN IF NOT EXISTS completed_at DATETIME,
ADD COLUMN IF NOT EXISTS follow_up_required BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS follow_up_date DATETIME,
ADD COLUMN IF NOT EXISTS recording_url VARCHAR(500),
ADD COLUMN IF NOT EXISTS attachments JSON,
ADD COLUMN IF NOT EXISTS metadata JSON;

-- Renomear user_id para agent_id se existir
-- ALTER TABLE client_interactions CHANGE COLUMN user_id agent_id BIGINT;

