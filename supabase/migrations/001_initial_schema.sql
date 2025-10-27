-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Create projects table
CREATE TABLE IF NOT EXISTS projects (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create documents table
CREATE TABLE IF NOT EXISTS documents (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  currentTXT TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create versions table
-- Each version is stored as a separate row with JSONB metadata
CREATE TABLE IF NOT EXISTS versions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  document_id UUID NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
  version_data JSONB NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable Row Level Security
ALTER TABLE projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE versions ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist and recreate
DROP POLICY IF EXISTS "Users can view their own projects" ON projects;
DROP POLICY IF EXISTS "Users can create their own projects" ON projects;
DROP POLICY IF EXISTS "Users can update their own projects" ON projects;
DROP POLICY IF EXISTS "Users can delete their own projects" ON projects;

-- Policies for projects
CREATE POLICY "Users can view their own projects"
  ON projects FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own projects"
  ON projects FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own projects"
  ON projects FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own projects"
  ON projects FOR DELETE
  USING (auth.uid() = user_id);

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Users can view documents in their projects" ON documents;
DROP POLICY IF EXISTS "Users can create documents in their projects" ON documents;
DROP POLICY IF EXISTS "Users can update documents in their projects" ON documents;
DROP POLICY IF EXISTS "Users can delete documents in their projects" ON documents;

-- Policies for documents
CREATE POLICY "Users can view documents in their projects"
  ON documents FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM projects
      WHERE projects.id = documents.project_id
      AND projects.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can create documents in their projects"
  ON documents FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM projects
      WHERE projects.id = documents.project_id
      AND projects.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can update documents in their projects"
  ON documents FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM projects
      WHERE projects.id = documents.project_id
      AND projects.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can delete documents in their projects"
  ON documents FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM projects
      WHERE projects.id = documents.project_id
      AND projects.user_id = auth.uid()
    )
  );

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
CREATE INDEX IF NOT EXISTS idx_documents_project_id ON documents(project_id);
CREATE INDEX IF NOT EXISTS idx_versions_document_id ON versions(document_id);
CREATE INDEX IF NOT EXISTS idx_projects_user_id ON projects(user_id);
CREATE INDEX IF NOT EXISTS idx_versions_created_at ON versions(created_at DESC);

