// Generated from Supabase schema
// Regenerate: npx supabase gen types typescript --project-id <id> > src/types/database.ts

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string
          display_name: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id: string
          display_name?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          display_name?: string | null
          created_at?: string
          updated_at?: string
        }
      }
      user_preferences: {
        Row: {
          user_id: string
          preferred_name: string | null
          timezone: string | null
          jarvis_voice_id: string | null
          verona_voice_id: string | null
          speech_rate: number | null
          push_enabled: boolean | null
          email_digest_enabled: boolean | null
          default_search_depth: string | null
          max_discussion_rounds: number | null
          reduced_motion: boolean | null
          hologram_quality: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          user_id: string
          preferred_name?: string | null
          timezone?: string | null
          jarvis_voice_id?: string | null
          verona_voice_id?: string | null
          speech_rate?: number | null
          push_enabled?: boolean | null
          email_digest_enabled?: boolean | null
          default_search_depth?: string | null
          max_discussion_rounds?: number | null
          reduced_motion?: boolean | null
          hologram_quality?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          user_id?: string
          preferred_name?: string | null
          timezone?: string | null
          jarvis_voice_id?: string | null
          verona_voice_id?: string | null
          speech_rate?: number | null
          push_enabled?: boolean | null
          email_digest_enabled?: boolean | null
          default_search_depth?: string | null
          max_discussion_rounds?: number | null
          reduced_motion?: boolean | null
          hologram_quality?: string | null
          created_at?: string
          updated_at?: string
        }
      }
      agents: {
        Row: {
          id: string
          display_name: string
          description: string | null
          system_prompt: string
          thinking_level: string
          model_id: string
          voice_config: Json
          color_primary: string
          color_secondary: string
          color_accent: string | null
          created_at: string
        }
        Insert: {
          id: string
          display_name: string
          description?: string | null
          system_prompt: string
          thinking_level?: string
          model_id?: string
          voice_config?: Json
          color_primary: string
          color_secondary: string
          color_accent?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          display_name?: string
          description?: string | null
          system_prompt?: string
          thinking_level?: string
          model_id?: string
          voice_config?: Json
          color_primary?: string
          color_secondary?: string
          color_accent?: string | null
          created_at?: string
        }
      }
      conversations: {
        Row: {
          id: string
          user_id: string
          agent_id: string
          title: string | null
          mode: string
          summary: string | null
          last_message_at: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          agent_id: string
          title?: string | null
          mode?: string
          summary?: string | null
          last_message_at?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          agent_id?: string
          title?: string | null
          mode?: string
          summary?: string | null
          last_message_at?: string | null
          created_at?: string
          updated_at?: string
        }
      }
      messages: {
        Row: {
          id: string
          conversation_id: string
          user_id: string
          role: string
          agent_id: string | null
          content: string
          token_count: number | null
          input_mode: string | null
          metadata: Json | null
          created_at: string
        }
        Insert: {
          id?: string
          conversation_id: string
          user_id: string
          role: string
          agent_id?: string | null
          content: string
          token_count?: number | null
          input_mode?: string | null
          metadata?: Json | null
          created_at?: string
        }
        Update: {
          id?: string
          conversation_id?: string
          user_id?: string
          role?: string
          agent_id?: string | null
          content?: string
          token_count?: number | null
          input_mode?: string | null
          metadata?: Json | null
          created_at?: string
        }
      }
      // ... additional tables follow same pattern
      // Full generated types will include: agent_messages, research_projects,
      // research_reports, research_sources, verification_results, memory_entries,
      // memory_embeddings, tasks, reminders, notifications, push_subscriptions,
      // automation_jobs, automation_logs, saved_documents, audit_logs
    }
    Views: Record<string, never>
    Functions: {
      search_memory: {
        Args: {
          p_user_id: string
          p_embedding: number[]
          p_match_threshold?: number
          p_match_count?: number
        }
        Returns: {
          id: string
          content: string
          category: string
          importance: number
          similarity: number
        }[]
      }
    }
    Enums: Record<string, never>
  }
}