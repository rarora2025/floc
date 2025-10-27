// Type definitions for Supabase database schema

export interface Database {
  public: {
    Tables: {
      projects: {
        Row: {
          id: string;
          name: string;
          user_id: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          user_id: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          user_id?: string;
          created_at?: string;
          updated_at?: string;
        };
      };
      documents: {
        Row: {
          id: string;
          project_id: string;
          name: string;
          currentTXT: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          project_id: string;
          name: string;
          currentTXT: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          project_id?: string;
          name?: string;
          currentTXT?: string;
          created_at?: string;
          updated_at?: string;
        };
      };
      versions: {
        Row: {
          id: string;
          document_id: string;
          version_data: any; // JSONB containing version metadata
          created_at: string;
        };
        Insert: {
          id?: string;
          document_id: string;
          version_data: any;
          created_at?: string;
        };
        Update: {
          id?: string;
          document_id?: string;
          version_data?: any;
          created_at?: string;
        };
      };
    };
  };
}

