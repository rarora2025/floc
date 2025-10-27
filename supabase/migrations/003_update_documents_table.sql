-- Update documents table to use currentTXT instead of content
-- First, check if the content column exists and add currentTXT if needed

DO $$
BEGIN
    -- Add currentTXT column if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'documents' AND column_name = 'currentTXT'
    ) THEN
        -- If content exists, migrate data
        IF EXISTS (
            SELECT 1 FROM information_schema.columns 
            WHERE table_name = 'documents' AND column_name = 'content'
        ) THEN
            -- Add currentTXT with data from content
            ALTER TABLE documents ADD COLUMN currentTXT TEXT DEFAULT '';
            UPDATE documents SET currentTXT = content WHERE content IS NOT NULL;
            
            -- Make currentTXT NOT NULL after data migration
            ALTER TABLE documents ALTER COLUMN currentTXT SET NOT NULL;
            
            -- Drop the old content column
            ALTER TABLE documents DROP COLUMN IF EXISTS content;
        ELSE
            -- Just add currentTXT if content doesn't exist
            ALTER TABLE documents ADD COLUMN currentTXT TEXT NOT NULL DEFAULT '';
        END IF;
    END IF;
END $$;

