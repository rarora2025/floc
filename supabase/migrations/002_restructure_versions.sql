-- Drop existing versions table (will cascade delete existing version data)
DROP TABLE IF EXISTS versions CASCADE;

-- Recreate versions table with new structure
CREATE TABLE IF NOT EXISTS versions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  document_id UUID NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
  version_data JSONB NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable Row Level Security
ALTER TABLE versions ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Users can view versions in their documents" ON versions;
DROP POLICY IF EXISTS "Users can create versions in their documents" ON versions;
DROP POLICY IF EXISTS "Users can update versions in their documents" ON versions;
DROP POLICY IF EXISTS "Users can delete versions in their documents" ON versions;

-- Policies for versions
CREATE POLICY "Users can view versions in their documents"
  ON versions FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM documents
      INNER JOIN projects ON projects.id = documents.project_id
      WHERE documents.id = versions.document_id
      AND projects.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can create versions in their documents"
  ON versions FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM documents
      INNER JOIN projects ON projects.id = documents.project_id
      WHERE documents.id = versions.document_id
      AND projects.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can update versions in their documents"
  ON versions FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM documents
      INNER JOIN projects ON projects.id = documents.project_id
      WHERE documents.id = versions.document_id
      AND projects.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can delete versions in their documents"
  ON versions FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM documents
      INNER JOIN projects ON projects.id = documents.project_id
      WHERE documents.id = versions.document_id
      AND projects.user_id = auth.uid()
    )
  );

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_versions_document_id ON versions(document_id);
CREATE INDEX IF NOT EXISTS idx_versions_created_at ON versions(created_at DESC);

