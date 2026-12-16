export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      account: {
        Row: {
          canonical_name: string
          country_code: string | null
          created_at: string
          created_by: string | null
          created_from_import_row_id: string | null
          created_from_item_id: string | null
          domain: string | null
          id: string
          kind: string
          locked_fields: string[]
          merged_into_id: string | null
          native_name: string | null
          owner_user_id: string | null
          parent_account_id: string | null
          region: string | null
          research_status: string
          researched_at: string | null
          segment: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          canonical_name: string
          country_code?: string | null
          created_at?: string
          created_by?: string | null
          created_from_import_row_id?: string | null
          created_from_item_id?: string | null
          domain?: string | null
          id?: string
          kind: string
          locked_fields?: string[]
          merged_into_id?: string | null
          native_name?: string | null
          owner_user_id?: string | null
          parent_account_id?: string | null
          region?: string | null
          research_status?: string
          researched_at?: string | null
          segment?: string | null
          updated_at?: string
        }
        Update: {
          canonical_name?: string
          country_code?: string | null
          created_at?: string
          created_by?: string | null
          created_from_import_row_id?: string | null
          created_from_item_id?: string | null
          domain?: string | null
          id?: string
          kind?: string
          locked_fields?: string[]
          merged_into_id?: string | null
          native_name?: string | null
          owner_user_id?: string | null
          parent_account_id?: string | null
          region?: string | null
          research_status?: string
          researched_at?: string | null
          segment?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "account_created_from_import_row_fk"
            columns: ["created_from_import_row_id"]
            isOneToOne: false
            referencedRelation: "import_row"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "account_created_from_import_row_fk"
            columns: ["created_from_import_row_id"]
            isOneToOne: false
            referencedRelation: "v_import_row"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "account_created_from_item_id_fkey"
            columns: ["created_from_item_id"]
            isOneToOne: false
            referencedRelation: "source_item"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "account_created_from_item_id_fkey"
            columns: ["created_from_item_id"]
            isOneToOne: false
            referencedRelation: "v_ai_reader_queue"
            referencedColumns: ["source_item_id"]
          },
          {
            foreignKeyName: "account_created_from_item_id_fkey"
            columns: ["created_from_item_id"]
            isOneToOne: false
            referencedRelation: "v_hidden_pages"
            referencedColumns: ["source_item_id"]
          },
          {
            foreignKeyName: "account_created_from_item_id_fkey"
            columns: ["created_from_item_id"]
            isOneToOne: false
            referencedRelation: "v_saved_pages"
            referencedColumns: ["source_item_id"]
          },
          {
            foreignKeyName: "account_created_from_item_id_fkey"
            columns: ["created_from_item_id"]
            isOneToOne: false
            referencedRelation: "v_unread_pages"
            referencedColumns: ["source_item_id"]
          },
          {
            foreignKeyName: "account_merged_into_id_fkey"
            columns: ["merged_into_id"]
            isOneToOne: false
            referencedRelation: "account"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "account_merged_into_id_fkey"
            columns: ["merged_into_id"]
            isOneToOne: false
            referencedRelation: "v_account_coverage"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_merged_into_id_fkey"
            columns: ["merged_into_id"]
            isOneToOne: false
            referencedRelation: "v_account_research"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_merged_into_id_fkey"
            columns: ["merged_into_id"]
            isOneToOne: false
            referencedRelation: "v_contact_list"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_merged_into_id_fkey"
            columns: ["merged_into_id"]
            isOneToOne: false
            referencedRelation: "v_country_resellers"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_merged_into_id_fkey"
            columns: ["merged_into_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_base"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_merged_into_id_fkey"
            columns: ["merged_into_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_live"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_merged_into_id_fkey"
            columns: ["merged_into_id"]
            isOneToOne: false
            referencedRelation: "v_event_partners"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_merged_into_id_fkey"
            columns: ["merged_into_id"]
            isOneToOne: false
            referencedRelation: "v_lead_board"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_merged_into_id_fkey"
            columns: ["merged_into_id"]
            isOneToOne: false
            referencedRelation: "v_lead_standing"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_merged_into_id_fkey"
            columns: ["merged_into_id"]
            isOneToOne: false
            referencedRelation: "v_ssp_competitors"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_merged_into_id_fkey"
            columns: ["merged_into_id"]
            isOneToOne: false
            referencedRelation: "v_ssp_competitors"
            referencedColumns: ["competitor_account_id"]
          },
          {
            foreignKeyName: "account_merged_into_id_fkey"
            columns: ["merged_into_id"]
            isOneToOne: false
            referencedRelation: "v_waiver_list"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_owner_user_id_fkey"
            columns: ["owner_user_id"]
            isOneToOne: false
            referencedRelation: "app_user"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "account_parent_account_id_fkey"
            columns: ["parent_account_id"]
            isOneToOne: false
            referencedRelation: "account"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "account_parent_account_id_fkey"
            columns: ["parent_account_id"]
            isOneToOne: false
            referencedRelation: "v_account_coverage"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_parent_account_id_fkey"
            columns: ["parent_account_id"]
            isOneToOne: false
            referencedRelation: "v_account_research"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_parent_account_id_fkey"
            columns: ["parent_account_id"]
            isOneToOne: false
            referencedRelation: "v_contact_list"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_parent_account_id_fkey"
            columns: ["parent_account_id"]
            isOneToOne: false
            referencedRelation: "v_country_resellers"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_parent_account_id_fkey"
            columns: ["parent_account_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_base"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_parent_account_id_fkey"
            columns: ["parent_account_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_live"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_parent_account_id_fkey"
            columns: ["parent_account_id"]
            isOneToOne: false
            referencedRelation: "v_event_partners"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_parent_account_id_fkey"
            columns: ["parent_account_id"]
            isOneToOne: false
            referencedRelation: "v_lead_board"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_parent_account_id_fkey"
            columns: ["parent_account_id"]
            isOneToOne: false
            referencedRelation: "v_lead_standing"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_parent_account_id_fkey"
            columns: ["parent_account_id"]
            isOneToOne: false
            referencedRelation: "v_ssp_competitors"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_parent_account_id_fkey"
            columns: ["parent_account_id"]
            isOneToOne: false
            referencedRelation: "v_ssp_competitors"
            referencedColumns: ["competitor_account_id"]
          },
          {
            foreignKeyName: "account_parent_account_id_fkey"
            columns: ["parent_account_id"]
            isOneToOne: false
            referencedRelation: "v_waiver_list"
            referencedColumns: ["account_id"]
          },
        ]
      }
      account_alias: {
        Row: {
          account_id: string
          alias: string
          alias_type: string
          created_at: string
          created_by: string | null
          crm_key: string | null
          id: string
          language: string | null
          source_item_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          account_id: string
          alias: string
          alias_type?: string
          created_at?: string
          created_by?: string | null
          crm_key?: string | null
          id?: string
          language?: string | null
          source_item_id?: string | null
          updated_at?: string
        }
        Update: {
          account_id?: string
          alias?: string
          alias_type?: string
          created_at?: string
          created_by?: string | null
          crm_key?: string | null
          id?: string
          language?: string | null
          source_item_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "account_alias_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "account"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "account_alias_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_account_coverage"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_alias_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_account_research"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_alias_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_contact_list"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_alias_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_country_resellers"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_alias_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_base"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_alias_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_live"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_alias_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_event_partners"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_alias_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_lead_board"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_alias_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_lead_standing"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_alias_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_ssp_competitors"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_alias_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_ssp_competitors"
            referencedColumns: ["competitor_account_id"]
          },
          {
            foreignKeyName: "account_alias_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_waiver_list"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_alias_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: false
            referencedRelation: "source_item"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "account_alias_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: false
            referencedRelation: "v_ai_reader_queue"
            referencedColumns: ["source_item_id"]
          },
          {
            foreignKeyName: "account_alias_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: false
            referencedRelation: "v_hidden_pages"
            referencedColumns: ["source_item_id"]
          },
          {
            foreignKeyName: "account_alias_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: false
            referencedRelation: "v_saved_pages"
            referencedColumns: ["source_item_id"]
          },
          {
            foreignKeyName: "account_alias_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: false
            referencedRelation: "v_unread_pages"
            referencedColumns: ["source_item_id"]
          },
        ]
      }
      account_brief: {
        Row: {
          account_id: string
          ai_run_id: string | null
          built_at: string
          cited_claim_ids: string[]
          fields: NonNullable<Json>
          input_hash: string
          prompt_version_id: string | null
        }
        ComputedFields: never
        Insert: {
          account_id: string
          ai_run_id?: string | null
          built_at?: string
          cited_claim_ids?: string[]
          fields?: NonNullable<Json>
          input_hash: string
          prompt_version_id?: string | null
        }
        Update: {
          account_id?: string
          ai_run_id?: string | null
          built_at?: string
          cited_claim_ids?: string[]
          fields?: NonNullable<Json>
          input_hash?: string
          prompt_version_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "account_brief_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: true
            referencedRelation: "account"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "account_brief_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: true
            referencedRelation: "v_account_coverage"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_brief_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: true
            referencedRelation: "v_account_research"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_brief_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: true
            referencedRelation: "v_contact_list"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_brief_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: true
            referencedRelation: "v_country_resellers"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_brief_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: true
            referencedRelation: "v_dfr_account_profile_base"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_brief_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: true
            referencedRelation: "v_dfr_account_profile_live"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_brief_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: true
            referencedRelation: "v_event_partners"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_brief_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: true
            referencedRelation: "v_lead_board"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_brief_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: true
            referencedRelation: "v_lead_standing"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_brief_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: true
            referencedRelation: "v_ssp_competitors"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_brief_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: true
            referencedRelation: "v_ssp_competitors"
            referencedColumns: ["competitor_account_id"]
          },
          {
            foreignKeyName: "account_brief_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: true
            referencedRelation: "v_waiver_list"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_brief_ai_run_id_fkey"
            columns: ["ai_run_id"]
            isOneToOne: false
            referencedRelation: "ai_run"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "account_brief_prompt_version_id_fkey"
            columns: ["prompt_version_id"]
            isOneToOne: false
            referencedRelation: "prompt_version"
            referencedColumns: ["id"]
          },
        ]
      }
      account_change: {
        Row: {
          account_id: string
          actor_user_id: string | null
          at: string
          field: string
          from_value: string | null
          id: string
          job_run_id: string | null
          source: string
          to_value: string | null
        }
        ComputedFields: never
        Insert: {
          account_id: string
          actor_user_id?: string | null
          at?: string
          field: string
          from_value?: string | null
          id?: string
          job_run_id?: string | null
          source?: string
          to_value?: string | null
        }
        Update: {
          account_id?: string
          actor_user_id?: string | null
          at?: string
          field?: string
          from_value?: string | null
          id?: string
          job_run_id?: string | null
          source?: string
          to_value?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "account_change_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "account"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "account_change_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_account_coverage"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_change_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_account_research"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_change_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_contact_list"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_change_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_country_resellers"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_change_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_base"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_change_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_live"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_change_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_event_partners"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_change_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_lead_board"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_change_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_lead_standing"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_change_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_ssp_competitors"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_change_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_ssp_competitors"
            referencedColumns: ["competitor_account_id"]
          },
          {
            foreignKeyName: "account_change_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_waiver_list"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_change_actor_user_id_fkey"
            columns: ["actor_user_id"]
            isOneToOne: false
            referencedRelation: "app_user"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "account_change_job_run_id_fkey"
            columns: ["job_run_id"]
            isOneToOne: false
            referencedRelation: "job_run"
            referencedColumns: ["id"]
          },
        ]
      }
      account_derived_snapshot: {
        Row: {
          account_id: string
          field: string
          updated_at: string
          value: string | null
        }
        ComputedFields: never
        Insert: {
          account_id: string
          field: string
          updated_at?: string
          value?: string | null
        }
        Update: {
          account_id?: string
          field?: string
          updated_at?: string
          value?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "account_derived_snapshot_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "account"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "account_derived_snapshot_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_account_coverage"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_derived_snapshot_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_account_research"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_derived_snapshot_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_contact_list"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_derived_snapshot_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_country_resellers"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_derived_snapshot_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_base"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_derived_snapshot_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_live"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_derived_snapshot_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_event_partners"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_derived_snapshot_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_lead_board"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_derived_snapshot_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_lead_standing"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_derived_snapshot_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_ssp_competitors"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_derived_snapshot_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_ssp_competitors"
            referencedColumns: ["competitor_account_id"]
          },
          {
            foreignKeyName: "account_derived_snapshot_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_waiver_list"
            referencedColumns: ["account_id"]
          },
        ]
      }
      account_dfr_profile: {
        Row: {
          account_id: string
          agency_type: string
          created_at: string
          created_by: string | null
          fit_override: number | null
          fit_score: number | null
          intent_score: number | null
          next_step: string | null
          path_in: string | null
          reference_ok: boolean
          reference_ok_at: string | null
          reference_ok_by: string | null
          score: number | null
          score_breakdown: Json | null
          score_rule_version: string | null
          scored_at: string | null
          scuba_manual: NonNullable<Json>
          size_band: string | null
          tier: number | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          account_id: string
          agency_type: string
          created_at?: string
          created_by?: string | null
          fit_override?: number | null
          fit_score?: number | null
          intent_score?: number | null
          next_step?: string | null
          path_in?: string | null
          reference_ok?: boolean
          reference_ok_at?: string | null
          reference_ok_by?: string | null
          score?: number | null
          score_breakdown?: Json | null
          score_rule_version?: string | null
          scored_at?: string | null
          scuba_manual?: NonNullable<Json>
          size_band?: string | null
          tier?: number | null
          updated_at?: string
        }
        Update: {
          account_id?: string
          agency_type?: string
          created_at?: string
          created_by?: string | null
          fit_override?: number | null
          fit_score?: number | null
          intent_score?: number | null
          next_step?: string | null
          path_in?: string | null
          reference_ok?: boolean
          reference_ok_at?: string | null
          reference_ok_by?: string | null
          score?: number | null
          score_breakdown?: Json | null
          score_rule_version?: string | null
          scored_at?: string | null
          scuba_manual?: NonNullable<Json>
          size_band?: string | null
          tier?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "account_dfr_profile_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: true
            referencedRelation: "account"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "account_dfr_profile_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: true
            referencedRelation: "v_account_coverage"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_dfr_profile_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: true
            referencedRelation: "v_account_research"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_dfr_profile_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: true
            referencedRelation: "v_contact_list"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_dfr_profile_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: true
            referencedRelation: "v_country_resellers"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_dfr_profile_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: true
            referencedRelation: "v_dfr_account_profile_base"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_dfr_profile_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: true
            referencedRelation: "v_dfr_account_profile_live"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_dfr_profile_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: true
            referencedRelation: "v_event_partners"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_dfr_profile_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: true
            referencedRelation: "v_lead_board"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_dfr_profile_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: true
            referencedRelation: "v_lead_standing"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_dfr_profile_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: true
            referencedRelation: "v_ssp_competitors"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_dfr_profile_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: true
            referencedRelation: "v_ssp_competitors"
            referencedColumns: ["competitor_account_id"]
          },
          {
            foreignKeyName: "account_dfr_profile_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: true
            referencedRelation: "v_waiver_list"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_dfr_profile_reference_ok_by_fkey"
            columns: ["reference_ok_by"]
            isOneToOne: false
            referencedRelation: "app_user"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "account_dfr_profile_score_rule_version_fkey"
            columns: ["score_rule_version"]
            isOneToOne: false
            referencedRelation: "rule_version"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "account_dfr_profile_score_rule_version_fkey"
            columns: ["score_rule_version"]
            isOneToOne: false
            referencedRelation: "v_country_market"
            referencedColumns: ["rule_version_id"]
          },
        ]
      }
      account_relationship: {
        Row: {
          created_at: string
          created_by: string | null
          evidence_claim_id: string | null
          from_account_id: string
          id: string
          rel_type: string
          since: string | null
          to_account_id: string
          until: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          evidence_claim_id?: string | null
          from_account_id: string
          id?: string
          rel_type: string
          since?: string | null
          to_account_id: string
          until?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          evidence_claim_id?: string | null
          from_account_id?: string
          id?: string
          rel_type?: string
          since?: string | null
          to_account_id?: string
          until?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "account_relationship_evidence_claim_fk"
            columns: ["evidence_claim_id"]
            isOneToOne: false
            referencedRelation: "claim"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "account_relationship_evidence_claim_fk"
            columns: ["evidence_claim_id"]
            isOneToOne: false
            referencedRelation: "v_claim_dates"
            referencedColumns: ["claim_id"]
          },
          {
            foreignKeyName: "account_relationship_evidence_claim_fk"
            columns: ["evidence_claim_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_base"
            referencedColumns: ["dock_expansion_claim_id"]
          },
          {
            foreignKeyName: "account_relationship_evidence_claim_fk"
            columns: ["evidence_claim_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_base"
            referencedColumns: ["expansion_claim_id"]
          },
          {
            foreignKeyName: "account_relationship_evidence_claim_fk"
            columns: ["evidence_claim_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_live"
            referencedColumns: ["dock_expansion_claim_id"]
          },
          {
            foreignKeyName: "account_relationship_evidence_claim_fk"
            columns: ["evidence_claim_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_live"
            referencedColumns: ["expansion_claim_id"]
          },
          {
            foreignKeyName: "account_relationship_evidence_claim_fk"
            columns: ["evidence_claim_id"]
            isOneToOne: false
            referencedRelation: "v_lead_board"
            referencedColumns: ["dock_claim_id"]
          },
          {
            foreignKeyName: "account_relationship_evidence_claim_fk"
            columns: ["evidence_claim_id"]
            isOneToOne: false
            referencedRelation: "v_lead_standing"
            referencedColumns: ["dock_claim_id"]
          },
          {
            foreignKeyName: "account_relationship_evidence_claim_fk"
            columns: ["evidence_claim_id"]
            isOneToOne: false
            referencedRelation: "v_signal_queue"
            referencedColumns: ["claim_id"]
          },
          {
            foreignKeyName: "account_relationship_from_account_id_fkey"
            columns: ["from_account_id"]
            isOneToOne: false
            referencedRelation: "account"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "account_relationship_from_account_id_fkey"
            columns: ["from_account_id"]
            isOneToOne: false
            referencedRelation: "v_account_coverage"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_relationship_from_account_id_fkey"
            columns: ["from_account_id"]
            isOneToOne: false
            referencedRelation: "v_account_research"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_relationship_from_account_id_fkey"
            columns: ["from_account_id"]
            isOneToOne: false
            referencedRelation: "v_contact_list"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_relationship_from_account_id_fkey"
            columns: ["from_account_id"]
            isOneToOne: false
            referencedRelation: "v_country_resellers"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_relationship_from_account_id_fkey"
            columns: ["from_account_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_base"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_relationship_from_account_id_fkey"
            columns: ["from_account_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_live"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_relationship_from_account_id_fkey"
            columns: ["from_account_id"]
            isOneToOne: false
            referencedRelation: "v_event_partners"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_relationship_from_account_id_fkey"
            columns: ["from_account_id"]
            isOneToOne: false
            referencedRelation: "v_lead_board"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_relationship_from_account_id_fkey"
            columns: ["from_account_id"]
            isOneToOne: false
            referencedRelation: "v_lead_standing"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_relationship_from_account_id_fkey"
            columns: ["from_account_id"]
            isOneToOne: false
            referencedRelation: "v_ssp_competitors"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_relationship_from_account_id_fkey"
            columns: ["from_account_id"]
            isOneToOne: false
            referencedRelation: "v_ssp_competitors"
            referencedColumns: ["competitor_account_id"]
          },
          {
            foreignKeyName: "account_relationship_from_account_id_fkey"
            columns: ["from_account_id"]
            isOneToOne: false
            referencedRelation: "v_waiver_list"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_relationship_to_account_id_fkey"
            columns: ["to_account_id"]
            isOneToOne: false
            referencedRelation: "account"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "account_relationship_to_account_id_fkey"
            columns: ["to_account_id"]
            isOneToOne: false
            referencedRelation: "v_account_coverage"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_relationship_to_account_id_fkey"
            columns: ["to_account_id"]
            isOneToOne: false
            referencedRelation: "v_account_research"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_relationship_to_account_id_fkey"
            columns: ["to_account_id"]
            isOneToOne: false
            referencedRelation: "v_contact_list"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_relationship_to_account_id_fkey"
            columns: ["to_account_id"]
            isOneToOne: false
            referencedRelation: "v_country_resellers"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_relationship_to_account_id_fkey"
            columns: ["to_account_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_base"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_relationship_to_account_id_fkey"
            columns: ["to_account_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_live"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_relationship_to_account_id_fkey"
            columns: ["to_account_id"]
            isOneToOne: false
            referencedRelation: "v_event_partners"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_relationship_to_account_id_fkey"
            columns: ["to_account_id"]
            isOneToOne: false
            referencedRelation: "v_lead_board"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_relationship_to_account_id_fkey"
            columns: ["to_account_id"]
            isOneToOne: false
            referencedRelation: "v_lead_standing"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_relationship_to_account_id_fkey"
            columns: ["to_account_id"]
            isOneToOne: false
            referencedRelation: "v_ssp_competitors"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_relationship_to_account_id_fkey"
            columns: ["to_account_id"]
            isOneToOne: false
            referencedRelation: "v_ssp_competitors"
            referencedColumns: ["competitor_account_id"]
          },
          {
            foreignKeyName: "account_relationship_to_account_id_fkey"
            columns: ["to_account_id"]
            isOneToOne: false
            referencedRelation: "v_waiver_list"
            referencedColumns: ["account_id"]
          },
        ]
      }
      account_research: {
        Row: {
          account_id: string
          created_at: string
          dji_dock: string | null
          drone_evidence: string
          linkedin_url: string | null
          partners: string[]
          record: NonNullable<Json>
          researched_on: string
          revenue_amount: number | null
          revenue_basis: string | null
          revenue_currency: string | null
          revenue_scope: string | null
          revenue_source_url: string | null
          revenue_year: number | null
          source: string
          summary: string | null
          updated_at: string
          updated_by: string | null
          uses_flytbase: boolean
          website: string | null
        }
        ComputedFields: never
        Insert: {
          account_id: string
          created_at?: string
          dji_dock?: string | null
          drone_evidence?: string
          linkedin_url?: string | null
          partners?: string[]
          record?: NonNullable<Json>
          researched_on: string
          revenue_amount?: number | null
          revenue_basis?: string | null
          revenue_currency?: string | null
          revenue_scope?: string | null
          revenue_source_url?: string | null
          revenue_year?: number | null
          source: string
          summary?: string | null
          updated_at?: string
          updated_by?: string | null
          uses_flytbase?: boolean
          website?: string | null
        }
        Update: {
          account_id?: string
          created_at?: string
          dji_dock?: string | null
          drone_evidence?: string
          linkedin_url?: string | null
          partners?: string[]
          record?: NonNullable<Json>
          researched_on?: string
          revenue_amount?: number | null
          revenue_basis?: string | null
          revenue_currency?: string | null
          revenue_scope?: string | null
          revenue_source_url?: string | null
          revenue_year?: number | null
          source?: string
          summary?: string | null
          updated_at?: string
          updated_by?: string | null
          uses_flytbase?: boolean
          website?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "account_research_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: true
            referencedRelation: "account"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "account_research_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: true
            referencedRelation: "v_account_coverage"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_research_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: true
            referencedRelation: "v_account_research"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_research_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: true
            referencedRelation: "v_contact_list"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_research_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: true
            referencedRelation: "v_country_resellers"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_research_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: true
            referencedRelation: "v_dfr_account_profile_base"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_research_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: true
            referencedRelation: "v_dfr_account_profile_live"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_research_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: true
            referencedRelation: "v_event_partners"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_research_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: true
            referencedRelation: "v_lead_board"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_research_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: true
            referencedRelation: "v_lead_standing"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_research_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: true
            referencedRelation: "v_ssp_competitors"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_research_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: true
            referencedRelation: "v_ssp_competitors"
            referencedColumns: ["competitor_account_id"]
          },
          {
            foreignKeyName: "account_research_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: true
            referencedRelation: "v_waiver_list"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_research_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "app_user"
            referencedColumns: ["id"]
          },
        ]
      }
      account_review_status: {
        Row: {
          account_id: string
          notes: string | null
          reason: string | null
          set_at: string
          set_by: string | null
          status: string | null
        }
        ComputedFields: never
        Insert: {
          account_id: string
          notes?: string | null
          reason?: string | null
          set_at?: string
          set_by?: string | null
          status?: string | null
        }
        Update: {
          account_id?: string
          notes?: string | null
          reason?: string | null
          set_at?: string
          set_by?: string | null
          status?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "account_review_status_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: true
            referencedRelation: "account"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "account_review_status_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: true
            referencedRelation: "v_account_coverage"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_review_status_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: true
            referencedRelation: "v_account_research"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_review_status_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: true
            referencedRelation: "v_contact_list"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_review_status_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: true
            referencedRelation: "v_country_resellers"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_review_status_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: true
            referencedRelation: "v_dfr_account_profile_base"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_review_status_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: true
            referencedRelation: "v_dfr_account_profile_live"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_review_status_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: true
            referencedRelation: "v_event_partners"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_review_status_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: true
            referencedRelation: "v_lead_board"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_review_status_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: true
            referencedRelation: "v_lead_standing"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_review_status_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: true
            referencedRelation: "v_ssp_competitors"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_review_status_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: true
            referencedRelation: "v_ssp_competitors"
            referencedColumns: ["competitor_account_id"]
          },
          {
            foreignKeyName: "account_review_status_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: true
            referencedRelation: "v_waiver_list"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_review_status_set_by_fkey"
            columns: ["set_by"]
            isOneToOne: false
            referencedRelation: "app_user"
            referencedColumns: ["id"]
          },
        ]
      }
      account_watch: {
        Row: {
          account_id: string
          created_at: string
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          account_id: string
          created_at?: string
          id?: string
          user_id?: string
        }
        Update: {
          account_id?: string
          created_at?: string
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "account_watch_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "account"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "account_watch_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_account_coverage"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_watch_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_account_research"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_watch_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_contact_list"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_watch_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_country_resellers"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_watch_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_base"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_watch_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_live"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_watch_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_event_partners"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_watch_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_lead_board"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_watch_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_lead_standing"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_watch_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_ssp_competitors"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_watch_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_ssp_competitors"
            referencedColumns: ["competitor_account_id"]
          },
          {
            foreignKeyName: "account_watch_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_waiver_list"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_watch_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "app_user"
            referencedColumns: ["id"]
          },
        ]
      }
      agent_skill: {
        Row: {
          body_md: string
          created_at: string
          created_by: string | null
          description: string
          id: string
          name: string
          origin: string
          source_url: string | null
          status: string
          updated_at: string
          version: number
        }
        ComputedFields: never
        Insert: {
          body_md: string
          created_at?: string
          created_by?: string | null
          description: string
          id?: string
          name: string
          origin: string
          source_url?: string | null
          status?: string
          updated_at?: string
          version: number
        }
        Update: {
          body_md?: string
          created_at?: string
          created_by?: string | null
          description?: string
          id?: string
          name?: string
          origin?: string
          source_url?: string | null
          status?: string
          updated_at?: string
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "agent_skill_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "app_user"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_alert: {
        Row: {
          detail: NonNullable<Json>
          id: string
          job_run_id: string | null
          key: string
          kind: string
          raised_at: string
          resolved_at: string | null
          resolved_by: string | null
          resolved_note: string | null
          scope: string
        }
        ComputedFields: never
        Insert: {
          detail?: NonNullable<Json>
          id?: string
          job_run_id?: string | null
          key?: string
          kind: string
          raised_at?: string
          resolved_at?: string | null
          resolved_by?: string | null
          resolved_note?: string | null
          scope: string
        }
        Update: {
          detail?: NonNullable<Json>
          id?: string
          job_run_id?: string | null
          key?: string
          kind?: string
          raised_at?: string
          resolved_at?: string | null
          resolved_by?: string | null
          resolved_note?: string | null
          scope?: string
        }
        Relationships: [
          {
            foreignKeyName: "ai_alert_job_run_id_fkey"
            columns: ["job_run_id"]
            isOneToOne: false
            referencedRelation: "job_run"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ai_alert_resolved_by_fkey"
            columns: ["resolved_by"]
            isOneToOne: false
            referencedRelation: "app_user"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_run: {
        Row: {
          account_id: string | null
          cost_usd: number | null
          created_by: string | null
          dropped: NonNullable<Json>
          error: string | null
          finished_at: string | null
          goal: string | null
          id: string
          model: string
          params: Json | null
          prompt_version_id: string | null
          proposals_created: number
          source_item_id: string | null
          started_at: string
          status: string
          step: string
          tokens_in: number | null
          tokens_out: number | null
          trigger: string
        }
        ComputedFields: never
        Insert: {
          account_id?: string | null
          cost_usd?: number | null
          created_by?: string | null
          dropped?: NonNullable<Json>
          error?: string | null
          finished_at?: string | null
          goal?: string | null
          id?: string
          model: string
          params?: Json | null
          prompt_version_id?: string | null
          proposals_created?: number
          source_item_id?: string | null
          started_at?: string
          status?: string
          step: string
          tokens_in?: number | null
          tokens_out?: number | null
          trigger?: string
        }
        Update: {
          account_id?: string | null
          cost_usd?: number | null
          created_by?: string | null
          dropped?: NonNullable<Json>
          error?: string | null
          finished_at?: string | null
          goal?: string | null
          id?: string
          model?: string
          params?: Json | null
          prompt_version_id?: string | null
          proposals_created?: number
          source_item_id?: string | null
          started_at?: string
          status?: string
          step?: string
          tokens_in?: number | null
          tokens_out?: number | null
          trigger?: string
        }
        Relationships: [
          {
            foreignKeyName: "ai_run_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "account"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ai_run_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_account_coverage"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "ai_run_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_account_research"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "ai_run_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_contact_list"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "ai_run_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_country_resellers"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "ai_run_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_base"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "ai_run_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_live"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "ai_run_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_event_partners"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "ai_run_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_lead_board"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "ai_run_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_lead_standing"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "ai_run_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_ssp_competitors"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "ai_run_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_ssp_competitors"
            referencedColumns: ["competitor_account_id"]
          },
          {
            foreignKeyName: "ai_run_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_waiver_list"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "ai_run_prompt_version_id_fkey"
            columns: ["prompt_version_id"]
            isOneToOne: false
            referencedRelation: "prompt_version"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ai_run_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: false
            referencedRelation: "source_item"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ai_run_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: false
            referencedRelation: "v_ai_reader_queue"
            referencedColumns: ["source_item_id"]
          },
          {
            foreignKeyName: "ai_run_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: false
            referencedRelation: "v_hidden_pages"
            referencedColumns: ["source_item_id"]
          },
          {
            foreignKeyName: "ai_run_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: false
            referencedRelation: "v_saved_pages"
            referencedColumns: ["source_item_id"]
          },
          {
            foreignKeyName: "ai_run_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: false
            referencedRelation: "v_unread_pages"
            referencedColumns: ["source_item_id"]
          },
        ]
      }
      ai_run_step: {
        Row: {
          ai_run_id: string
          cost_usd: number | null
          created_at: string
          id: string
          input: string | null
          result_count: number | null
          saved_item_ids: string[]
          skipped: NonNullable<Json>
          step_no: number
          tool: string
          why_next: string | null
        }
        ComputedFields: never
        Insert: {
          ai_run_id: string
          cost_usd?: number | null
          created_at?: string
          id?: string
          input?: string | null
          result_count?: number | null
          saved_item_ids?: string[]
          skipped?: NonNullable<Json>
          step_no: number
          tool: string
          why_next?: string | null
        }
        Update: {
          ai_run_id?: string
          cost_usd?: number | null
          created_at?: string
          id?: string
          input?: string | null
          result_count?: number | null
          saved_item_ids?: string[]
          skipped?: NonNullable<Json>
          step_no?: number
          tool?: string
          why_next?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ai_run_step_ai_run_id_fkey"
            columns: ["ai_run_id"]
            isOneToOne: false
            referencedRelation: "ai_run"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_switch: {
        Row: {
          changed_at: string
          changed_by: string | null
          enabled: boolean
          id: string
          key: string
          scope: string
        }
        ComputedFields: never
        Insert: {
          changed_at?: string
          changed_by?: string | null
          enabled?: boolean
          id?: string
          key?: string
          scope: string
        }
        Update: {
          changed_at?: string
          changed_by?: string | null
          enabled?: boolean
          id?: string
          key?: string
          scope?: string
        }
        Relationships: [
          {
            foreignKeyName: "ai_switch_changed_by_fkey"
            columns: ["changed_by"]
            isOneToOne: false
            referencedRelation: "app_user"
            referencedColumns: ["id"]
          },
        ]
      }
      app_user: {
        Row: {
          active: boolean
          created_at: string
          created_by: string | null
          display_name: string | null
          email: string
          id: string
          region: string | null
          role: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          created_by?: string | null
          display_name?: string | null
          email: string
          id: string
          region?: string | null
          role?: string
          updated_at?: string
        }
        Update: {
          active?: boolean
          created_at?: string
          created_by?: string | null
          display_name?: string | null
          email?: string
          id?: string
          region?: string | null
          role?: string
          updated_at?: string
        }
        Relationships: []
      }
      app_user_invite: {
        Row: {
          accepted_at: string | null
          accepted_user_id: string | null
          cancelled_at: string | null
          cancelled_by: string | null
          created_at: string
          email: string
          id: string
          invited_by: string
          role: string
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string | null
          accepted_user_id?: string | null
          cancelled_at?: string | null
          cancelled_by?: string | null
          created_at?: string
          email: string
          id?: string
          invited_by: string
          role: string
        }
        Update: {
          accepted_at?: string | null
          accepted_user_id?: string | null
          cancelled_at?: string | null
          cancelled_by?: string | null
          created_at?: string
          email?: string
          id?: string
          invited_by?: string
          role?: string
        }
        Relationships: [
          {
            foreignKeyName: "app_user_invite_accepted_user_id_fkey"
            columns: ["accepted_user_id"]
            isOneToOne: false
            referencedRelation: "app_user"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "app_user_invite_cancelled_by_fkey"
            columns: ["cancelled_by"]
            isOneToOne: false
            referencedRelation: "app_user"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "app_user_invite_invited_by_fkey"
            columns: ["invited_by"]
            isOneToOne: false
            referencedRelation: "app_user"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_log: {
        Row: {
          accept_batch_id: string | null
          actor_source: string
          actor_user_id: string | null
          at: string
          entity_id: string
          entity_table: string
          field: string | null
          id: string
          new_value: Json | null
          old_value: Json | null
          reason: string | null
          source_item_id: string | null
        }
        ComputedFields: never
        Insert: {
          accept_batch_id?: string | null
          actor_source: string
          actor_user_id?: string | null
          at?: string
          entity_id: string
          entity_table: string
          field?: string | null
          id?: string
          new_value?: Json | null
          old_value?: Json | null
          reason?: string | null
          source_item_id?: string | null
        }
        Update: {
          accept_batch_id?: string | null
          actor_source?: string
          actor_user_id?: string | null
          at?: string
          entity_id?: string
          entity_table?: string
          field?: string | null
          id?: string
          new_value?: Json | null
          old_value?: Json | null
          reason?: string | null
          source_item_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "audit_log_accept_batch_id_fkey"
            columns: ["accept_batch_id"]
            isOneToOne: false
            referencedRelation: "auto_accept_batch"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "audit_log_actor_user_id_fkey"
            columns: ["actor_user_id"]
            isOneToOne: false
            referencedRelation: "app_user"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "audit_log_source_item_fk"
            columns: ["source_item_id"]
            isOneToOne: false
            referencedRelation: "source_item"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "audit_log_source_item_fk"
            columns: ["source_item_id"]
            isOneToOne: false
            referencedRelation: "v_ai_reader_queue"
            referencedColumns: ["source_item_id"]
          },
          {
            foreignKeyName: "audit_log_source_item_fk"
            columns: ["source_item_id"]
            isOneToOne: false
            referencedRelation: "v_hidden_pages"
            referencedColumns: ["source_item_id"]
          },
          {
            foreignKeyName: "audit_log_source_item_fk"
            columns: ["source_item_id"]
            isOneToOne: false
            referencedRelation: "v_saved_pages"
            referencedColumns: ["source_item_id"]
          },
          {
            foreignKeyName: "audit_log_source_item_fk"
            columns: ["source_item_id"]
            isOneToOne: false
            referencedRelation: "v_unread_pages"
            referencedColumns: ["source_item_id"]
          },
        ]
      }
      auto_accept_batch: {
        Row: {
          account_id: string
          created_at: string
          created_by: string
          id: string
          items: number
          review_state: string
          reviewed_at: string | null
          reviewed_by: string | null
          run_ref: string | null
          undo_reason: string | null
        }
        ComputedFields: never
        Insert: {
          account_id: string
          created_at?: string
          created_by?: string
          id?: string
          items?: number
          review_state?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          run_ref?: string | null
          undo_reason?: string | null
        }
        Update: {
          account_id?: string
          created_at?: string
          created_by?: string
          id?: string
          items?: number
          review_state?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          run_ref?: string | null
          undo_reason?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "auto_accept_batch_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "account"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "auto_accept_batch_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_account_coverage"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "auto_accept_batch_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_account_research"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "auto_accept_batch_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_contact_list"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "auto_accept_batch_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_country_resellers"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "auto_accept_batch_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_base"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "auto_accept_batch_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_live"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "auto_accept_batch_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_event_partners"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "auto_accept_batch_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_lead_board"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "auto_accept_batch_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_lead_standing"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "auto_accept_batch_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_ssp_competitors"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "auto_accept_batch_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_ssp_competitors"
            referencedColumns: ["competitor_account_id"]
          },
          {
            foreignKeyName: "auto_accept_batch_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_waiver_list"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "auto_accept_batch_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "app_user"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "auto_accept_batch_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "app_user"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "auto_accept_batch_run_ref_fkey"
            columns: ["run_ref"]
            isOneToOne: false
            referencedRelation: "job_run"
            referencedColumns: ["id"]
          },
        ]
      }
      auto_accept_item_review: {
        Row: {
          batch_id: string
          id: string
          kind: string
          reason: string | null
          ref_id: string
          review_state: string
          reviewed_at: string
          reviewed_by: string | null
        }
        ComputedFields: never
        Insert: {
          batch_id: string
          id?: string
          kind: string
          reason?: string | null
          ref_id: string
          review_state: string
          reviewed_at?: string
          reviewed_by?: string | null
        }
        Update: {
          batch_id?: string
          id?: string
          kind?: string
          reason?: string | null
          ref_id?: string
          review_state?: string
          reviewed_at?: string
          reviewed_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "auto_accept_item_review_batch_id_fkey"
            columns: ["batch_id"]
            isOneToOne: false
            referencedRelation: "auto_accept_batch"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "auto_accept_item_review_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "app_user"
            referencedColumns: ["id"]
          },
        ]
      }
      auto_accept_look: {
        Row: {
          job_run_id: string | null
          looked_at: string
          newest_seen_at: string | null
          outcome: string
          subject_id: string
          subject_kind: string
        }
        ComputedFields: never
        Insert: {
          job_run_id?: string | null
          looked_at?: string
          newest_seen_at?: string | null
          outcome: string
          subject_id: string
          subject_kind: string
        }
        Update: {
          job_run_id?: string | null
          looked_at?: string
          newest_seen_at?: string | null
          outcome?: string
          subject_id?: string
          subject_kind?: string
        }
        Relationships: [
          {
            foreignKeyName: "auto_accept_look_job_run_id_fkey"
            columns: ["job_run_id"]
            isOneToOne: false
            referencedRelation: "job_run"
            referencedColumns: ["id"]
          },
        ]
      }
      bid: {
        Row: {
          bid_amount: number | null
          bid_currency: string | null
          bidder: string | null
          created_at: string
          created_by: string | null
          id: string
          note: string | null
          owner_id: string | null
          partner_name: string | null
          program: string
          qa_deadline: string | null
          reason: string | null
          register_record_id: string
          result_at: string | null
          stage: string
          submission_deadline: string | null
          submitted_at: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          bid_amount?: number | null
          bid_currency?: string | null
          bidder?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          note?: string | null
          owner_id?: string | null
          partner_name?: string | null
          program?: string
          qa_deadline?: string | null
          reason?: string | null
          register_record_id: string
          result_at?: string | null
          stage?: string
          submission_deadline?: string | null
          submitted_at?: string | null
          updated_at?: string
        }
        Update: {
          bid_amount?: number | null
          bid_currency?: string | null
          bidder?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          note?: string | null
          owner_id?: string | null
          partner_name?: string | null
          program?: string
          qa_deadline?: string | null
          reason?: string | null
          register_record_id?: string
          result_at?: string | null
          stage?: string
          submission_deadline?: string | null
          submitted_at?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "bid_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "app_user"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bid_register_record_id_fkey"
            columns: ["register_record_id"]
            isOneToOne: false
            referencedRelation: "register_record"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bid_register_record_id_fkey"
            columns: ["register_record_id"]
            isOneToOne: false
            referencedRelation: "v_tender_list"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bid_register_record_id_fkey"
            columns: ["register_record_id"]
            isOneToOne: false
            referencedRelation: "v_waiver_list"
            referencedColumns: ["id"]
          },
        ]
      }
      bid_document: {
        Row: {
          bid_id: string
          file_name: string
          file_path: string
          file_type: string
          id: string
          size_bytes: number
          uploaded_at: string
          uploaded_by: string | null
        }
        ComputedFields: never
        Insert: {
          bid_id: string
          file_name: string
          file_path: string
          file_type: string
          id?: string
          size_bytes: number
          uploaded_at?: string
          uploaded_by?: string | null
        }
        Update: {
          bid_id?: string
          file_name?: string
          file_path?: string
          file_type?: string
          id?: string
          size_bytes?: number
          uploaded_at?: string
          uploaded_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "bid_document_bid_id_fkey"
            columns: ["bid_id"]
            isOneToOne: false
            referencedRelation: "bid"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bid_document_bid_id_fkey"
            columns: ["bid_id"]
            isOneToOne: false
            referencedRelation: "v_bid_board"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bid_document_bid_id_fkey"
            columns: ["bid_id"]
            isOneToOne: false
            referencedRelation: "v_tender_list"
            referencedColumns: ["bid_id"]
          },
        ]
      }
      block_hit: {
        Row: {
          block_id: string
          created_at: string
          decided_at: string | null
          decided_by: string | null
          id: string
          mention_id: string | null
          origin: string
          raw_text: string
          source_item_id: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          block_id: string
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          id?: string
          mention_id?: string | null
          origin?: string
          raw_text: string
          source_item_id?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          block_id?: string
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          id?: string
          mention_id?: string | null
          origin?: string
          raw_text?: string
          source_item_id?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "block_hit_block_id_fkey"
            columns: ["block_id"]
            isOneToOne: false
            referencedRelation: "block_list"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "block_hit_block_id_fkey"
            columns: ["block_id"]
            isOneToOne: false
            referencedRelation: "v_came_back"
            referencedColumns: ["block_id"]
          },
          {
            foreignKeyName: "block_hit_decided_by_fkey"
            columns: ["decided_by"]
            isOneToOne: false
            referencedRelation: "app_user"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "block_hit_mention_id_fkey"
            columns: ["mention_id"]
            isOneToOne: false
            referencedRelation: "mention"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "block_hit_mention_id_fkey"
            columns: ["mention_id"]
            isOneToOne: false
            referencedRelation: "v_auto_accept_names"
            referencedColumns: ["mention_id"]
          },
          {
            foreignKeyName: "block_hit_mention_id_fkey"
            columns: ["mention_id"]
            isOneToOne: false
            referencedRelation: "v_resolve_queue"
            referencedColumns: ["mention_id"]
          },
          {
            foreignKeyName: "block_hit_mention_id_fkey"
            columns: ["mention_id"]
            isOneToOne: false
            referencedRelation: "v_tender_list"
            referencedColumns: ["mention_id"]
          },
          {
            foreignKeyName: "block_hit_mention_id_fkey"
            columns: ["mention_id"]
            isOneToOne: false
            referencedRelation: "v_waiver_list"
            referencedColumns: ["mention_id"]
          },
          {
            foreignKeyName: "block_hit_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: false
            referencedRelation: "source_item"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "block_hit_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: false
            referencedRelation: "v_ai_reader_queue"
            referencedColumns: ["source_item_id"]
          },
          {
            foreignKeyName: "block_hit_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: false
            referencedRelation: "v_hidden_pages"
            referencedColumns: ["source_item_id"]
          },
          {
            foreignKeyName: "block_hit_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: false
            referencedRelation: "v_saved_pages"
            referencedColumns: ["source_item_id"]
          },
          {
            foreignKeyName: "block_hit_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: false
            referencedRelation: "v_unread_pages"
            referencedColumns: ["source_item_id"]
          },
        ]
      }
      block_list: {
        Row: {
          account_id: string | null
          blocked_at: string
          blocked_by: string
          country_code: string | null
          created_at: string
          entity_kind: string | null
          hit_count: number
          id: string
          key_norm: string
          label: string
          last_hit_at: string | null
          note: string | null
          person_id: string | null
          reason: string
          strength: string
          target_kind: string
          undone_at: string | null
          undone_by: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          account_id?: string | null
          blocked_at?: string
          blocked_by: string
          country_code?: string | null
          created_at?: string
          entity_kind?: string | null
          hit_count?: number
          id?: string
          key_norm: string
          label: string
          last_hit_at?: string | null
          note?: string | null
          person_id?: string | null
          reason: string
          strength: string
          target_kind: string
          undone_at?: string | null
          undone_by?: string | null
          updated_at?: string
        }
        Update: {
          account_id?: string | null
          blocked_at?: string
          blocked_by?: string
          country_code?: string | null
          created_at?: string
          entity_kind?: string | null
          hit_count?: number
          id?: string
          key_norm?: string
          label?: string
          last_hit_at?: string | null
          note?: string | null
          person_id?: string | null
          reason?: string
          strength?: string
          target_kind?: string
          undone_at?: string | null
          undone_by?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "block_list_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "account"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "block_list_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_account_coverage"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "block_list_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_account_research"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "block_list_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_contact_list"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "block_list_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_country_resellers"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "block_list_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_base"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "block_list_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_live"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "block_list_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_event_partners"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "block_list_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_lead_board"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "block_list_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_lead_standing"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "block_list_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_ssp_competitors"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "block_list_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_ssp_competitors"
            referencedColumns: ["competitor_account_id"]
          },
          {
            foreignKeyName: "block_list_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_waiver_list"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "block_list_blocked_by_fkey"
            columns: ["blocked_by"]
            isOneToOne: false
            referencedRelation: "app_user"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "block_list_person_id_fkey"
            columns: ["person_id"]
            isOneToOne: false
            referencedRelation: "person"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "block_list_person_id_fkey"
            columns: ["person_id"]
            isOneToOne: false
            referencedRelation: "v_contact_list"
            referencedColumns: ["person_id"]
          },
          {
            foreignKeyName: "block_list_undone_by_fkey"
            columns: ["undone_by"]
            isOneToOne: false
            referencedRelation: "app_user"
            referencedColumns: ["id"]
          },
        ]
      }
      brief: {
        Row: {
          champion_id: string
          cited_claim_ids: string[]
          created_at: string
          created_by: string | null
          due_date: string | null
          id: string
          lead_id: string
          next_action: string | null
          outcome_stage: string
          owner_user_id: string | null
          path_type: string | null
          program: string
          q1_account_why: string | null
          q2_trigger: string | null
          q3_champion: string | null
          q4_angle: string | null
          q5_path_in: string | null
          ready_at: string | null
          ready_by: string | null
          status: string
          trigger_claim_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          champion_id: string
          cited_claim_ids?: string[]
          created_at?: string
          created_by?: string | null
          due_date?: string | null
          id?: string
          lead_id: string
          next_action?: string | null
          outcome_stage?: string
          owner_user_id?: string | null
          path_type?: string | null
          program?: string
          q1_account_why?: string | null
          q2_trigger?: string | null
          q3_champion?: string | null
          q4_angle?: string | null
          q5_path_in?: string | null
          ready_at?: string | null
          ready_by?: string | null
          status?: string
          trigger_claim_id?: string | null
          updated_at?: string
        }
        Update: {
          champion_id?: string
          cited_claim_ids?: string[]
          created_at?: string
          created_by?: string | null
          due_date?: string | null
          id?: string
          lead_id?: string
          next_action?: string | null
          outcome_stage?: string
          owner_user_id?: string | null
          path_type?: string | null
          program?: string
          q1_account_why?: string | null
          q2_trigger?: string | null
          q3_champion?: string | null
          q4_angle?: string | null
          q5_path_in?: string | null
          ready_at?: string | null
          ready_by?: string | null
          status?: string
          trigger_claim_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "brief_champion_id_fkey"
            columns: ["champion_id"]
            isOneToOne: false
            referencedRelation: "champion"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "brief_champion_id_fkey"
            columns: ["champion_id"]
            isOneToOne: false
            referencedRelation: "v_contact_list"
            referencedColumns: ["champion_id"]
          },
          {
            foreignKeyName: "brief_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "lead"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "brief_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "v_lead_board"
            referencedColumns: ["lead_id"]
          },
          {
            foreignKeyName: "brief_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "v_lead_standing"
            referencedColumns: ["lead_id"]
          },
          {
            foreignKeyName: "brief_owner_user_id_fkey"
            columns: ["owner_user_id"]
            isOneToOne: false
            referencedRelation: "app_user"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "brief_ready_by_fkey"
            columns: ["ready_by"]
            isOneToOne: false
            referencedRelation: "app_user"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "brief_trigger_claim_id_fkey"
            columns: ["trigger_claim_id"]
            isOneToOne: false
            referencedRelation: "claim"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "brief_trigger_claim_id_fkey"
            columns: ["trigger_claim_id"]
            isOneToOne: false
            referencedRelation: "v_claim_dates"
            referencedColumns: ["claim_id"]
          },
          {
            foreignKeyName: "brief_trigger_claim_id_fkey"
            columns: ["trigger_claim_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_base"
            referencedColumns: ["dock_expansion_claim_id"]
          },
          {
            foreignKeyName: "brief_trigger_claim_id_fkey"
            columns: ["trigger_claim_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_base"
            referencedColumns: ["expansion_claim_id"]
          },
          {
            foreignKeyName: "brief_trigger_claim_id_fkey"
            columns: ["trigger_claim_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_live"
            referencedColumns: ["dock_expansion_claim_id"]
          },
          {
            foreignKeyName: "brief_trigger_claim_id_fkey"
            columns: ["trigger_claim_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_live"
            referencedColumns: ["expansion_claim_id"]
          },
          {
            foreignKeyName: "brief_trigger_claim_id_fkey"
            columns: ["trigger_claim_id"]
            isOneToOne: false
            referencedRelation: "v_lead_board"
            referencedColumns: ["dock_claim_id"]
          },
          {
            foreignKeyName: "brief_trigger_claim_id_fkey"
            columns: ["trigger_claim_id"]
            isOneToOne: false
            referencedRelation: "v_lead_standing"
            referencedColumns: ["dock_claim_id"]
          },
          {
            foreignKeyName: "brief_trigger_claim_id_fkey"
            columns: ["trigger_claim_id"]
            isOneToOne: false
            referencedRelation: "v_signal_queue"
            referencedColumns: ["claim_id"]
          },
        ]
      }
      champion: {
        Row: {
          agency_account_id: string
          buying_role: string | null
          champion_role: string | null
          contact_status: string | null
          contact_status_accept_batch_id: string | null
          contact_status_origin: string | null
          contact_status_research_answer_id: string | null
          contact_status_set_at: string | null
          contact_status_set_by: string | null
          created_at: string
          created_by: string | null
          employment_id: string | null
          evidence_claim_id: string | null
          id: string
          lost_reason: string | null
          owner_user_id: string | null
          person_id: string
          program: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          agency_account_id: string
          buying_role?: string | null
          champion_role?: string | null
          contact_status?: string | null
          contact_status_accept_batch_id?: string | null
          contact_status_origin?: string | null
          contact_status_research_answer_id?: string | null
          contact_status_set_at?: string | null
          contact_status_set_by?: string | null
          created_at?: string
          created_by?: string | null
          employment_id?: string | null
          evidence_claim_id?: string | null
          id?: string
          lost_reason?: string | null
          owner_user_id?: string | null
          person_id: string
          program?: string
          status?: string
          updated_at?: string
        }
        Update: {
          agency_account_id?: string
          buying_role?: string | null
          champion_role?: string | null
          contact_status?: string | null
          contact_status_accept_batch_id?: string | null
          contact_status_origin?: string | null
          contact_status_research_answer_id?: string | null
          contact_status_set_at?: string | null
          contact_status_set_by?: string | null
          created_at?: string
          created_by?: string | null
          employment_id?: string | null
          evidence_claim_id?: string | null
          id?: string
          lost_reason?: string | null
          owner_user_id?: string | null
          person_id?: string
          program?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "champion_agency_account_id_fkey"
            columns: ["agency_account_id"]
            isOneToOne: false
            referencedRelation: "account"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "champion_agency_account_id_fkey"
            columns: ["agency_account_id"]
            isOneToOne: false
            referencedRelation: "v_account_coverage"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "champion_agency_account_id_fkey"
            columns: ["agency_account_id"]
            isOneToOne: false
            referencedRelation: "v_account_research"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "champion_agency_account_id_fkey"
            columns: ["agency_account_id"]
            isOneToOne: false
            referencedRelation: "v_contact_list"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "champion_agency_account_id_fkey"
            columns: ["agency_account_id"]
            isOneToOne: false
            referencedRelation: "v_country_resellers"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "champion_agency_account_id_fkey"
            columns: ["agency_account_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_base"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "champion_agency_account_id_fkey"
            columns: ["agency_account_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_live"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "champion_agency_account_id_fkey"
            columns: ["agency_account_id"]
            isOneToOne: false
            referencedRelation: "v_event_partners"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "champion_agency_account_id_fkey"
            columns: ["agency_account_id"]
            isOneToOne: false
            referencedRelation: "v_lead_board"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "champion_agency_account_id_fkey"
            columns: ["agency_account_id"]
            isOneToOne: false
            referencedRelation: "v_lead_standing"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "champion_agency_account_id_fkey"
            columns: ["agency_account_id"]
            isOneToOne: false
            referencedRelation: "v_ssp_competitors"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "champion_agency_account_id_fkey"
            columns: ["agency_account_id"]
            isOneToOne: false
            referencedRelation: "v_ssp_competitors"
            referencedColumns: ["competitor_account_id"]
          },
          {
            foreignKeyName: "champion_agency_account_id_fkey"
            columns: ["agency_account_id"]
            isOneToOne: false
            referencedRelation: "v_waiver_list"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "champion_contact_status_accept_batch_id_fkey"
            columns: ["contact_status_accept_batch_id"]
            isOneToOne: false
            referencedRelation: "auto_accept_batch"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "champion_contact_status_research_answer_id_fkey"
            columns: ["contact_status_research_answer_id"]
            isOneToOne: false
            referencedRelation: "research_answer"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "champion_contact_status_research_answer_id_fkey"
            columns: ["contact_status_research_answer_id"]
            isOneToOne: false
            referencedRelation: "v_contact_list"
            referencedColumns: ["ai_answer_id"]
          },
          {
            foreignKeyName: "champion_contact_status_set_by_fkey"
            columns: ["contact_status_set_by"]
            isOneToOne: false
            referencedRelation: "app_user"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "champion_employment_id_fkey"
            columns: ["employment_id"]
            isOneToOne: false
            referencedRelation: "employment"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "champion_employment_id_fkey"
            columns: ["employment_id"]
            isOneToOne: false
            referencedRelation: "v_contact_list"
            referencedColumns: ["employment_id"]
          },
          {
            foreignKeyName: "champion_evidence_claim_id_fkey"
            columns: ["evidence_claim_id"]
            isOneToOne: false
            referencedRelation: "claim"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "champion_evidence_claim_id_fkey"
            columns: ["evidence_claim_id"]
            isOneToOne: false
            referencedRelation: "v_claim_dates"
            referencedColumns: ["claim_id"]
          },
          {
            foreignKeyName: "champion_evidence_claim_id_fkey"
            columns: ["evidence_claim_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_base"
            referencedColumns: ["dock_expansion_claim_id"]
          },
          {
            foreignKeyName: "champion_evidence_claim_id_fkey"
            columns: ["evidence_claim_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_base"
            referencedColumns: ["expansion_claim_id"]
          },
          {
            foreignKeyName: "champion_evidence_claim_id_fkey"
            columns: ["evidence_claim_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_live"
            referencedColumns: ["dock_expansion_claim_id"]
          },
          {
            foreignKeyName: "champion_evidence_claim_id_fkey"
            columns: ["evidence_claim_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_live"
            referencedColumns: ["expansion_claim_id"]
          },
          {
            foreignKeyName: "champion_evidence_claim_id_fkey"
            columns: ["evidence_claim_id"]
            isOneToOne: false
            referencedRelation: "v_lead_board"
            referencedColumns: ["dock_claim_id"]
          },
          {
            foreignKeyName: "champion_evidence_claim_id_fkey"
            columns: ["evidence_claim_id"]
            isOneToOne: false
            referencedRelation: "v_lead_standing"
            referencedColumns: ["dock_claim_id"]
          },
          {
            foreignKeyName: "champion_evidence_claim_id_fkey"
            columns: ["evidence_claim_id"]
            isOneToOne: false
            referencedRelation: "v_signal_queue"
            referencedColumns: ["claim_id"]
          },
          {
            foreignKeyName: "champion_owner_user_id_fkey"
            columns: ["owner_user_id"]
            isOneToOne: false
            referencedRelation: "app_user"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "champion_person_id_fkey"
            columns: ["person_id"]
            isOneToOne: false
            referencedRelation: "person"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "champion_person_id_fkey"
            columns: ["person_id"]
            isOneToOne: false
            referencedRelation: "v_contact_list"
            referencedColumns: ["person_id"]
          },
        ]
      }
      chat_message: {
        Row: {
          created_at: string
          id: string
          metadata: Json | null
          parts: NonNullable<Json>
          position: number
          role: string
          thread_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id: string
          metadata?: Json | null
          parts?: NonNullable<Json>
          position: number
          role: string
          thread_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          metadata?: Json | null
          parts?: NonNullable<Json>
          position?: number
          role?: string
          thread_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "chat_message_thread_id_fkey"
            columns: ["thread_id"]
            isOneToOne: false
            referencedRelation: "chat_thread"
            referencedColumns: ["id"]
          },
        ]
      }
      chat_thread: {
        Row: {
          auto_approve_radar: boolean
          context: NonNullable<Json>
          cost_usd: number
          created_at: string
          created_by: string
          id: string
          last_message_at: string
          title: string
          tool_calls: number
          turns: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          auto_approve_radar?: boolean
          context?: NonNullable<Json>
          cost_usd?: number
          created_at?: string
          created_by: string
          id?: string
          last_message_at?: string
          title: string
          tool_calls?: number
          turns?: number
          updated_at?: string
        }
        Update: {
          auto_approve_radar?: boolean
          context?: NonNullable<Json>
          cost_usd?: number
          created_at?: string
          created_by?: string
          id?: string
          last_message_at?: string
          title?: string
          tool_calls?: number
          turns?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "chat_thread_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "app_user"
            referencedColumns: ["id"]
          },
        ]
      }
      claim: {
        Row: {
          accept_batch_id: string | null
          claim_key: string | null
          claim_type: string
          confidence: string
          confidence_override: string | null
          confidence_rule_version: string | null
          created_at: string
          created_by: string | null
          date_precision: string | null
          date_quote: string | null
          date_source_item_id: string | null
          disputed: boolean
          due_date: string | null
          event_date: string | null
          id: string
          locked_fields: string[]
          next_action: string | null
          owner_user_id: string | null
          program: string
          stage: string | null
          status: string
          subject_account_id: string | null
          subject_person_id: string | null
          updated_at: string
          value: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          accept_batch_id?: string | null
          claim_key?: string | null
          claim_type: string
          confidence?: string
          confidence_override?: string | null
          confidence_rule_version?: string | null
          created_at?: string
          created_by?: string | null
          date_precision?: string | null
          date_quote?: string | null
          date_source_item_id?: string | null
          disputed?: boolean
          due_date?: string | null
          event_date?: string | null
          id?: string
          locked_fields?: string[]
          next_action?: string | null
          owner_user_id?: string | null
          program?: string
          stage?: string | null
          status?: string
          subject_account_id?: string | null
          subject_person_id?: string | null
          updated_at?: string
          value?: NonNullable<Json>
        }
        Update: {
          accept_batch_id?: string | null
          claim_key?: string | null
          claim_type?: string
          confidence?: string
          confidence_override?: string | null
          confidence_rule_version?: string | null
          created_at?: string
          created_by?: string | null
          date_precision?: string | null
          date_quote?: string | null
          date_source_item_id?: string | null
          disputed?: boolean
          due_date?: string | null
          event_date?: string | null
          id?: string
          locked_fields?: string[]
          next_action?: string | null
          owner_user_id?: string | null
          program?: string
          stage?: string | null
          status?: string
          subject_account_id?: string | null
          subject_person_id?: string | null
          updated_at?: string
          value?: NonNullable<Json>
        }
        Relationships: [
          {
            foreignKeyName: "claim_accept_batch_id_fkey"
            columns: ["accept_batch_id"]
            isOneToOne: false
            referencedRelation: "auto_accept_batch"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "claim_confidence_rule_version_fkey"
            columns: ["confidence_rule_version"]
            isOneToOne: false
            referencedRelation: "rule_version"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "claim_confidence_rule_version_fkey"
            columns: ["confidence_rule_version"]
            isOneToOne: false
            referencedRelation: "v_country_market"
            referencedColumns: ["rule_version_id"]
          },
          {
            foreignKeyName: "claim_date_source_item_id_fkey"
            columns: ["date_source_item_id"]
            isOneToOne: false
            referencedRelation: "source_item"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "claim_date_source_item_id_fkey"
            columns: ["date_source_item_id"]
            isOneToOne: false
            referencedRelation: "v_ai_reader_queue"
            referencedColumns: ["source_item_id"]
          },
          {
            foreignKeyName: "claim_date_source_item_id_fkey"
            columns: ["date_source_item_id"]
            isOneToOne: false
            referencedRelation: "v_hidden_pages"
            referencedColumns: ["source_item_id"]
          },
          {
            foreignKeyName: "claim_date_source_item_id_fkey"
            columns: ["date_source_item_id"]
            isOneToOne: false
            referencedRelation: "v_saved_pages"
            referencedColumns: ["source_item_id"]
          },
          {
            foreignKeyName: "claim_date_source_item_id_fkey"
            columns: ["date_source_item_id"]
            isOneToOne: false
            referencedRelation: "v_unread_pages"
            referencedColumns: ["source_item_id"]
          },
          {
            foreignKeyName: "claim_owner_user_id_fkey"
            columns: ["owner_user_id"]
            isOneToOne: false
            referencedRelation: "app_user"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "claim_subject_account_id_fkey"
            columns: ["subject_account_id"]
            isOneToOne: false
            referencedRelation: "account"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "claim_subject_account_id_fkey"
            columns: ["subject_account_id"]
            isOneToOne: false
            referencedRelation: "v_account_coverage"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "claim_subject_account_id_fkey"
            columns: ["subject_account_id"]
            isOneToOne: false
            referencedRelation: "v_account_research"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "claim_subject_account_id_fkey"
            columns: ["subject_account_id"]
            isOneToOne: false
            referencedRelation: "v_contact_list"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "claim_subject_account_id_fkey"
            columns: ["subject_account_id"]
            isOneToOne: false
            referencedRelation: "v_country_resellers"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "claim_subject_account_id_fkey"
            columns: ["subject_account_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_base"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "claim_subject_account_id_fkey"
            columns: ["subject_account_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_live"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "claim_subject_account_id_fkey"
            columns: ["subject_account_id"]
            isOneToOne: false
            referencedRelation: "v_event_partners"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "claim_subject_account_id_fkey"
            columns: ["subject_account_id"]
            isOneToOne: false
            referencedRelation: "v_lead_board"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "claim_subject_account_id_fkey"
            columns: ["subject_account_id"]
            isOneToOne: false
            referencedRelation: "v_lead_standing"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "claim_subject_account_id_fkey"
            columns: ["subject_account_id"]
            isOneToOne: false
            referencedRelation: "v_ssp_competitors"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "claim_subject_account_id_fkey"
            columns: ["subject_account_id"]
            isOneToOne: false
            referencedRelation: "v_ssp_competitors"
            referencedColumns: ["competitor_account_id"]
          },
          {
            foreignKeyName: "claim_subject_account_id_fkey"
            columns: ["subject_account_id"]
            isOneToOne: false
            referencedRelation: "v_waiver_list"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "claim_subject_person_id_fkey"
            columns: ["subject_person_id"]
            isOneToOne: false
            referencedRelation: "person"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "claim_subject_person_id_fkey"
            columns: ["subject_person_id"]
            isOneToOne: false
            referencedRelation: "v_contact_list"
            referencedColumns: ["person_id"]
          },
        ]
      }
      claim_evidence: {
        Row: {
          accept_batch_id: string | null
          captured_by: string | null
          captured_via: string
          claim_id: string
          created_at: string
          created_by: string | null
          id: string
          quote: string
          quote_hash: string
          quote_prefix: string | null
          quote_suffix: string | null
          quote_translation: string | null
          source_item_id: string
          stance: string
        }
        ComputedFields: never
        Insert: {
          accept_batch_id?: string | null
          captured_by?: string | null
          captured_via?: string
          claim_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          quote: string
          quote_hash: string
          quote_prefix?: string | null
          quote_suffix?: string | null
          quote_translation?: string | null
          source_item_id: string
          stance: string
        }
        Update: {
          accept_batch_id?: string | null
          captured_by?: string | null
          captured_via?: string
          claim_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          quote?: string
          quote_hash?: string
          quote_prefix?: string | null
          quote_suffix?: string | null
          quote_translation?: string | null
          source_item_id?: string
          stance?: string
        }
        Relationships: [
          {
            foreignKeyName: "claim_evidence_accept_batch_id_fkey"
            columns: ["accept_batch_id"]
            isOneToOne: false
            referencedRelation: "auto_accept_batch"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "claim_evidence_claim_id_fkey"
            columns: ["claim_id"]
            isOneToOne: false
            referencedRelation: "claim"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "claim_evidence_claim_id_fkey"
            columns: ["claim_id"]
            isOneToOne: false
            referencedRelation: "v_claim_dates"
            referencedColumns: ["claim_id"]
          },
          {
            foreignKeyName: "claim_evidence_claim_id_fkey"
            columns: ["claim_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_base"
            referencedColumns: ["dock_expansion_claim_id"]
          },
          {
            foreignKeyName: "claim_evidence_claim_id_fkey"
            columns: ["claim_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_base"
            referencedColumns: ["expansion_claim_id"]
          },
          {
            foreignKeyName: "claim_evidence_claim_id_fkey"
            columns: ["claim_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_live"
            referencedColumns: ["dock_expansion_claim_id"]
          },
          {
            foreignKeyName: "claim_evidence_claim_id_fkey"
            columns: ["claim_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_live"
            referencedColumns: ["expansion_claim_id"]
          },
          {
            foreignKeyName: "claim_evidence_claim_id_fkey"
            columns: ["claim_id"]
            isOneToOne: false
            referencedRelation: "v_lead_board"
            referencedColumns: ["dock_claim_id"]
          },
          {
            foreignKeyName: "claim_evidence_claim_id_fkey"
            columns: ["claim_id"]
            isOneToOne: false
            referencedRelation: "v_lead_standing"
            referencedColumns: ["dock_claim_id"]
          },
          {
            foreignKeyName: "claim_evidence_claim_id_fkey"
            columns: ["claim_id"]
            isOneToOne: false
            referencedRelation: "v_signal_queue"
            referencedColumns: ["claim_id"]
          },
          {
            foreignKeyName: "claim_evidence_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: false
            referencedRelation: "source_item"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "claim_evidence_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: false
            referencedRelation: "v_ai_reader_queue"
            referencedColumns: ["source_item_id"]
          },
          {
            foreignKeyName: "claim_evidence_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: false
            referencedRelation: "v_hidden_pages"
            referencedColumns: ["source_item_id"]
          },
          {
            foreignKeyName: "claim_evidence_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: false
            referencedRelation: "v_saved_pages"
            referencedColumns: ["source_item_id"]
          },
          {
            foreignKeyName: "claim_evidence_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: false
            referencedRelation: "v_unread_pages"
            referencedColumns: ["source_item_id"]
          },
        ]
      }
      claim_evidence_archive: {
        Row: {
          accept_batch_id: string | null
          archive_reason: string
          archive_rule: string
          archived_at: string
          archived_by: string | null
          captured_by: string | null
          captured_via: string
          claim_id: string
          created_at: string
          created_by: string | null
          id: string
          quote: string
          quote_hash: string
          quote_prefix: string | null
          quote_suffix: string | null
          quote_translation: string | null
          source_item_id: string
          stance: string
        }
        ComputedFields: never
        Insert: {
          accept_batch_id?: string | null
          archive_reason: string
          archive_rule: string
          archived_at?: string
          archived_by?: string | null
          captured_by?: string | null
          captured_via: string
          claim_id: string
          created_at: string
          created_by?: string | null
          id: string
          quote: string
          quote_hash: string
          quote_prefix?: string | null
          quote_suffix?: string | null
          quote_translation?: string | null
          source_item_id: string
          stance: string
        }
        Update: {
          accept_batch_id?: string | null
          archive_reason?: string
          archive_rule?: string
          archived_at?: string
          archived_by?: string | null
          captured_by?: string | null
          captured_via?: string
          claim_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          quote?: string
          quote_hash?: string
          quote_prefix?: string | null
          quote_suffix?: string | null
          quote_translation?: string | null
          source_item_id?: string
          stance?: string
        }
        Relationships: [
          {
            foreignKeyName: "claim_evidence_archive_claim_id_fkey"
            columns: ["claim_id"]
            isOneToOne: false
            referencedRelation: "claim"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "claim_evidence_archive_claim_id_fkey"
            columns: ["claim_id"]
            isOneToOne: false
            referencedRelation: "v_claim_dates"
            referencedColumns: ["claim_id"]
          },
          {
            foreignKeyName: "claim_evidence_archive_claim_id_fkey"
            columns: ["claim_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_base"
            referencedColumns: ["dock_expansion_claim_id"]
          },
          {
            foreignKeyName: "claim_evidence_archive_claim_id_fkey"
            columns: ["claim_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_base"
            referencedColumns: ["expansion_claim_id"]
          },
          {
            foreignKeyName: "claim_evidence_archive_claim_id_fkey"
            columns: ["claim_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_live"
            referencedColumns: ["dock_expansion_claim_id"]
          },
          {
            foreignKeyName: "claim_evidence_archive_claim_id_fkey"
            columns: ["claim_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_live"
            referencedColumns: ["expansion_claim_id"]
          },
          {
            foreignKeyName: "claim_evidence_archive_claim_id_fkey"
            columns: ["claim_id"]
            isOneToOne: false
            referencedRelation: "v_lead_board"
            referencedColumns: ["dock_claim_id"]
          },
          {
            foreignKeyName: "claim_evidence_archive_claim_id_fkey"
            columns: ["claim_id"]
            isOneToOne: false
            referencedRelation: "v_lead_standing"
            referencedColumns: ["dock_claim_id"]
          },
          {
            foreignKeyName: "claim_evidence_archive_claim_id_fkey"
            columns: ["claim_id"]
            isOneToOne: false
            referencedRelation: "v_signal_queue"
            referencedColumns: ["claim_id"]
          },
          {
            foreignKeyName: "claim_evidence_archive_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: false
            referencedRelation: "source_item"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "claim_evidence_archive_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: false
            referencedRelation: "v_ai_reader_queue"
            referencedColumns: ["source_item_id"]
          },
          {
            foreignKeyName: "claim_evidence_archive_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: false
            referencedRelation: "v_hidden_pages"
            referencedColumns: ["source_item_id"]
          },
          {
            foreignKeyName: "claim_evidence_archive_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: false
            referencedRelation: "v_saved_pages"
            referencedColumns: ["source_item_id"]
          },
          {
            foreignKeyName: "claim_evidence_archive_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: false
            referencedRelation: "v_unread_pages"
            referencedColumns: ["source_item_id"]
          },
        ]
      }
      community: {
        Row: {
          community_type: string | null
          created_at: string
          created_by: string | null
          id: string
          name: string
          platform: string | null
          updated_at: string
          url: string | null
        }
        ComputedFields: never
        Insert: {
          community_type?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          name: string
          platform?: string | null
          updated_at?: string
          url?: string | null
        }
        Update: {
          community_type?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          name?: string
          platform?: string | null
          updated_at?: string
          url?: string | null
        }
        Relationships: []
      }
      community_membership: {
        Row: {
          community_id: string
          created_at: string
          created_by: string | null
          evidence_claim_id: string | null
          id: string
          person_id: string
          role: string | null
          since: string | null
          until: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          community_id: string
          created_at?: string
          created_by?: string | null
          evidence_claim_id?: string | null
          id?: string
          person_id: string
          role?: string | null
          since?: string | null
          until?: string | null
          updated_at?: string
        }
        Update: {
          community_id?: string
          created_at?: string
          created_by?: string | null
          evidence_claim_id?: string | null
          id?: string
          person_id?: string
          role?: string | null
          since?: string | null
          until?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "community_membership_community_id_fkey"
            columns: ["community_id"]
            isOneToOne: false
            referencedRelation: "community"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "community_membership_community_id_fkey"
            columns: ["community_id"]
            isOneToOne: false
            referencedRelation: "v_community_reach"
            referencedColumns: ["community_id"]
          },
          {
            foreignKeyName: "community_membership_evidence_claim_id_fkey"
            columns: ["evidence_claim_id"]
            isOneToOne: false
            referencedRelation: "claim"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "community_membership_evidence_claim_id_fkey"
            columns: ["evidence_claim_id"]
            isOneToOne: false
            referencedRelation: "v_claim_dates"
            referencedColumns: ["claim_id"]
          },
          {
            foreignKeyName: "community_membership_evidence_claim_id_fkey"
            columns: ["evidence_claim_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_base"
            referencedColumns: ["dock_expansion_claim_id"]
          },
          {
            foreignKeyName: "community_membership_evidence_claim_id_fkey"
            columns: ["evidence_claim_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_base"
            referencedColumns: ["expansion_claim_id"]
          },
          {
            foreignKeyName: "community_membership_evidence_claim_id_fkey"
            columns: ["evidence_claim_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_live"
            referencedColumns: ["dock_expansion_claim_id"]
          },
          {
            foreignKeyName: "community_membership_evidence_claim_id_fkey"
            columns: ["evidence_claim_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_live"
            referencedColumns: ["expansion_claim_id"]
          },
          {
            foreignKeyName: "community_membership_evidence_claim_id_fkey"
            columns: ["evidence_claim_id"]
            isOneToOne: false
            referencedRelation: "v_lead_board"
            referencedColumns: ["dock_claim_id"]
          },
          {
            foreignKeyName: "community_membership_evidence_claim_id_fkey"
            columns: ["evidence_claim_id"]
            isOneToOne: false
            referencedRelation: "v_lead_standing"
            referencedColumns: ["dock_claim_id"]
          },
          {
            foreignKeyName: "community_membership_evidence_claim_id_fkey"
            columns: ["evidence_claim_id"]
            isOneToOne: false
            referencedRelation: "v_signal_queue"
            referencedColumns: ["claim_id"]
          },
          {
            foreignKeyName: "community_membership_person_id_fkey"
            columns: ["person_id"]
            isOneToOne: false
            referencedRelation: "person"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "community_membership_person_id_fkey"
            columns: ["person_id"]
            isOneToOne: false
            referencedRelation: "v_contact_list"
            referencedColumns: ["person_id"]
          },
        ]
      }
      compliance_signoff: {
        Row: {
          created_at: string
          created_by: string | null
          document: string
          id: string
          region: string
          signed_by: string
          signed_on: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          document: string
          id?: string
          region: string
          signed_by: string
          signed_on: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          document?: string
          id?: string
          region?: string
          signed_by?: string
          signed_on?: string
        }
        Relationships: [
          {
            foreignKeyName: "compliance_signoff_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "app_user"
            referencedColumns: ["id"]
          },
        ]
      }
      contact_summary: {
        Row: {
          ai_run_id: string | null
          built_at: string
          cited_claim_ids: string[]
          input_hash: string
          person_id: string
          prompt_version_id: string | null
          text: string | null
        }
        ComputedFields: never
        Insert: {
          ai_run_id?: string | null
          built_at?: string
          cited_claim_ids?: string[]
          input_hash: string
          person_id: string
          prompt_version_id?: string | null
          text?: string | null
        }
        Update: {
          ai_run_id?: string | null
          built_at?: string
          cited_claim_ids?: string[]
          input_hash?: string
          person_id?: string
          prompt_version_id?: string | null
          text?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "contact_summary_ai_run_id_fkey"
            columns: ["ai_run_id"]
            isOneToOne: false
            referencedRelation: "ai_run"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contact_summary_person_id_fkey"
            columns: ["person_id"]
            isOneToOne: true
            referencedRelation: "person"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contact_summary_person_id_fkey"
            columns: ["person_id"]
            isOneToOne: true
            referencedRelation: "v_contact_list"
            referencedColumns: ["person_id"]
          },
          {
            foreignKeyName: "contact_summary_prompt_version_id_fkey"
            columns: ["prompt_version_id"]
            isOneToOne: false
            referencedRelation: "prompt_version"
            referencedColumns: ["id"]
          },
        ]
      }
      country: {
        Row: {
          created_at: string
          eea: boolean
          eu: boolean
          id: string
          iso2: string
          languages: string[]
          name: string
          priority_override: string | null
          priority_override_at: string | null
          priority_override_by: string | null
          priority_override_reason: string | null
          region: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          eea?: boolean
          eu?: boolean
          id?: string
          iso2: string
          languages?: string[]
          name: string
          priority_override?: string | null
          priority_override_at?: string | null
          priority_override_by?: string | null
          priority_override_reason?: string | null
          region?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          eea?: boolean
          eu?: boolean
          id?: string
          iso2?: string
          languages?: string[]
          name?: string
          priority_override?: string | null
          priority_override_at?: string | null
          priority_override_by?: string | null
          priority_override_reason?: string | null
          region?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "country_priority_override_by_fkey"
            columns: ["priority_override_by"]
            isOneToOne: false
            referencedRelation: "app_user"
            referencedColumns: ["id"]
          },
        ]
      }
      country_fact: {
        Row: {
          ai_run_id: string | null
          captured_via: string
          country: string
          covers_police_fire: boolean | null
          created_at: string
          created_by: string | null
          decided_at: string | null
          decided_by: string | null
          decided_note: string | null
          fact: string
          id: string
          label: string
          means_for_us: string | null
          quote: string
          reject_reason: string | null
          rule_level: string | null
          section: string
          source_item_id: string
          status: string
          updated_at: string
          who_decides: string | null
        }
        ComputedFields: never
        Insert: {
          ai_run_id?: string | null
          captured_via?: string
          country: string
          covers_police_fire?: boolean | null
          created_at?: string
          created_by?: string | null
          decided_at?: string | null
          decided_by?: string | null
          decided_note?: string | null
          fact: string
          id?: string
          label: string
          means_for_us?: string | null
          quote: string
          reject_reason?: string | null
          rule_level?: string | null
          section: string
          source_item_id: string
          status?: string
          updated_at?: string
          who_decides?: string | null
        }
        Update: {
          ai_run_id?: string | null
          captured_via?: string
          country?: string
          covers_police_fire?: boolean | null
          created_at?: string
          created_by?: string | null
          decided_at?: string | null
          decided_by?: string | null
          decided_note?: string | null
          fact?: string
          id?: string
          label?: string
          means_for_us?: string | null
          quote?: string
          reject_reason?: string | null
          rule_level?: string | null
          section?: string
          source_item_id?: string
          status?: string
          updated_at?: string
          who_decides?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "country_fact_ai_run_id_fkey"
            columns: ["ai_run_id"]
            isOneToOne: false
            referencedRelation: "ai_run"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "country_fact_country_fkey"
            columns: ["country"]
            isOneToOne: false
            referencedRelation: "country"
            referencedColumns: ["iso2"]
          },
          {
            foreignKeyName: "country_fact_country_fkey"
            columns: ["country"]
            isOneToOne: false
            referencedRelation: "v_country_market"
            referencedColumns: ["country_code"]
          },
          {
            foreignKeyName: "country_fact_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "app_user"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "country_fact_decided_by_fkey"
            columns: ["decided_by"]
            isOneToOne: false
            referencedRelation: "app_user"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "country_fact_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: false
            referencedRelation: "source_item"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "country_fact_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: false
            referencedRelation: "v_ai_reader_queue"
            referencedColumns: ["source_item_id"]
          },
          {
            foreignKeyName: "country_fact_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: false
            referencedRelation: "v_hidden_pages"
            referencedColumns: ["source_item_id"]
          },
          {
            foreignKeyName: "country_fact_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: false
            referencedRelation: "v_saved_pages"
            referencedColumns: ["source_item_id"]
          },
          {
            foreignKeyName: "country_fact_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: false
            referencedRelation: "v_unread_pages"
            referencedColumns: ["source_item_id"]
          },
        ]
      }
      country_summary: {
        Row: {
          ai_run_id: string | null
          built_at: string
          cited_country_fact_ids: string[]
          country: string
          fields: NonNullable<Json>
          input_hash: string
          prompt_version_id: string | null
        }
        ComputedFields: never
        Insert: {
          ai_run_id?: string | null
          built_at?: string
          cited_country_fact_ids?: string[]
          country: string
          fields?: NonNullable<Json>
          input_hash: string
          prompt_version_id?: string | null
        }
        Update: {
          ai_run_id?: string | null
          built_at?: string
          cited_country_fact_ids?: string[]
          country?: string
          fields?: NonNullable<Json>
          input_hash?: string
          prompt_version_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "country_summary_ai_run_id_fkey"
            columns: ["ai_run_id"]
            isOneToOne: false
            referencedRelation: "ai_run"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "country_summary_prompt_version_id_fkey"
            columns: ["prompt_version_id"]
            isOneToOne: false
            referencedRelation: "prompt_version"
            referencedColumns: ["id"]
          },
        ]
      }
      crm_link: {
        Row: {
          account_id: string | null
          account_manager: string | null
          candidate_account_id: string | null
          candidate_score: number | null
          company_crm_id: string | null
          created_at: string
          crm_id: string
          crm_name: string
          crm_status: string
          crm_system: string
          details: NonNullable<Json>
          first_seen_at: string
          gone_at: string | null
          id: string
          industry: string | null
          kind: string
          last_synced_at: string
          matched_at: string | null
          mention_id: string | null
          person_id: string | null
          pod: string | null
          rejected_account_ids: string[]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          account_id?: string | null
          account_manager?: string | null
          candidate_account_id?: string | null
          candidate_score?: number | null
          company_crm_id?: string | null
          created_at?: string
          crm_id: string
          crm_name: string
          crm_status: string
          crm_system: string
          details?: NonNullable<Json>
          first_seen_at?: string
          gone_at?: string | null
          id?: string
          industry?: string | null
          kind: string
          last_synced_at?: string
          matched_at?: string | null
          mention_id?: string | null
          person_id?: string | null
          pod?: string | null
          rejected_account_ids?: string[]
          updated_at?: string
        }
        Update: {
          account_id?: string | null
          account_manager?: string | null
          candidate_account_id?: string | null
          candidate_score?: number | null
          company_crm_id?: string | null
          created_at?: string
          crm_id?: string
          crm_name?: string
          crm_status?: string
          crm_system?: string
          details?: NonNullable<Json>
          first_seen_at?: string
          gone_at?: string | null
          id?: string
          industry?: string | null
          kind?: string
          last_synced_at?: string
          matched_at?: string | null
          mention_id?: string | null
          person_id?: string | null
          pod?: string | null
          rejected_account_ids?: string[]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "crm_link_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "account"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "crm_link_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_account_coverage"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "crm_link_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_account_research"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "crm_link_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_contact_list"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "crm_link_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_country_resellers"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "crm_link_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_base"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "crm_link_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_live"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "crm_link_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_event_partners"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "crm_link_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_lead_board"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "crm_link_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_lead_standing"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "crm_link_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_ssp_competitors"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "crm_link_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_ssp_competitors"
            referencedColumns: ["competitor_account_id"]
          },
          {
            foreignKeyName: "crm_link_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_waiver_list"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "crm_link_candidate_account_id_fkey"
            columns: ["candidate_account_id"]
            isOneToOne: false
            referencedRelation: "account"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "crm_link_candidate_account_id_fkey"
            columns: ["candidate_account_id"]
            isOneToOne: false
            referencedRelation: "v_account_coverage"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "crm_link_candidate_account_id_fkey"
            columns: ["candidate_account_id"]
            isOneToOne: false
            referencedRelation: "v_account_research"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "crm_link_candidate_account_id_fkey"
            columns: ["candidate_account_id"]
            isOneToOne: false
            referencedRelation: "v_contact_list"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "crm_link_candidate_account_id_fkey"
            columns: ["candidate_account_id"]
            isOneToOne: false
            referencedRelation: "v_country_resellers"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "crm_link_candidate_account_id_fkey"
            columns: ["candidate_account_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_base"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "crm_link_candidate_account_id_fkey"
            columns: ["candidate_account_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_live"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "crm_link_candidate_account_id_fkey"
            columns: ["candidate_account_id"]
            isOneToOne: false
            referencedRelation: "v_event_partners"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "crm_link_candidate_account_id_fkey"
            columns: ["candidate_account_id"]
            isOneToOne: false
            referencedRelation: "v_lead_board"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "crm_link_candidate_account_id_fkey"
            columns: ["candidate_account_id"]
            isOneToOne: false
            referencedRelation: "v_lead_standing"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "crm_link_candidate_account_id_fkey"
            columns: ["candidate_account_id"]
            isOneToOne: false
            referencedRelation: "v_ssp_competitors"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "crm_link_candidate_account_id_fkey"
            columns: ["candidate_account_id"]
            isOneToOne: false
            referencedRelation: "v_ssp_competitors"
            referencedColumns: ["competitor_account_id"]
          },
          {
            foreignKeyName: "crm_link_candidate_account_id_fkey"
            columns: ["candidate_account_id"]
            isOneToOne: false
            referencedRelation: "v_waiver_list"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "crm_link_mention_id_fkey"
            columns: ["mention_id"]
            isOneToOne: false
            referencedRelation: "mention"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "crm_link_mention_id_fkey"
            columns: ["mention_id"]
            isOneToOne: false
            referencedRelation: "v_auto_accept_names"
            referencedColumns: ["mention_id"]
          },
          {
            foreignKeyName: "crm_link_mention_id_fkey"
            columns: ["mention_id"]
            isOneToOne: false
            referencedRelation: "v_resolve_queue"
            referencedColumns: ["mention_id"]
          },
          {
            foreignKeyName: "crm_link_mention_id_fkey"
            columns: ["mention_id"]
            isOneToOne: false
            referencedRelation: "v_tender_list"
            referencedColumns: ["mention_id"]
          },
          {
            foreignKeyName: "crm_link_mention_id_fkey"
            columns: ["mention_id"]
            isOneToOne: false
            referencedRelation: "v_waiver_list"
            referencedColumns: ["mention_id"]
          },
          {
            foreignKeyName: "crm_link_person_id_fkey"
            columns: ["person_id"]
            isOneToOne: false
            referencedRelation: "person"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "crm_link_person_id_fkey"
            columns: ["person_id"]
            isOneToOne: false
            referencedRelation: "v_contact_list"
            referencedColumns: ["person_id"]
          },
        ]
      }
      crm_record_item: {
        Row: {
          account_id: string
          crm_company_id: string
          crm_deal_id: string | null
          crm_record_id: string
          crm_system: string
          first_seen_at: string
          id: string
          last_seen_at: string
          record_kind: string
          record_type: string
          recorded_at: string | null
          source_item_id: string
        }
        ComputedFields: never
        Insert: {
          account_id: string
          crm_company_id: string
          crm_deal_id?: string | null
          crm_record_id: string
          crm_system: string
          first_seen_at?: string
          id?: string
          last_seen_at?: string
          record_kind: string
          record_type: string
          recorded_at?: string | null
          source_item_id: string
        }
        Update: {
          account_id?: string
          crm_company_id?: string
          crm_deal_id?: string | null
          crm_record_id?: string
          crm_system?: string
          first_seen_at?: string
          id?: string
          last_seen_at?: string
          record_kind?: string
          record_type?: string
          recorded_at?: string | null
          source_item_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "crm_record_item_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "account"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "crm_record_item_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_account_coverage"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "crm_record_item_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_account_research"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "crm_record_item_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_contact_list"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "crm_record_item_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_country_resellers"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "crm_record_item_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_base"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "crm_record_item_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_live"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "crm_record_item_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_event_partners"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "crm_record_item_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_lead_board"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "crm_record_item_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_lead_standing"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "crm_record_item_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_ssp_competitors"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "crm_record_item_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_ssp_competitors"
            referencedColumns: ["competitor_account_id"]
          },
          {
            foreignKeyName: "crm_record_item_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_waiver_list"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "crm_record_item_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: false
            referencedRelation: "source_item"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "crm_record_item_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: false
            referencedRelation: "v_ai_reader_queue"
            referencedColumns: ["source_item_id"]
          },
          {
            foreignKeyName: "crm_record_item_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: false
            referencedRelation: "v_hidden_pages"
            referencedColumns: ["source_item_id"]
          },
          {
            foreignKeyName: "crm_record_item_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: false
            referencedRelation: "v_saved_pages"
            referencedColumns: ["source_item_id"]
          },
          {
            foreignKeyName: "crm_record_item_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: false
            referencedRelation: "v_unread_pages"
            referencedColumns: ["source_item_id"]
          },
        ]
      }
      crm_system: {
        Row: {
          changed_at: string
          changed_by: string | null
          hide_by_default: boolean
          id: string
          label: string
          suppress_policy: string
          system: string
        }
        ComputedFields: never
        Insert: {
          changed_at?: string
          changed_by?: string | null
          hide_by_default?: boolean
          id?: string
          label: string
          suppress_policy: string
          system: string
        }
        Update: {
          changed_at?: string
          changed_by?: string | null
          hide_by_default?: boolean
          id?: string
          label?: string
          suppress_policy?: string
          system?: string
        }
        Relationships: [
          {
            foreignKeyName: "crm_system_changed_by_fkey"
            columns: ["changed_by"]
            isOneToOne: false
            referencedRelation: "app_user"
            referencedColumns: ["id"]
          },
        ]
      }
      data_check: {
        Row: {
          computed_in: string
          error: string | null
          id: string
          key: string
          last_run_at: string | null
          node: string
          row_count: number | null
          rule_version_id: string | null
          sample: NonNullable<Json>
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          computed_in: string
          error?: string | null
          id?: string
          key: string
          last_run_at?: string | null
          node: string
          row_count?: number | null
          rule_version_id?: string | null
          sample?: NonNullable<Json>
          updated_at?: string
        }
        Update: {
          computed_in?: string
          error?: string | null
          id?: string
          key?: string
          last_run_at?: string | null
          node?: string
          row_count?: number | null
          rule_version_id?: string | null
          sample?: NonNullable<Json>
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "data_check_rule_version_id_fkey"
            columns: ["rule_version_id"]
            isOneToOne: false
            referencedRelation: "rule_version"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "data_check_rule_version_id_fkey"
            columns: ["rule_version_id"]
            isOneToOne: false
            referencedRelation: "v_country_market"
            referencedColumns: ["rule_version_id"]
          },
        ]
      }
      employment: {
        Row: {
          accept_batch_id: string | null
          account_id: string
          created_at: string
          created_by: string | null
          end_date: string | null
          id: string
          ladder_step_id: string | null
          last_verified_at: string | null
          person_id: string
          seniority_level: string | null
          seniority_source: string | null
          seniority_tier: string | null
          start_date: string | null
          title: string | null
          title_native: string | null
          unit: string | null
          updated_at: string
          verified_by_claim_id: string | null
        }
        ComputedFields: never
        Insert: {
          accept_batch_id?: string | null
          account_id: string
          created_at?: string
          created_by?: string | null
          end_date?: string | null
          id?: string
          ladder_step_id?: string | null
          last_verified_at?: string | null
          person_id: string
          seniority_level?: string | null
          seniority_source?: string | null
          seniority_tier?: string | null
          start_date?: string | null
          title?: string | null
          title_native?: string | null
          unit?: string | null
          updated_at?: string
          verified_by_claim_id?: string | null
        }
        Update: {
          accept_batch_id?: string | null
          account_id?: string
          created_at?: string
          created_by?: string | null
          end_date?: string | null
          id?: string
          ladder_step_id?: string | null
          last_verified_at?: string | null
          person_id?: string
          seniority_level?: string | null
          seniority_source?: string | null
          seniority_tier?: string | null
          start_date?: string | null
          title?: string | null
          title_native?: string | null
          unit?: string | null
          updated_at?: string
          verified_by_claim_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "employment_accept_batch_id_fkey"
            columns: ["accept_batch_id"]
            isOneToOne: false
            referencedRelation: "auto_accept_batch"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employment_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "account"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employment_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_account_coverage"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "employment_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_account_research"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "employment_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_contact_list"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "employment_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_country_resellers"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "employment_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_base"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "employment_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_live"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "employment_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_event_partners"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "employment_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_lead_board"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "employment_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_lead_standing"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "employment_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_ssp_competitors"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "employment_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_ssp_competitors"
            referencedColumns: ["competitor_account_id"]
          },
          {
            foreignKeyName: "employment_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_waiver_list"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "employment_ladder_step_id_fkey"
            columns: ["ladder_step_id"]
            isOneToOne: false
            referencedRelation: "rank_ladder_step"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employment_person_id_fkey"
            columns: ["person_id"]
            isOneToOne: false
            referencedRelation: "person"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employment_person_id_fkey"
            columns: ["person_id"]
            isOneToOne: false
            referencedRelation: "v_contact_list"
            referencedColumns: ["person_id"]
          },
          {
            foreignKeyName: "employment_verified_by_claim_fk"
            columns: ["verified_by_claim_id"]
            isOneToOne: false
            referencedRelation: "claim"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employment_verified_by_claim_fk"
            columns: ["verified_by_claim_id"]
            isOneToOne: false
            referencedRelation: "v_claim_dates"
            referencedColumns: ["claim_id"]
          },
          {
            foreignKeyName: "employment_verified_by_claim_fk"
            columns: ["verified_by_claim_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_base"
            referencedColumns: ["dock_expansion_claim_id"]
          },
          {
            foreignKeyName: "employment_verified_by_claim_fk"
            columns: ["verified_by_claim_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_base"
            referencedColumns: ["expansion_claim_id"]
          },
          {
            foreignKeyName: "employment_verified_by_claim_fk"
            columns: ["verified_by_claim_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_live"
            referencedColumns: ["dock_expansion_claim_id"]
          },
          {
            foreignKeyName: "employment_verified_by_claim_fk"
            columns: ["verified_by_claim_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_live"
            referencedColumns: ["expansion_claim_id"]
          },
          {
            foreignKeyName: "employment_verified_by_claim_fk"
            columns: ["verified_by_claim_id"]
            isOneToOne: false
            referencedRelation: "v_lead_board"
            referencedColumns: ["dock_claim_id"]
          },
          {
            foreignKeyName: "employment_verified_by_claim_fk"
            columns: ["verified_by_claim_id"]
            isOneToOne: false
            referencedRelation: "v_lead_standing"
            referencedColumns: ["dock_claim_id"]
          },
          {
            foreignKeyName: "employment_verified_by_claim_fk"
            columns: ["verified_by_claim_id"]
            isOneToOne: false
            referencedRelation: "v_signal_queue"
            referencedColumns: ["claim_id"]
          },
        ]
      }
      event_agenda_check: {
        Row: {
          checked_at: string
          checked_by: string | null
          created_at: string
          drone_sessions: number | null
          edition_id: string
          id: string
          note: string | null
          published: boolean
          source_item_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          checked_at?: string
          checked_by?: string | null
          created_at?: string
          drone_sessions?: number | null
          edition_id: string
          id?: string
          note?: string | null
          published: boolean
          source_item_id?: string | null
          updated_at?: string
        }
        Update: {
          checked_at?: string
          checked_by?: string | null
          created_at?: string
          drone_sessions?: number | null
          edition_id?: string
          id?: string
          note?: string | null
          published?: boolean
          source_item_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "event_agenda_check_checked_by_fkey"
            columns: ["checked_by"]
            isOneToOne: false
            referencedRelation: "app_user"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_agenda_check_edition_id_fkey"
            columns: ["edition_id"]
            isOneToOne: true
            referencedRelation: "event_edition"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_agenda_check_edition_id_fkey"
            columns: ["edition_id"]
            isOneToOne: true
            referencedRelation: "v_contact_list"
            referencedColumns: ["next_edition_id"]
          },
          {
            foreignKeyName: "event_agenda_check_edition_id_fkey"
            columns: ["edition_id"]
            isOneToOne: true
            referencedRelation: "v_event_outcome"
            referencedColumns: ["edition_id"]
          },
          {
            foreignKeyName: "event_agenda_check_edition_id_fkey"
            columns: ["edition_id"]
            isOneToOne: true
            referencedRelation: "v_event_reach"
            referencedColumns: ["latest_edition_id"]
          },
          {
            foreignKeyName: "event_agenda_check_edition_id_fkey"
            columns: ["edition_id"]
            isOneToOne: true
            referencedRelation: "v_event_reach"
            referencedColumns: ["next_edition_id"]
          },
          {
            foreignKeyName: "event_agenda_check_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: false
            referencedRelation: "source_item"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_agenda_check_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: false
            referencedRelation: "v_ai_reader_queue"
            referencedColumns: ["source_item_id"]
          },
          {
            foreignKeyName: "event_agenda_check_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: false
            referencedRelation: "v_hidden_pages"
            referencedColumns: ["source_item_id"]
          },
          {
            foreignKeyName: "event_agenda_check_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: false
            referencedRelation: "v_saved_pages"
            referencedColumns: ["source_item_id"]
          },
          {
            foreignKeyName: "event_agenda_check_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: false
            referencedRelation: "v_unread_pages"
            referencedColumns: ["source_item_id"]
          },
        ]
      }
      event_appearance: {
        Row: {
          created_at: string
          created_by: string | null
          edition_id: string
          evidence_claim_id: string | null
          id: string
          person_id: string
          review_status: string
          role: string
          source_item_id: string | null
          topic: string | null
          updated_at: string
          words: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          edition_id: string
          evidence_claim_id?: string | null
          id?: string
          person_id: string
          review_status?: string
          role: string
          source_item_id?: string | null
          topic?: string | null
          updated_at?: string
          words?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          edition_id?: string
          evidence_claim_id?: string | null
          id?: string
          person_id?: string
          review_status?: string
          role?: string
          source_item_id?: string | null
          topic?: string | null
          updated_at?: string
          words?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "event_appearance_edition_id_fkey"
            columns: ["edition_id"]
            isOneToOne: false
            referencedRelation: "event_edition"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_appearance_edition_id_fkey"
            columns: ["edition_id"]
            isOneToOne: false
            referencedRelation: "v_contact_list"
            referencedColumns: ["next_edition_id"]
          },
          {
            foreignKeyName: "event_appearance_edition_id_fkey"
            columns: ["edition_id"]
            isOneToOne: false
            referencedRelation: "v_event_outcome"
            referencedColumns: ["edition_id"]
          },
          {
            foreignKeyName: "event_appearance_edition_id_fkey"
            columns: ["edition_id"]
            isOneToOne: false
            referencedRelation: "v_event_reach"
            referencedColumns: ["latest_edition_id"]
          },
          {
            foreignKeyName: "event_appearance_edition_id_fkey"
            columns: ["edition_id"]
            isOneToOne: false
            referencedRelation: "v_event_reach"
            referencedColumns: ["next_edition_id"]
          },
          {
            foreignKeyName: "event_appearance_evidence_claim_id_fkey"
            columns: ["evidence_claim_id"]
            isOneToOne: false
            referencedRelation: "claim"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_appearance_evidence_claim_id_fkey"
            columns: ["evidence_claim_id"]
            isOneToOne: false
            referencedRelation: "v_claim_dates"
            referencedColumns: ["claim_id"]
          },
          {
            foreignKeyName: "event_appearance_evidence_claim_id_fkey"
            columns: ["evidence_claim_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_base"
            referencedColumns: ["dock_expansion_claim_id"]
          },
          {
            foreignKeyName: "event_appearance_evidence_claim_id_fkey"
            columns: ["evidence_claim_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_base"
            referencedColumns: ["expansion_claim_id"]
          },
          {
            foreignKeyName: "event_appearance_evidence_claim_id_fkey"
            columns: ["evidence_claim_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_live"
            referencedColumns: ["dock_expansion_claim_id"]
          },
          {
            foreignKeyName: "event_appearance_evidence_claim_id_fkey"
            columns: ["evidence_claim_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_live"
            referencedColumns: ["expansion_claim_id"]
          },
          {
            foreignKeyName: "event_appearance_evidence_claim_id_fkey"
            columns: ["evidence_claim_id"]
            isOneToOne: false
            referencedRelation: "v_lead_board"
            referencedColumns: ["dock_claim_id"]
          },
          {
            foreignKeyName: "event_appearance_evidence_claim_id_fkey"
            columns: ["evidence_claim_id"]
            isOneToOne: false
            referencedRelation: "v_lead_standing"
            referencedColumns: ["dock_claim_id"]
          },
          {
            foreignKeyName: "event_appearance_evidence_claim_id_fkey"
            columns: ["evidence_claim_id"]
            isOneToOne: false
            referencedRelation: "v_signal_queue"
            referencedColumns: ["claim_id"]
          },
          {
            foreignKeyName: "event_appearance_person_id_fkey"
            columns: ["person_id"]
            isOneToOne: false
            referencedRelation: "person"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_appearance_person_id_fkey"
            columns: ["person_id"]
            isOneToOne: false
            referencedRelation: "v_contact_list"
            referencedColumns: ["person_id"]
          },
          {
            foreignKeyName: "event_appearance_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: false
            referencedRelation: "source_item"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_appearance_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: false
            referencedRelation: "v_ai_reader_queue"
            referencedColumns: ["source_item_id"]
          },
          {
            foreignKeyName: "event_appearance_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: false
            referencedRelation: "v_hidden_pages"
            referencedColumns: ["source_item_id"]
          },
          {
            foreignKeyName: "event_appearance_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: false
            referencedRelation: "v_saved_pages"
            referencedColumns: ["source_item_id"]
          },
          {
            foreignKeyName: "event_appearance_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: false
            referencedRelation: "v_unread_pages"
            referencedColumns: ["source_item_id"]
          },
        ]
      }
      event_edition: {
        Row: {
          booth_rates: string | null
          booth_rates_at: string | null
          booth_rates_by: string | null
          cfs_deadline: string | null
          cfs_url: string | null
          city: string | null
          country_code: string | null
          created_at: string
          created_by: string | null
          date_precision: string | null
          edition_label: string
          end_date: string | null
          id: string
          organiser_email: string | null
          series_id: string
          start_date: string | null
          status: string
          updated_at: string
          url: string | null
          venue: string | null
          year: number | null
        }
        ComputedFields: never
        Insert: {
          booth_rates?: string | null
          booth_rates_at?: string | null
          booth_rates_by?: string | null
          cfs_deadline?: string | null
          cfs_url?: string | null
          city?: string | null
          country_code?: string | null
          created_at?: string
          created_by?: string | null
          date_precision?: string | null
          edition_label: string
          end_date?: string | null
          id?: string
          organiser_email?: string | null
          series_id: string
          start_date?: string | null
          status?: string
          updated_at?: string
          url?: string | null
          venue?: string | null
          year?: number | null
        }
        Update: {
          booth_rates?: string | null
          booth_rates_at?: string | null
          booth_rates_by?: string | null
          cfs_deadline?: string | null
          cfs_url?: string | null
          city?: string | null
          country_code?: string | null
          created_at?: string
          created_by?: string | null
          date_precision?: string | null
          edition_label?: string
          end_date?: string | null
          id?: string
          organiser_email?: string | null
          series_id?: string
          start_date?: string | null
          status?: string
          updated_at?: string
          url?: string | null
          venue?: string | null
          year?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "event_edition_booth_rates_by_fkey"
            columns: ["booth_rates_by"]
            isOneToOne: false
            referencedRelation: "app_user"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_edition_series_id_fkey"
            columns: ["series_id"]
            isOneToOne: false
            referencedRelation: "event_series"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_edition_series_id_fkey"
            columns: ["series_id"]
            isOneToOne: false
            referencedRelation: "v_contact_list"
            referencedColumns: ["next_series_id"]
          },
          {
            foreignKeyName: "event_edition_series_id_fkey"
            columns: ["series_id"]
            isOneToOne: false
            referencedRelation: "v_event_reach"
            referencedColumns: ["series_id"]
          },
          {
            foreignKeyName: "event_edition_series_id_fkey"
            columns: ["series_id"]
            isOneToOne: false
            referencedRelation: "v_event_series_segments"
            referencedColumns: ["series_id"]
          },
        ]
      }
      event_edition_detail: {
        Row: {
          created_at: string
          created_by: string | null
          edition_id: string
          field: string
          id: string
          organiser_account_id: string | null
          review_status: string
          source_item_id: string
          value: string
          words: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          edition_id: string
          field: string
          id?: string
          organiser_account_id?: string | null
          review_status?: string
          source_item_id: string
          value: string
          words: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          edition_id?: string
          field?: string
          id?: string
          organiser_account_id?: string | null
          review_status?: string
          source_item_id?: string
          value?: string
          words?: string
        }
        Relationships: [
          {
            foreignKeyName: "event_edition_detail_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "app_user"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_edition_detail_edition_id_fkey"
            columns: ["edition_id"]
            isOneToOne: false
            referencedRelation: "event_edition"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_edition_detail_edition_id_fkey"
            columns: ["edition_id"]
            isOneToOne: false
            referencedRelation: "v_contact_list"
            referencedColumns: ["next_edition_id"]
          },
          {
            foreignKeyName: "event_edition_detail_edition_id_fkey"
            columns: ["edition_id"]
            isOneToOne: false
            referencedRelation: "v_event_outcome"
            referencedColumns: ["edition_id"]
          },
          {
            foreignKeyName: "event_edition_detail_edition_id_fkey"
            columns: ["edition_id"]
            isOneToOne: false
            referencedRelation: "v_event_reach"
            referencedColumns: ["latest_edition_id"]
          },
          {
            foreignKeyName: "event_edition_detail_edition_id_fkey"
            columns: ["edition_id"]
            isOneToOne: false
            referencedRelation: "v_event_reach"
            referencedColumns: ["next_edition_id"]
          },
          {
            foreignKeyName: "event_edition_detail_organiser_account_id_fkey"
            columns: ["organiser_account_id"]
            isOneToOne: false
            referencedRelation: "account"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_edition_detail_organiser_account_id_fkey"
            columns: ["organiser_account_id"]
            isOneToOne: false
            referencedRelation: "v_account_coverage"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "event_edition_detail_organiser_account_id_fkey"
            columns: ["organiser_account_id"]
            isOneToOne: false
            referencedRelation: "v_account_research"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "event_edition_detail_organiser_account_id_fkey"
            columns: ["organiser_account_id"]
            isOneToOne: false
            referencedRelation: "v_contact_list"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "event_edition_detail_organiser_account_id_fkey"
            columns: ["organiser_account_id"]
            isOneToOne: false
            referencedRelation: "v_country_resellers"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "event_edition_detail_organiser_account_id_fkey"
            columns: ["organiser_account_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_base"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "event_edition_detail_organiser_account_id_fkey"
            columns: ["organiser_account_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_live"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "event_edition_detail_organiser_account_id_fkey"
            columns: ["organiser_account_id"]
            isOneToOne: false
            referencedRelation: "v_event_partners"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "event_edition_detail_organiser_account_id_fkey"
            columns: ["organiser_account_id"]
            isOneToOne: false
            referencedRelation: "v_lead_board"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "event_edition_detail_organiser_account_id_fkey"
            columns: ["organiser_account_id"]
            isOneToOne: false
            referencedRelation: "v_lead_standing"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "event_edition_detail_organiser_account_id_fkey"
            columns: ["organiser_account_id"]
            isOneToOne: false
            referencedRelation: "v_ssp_competitors"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "event_edition_detail_organiser_account_id_fkey"
            columns: ["organiser_account_id"]
            isOneToOne: false
            referencedRelation: "v_ssp_competitors"
            referencedColumns: ["competitor_account_id"]
          },
          {
            foreignKeyName: "event_edition_detail_organiser_account_id_fkey"
            columns: ["organiser_account_id"]
            isOneToOne: false
            referencedRelation: "v_waiver_list"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "event_edition_detail_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: false
            referencedRelation: "source_item"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_edition_detail_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: false
            referencedRelation: "v_ai_reader_queue"
            referencedColumns: ["source_item_id"]
          },
          {
            foreignKeyName: "event_edition_detail_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: false
            referencedRelation: "v_hidden_pages"
            referencedColumns: ["source_item_id"]
          },
          {
            foreignKeyName: "event_edition_detail_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: false
            referencedRelation: "v_saved_pages"
            referencedColumns: ["source_item_id"]
          },
          {
            foreignKeyName: "event_edition_detail_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: false
            referencedRelation: "v_unread_pages"
            referencedColumns: ["source_item_id"]
          },
        ]
      }
      event_edition_figure: {
        Row: {
          basis: string
          bound: string
          created_at: string
          created_by: string | null
          edition_id: string
          id: string
          metric: string
          review_status: string
          source_item_id: string
          unit: string | null
          value: number
          words: string
        }
        ComputedFields: never
        Insert: {
          basis: string
          bound: string
          created_at?: string
          created_by?: string | null
          edition_id: string
          id?: string
          metric: string
          review_status?: string
          source_item_id: string
          unit?: string | null
          value: number
          words: string
        }
        Update: {
          basis?: string
          bound?: string
          created_at?: string
          created_by?: string | null
          edition_id?: string
          id?: string
          metric?: string
          review_status?: string
          source_item_id?: string
          unit?: string | null
          value?: number
          words?: string
        }
        Relationships: [
          {
            foreignKeyName: "event_edition_figure_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "app_user"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_edition_figure_edition_id_fkey"
            columns: ["edition_id"]
            isOneToOne: false
            referencedRelation: "event_edition"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_edition_figure_edition_id_fkey"
            columns: ["edition_id"]
            isOneToOne: false
            referencedRelation: "v_contact_list"
            referencedColumns: ["next_edition_id"]
          },
          {
            foreignKeyName: "event_edition_figure_edition_id_fkey"
            columns: ["edition_id"]
            isOneToOne: false
            referencedRelation: "v_event_outcome"
            referencedColumns: ["edition_id"]
          },
          {
            foreignKeyName: "event_edition_figure_edition_id_fkey"
            columns: ["edition_id"]
            isOneToOne: false
            referencedRelation: "v_event_reach"
            referencedColumns: ["latest_edition_id"]
          },
          {
            foreignKeyName: "event_edition_figure_edition_id_fkey"
            columns: ["edition_id"]
            isOneToOne: false
            referencedRelation: "v_event_reach"
            referencedColumns: ["next_edition_id"]
          },
          {
            foreignKeyName: "event_edition_figure_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: false
            referencedRelation: "source_item"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_edition_figure_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: false
            referencedRelation: "v_ai_reader_queue"
            referencedColumns: ["source_item_id"]
          },
          {
            foreignKeyName: "event_edition_figure_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: false
            referencedRelation: "v_hidden_pages"
            referencedColumns: ["source_item_id"]
          },
          {
            foreignKeyName: "event_edition_figure_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: false
            referencedRelation: "v_saved_pages"
            referencedColumns: ["source_item_id"]
          },
          {
            foreignKeyName: "event_edition_figure_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: false
            referencedRelation: "v_unread_pages"
            referencedColumns: ["source_item_id"]
          },
        ]
      }
      event_meeting: {
        Row: {
          account_id: string
          created_at: string
          created_by: string | null
          edition_id: string
          goal: string | null
          id: string
          meet_at: string | null
          owner_user_id: string | null
          person_id: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          account_id: string
          created_at?: string
          created_by?: string | null
          edition_id: string
          goal?: string | null
          id?: string
          meet_at?: string | null
          owner_user_id?: string | null
          person_id: string
          status?: string
          updated_at?: string
        }
        Update: {
          account_id?: string
          created_at?: string
          created_by?: string | null
          edition_id?: string
          goal?: string | null
          id?: string
          meet_at?: string | null
          owner_user_id?: string | null
          person_id?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "event_meeting_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "account"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_meeting_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_account_coverage"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "event_meeting_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_account_research"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "event_meeting_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_contact_list"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "event_meeting_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_country_resellers"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "event_meeting_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_base"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "event_meeting_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_live"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "event_meeting_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_event_partners"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "event_meeting_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_lead_board"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "event_meeting_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_lead_standing"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "event_meeting_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_ssp_competitors"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "event_meeting_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_ssp_competitors"
            referencedColumns: ["competitor_account_id"]
          },
          {
            foreignKeyName: "event_meeting_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_waiver_list"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "event_meeting_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "app_user"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_meeting_edition_id_fkey"
            columns: ["edition_id"]
            isOneToOne: false
            referencedRelation: "event_edition"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_meeting_edition_id_fkey"
            columns: ["edition_id"]
            isOneToOne: false
            referencedRelation: "v_contact_list"
            referencedColumns: ["next_edition_id"]
          },
          {
            foreignKeyName: "event_meeting_edition_id_fkey"
            columns: ["edition_id"]
            isOneToOne: false
            referencedRelation: "v_event_outcome"
            referencedColumns: ["edition_id"]
          },
          {
            foreignKeyName: "event_meeting_edition_id_fkey"
            columns: ["edition_id"]
            isOneToOne: false
            referencedRelation: "v_event_reach"
            referencedColumns: ["latest_edition_id"]
          },
          {
            foreignKeyName: "event_meeting_edition_id_fkey"
            columns: ["edition_id"]
            isOneToOne: false
            referencedRelation: "v_event_reach"
            referencedColumns: ["next_edition_id"]
          },
          {
            foreignKeyName: "event_meeting_owner_user_id_fkey"
            columns: ["owner_user_id"]
            isOneToOne: false
            referencedRelation: "app_user"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_meeting_person_id_fkey"
            columns: ["person_id"]
            isOneToOne: false
            referencedRelation: "person"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_meeting_person_id_fkey"
            columns: ["person_id"]
            isOneToOne: false
            referencedRelation: "v_contact_list"
            referencedColumns: ["person_id"]
          },
        ]
      }
      event_participation: {
        Row: {
          budget: number | null
          created_at: string
          currency: string | null
          decided_at: string | null
          decided_by: string | null
          decision: string
          edition_id: string
          id: string
          kind: string | null
          level: string | null
          note: string | null
          owner_user_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          budget?: number | null
          created_at?: string
          currency?: string | null
          decided_at?: string | null
          decided_by?: string | null
          decision?: string
          edition_id: string
          id?: string
          kind?: string | null
          level?: string | null
          note?: string | null
          owner_user_id?: string | null
          updated_at?: string
        }
        Update: {
          budget?: number | null
          created_at?: string
          currency?: string | null
          decided_at?: string | null
          decided_by?: string | null
          decision?: string
          edition_id?: string
          id?: string
          kind?: string | null
          level?: string | null
          note?: string | null
          owner_user_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "event_participation_decided_by_fkey"
            columns: ["decided_by"]
            isOneToOne: false
            referencedRelation: "app_user"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_participation_edition_id_fkey"
            columns: ["edition_id"]
            isOneToOne: true
            referencedRelation: "event_edition"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_participation_edition_id_fkey"
            columns: ["edition_id"]
            isOneToOne: true
            referencedRelation: "v_contact_list"
            referencedColumns: ["next_edition_id"]
          },
          {
            foreignKeyName: "event_participation_edition_id_fkey"
            columns: ["edition_id"]
            isOneToOne: true
            referencedRelation: "v_event_outcome"
            referencedColumns: ["edition_id"]
          },
          {
            foreignKeyName: "event_participation_edition_id_fkey"
            columns: ["edition_id"]
            isOneToOne: true
            referencedRelation: "v_event_reach"
            referencedColumns: ["latest_edition_id"]
          },
          {
            foreignKeyName: "event_participation_edition_id_fkey"
            columns: ["edition_id"]
            isOneToOne: true
            referencedRelation: "v_event_reach"
            referencedColumns: ["next_edition_id"]
          },
          {
            foreignKeyName: "event_participation_owner_user_id_fkey"
            columns: ["owner_user_id"]
            isOneToOne: false
            referencedRelation: "app_user"
            referencedColumns: ["id"]
          },
        ]
      }
      event_presence: {
        Row: {
          account_id: string
          created_at: string
          created_by: string | null
          edition_id: string
          id: string
          review_status: string
          role: string
          source_item_id: string
          words: string
        }
        ComputedFields: never
        Insert: {
          account_id: string
          created_at?: string
          created_by?: string | null
          edition_id: string
          id?: string
          review_status?: string
          role: string
          source_item_id: string
          words: string
        }
        Update: {
          account_id?: string
          created_at?: string
          created_by?: string | null
          edition_id?: string
          id?: string
          review_status?: string
          role?: string
          source_item_id?: string
          words?: string
        }
        Relationships: [
          {
            foreignKeyName: "event_presence_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "account"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_presence_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_account_coverage"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "event_presence_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_account_research"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "event_presence_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_contact_list"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "event_presence_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_country_resellers"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "event_presence_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_base"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "event_presence_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_live"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "event_presence_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_event_partners"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "event_presence_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_lead_board"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "event_presence_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_lead_standing"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "event_presence_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_ssp_competitors"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "event_presence_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_ssp_competitors"
            referencedColumns: ["competitor_account_id"]
          },
          {
            foreignKeyName: "event_presence_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_waiver_list"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "event_presence_edition_id_fkey"
            columns: ["edition_id"]
            isOneToOne: false
            referencedRelation: "event_edition"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_presence_edition_id_fkey"
            columns: ["edition_id"]
            isOneToOne: false
            referencedRelation: "v_contact_list"
            referencedColumns: ["next_edition_id"]
          },
          {
            foreignKeyName: "event_presence_edition_id_fkey"
            columns: ["edition_id"]
            isOneToOne: false
            referencedRelation: "v_event_outcome"
            referencedColumns: ["edition_id"]
          },
          {
            foreignKeyName: "event_presence_edition_id_fkey"
            columns: ["edition_id"]
            isOneToOne: false
            referencedRelation: "v_event_reach"
            referencedColumns: ["latest_edition_id"]
          },
          {
            foreignKeyName: "event_presence_edition_id_fkey"
            columns: ["edition_id"]
            isOneToOne: false
            referencedRelation: "v_event_reach"
            referencedColumns: ["next_edition_id"]
          },
          {
            foreignKeyName: "event_presence_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: false
            referencedRelation: "source_item"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_presence_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: false
            referencedRelation: "v_ai_reader_queue"
            referencedColumns: ["source_item_id"]
          },
          {
            foreignKeyName: "event_presence_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: false
            referencedRelation: "v_hidden_pages"
            referencedColumns: ["source_item_id"]
          },
          {
            foreignKeyName: "event_presence_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: false
            referencedRelation: "v_saved_pages"
            referencedColumns: ["source_item_id"]
          },
          {
            foreignKeyName: "event_presence_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: false
            referencedRelation: "v_unread_pages"
            referencedColumns: ["source_item_id"]
          },
        ]
      }
      event_series: {
        Row: {
          aliases: string[]
          cadence: string
          cadence_basis: string | null
          cadence_set_at: string | null
          cadence_set_by: string | null
          cadence_source_item_id: string | null
          cadence_words: string | null
          closed_at: string | null
          closed_by: string | null
          closed_source_item_id: string | null
          closed_to_companies: boolean
          closed_words: string | null
          created_at: string
          created_by: string | null
          event_type: string | null
          id: string
          name: string
          organiser_account_id: string | null
          relevance_tier: number | null
          removed_at: string | null
          removed_by: string | null
          segments: string[] | null
          updated_at: string
          usual_city: string | null
          usual_country_code: string | null
          usual_month: number | null
          website: string | null
        }
        ComputedFields: never
        Insert: {
          aliases?: string[]
          cadence?: string
          cadence_basis?: string | null
          cadence_set_at?: string | null
          cadence_set_by?: string | null
          cadence_source_item_id?: string | null
          cadence_words?: string | null
          closed_at?: string | null
          closed_by?: string | null
          closed_source_item_id?: string | null
          closed_to_companies?: boolean
          closed_words?: string | null
          created_at?: string
          created_by?: string | null
          event_type?: string | null
          id?: string
          name: string
          organiser_account_id?: string | null
          relevance_tier?: number | null
          removed_at?: string | null
          removed_by?: string | null
          segments?: string[] | null
          updated_at?: string
          usual_city?: string | null
          usual_country_code?: string | null
          usual_month?: number | null
          website?: string | null
        }
        Update: {
          aliases?: string[]
          cadence?: string
          cadence_basis?: string | null
          cadence_set_at?: string | null
          cadence_set_by?: string | null
          cadence_source_item_id?: string | null
          cadence_words?: string | null
          closed_at?: string | null
          closed_by?: string | null
          closed_source_item_id?: string | null
          closed_to_companies?: boolean
          closed_words?: string | null
          created_at?: string
          created_by?: string | null
          event_type?: string | null
          id?: string
          name?: string
          organiser_account_id?: string | null
          relevance_tier?: number | null
          removed_at?: string | null
          removed_by?: string | null
          segments?: string[] | null
          updated_at?: string
          usual_city?: string | null
          usual_country_code?: string | null
          usual_month?: number | null
          website?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "event_series_cadence_set_by_fkey"
            columns: ["cadence_set_by"]
            isOneToOne: false
            referencedRelation: "app_user"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_series_cadence_source_item_id_fkey"
            columns: ["cadence_source_item_id"]
            isOneToOne: false
            referencedRelation: "source_item"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_series_cadence_source_item_id_fkey"
            columns: ["cadence_source_item_id"]
            isOneToOne: false
            referencedRelation: "v_ai_reader_queue"
            referencedColumns: ["source_item_id"]
          },
          {
            foreignKeyName: "event_series_cadence_source_item_id_fkey"
            columns: ["cadence_source_item_id"]
            isOneToOne: false
            referencedRelation: "v_hidden_pages"
            referencedColumns: ["source_item_id"]
          },
          {
            foreignKeyName: "event_series_cadence_source_item_id_fkey"
            columns: ["cadence_source_item_id"]
            isOneToOne: false
            referencedRelation: "v_saved_pages"
            referencedColumns: ["source_item_id"]
          },
          {
            foreignKeyName: "event_series_cadence_source_item_id_fkey"
            columns: ["cadence_source_item_id"]
            isOneToOne: false
            referencedRelation: "v_unread_pages"
            referencedColumns: ["source_item_id"]
          },
          {
            foreignKeyName: "event_series_closed_by_fkey"
            columns: ["closed_by"]
            isOneToOne: false
            referencedRelation: "app_user"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_series_closed_source_item_id_fkey"
            columns: ["closed_source_item_id"]
            isOneToOne: false
            referencedRelation: "source_item"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_series_closed_source_item_id_fkey"
            columns: ["closed_source_item_id"]
            isOneToOne: false
            referencedRelation: "v_ai_reader_queue"
            referencedColumns: ["source_item_id"]
          },
          {
            foreignKeyName: "event_series_closed_source_item_id_fkey"
            columns: ["closed_source_item_id"]
            isOneToOne: false
            referencedRelation: "v_hidden_pages"
            referencedColumns: ["source_item_id"]
          },
          {
            foreignKeyName: "event_series_closed_source_item_id_fkey"
            columns: ["closed_source_item_id"]
            isOneToOne: false
            referencedRelation: "v_saved_pages"
            referencedColumns: ["source_item_id"]
          },
          {
            foreignKeyName: "event_series_closed_source_item_id_fkey"
            columns: ["closed_source_item_id"]
            isOneToOne: false
            referencedRelation: "v_unread_pages"
            referencedColumns: ["source_item_id"]
          },
          {
            foreignKeyName: "event_series_organiser_account_id_fkey"
            columns: ["organiser_account_id"]
            isOneToOne: false
            referencedRelation: "account"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_series_organiser_account_id_fkey"
            columns: ["organiser_account_id"]
            isOneToOne: false
            referencedRelation: "v_account_coverage"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "event_series_organiser_account_id_fkey"
            columns: ["organiser_account_id"]
            isOneToOne: false
            referencedRelation: "v_account_research"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "event_series_organiser_account_id_fkey"
            columns: ["organiser_account_id"]
            isOneToOne: false
            referencedRelation: "v_contact_list"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "event_series_organiser_account_id_fkey"
            columns: ["organiser_account_id"]
            isOneToOne: false
            referencedRelation: "v_country_resellers"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "event_series_organiser_account_id_fkey"
            columns: ["organiser_account_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_base"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "event_series_organiser_account_id_fkey"
            columns: ["organiser_account_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_live"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "event_series_organiser_account_id_fkey"
            columns: ["organiser_account_id"]
            isOneToOne: false
            referencedRelation: "v_event_partners"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "event_series_organiser_account_id_fkey"
            columns: ["organiser_account_id"]
            isOneToOne: false
            referencedRelation: "v_lead_board"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "event_series_organiser_account_id_fkey"
            columns: ["organiser_account_id"]
            isOneToOne: false
            referencedRelation: "v_lead_standing"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "event_series_organiser_account_id_fkey"
            columns: ["organiser_account_id"]
            isOneToOne: false
            referencedRelation: "v_ssp_competitors"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "event_series_organiser_account_id_fkey"
            columns: ["organiser_account_id"]
            isOneToOne: false
            referencedRelation: "v_ssp_competitors"
            referencedColumns: ["competitor_account_id"]
          },
          {
            foreignKeyName: "event_series_organiser_account_id_fkey"
            columns: ["organiser_account_id"]
            isOneToOne: false
            referencedRelation: "v_waiver_list"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "event_series_removed_by_fkey"
            columns: ["removed_by"]
            isOneToOne: false
            referencedRelation: "app_user"
            referencedColumns: ["id"]
          },
        ]
      }
      event_session: {
        Row: {
          created_at: string
          created_by: string | null
          edition_id: string
          id: string
          review_status: string
          session_date: string | null
          source_item_id: string
          title: string
          topics: string[]
          track: string | null
          updated_at: string
          words: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          edition_id: string
          id?: string
          review_status?: string
          session_date?: string | null
          source_item_id: string
          title: string
          topics: string[]
          track?: string | null
          updated_at?: string
          words: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          edition_id?: string
          id?: string
          review_status?: string
          session_date?: string | null
          source_item_id?: string
          title?: string
          topics?: string[]
          track?: string | null
          updated_at?: string
          words?: string
        }
        Relationships: [
          {
            foreignKeyName: "event_session_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "app_user"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_session_edition_id_fkey"
            columns: ["edition_id"]
            isOneToOne: false
            referencedRelation: "event_edition"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_session_edition_id_fkey"
            columns: ["edition_id"]
            isOneToOne: false
            referencedRelation: "v_contact_list"
            referencedColumns: ["next_edition_id"]
          },
          {
            foreignKeyName: "event_session_edition_id_fkey"
            columns: ["edition_id"]
            isOneToOne: false
            referencedRelation: "v_event_outcome"
            referencedColumns: ["edition_id"]
          },
          {
            foreignKeyName: "event_session_edition_id_fkey"
            columns: ["edition_id"]
            isOneToOne: false
            referencedRelation: "v_event_reach"
            referencedColumns: ["latest_edition_id"]
          },
          {
            foreignKeyName: "event_session_edition_id_fkey"
            columns: ["edition_id"]
            isOneToOne: false
            referencedRelation: "v_event_reach"
            referencedColumns: ["next_edition_id"]
          },
          {
            foreignKeyName: "event_session_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: false
            referencedRelation: "source_item"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_session_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: false
            referencedRelation: "v_ai_reader_queue"
            referencedColumns: ["source_item_id"]
          },
          {
            foreignKeyName: "event_session_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: false
            referencedRelation: "v_hidden_pages"
            referencedColumns: ["source_item_id"]
          },
          {
            foreignKeyName: "event_session_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: false
            referencedRelation: "v_saved_pages"
            referencedColumns: ["source_item_id"]
          },
          {
            foreignKeyName: "event_session_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: false
            referencedRelation: "v_unread_pages"
            referencedColumns: ["source_item_id"]
          },
        ]
      }
      event_session_speaker: {
        Row: {
          account_id: string | null
          created_at: string
          created_by: string | null
          full_name: string
          id: string
          organisation: string | null
          person_id: string | null
          review_status: string
          role: string
          session_id: string
          source_item_id: string
          title: string | null
          words: string
        }
        ComputedFields: never
        Insert: {
          account_id?: string | null
          created_at?: string
          created_by?: string | null
          full_name: string
          id?: string
          organisation?: string | null
          person_id?: string | null
          review_status?: string
          role: string
          session_id: string
          source_item_id: string
          title?: string | null
          words: string
        }
        Update: {
          account_id?: string | null
          created_at?: string
          created_by?: string | null
          full_name?: string
          id?: string
          organisation?: string | null
          person_id?: string | null
          review_status?: string
          role?: string
          session_id?: string
          source_item_id?: string
          title?: string | null
          words?: string
        }
        Relationships: [
          {
            foreignKeyName: "event_session_speaker_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "account"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_session_speaker_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_account_coverage"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "event_session_speaker_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_account_research"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "event_session_speaker_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_contact_list"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "event_session_speaker_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_country_resellers"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "event_session_speaker_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_base"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "event_session_speaker_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_live"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "event_session_speaker_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_event_partners"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "event_session_speaker_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_lead_board"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "event_session_speaker_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_lead_standing"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "event_session_speaker_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_ssp_competitors"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "event_session_speaker_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_ssp_competitors"
            referencedColumns: ["competitor_account_id"]
          },
          {
            foreignKeyName: "event_session_speaker_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_waiver_list"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "event_session_speaker_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "app_user"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_session_speaker_person_id_fkey"
            columns: ["person_id"]
            isOneToOne: false
            referencedRelation: "person"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_session_speaker_person_id_fkey"
            columns: ["person_id"]
            isOneToOne: false
            referencedRelation: "v_contact_list"
            referencedColumns: ["person_id"]
          },
          {
            foreignKeyName: "event_session_speaker_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "event_session"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_session_speaker_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: false
            referencedRelation: "source_item"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_session_speaker_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: false
            referencedRelation: "v_ai_reader_queue"
            referencedColumns: ["source_item_id"]
          },
          {
            foreignKeyName: "event_session_speaker_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: false
            referencedRelation: "v_hidden_pages"
            referencedColumns: ["source_item_id"]
          },
          {
            foreignKeyName: "event_session_speaker_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: false
            referencedRelation: "v_saved_pages"
            referencedColumns: ["source_item_id"]
          },
          {
            foreignKeyName: "event_session_speaker_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: false
            referencedRelation: "v_unread_pages"
            referencedColumns: ["source_item_id"]
          },
        ]
      }
      event_synopsis: {
        Row: {
          ai_run_id: string | null
          built_at: string
          cited_fact_ids: string[]
          edition_id: string
          input_hash: string
          prompt_version_id: string | null
          text: string | null
        }
        ComputedFields: never
        Insert: {
          ai_run_id?: string | null
          built_at?: string
          cited_fact_ids?: string[]
          edition_id: string
          input_hash: string
          prompt_version_id?: string | null
          text?: string | null
        }
        Update: {
          ai_run_id?: string | null
          built_at?: string
          cited_fact_ids?: string[]
          edition_id?: string
          input_hash?: string
          prompt_version_id?: string | null
          text?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "event_synopsis_ai_run_id_fkey"
            columns: ["ai_run_id"]
            isOneToOne: false
            referencedRelation: "ai_run"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_synopsis_edition_id_fkey"
            columns: ["edition_id"]
            isOneToOne: true
            referencedRelation: "event_edition"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_synopsis_edition_id_fkey"
            columns: ["edition_id"]
            isOneToOne: true
            referencedRelation: "v_contact_list"
            referencedColumns: ["next_edition_id"]
          },
          {
            foreignKeyName: "event_synopsis_edition_id_fkey"
            columns: ["edition_id"]
            isOneToOne: true
            referencedRelation: "v_event_outcome"
            referencedColumns: ["edition_id"]
          },
          {
            foreignKeyName: "event_synopsis_edition_id_fkey"
            columns: ["edition_id"]
            isOneToOne: true
            referencedRelation: "v_event_reach"
            referencedColumns: ["latest_edition_id"]
          },
          {
            foreignKeyName: "event_synopsis_edition_id_fkey"
            columns: ["edition_id"]
            isOneToOne: true
            referencedRelation: "v_event_reach"
            referencedColumns: ["next_edition_id"]
          },
          {
            foreignKeyName: "event_synopsis_prompt_version_id_fkey"
            columns: ["prompt_version_id"]
            isOneToOne: false
            referencedRelation: "prompt_version"
            referencedColumns: ["id"]
          },
        ]
      }
      event_why_go: {
        Row: {
          ai_run_id: string | null
          built_at: string
          cited_fact_ids: string[]
          edition_id: string
          input_hash: string
          prompt_version_id: string | null
          text: string | null
        }
        ComputedFields: never
        Insert: {
          ai_run_id?: string | null
          built_at?: string
          cited_fact_ids?: string[]
          edition_id: string
          input_hash: string
          prompt_version_id?: string | null
          text?: string | null
        }
        Update: {
          ai_run_id?: string | null
          built_at?: string
          cited_fact_ids?: string[]
          edition_id?: string
          input_hash?: string
          prompt_version_id?: string | null
          text?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "event_why_go_ai_run_id_fkey"
            columns: ["ai_run_id"]
            isOneToOne: false
            referencedRelation: "ai_run"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_why_go_edition_id_fkey"
            columns: ["edition_id"]
            isOneToOne: true
            referencedRelation: "event_edition"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_why_go_edition_id_fkey"
            columns: ["edition_id"]
            isOneToOne: true
            referencedRelation: "v_contact_list"
            referencedColumns: ["next_edition_id"]
          },
          {
            foreignKeyName: "event_why_go_edition_id_fkey"
            columns: ["edition_id"]
            isOneToOne: true
            referencedRelation: "v_event_outcome"
            referencedColumns: ["edition_id"]
          },
          {
            foreignKeyName: "event_why_go_edition_id_fkey"
            columns: ["edition_id"]
            isOneToOne: true
            referencedRelation: "v_event_reach"
            referencedColumns: ["latest_edition_id"]
          },
          {
            foreignKeyName: "event_why_go_edition_id_fkey"
            columns: ["edition_id"]
            isOneToOne: true
            referencedRelation: "v_event_reach"
            referencedColumns: ["next_edition_id"]
          },
          {
            foreignKeyName: "event_why_go_prompt_version_id_fkey"
            columns: ["prompt_version_id"]
            isOneToOne: false
            referencedRelation: "prompt_version"
            referencedColumns: ["id"]
          },
        ]
      }
      feed: {
        Row: {
          account_id: string | null
          adapter: string | null
          applies_to: NonNullable<Json>
          authority: string | null
          budget_month: number
          budget_run: number
          cadence_days: number
          config: NonNullable<Json>
          cooldown_until: string | null
          country: string | null
          created_at: string
          created_by: string | null
          enabled: boolean
          failing_since: string | null
          id: string
          kind: string
          lane: string
          language: string | null
          last_alert_at: string | null
          last_reasons: string[]
          last_run_at: string | null
          level: string
          name: string
          note: string | null
          notify: string
          read_from: string | null
          register_kind: string | null
          schedule: string
          source_id: string | null
          source_url: string | null
          strikes: number
          terms_checked_at: string | null
          terms_checked_by: string | null
          terms_note: string | null
          trust: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          account_id?: string | null
          adapter?: string | null
          applies_to?: NonNullable<Json>
          authority?: string | null
          budget_month?: number
          budget_run?: number
          cadence_days?: number
          config?: NonNullable<Json>
          cooldown_until?: string | null
          country?: string | null
          created_at?: string
          created_by?: string | null
          enabled?: boolean
          failing_since?: string | null
          id?: string
          kind: string
          lane: string
          language?: string | null
          last_alert_at?: string | null
          last_reasons?: string[]
          last_run_at?: string | null
          level: string
          name: string
          note?: string | null
          notify?: string
          read_from?: string | null
          register_kind?: string | null
          schedule?: string
          source_id?: string | null
          source_url?: string | null
          strikes?: number
          terms_checked_at?: string | null
          terms_checked_by?: string | null
          terms_note?: string | null
          trust?: string
          updated_at?: string
        }
        Update: {
          account_id?: string | null
          adapter?: string | null
          applies_to?: NonNullable<Json>
          authority?: string | null
          budget_month?: number
          budget_run?: number
          cadence_days?: number
          config?: NonNullable<Json>
          cooldown_until?: string | null
          country?: string | null
          created_at?: string
          created_by?: string | null
          enabled?: boolean
          failing_since?: string | null
          id?: string
          kind?: string
          lane?: string
          language?: string | null
          last_alert_at?: string | null
          last_reasons?: string[]
          last_run_at?: string | null
          level?: string
          name?: string
          note?: string | null
          notify?: string
          read_from?: string | null
          register_kind?: string | null
          schedule?: string
          source_id?: string | null
          source_url?: string | null
          strikes?: number
          terms_checked_at?: string | null
          terms_checked_by?: string | null
          terms_note?: string | null
          trust?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "feed_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "account"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "feed_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_account_coverage"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "feed_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_account_research"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "feed_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_contact_list"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "feed_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_country_resellers"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "feed_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_base"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "feed_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_live"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "feed_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_event_partners"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "feed_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_lead_board"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "feed_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_lead_standing"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "feed_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_ssp_competitors"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "feed_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_ssp_competitors"
            referencedColumns: ["competitor_account_id"]
          },
          {
            foreignKeyName: "feed_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_waiver_list"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "feed_source_id_fkey"
            columns: ["source_id"]
            isOneToOne: false
            referencedRelation: "source"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "feed_terms_checked_by_fkey"
            columns: ["terms_checked_by"]
            isOneToOne: false
            referencedRelation: "app_user"
            referencedColumns: ["id"]
          },
        ]
      }
      feed_hit: {
        Row: {
          account_hint_id: string | null
          feed_id: string
          found_at: string
          id: string
          job_run_id: string | null
          source_item_id: string
        }
        ComputedFields: never
        Insert: {
          account_hint_id?: string | null
          feed_id: string
          found_at?: string
          id?: string
          job_run_id?: string | null
          source_item_id: string
        }
        Update: {
          account_hint_id?: string | null
          feed_id?: string
          found_at?: string
          id?: string
          job_run_id?: string | null
          source_item_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "feed_hit_account_hint_id_fkey"
            columns: ["account_hint_id"]
            isOneToOne: false
            referencedRelation: "account"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "feed_hit_account_hint_id_fkey"
            columns: ["account_hint_id"]
            isOneToOne: false
            referencedRelation: "v_account_coverage"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "feed_hit_account_hint_id_fkey"
            columns: ["account_hint_id"]
            isOneToOne: false
            referencedRelation: "v_account_research"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "feed_hit_account_hint_id_fkey"
            columns: ["account_hint_id"]
            isOneToOne: false
            referencedRelation: "v_contact_list"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "feed_hit_account_hint_id_fkey"
            columns: ["account_hint_id"]
            isOneToOne: false
            referencedRelation: "v_country_resellers"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "feed_hit_account_hint_id_fkey"
            columns: ["account_hint_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_base"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "feed_hit_account_hint_id_fkey"
            columns: ["account_hint_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_live"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "feed_hit_account_hint_id_fkey"
            columns: ["account_hint_id"]
            isOneToOne: false
            referencedRelation: "v_event_partners"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "feed_hit_account_hint_id_fkey"
            columns: ["account_hint_id"]
            isOneToOne: false
            referencedRelation: "v_lead_board"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "feed_hit_account_hint_id_fkey"
            columns: ["account_hint_id"]
            isOneToOne: false
            referencedRelation: "v_lead_standing"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "feed_hit_account_hint_id_fkey"
            columns: ["account_hint_id"]
            isOneToOne: false
            referencedRelation: "v_ssp_competitors"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "feed_hit_account_hint_id_fkey"
            columns: ["account_hint_id"]
            isOneToOne: false
            referencedRelation: "v_ssp_competitors"
            referencedColumns: ["competitor_account_id"]
          },
          {
            foreignKeyName: "feed_hit_account_hint_id_fkey"
            columns: ["account_hint_id"]
            isOneToOne: false
            referencedRelation: "v_waiver_list"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "feed_hit_feed_id_fkey"
            columns: ["feed_id"]
            isOneToOne: false
            referencedRelation: "feed"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "feed_hit_feed_id_fkey"
            columns: ["feed_id"]
            isOneToOne: false
            referencedRelation: "v_feed_health"
            referencedColumns: ["feed_id"]
          },
          {
            foreignKeyName: "feed_hit_job_run_id_fkey"
            columns: ["job_run_id"]
            isOneToOne: false
            referencedRelation: "job_run"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "feed_hit_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: false
            referencedRelation: "source_item"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "feed_hit_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: false
            referencedRelation: "v_ai_reader_queue"
            referencedColumns: ["source_item_id"]
          },
          {
            foreignKeyName: "feed_hit_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: false
            referencedRelation: "v_hidden_pages"
            referencedColumns: ["source_item_id"]
          },
          {
            foreignKeyName: "feed_hit_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: false
            referencedRelation: "v_saved_pages"
            referencedColumns: ["source_item_id"]
          },
          {
            foreignKeyName: "feed_hit_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: false
            referencedRelation: "v_unread_pages"
            referencedColumns: ["source_item_id"]
          },
        ]
      }
      feed_query: {
        Row: {
          country: string | null
          created_at: string
          created_by: string | null
          feed_id: string
          id: string
          language: string | null
          locked: boolean
          origin: string
          position: number | null
          query: string
          retired_at: string | null
        }
        ComputedFields: never
        Insert: {
          country?: string | null
          created_at?: string
          created_by?: string | null
          feed_id: string
          id?: string
          language?: string | null
          locked?: boolean
          origin?: string
          position?: number | null
          query: string
          retired_at?: string | null
        }
        Update: {
          country?: string | null
          created_at?: string
          created_by?: string | null
          feed_id?: string
          id?: string
          language?: string | null
          locked?: boolean
          origin?: string
          position?: number | null
          query?: string
          retired_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "feed_query_feed_id_fkey"
            columns: ["feed_id"]
            isOneToOne: false
            referencedRelation: "feed"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "feed_query_feed_id_fkey"
            columns: ["feed_id"]
            isOneToOne: false
            referencedRelation: "v_feed_health"
            referencedColumns: ["feed_id"]
          },
        ]
      }
      framework: {
        Row: {
          captured_via: string
          country: string
          created_at: string
          created_by: string | null
          decided_at: string | null
          decided_by: string | null
          framework_holder_account_id: string | null
          holders: string | null
          id: string
          name: string
          quote: string
          reject_reason: string | null
          source_item_id: string
          status: string
          term: string | null
          value: string | null
          who_can_buy: string | null
        }
        ComputedFields: never
        Insert: {
          captured_via?: string
          country: string
          created_at?: string
          created_by?: string | null
          decided_at?: string | null
          decided_by?: string | null
          framework_holder_account_id?: string | null
          holders?: string | null
          id?: string
          name: string
          quote: string
          reject_reason?: string | null
          source_item_id: string
          status?: string
          term?: string | null
          value?: string | null
          who_can_buy?: string | null
        }
        Update: {
          captured_via?: string
          country?: string
          created_at?: string
          created_by?: string | null
          decided_at?: string | null
          decided_by?: string | null
          framework_holder_account_id?: string | null
          holders?: string | null
          id?: string
          name?: string
          quote?: string
          reject_reason?: string | null
          source_item_id?: string
          status?: string
          term?: string | null
          value?: string | null
          who_can_buy?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "framework_country_fkey"
            columns: ["country"]
            isOneToOne: false
            referencedRelation: "country"
            referencedColumns: ["iso2"]
          },
          {
            foreignKeyName: "framework_country_fkey"
            columns: ["country"]
            isOneToOne: false
            referencedRelation: "v_country_market"
            referencedColumns: ["country_code"]
          },
          {
            foreignKeyName: "framework_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "app_user"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "framework_decided_by_fkey"
            columns: ["decided_by"]
            isOneToOne: false
            referencedRelation: "app_user"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "framework_framework_holder_account_id_fkey"
            columns: ["framework_holder_account_id"]
            isOneToOne: false
            referencedRelation: "account"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "framework_framework_holder_account_id_fkey"
            columns: ["framework_holder_account_id"]
            isOneToOne: false
            referencedRelation: "v_account_coverage"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "framework_framework_holder_account_id_fkey"
            columns: ["framework_holder_account_id"]
            isOneToOne: false
            referencedRelation: "v_account_research"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "framework_framework_holder_account_id_fkey"
            columns: ["framework_holder_account_id"]
            isOneToOne: false
            referencedRelation: "v_contact_list"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "framework_framework_holder_account_id_fkey"
            columns: ["framework_holder_account_id"]
            isOneToOne: false
            referencedRelation: "v_country_resellers"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "framework_framework_holder_account_id_fkey"
            columns: ["framework_holder_account_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_base"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "framework_framework_holder_account_id_fkey"
            columns: ["framework_holder_account_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_live"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "framework_framework_holder_account_id_fkey"
            columns: ["framework_holder_account_id"]
            isOneToOne: false
            referencedRelation: "v_event_partners"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "framework_framework_holder_account_id_fkey"
            columns: ["framework_holder_account_id"]
            isOneToOne: false
            referencedRelation: "v_lead_board"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "framework_framework_holder_account_id_fkey"
            columns: ["framework_holder_account_id"]
            isOneToOne: false
            referencedRelation: "v_lead_standing"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "framework_framework_holder_account_id_fkey"
            columns: ["framework_holder_account_id"]
            isOneToOne: false
            referencedRelation: "v_ssp_competitors"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "framework_framework_holder_account_id_fkey"
            columns: ["framework_holder_account_id"]
            isOneToOne: false
            referencedRelation: "v_ssp_competitors"
            referencedColumns: ["competitor_account_id"]
          },
          {
            foreignKeyName: "framework_framework_holder_account_id_fkey"
            columns: ["framework_holder_account_id"]
            isOneToOne: false
            referencedRelation: "v_waiver_list"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "framework_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: false
            referencedRelation: "source_item"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "framework_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: false
            referencedRelation: "v_ai_reader_queue"
            referencedColumns: ["source_item_id"]
          },
          {
            foreignKeyName: "framework_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: false
            referencedRelation: "v_hidden_pages"
            referencedColumns: ["source_item_id"]
          },
          {
            foreignKeyName: "framework_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: false
            referencedRelation: "v_saved_pages"
            referencedColumns: ["source_item_id"]
          },
          {
            foreignKeyName: "framework_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: false
            referencedRelation: "v_unread_pages"
            referencedColumns: ["source_item_id"]
          },
        ]
      }
      gmail_connection: {
        Row: {
          auto_pickup: boolean
          auto_since: string
          connected_at: string
          disconnected_at: string | null
          email: string
          last_error: string | null
          last_pickup: string | null
          last_sync_at: string | null
          refresh_token_enc: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          auto_pickup?: boolean
          auto_since?: string
          connected_at?: string
          disconnected_at?: string | null
          email: string
          last_error?: string | null
          last_pickup?: string | null
          last_sync_at?: string | null
          refresh_token_enc?: string | null
          user_id: string
        }
        Update: {
          auto_pickup?: boolean
          auto_since?: string
          connected_at?: string
          disconnected_at?: string | null
          email?: string
          last_error?: string | null
          last_pickup?: string | null
          last_sync_at?: string | null
          refresh_token_enc?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "gmail_connection_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "app_user"
            referencedColumns: ["id"]
          },
        ]
      }
      gmail_thread: {
        Row: {
          about_account_ids: string[]
          account_id: string
          auto: boolean
          created_at: string
          done_by_name: string | null
          gmail_thread_id: string
          id: string
          last_synced_at: string | null
          person_id: string | null
          status: string
          subject: string | null
          user_id: string
          via_account_id: string | null
        }
        ComputedFields: never
        Insert: {
          about_account_ids?: string[]
          account_id: string
          auto?: boolean
          created_at?: string
          done_by_name?: string | null
          gmail_thread_id: string
          id?: string
          last_synced_at?: string | null
          person_id?: string | null
          status?: string
          subject?: string | null
          user_id: string
          via_account_id?: string | null
        }
        Update: {
          about_account_ids?: string[]
          account_id?: string
          auto?: boolean
          created_at?: string
          done_by_name?: string | null
          gmail_thread_id?: string
          id?: string
          last_synced_at?: string | null
          person_id?: string | null
          status?: string
          subject?: string | null
          user_id?: string
          via_account_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "gmail_thread_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "account"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "gmail_thread_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_account_coverage"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "gmail_thread_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_account_research"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "gmail_thread_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_contact_list"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "gmail_thread_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_country_resellers"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "gmail_thread_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_base"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "gmail_thread_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_live"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "gmail_thread_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_event_partners"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "gmail_thread_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_lead_board"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "gmail_thread_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_lead_standing"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "gmail_thread_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_ssp_competitors"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "gmail_thread_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_ssp_competitors"
            referencedColumns: ["competitor_account_id"]
          },
          {
            foreignKeyName: "gmail_thread_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_waiver_list"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "gmail_thread_person_id_fkey"
            columns: ["person_id"]
            isOneToOne: false
            referencedRelation: "person"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "gmail_thread_person_id_fkey"
            columns: ["person_id"]
            isOneToOne: false
            referencedRelation: "v_contact_list"
            referencedColumns: ["person_id"]
          },
          {
            foreignKeyName: "gmail_thread_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "app_user"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "gmail_thread_via_account_id_fkey"
            columns: ["via_account_id"]
            isOneToOne: false
            referencedRelation: "account"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "gmail_thread_via_account_id_fkey"
            columns: ["via_account_id"]
            isOneToOne: false
            referencedRelation: "v_account_coverage"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "gmail_thread_via_account_id_fkey"
            columns: ["via_account_id"]
            isOneToOne: false
            referencedRelation: "v_account_research"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "gmail_thread_via_account_id_fkey"
            columns: ["via_account_id"]
            isOneToOne: false
            referencedRelation: "v_contact_list"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "gmail_thread_via_account_id_fkey"
            columns: ["via_account_id"]
            isOneToOne: false
            referencedRelation: "v_country_resellers"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "gmail_thread_via_account_id_fkey"
            columns: ["via_account_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_base"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "gmail_thread_via_account_id_fkey"
            columns: ["via_account_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_live"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "gmail_thread_via_account_id_fkey"
            columns: ["via_account_id"]
            isOneToOne: false
            referencedRelation: "v_event_partners"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "gmail_thread_via_account_id_fkey"
            columns: ["via_account_id"]
            isOneToOne: false
            referencedRelation: "v_lead_board"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "gmail_thread_via_account_id_fkey"
            columns: ["via_account_id"]
            isOneToOne: false
            referencedRelation: "v_lead_standing"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "gmail_thread_via_account_id_fkey"
            columns: ["via_account_id"]
            isOneToOne: false
            referencedRelation: "v_ssp_competitors"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "gmail_thread_via_account_id_fkey"
            columns: ["via_account_id"]
            isOneToOne: false
            referencedRelation: "v_ssp_competitors"
            referencedColumns: ["competitor_account_id"]
          },
          {
            foreignKeyName: "gmail_thread_via_account_id_fkey"
            columns: ["via_account_id"]
            isOneToOne: false
            referencedRelation: "v_waiver_list"
            referencedColumns: ["account_id"]
          },
        ]
      }
      import_batch: {
        Row: {
          approved_at: string | null
          approved_by: string | null
          column_map: Json | null
          created_at: string
          created_by: string | null
          file_name: string
          id: string
          import_kind: string
          row_count: number
          status: string
          updated_at: string
          uploaded_by: string | null
        }
        ComputedFields: never
        Insert: {
          approved_at?: string | null
          approved_by?: string | null
          column_map?: Json | null
          created_at?: string
          created_by?: string | null
          file_name: string
          id?: string
          import_kind: string
          row_count?: number
          status?: string
          updated_at?: string
          uploaded_by?: string | null
        }
        Update: {
          approved_at?: string | null
          approved_by?: string | null
          column_map?: Json | null
          created_at?: string
          created_by?: string | null
          file_name?: string
          id?: string
          import_kind?: string
          row_count?: number
          status?: string
          updated_at?: string
          uploaded_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "import_batch_approved_by_fkey"
            columns: ["approved_by"]
            isOneToOne: false
            referencedRelation: "app_user"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "import_batch_uploaded_by_fkey"
            columns: ["uploaded_by"]
            isOneToOne: false
            referencedRelation: "app_user"
            referencedColumns: ["id"]
          },
        ]
      }
      import_row: {
        Row: {
          account_id: string | null
          batch_id: string
          blocked_by_id: string | null
          created_at: string
          created_by: string | null
          decided_at: string | null
          decided_by: string | null
          decision_reason: string | null
          error: string | null
          id: string
          match_account_id: string | null
          match_kind: string | null
          match_score: number | null
          parsed: Json | null
          raw: NonNullable<Json>
          row_number: number
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          account_id?: string | null
          batch_id: string
          blocked_by_id?: string | null
          created_at?: string
          created_by?: string | null
          decided_at?: string | null
          decided_by?: string | null
          decision_reason?: string | null
          error?: string | null
          id?: string
          match_account_id?: string | null
          match_kind?: string | null
          match_score?: number | null
          parsed?: Json | null
          raw: NonNullable<Json>
          row_number: number
          status?: string
          updated_at?: string
        }
        Update: {
          account_id?: string | null
          batch_id?: string
          blocked_by_id?: string | null
          created_at?: string
          created_by?: string | null
          decided_at?: string | null
          decided_by?: string | null
          decision_reason?: string | null
          error?: string | null
          id?: string
          match_account_id?: string | null
          match_kind?: string | null
          match_score?: number | null
          parsed?: Json | null
          raw?: NonNullable<Json>
          row_number?: number
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "import_row_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "account"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "import_row_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_account_coverage"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "import_row_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_account_research"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "import_row_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_contact_list"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "import_row_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_country_resellers"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "import_row_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_base"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "import_row_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_live"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "import_row_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_event_partners"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "import_row_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_lead_board"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "import_row_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_lead_standing"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "import_row_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_ssp_competitors"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "import_row_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_ssp_competitors"
            referencedColumns: ["competitor_account_id"]
          },
          {
            foreignKeyName: "import_row_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_waiver_list"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "import_row_batch_id_fkey"
            columns: ["batch_id"]
            isOneToOne: false
            referencedRelation: "import_batch"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "import_row_batch_id_fkey"
            columns: ["batch_id"]
            isOneToOne: false
            referencedRelation: "v_import_batch"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "import_row_blocked_by_id_fkey"
            columns: ["blocked_by_id"]
            isOneToOne: false
            referencedRelation: "block_list"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "import_row_blocked_by_id_fkey"
            columns: ["blocked_by_id"]
            isOneToOne: false
            referencedRelation: "v_came_back"
            referencedColumns: ["block_id"]
          },
          {
            foreignKeyName: "import_row_decided_by_fkey"
            columns: ["decided_by"]
            isOneToOne: false
            referencedRelation: "app_user"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "import_row_match_account_id_fkey"
            columns: ["match_account_id"]
            isOneToOne: false
            referencedRelation: "account"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "import_row_match_account_id_fkey"
            columns: ["match_account_id"]
            isOneToOne: false
            referencedRelation: "v_account_coverage"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "import_row_match_account_id_fkey"
            columns: ["match_account_id"]
            isOneToOne: false
            referencedRelation: "v_account_research"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "import_row_match_account_id_fkey"
            columns: ["match_account_id"]
            isOneToOne: false
            referencedRelation: "v_contact_list"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "import_row_match_account_id_fkey"
            columns: ["match_account_id"]
            isOneToOne: false
            referencedRelation: "v_country_resellers"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "import_row_match_account_id_fkey"
            columns: ["match_account_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_base"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "import_row_match_account_id_fkey"
            columns: ["match_account_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_live"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "import_row_match_account_id_fkey"
            columns: ["match_account_id"]
            isOneToOne: false
            referencedRelation: "v_event_partners"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "import_row_match_account_id_fkey"
            columns: ["match_account_id"]
            isOneToOne: false
            referencedRelation: "v_lead_board"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "import_row_match_account_id_fkey"
            columns: ["match_account_id"]
            isOneToOne: false
            referencedRelation: "v_lead_standing"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "import_row_match_account_id_fkey"
            columns: ["match_account_id"]
            isOneToOne: false
            referencedRelation: "v_ssp_competitors"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "import_row_match_account_id_fkey"
            columns: ["match_account_id"]
            isOneToOne: false
            referencedRelation: "v_ssp_competitors"
            referencedColumns: ["competitor_account_id"]
          },
          {
            foreignKeyName: "import_row_match_account_id_fkey"
            columns: ["match_account_id"]
            isOneToOne: false
            referencedRelation: "v_waiver_list"
            referencedColumns: ["account_id"]
          },
        ]
      }
      job_run: {
        Row: {
          cost_usd: number | null
          created_at: string
          created_by: string | null
          error: string | null
          feed_id: string | null
          finished_at: string | null
          heartbeat_at: string | null
          id: string
          job: string
          rows_in: number | null
          rows_out: number | null
          started_at: string
          status: string
          stop_reason: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cost_usd?: number | null
          created_at?: string
          created_by?: string | null
          error?: string | null
          feed_id?: string | null
          finished_at?: string | null
          heartbeat_at?: string | null
          id?: string
          job: string
          rows_in?: number | null
          rows_out?: number | null
          started_at?: string
          status?: string
          stop_reason?: string | null
          updated_at?: string
        }
        Update: {
          cost_usd?: number | null
          created_at?: string
          created_by?: string | null
          error?: string | null
          feed_id?: string | null
          finished_at?: string | null
          heartbeat_at?: string | null
          id?: string
          job?: string
          rows_in?: number | null
          rows_out?: number | null
          started_at?: string
          status?: string
          stop_reason?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "job_run_feed_id_fkey"
            columns: ["feed_id"]
            isOneToOne: false
            referencedRelation: "feed"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "job_run_feed_id_fkey"
            columns: ["feed_id"]
            isOneToOne: false
            referencedRelation: "v_feed_health"
            referencedColumns: ["feed_id"]
          },
        ]
      }
      job_switch: {
        Row: {
          changed_at: string
          changed_by: string | null
          enabled: boolean
          id: string
          job: string
          note: string | null
        }
        ComputedFields: never
        Insert: {
          changed_at?: string
          changed_by?: string | null
          enabled?: boolean
          id?: string
          job: string
          note?: string | null
        }
        Update: {
          changed_at?: string
          changed_by?: string | null
          enabled?: boolean
          id?: string
          job?: string
          note?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "job_switch_changed_by_fkey"
            columns: ["changed_by"]
            isOneToOne: false
            referencedRelation: "app_user"
            referencedColumns: ["id"]
          },
        ]
      }
      kundli_doc: {
        Row: {
          account_id: string
          ai_run_id: string | null
          body_md: string
          created_at: string
          created_by: string | null
          id: string
          model: string | null
          playbook: string
          prompt_version: string | null
          source_item_ids: string[]
          version: number
        }
        ComputedFields: never
        Insert: {
          account_id: string
          ai_run_id?: string | null
          body_md: string
          created_at?: string
          created_by?: string | null
          id?: string
          model?: string | null
          playbook?: string
          prompt_version?: string | null
          source_item_ids?: string[]
          version: number
        }
        Update: {
          account_id?: string
          ai_run_id?: string | null
          body_md?: string
          created_at?: string
          created_by?: string | null
          id?: string
          model?: string | null
          playbook?: string
          prompt_version?: string | null
          source_item_ids?: string[]
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "kundli_doc_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "account"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "kundli_doc_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_account_coverage"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "kundli_doc_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_account_research"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "kundli_doc_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_contact_list"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "kundli_doc_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_country_resellers"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "kundli_doc_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_base"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "kundli_doc_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_live"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "kundli_doc_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_event_partners"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "kundli_doc_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_lead_board"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "kundli_doc_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_lead_standing"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "kundli_doc_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_ssp_competitors"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "kundli_doc_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_ssp_competitors"
            referencedColumns: ["competitor_account_id"]
          },
          {
            foreignKeyName: "kundli_doc_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_waiver_list"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "kundli_doc_ai_run_id_fkey"
            columns: ["ai_run_id"]
            isOneToOne: false
            referencedRelation: "ai_run"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "kundli_doc_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "app_user"
            referencedColumns: ["id"]
          },
        ]
      }
      lead: {
        Row: {
          accept_batch_id: string | null
          account_id: string
          brief_id: string | null
          champion_id: string | null
          created_at: string
          crm_deal_ref: string | null
          disqualified_at: string | null
          disqualified_by: string | null
          disqualify_note: string | null
          disqualify_reason: string | null
          disqualify_undo_note: string | null
          disqualify_undone_at: string | null
          disqualify_undone_by: string | null
          first_signal_claim_id: string | null
          id: string
          program: string
          qualified_at: string
          qualified_by_user_id: string | null
          qualified_on: NonNullable<Json>
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          accept_batch_id?: string | null
          account_id: string
          brief_id?: string | null
          champion_id?: string | null
          created_at?: string
          crm_deal_ref?: string | null
          disqualified_at?: string | null
          disqualified_by?: string | null
          disqualify_note?: string | null
          disqualify_reason?: string | null
          disqualify_undo_note?: string | null
          disqualify_undone_at?: string | null
          disqualify_undone_by?: string | null
          first_signal_claim_id?: string | null
          id?: string
          program?: string
          qualified_at?: string
          qualified_by_user_id?: string | null
          qualified_on?: NonNullable<Json>
          status?: string
          updated_at?: string
        }
        Update: {
          accept_batch_id?: string | null
          account_id?: string
          brief_id?: string | null
          champion_id?: string | null
          created_at?: string
          crm_deal_ref?: string | null
          disqualified_at?: string | null
          disqualified_by?: string | null
          disqualify_note?: string | null
          disqualify_reason?: string | null
          disqualify_undo_note?: string | null
          disqualify_undone_at?: string | null
          disqualify_undone_by?: string | null
          first_signal_claim_id?: string | null
          id?: string
          program?: string
          qualified_at?: string
          qualified_by_user_id?: string | null
          qualified_on?: NonNullable<Json>
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "lead_accept_batch_id_fkey"
            columns: ["accept_batch_id"]
            isOneToOne: false
            referencedRelation: "auto_accept_batch"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lead_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "account"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lead_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_account_coverage"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "lead_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_account_research"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "lead_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_contact_list"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "lead_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_country_resellers"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "lead_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_base"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "lead_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_live"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "lead_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_event_partners"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "lead_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_lead_board"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "lead_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_lead_standing"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "lead_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_ssp_competitors"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "lead_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_ssp_competitors"
            referencedColumns: ["competitor_account_id"]
          },
          {
            foreignKeyName: "lead_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_waiver_list"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "lead_brief_fkey"
            columns: ["brief_id"]
            isOneToOne: false
            referencedRelation: "brief"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lead_brief_fkey"
            columns: ["brief_id"]
            isOneToOne: false
            referencedRelation: "v_brief_stale"
            referencedColumns: ["brief_id"]
          },
          {
            foreignKeyName: "lead_champion_id_fkey"
            columns: ["champion_id"]
            isOneToOne: false
            referencedRelation: "champion"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lead_champion_id_fkey"
            columns: ["champion_id"]
            isOneToOne: false
            referencedRelation: "v_contact_list"
            referencedColumns: ["champion_id"]
          },
          {
            foreignKeyName: "lead_disqualified_by_fkey"
            columns: ["disqualified_by"]
            isOneToOne: false
            referencedRelation: "app_user"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lead_disqualify_undone_by_fkey"
            columns: ["disqualify_undone_by"]
            isOneToOne: false
            referencedRelation: "app_user"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lead_first_signal_claim_id_fkey"
            columns: ["first_signal_claim_id"]
            isOneToOne: false
            referencedRelation: "claim"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lead_first_signal_claim_id_fkey"
            columns: ["first_signal_claim_id"]
            isOneToOne: false
            referencedRelation: "v_claim_dates"
            referencedColumns: ["claim_id"]
          },
          {
            foreignKeyName: "lead_first_signal_claim_id_fkey"
            columns: ["first_signal_claim_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_base"
            referencedColumns: ["dock_expansion_claim_id"]
          },
          {
            foreignKeyName: "lead_first_signal_claim_id_fkey"
            columns: ["first_signal_claim_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_base"
            referencedColumns: ["expansion_claim_id"]
          },
          {
            foreignKeyName: "lead_first_signal_claim_id_fkey"
            columns: ["first_signal_claim_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_live"
            referencedColumns: ["dock_expansion_claim_id"]
          },
          {
            foreignKeyName: "lead_first_signal_claim_id_fkey"
            columns: ["first_signal_claim_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_live"
            referencedColumns: ["expansion_claim_id"]
          },
          {
            foreignKeyName: "lead_first_signal_claim_id_fkey"
            columns: ["first_signal_claim_id"]
            isOneToOne: false
            referencedRelation: "v_lead_board"
            referencedColumns: ["dock_claim_id"]
          },
          {
            foreignKeyName: "lead_first_signal_claim_id_fkey"
            columns: ["first_signal_claim_id"]
            isOneToOne: false
            referencedRelation: "v_lead_standing"
            referencedColumns: ["dock_claim_id"]
          },
          {
            foreignKeyName: "lead_first_signal_claim_id_fkey"
            columns: ["first_signal_claim_id"]
            isOneToOne: false
            referencedRelation: "v_signal_queue"
            referencedColumns: ["claim_id"]
          },
          {
            foreignKeyName: "lead_qualified_by_user_id_fkey"
            columns: ["qualified_by_user_id"]
            isOneToOne: false
            referencedRelation: "app_user"
            referencedColumns: ["id"]
          },
        ]
      }
      market_report: {
        Row: {
          built_at: string | null
          changes_md: string | null
          covers: string
          created_at: string
          created_by: string | null
          id: string
          name: string
          status: string
          storage_path: string | null
          version: number
        }
        ComputedFields: never
        Insert: {
          built_at?: string | null
          changes_md?: string | null
          covers: string
          created_at?: string
          created_by?: string | null
          id?: string
          name: string
          status?: string
          storage_path?: string | null
          version: number
        }
        Update: {
          built_at?: string | null
          changes_md?: string | null
          covers?: string
          created_at?: string
          created_by?: string | null
          id?: string
          name?: string
          status?: string
          storage_path?: string | null
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "market_report_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "app_user"
            referencedColumns: ["id"]
          },
        ]
      }
      mcp_api_key: {
        Row: {
          created_at: string
          expires_at: string | null
          id: string
          key_hash: string
          key_prefix: string
          last_used_at: string | null
          name: string
          revoked_at: string | null
          revoked_by: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          expires_at?: string | null
          id?: string
          key_hash: string
          key_prefix: string
          last_used_at?: string | null
          name: string
          revoked_at?: string | null
          revoked_by?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          expires_at?: string | null
          id?: string
          key_hash?: string
          key_prefix?: string
          last_used_at?: string | null
          name?: string
          revoked_at?: string | null
          revoked_by?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "mcp_api_key_revoked_by_fkey"
            columns: ["revoked_by"]
            isOneToOne: false
            referencedRelation: "app_user"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mcp_api_key_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "app_user"
            referencedColumns: ["id"]
          },
        ]
      }
      mcp_request: {
        Row: {
          created_at: string
          id: number
          input: string | null
          key_id: string
          ms: number
          ok: boolean
          rows: number | null
          tool: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: never
          input?: string | null
          key_id: string
          ms: number
          ok: boolean
          rows?: number | null
          tool: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: never
          input?: string | null
          key_id?: string
          ms?: number
          ok?: boolean
          rows?: number | null
          tool?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "mcp_request_key_id_fkey"
            columns: ["key_id"]
            isOneToOne: false
            referencedRelation: "mcp_api_key"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mcp_request_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "app_user"
            referencedColumns: ["id"]
          },
        ]
      }
      mention: {
        Row: {
          blocked_by_id: string | null
          context: NonNullable<Json>
          created_at: string
          created_by: string | null
          entity_kind: string
          id: string
          import_row_id: string | null
          match_score: number | null
          normalised_text: string | null
          proposed_by: string | null
          raw_text: string
          resolution: string
          resolved_account_id: string | null
          resolved_by: string | null
          resolved_edition_id: string | null
          resolved_person_id: string | null
          source_item_id: string | null
          text_prefix: string | null
          text_suffix: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          blocked_by_id?: string | null
          context?: NonNullable<Json>
          created_at?: string
          created_by?: string | null
          entity_kind: string
          id?: string
          import_row_id?: string | null
          match_score?: number | null
          normalised_text?: string | null
          proposed_by?: string | null
          raw_text: string
          resolution?: string
          resolved_account_id?: string | null
          resolved_by?: string | null
          resolved_edition_id?: string | null
          resolved_person_id?: string | null
          source_item_id?: string | null
          text_prefix?: string | null
          text_suffix?: string | null
          updated_at?: string
        }
        Update: {
          blocked_by_id?: string | null
          context?: NonNullable<Json>
          created_at?: string
          created_by?: string | null
          entity_kind?: string
          id?: string
          import_row_id?: string | null
          match_score?: number | null
          normalised_text?: string | null
          proposed_by?: string | null
          raw_text?: string
          resolution?: string
          resolved_account_id?: string | null
          resolved_by?: string | null
          resolved_edition_id?: string | null
          resolved_person_id?: string | null
          source_item_id?: string | null
          text_prefix?: string | null
          text_suffix?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "mention_blocked_by_id_fkey"
            columns: ["blocked_by_id"]
            isOneToOne: false
            referencedRelation: "block_list"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mention_blocked_by_id_fkey"
            columns: ["blocked_by_id"]
            isOneToOne: false
            referencedRelation: "v_came_back"
            referencedColumns: ["block_id"]
          },
          {
            foreignKeyName: "mention_import_row_id_fkey"
            columns: ["import_row_id"]
            isOneToOne: false
            referencedRelation: "import_row"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mention_import_row_id_fkey"
            columns: ["import_row_id"]
            isOneToOne: false
            referencedRelation: "v_import_row"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mention_resolved_account_id_fkey"
            columns: ["resolved_account_id"]
            isOneToOne: false
            referencedRelation: "account"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mention_resolved_account_id_fkey"
            columns: ["resolved_account_id"]
            isOneToOne: false
            referencedRelation: "v_account_coverage"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "mention_resolved_account_id_fkey"
            columns: ["resolved_account_id"]
            isOneToOne: false
            referencedRelation: "v_account_research"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "mention_resolved_account_id_fkey"
            columns: ["resolved_account_id"]
            isOneToOne: false
            referencedRelation: "v_contact_list"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "mention_resolved_account_id_fkey"
            columns: ["resolved_account_id"]
            isOneToOne: false
            referencedRelation: "v_country_resellers"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "mention_resolved_account_id_fkey"
            columns: ["resolved_account_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_base"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "mention_resolved_account_id_fkey"
            columns: ["resolved_account_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_live"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "mention_resolved_account_id_fkey"
            columns: ["resolved_account_id"]
            isOneToOne: false
            referencedRelation: "v_event_partners"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "mention_resolved_account_id_fkey"
            columns: ["resolved_account_id"]
            isOneToOne: false
            referencedRelation: "v_lead_board"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "mention_resolved_account_id_fkey"
            columns: ["resolved_account_id"]
            isOneToOne: false
            referencedRelation: "v_lead_standing"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "mention_resolved_account_id_fkey"
            columns: ["resolved_account_id"]
            isOneToOne: false
            referencedRelation: "v_ssp_competitors"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "mention_resolved_account_id_fkey"
            columns: ["resolved_account_id"]
            isOneToOne: false
            referencedRelation: "v_ssp_competitors"
            referencedColumns: ["competitor_account_id"]
          },
          {
            foreignKeyName: "mention_resolved_account_id_fkey"
            columns: ["resolved_account_id"]
            isOneToOne: false
            referencedRelation: "v_waiver_list"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "mention_resolved_by_fkey"
            columns: ["resolved_by"]
            isOneToOne: false
            referencedRelation: "app_user"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mention_resolved_edition_id_fkey"
            columns: ["resolved_edition_id"]
            isOneToOne: false
            referencedRelation: "event_edition"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mention_resolved_edition_id_fkey"
            columns: ["resolved_edition_id"]
            isOneToOne: false
            referencedRelation: "v_contact_list"
            referencedColumns: ["next_edition_id"]
          },
          {
            foreignKeyName: "mention_resolved_edition_id_fkey"
            columns: ["resolved_edition_id"]
            isOneToOne: false
            referencedRelation: "v_event_outcome"
            referencedColumns: ["edition_id"]
          },
          {
            foreignKeyName: "mention_resolved_edition_id_fkey"
            columns: ["resolved_edition_id"]
            isOneToOne: false
            referencedRelation: "v_event_reach"
            referencedColumns: ["latest_edition_id"]
          },
          {
            foreignKeyName: "mention_resolved_edition_id_fkey"
            columns: ["resolved_edition_id"]
            isOneToOne: false
            referencedRelation: "v_event_reach"
            referencedColumns: ["next_edition_id"]
          },
          {
            foreignKeyName: "mention_resolved_person_id_fkey"
            columns: ["resolved_person_id"]
            isOneToOne: false
            referencedRelation: "person"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mention_resolved_person_id_fkey"
            columns: ["resolved_person_id"]
            isOneToOne: false
            referencedRelation: "v_contact_list"
            referencedColumns: ["person_id"]
          },
          {
            foreignKeyName: "mention_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: false
            referencedRelation: "source_item"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mention_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: false
            referencedRelation: "v_ai_reader_queue"
            referencedColumns: ["source_item_id"]
          },
          {
            foreignKeyName: "mention_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: false
            referencedRelation: "v_hidden_pages"
            referencedColumns: ["source_item_id"]
          },
          {
            foreignKeyName: "mention_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: false
            referencedRelation: "v_saved_pages"
            referencedColumns: ["source_item_id"]
          },
          {
            foreignKeyName: "mention_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: false
            referencedRelation: "v_unread_pages"
            referencedColumns: ["source_item_id"]
          },
        ]
      }
      notification: {
        Row: {
          created_at: string
          dedupe_key: string
          id: string
          kind: string
          read_at: string | null
          ref: string
          title: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          dedupe_key: string
          id?: string
          kind: string
          read_at?: string | null
          ref: string
          title: string
          user_id: string
        }
        Update: {
          created_at?: string
          dedupe_key?: string
          id?: string
          kind?: string
          read_at?: string | null
          ref?: string
          title?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notification_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "app_user"
            referencedColumns: ["id"]
          },
        ]
      }
      outreach_account: {
        Row: {
          account_id: string
          added_at: string
          added_by: string | null
          added_via: string
          close_note: string | null
          closed_at: string | null
          closed_reason: string | null
          meeting_on: string | null
          notes: string | null
          qualified_on: string
          removed_at: string | null
          removed_reason: string | null
          stage: string
          stage_reason: string | null
          stage_set_at: string
          stage_set_by: string | null
        }
        ComputedFields: never
        Insert: {
          account_id: string
          added_at?: string
          added_by?: string | null
          added_via?: string
          close_note?: string | null
          closed_at?: string | null
          closed_reason?: string | null
          meeting_on?: string | null
          notes?: string | null
          qualified_on?: string
          removed_at?: string | null
          removed_reason?: string | null
          stage?: string
          stage_reason?: string | null
          stage_set_at?: string
          stage_set_by?: string | null
        }
        Update: {
          account_id?: string
          added_at?: string
          added_by?: string | null
          added_via?: string
          close_note?: string | null
          closed_at?: string | null
          closed_reason?: string | null
          meeting_on?: string | null
          notes?: string | null
          qualified_on?: string
          removed_at?: string | null
          removed_reason?: string | null
          stage?: string
          stage_reason?: string | null
          stage_set_at?: string
          stage_set_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "outreach_account_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: true
            referencedRelation: "account"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "outreach_account_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: true
            referencedRelation: "v_account_coverage"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "outreach_account_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: true
            referencedRelation: "v_account_research"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "outreach_account_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: true
            referencedRelation: "v_contact_list"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "outreach_account_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: true
            referencedRelation: "v_country_resellers"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "outreach_account_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: true
            referencedRelation: "v_dfr_account_profile_base"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "outreach_account_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: true
            referencedRelation: "v_dfr_account_profile_live"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "outreach_account_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: true
            referencedRelation: "v_event_partners"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "outreach_account_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: true
            referencedRelation: "v_lead_board"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "outreach_account_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: true
            referencedRelation: "v_lead_standing"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "outreach_account_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: true
            referencedRelation: "v_ssp_competitors"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "outreach_account_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: true
            referencedRelation: "v_ssp_competitors"
            referencedColumns: ["competitor_account_id"]
          },
          {
            foreignKeyName: "outreach_account_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: true
            referencedRelation: "v_waiver_list"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "outreach_account_added_by_fkey"
            columns: ["added_by"]
            isOneToOne: false
            referencedRelation: "app_user"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "outreach_account_stage_set_by_fkey"
            columns: ["stage_set_by"]
            isOneToOne: false
            referencedRelation: "app_user"
            referencedColumns: ["id"]
          },
        ]
      }
      outreach_contact: {
        Row: {
          notes: string | null
          person_id: string
          updated_at: string
          updated_by: string | null
          work_phone: string | null
        }
        ComputedFields: never
        Insert: {
          notes?: string | null
          person_id: string
          updated_at?: string
          updated_by?: string | null
          work_phone?: string | null
        }
        Update: {
          notes?: string | null
          person_id?: string
          updated_at?: string
          updated_by?: string | null
          work_phone?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "outreach_contact_person_id_fkey"
            columns: ["person_id"]
            isOneToOne: true
            referencedRelation: "person"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "outreach_contact_person_id_fkey"
            columns: ["person_id"]
            isOneToOne: true
            referencedRelation: "v_contact_list"
            referencedColumns: ["person_id"]
          },
          {
            foreignKeyName: "outreach_contact_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "app_user"
            referencedColumns: ["id"]
          },
        ]
      }
      outreach_next_step: {
        Row: {
          account_id: string
          action: string
          cleared_at: string | null
          created_at: string
          created_by: string | null
          done_at: string | null
          done_touch_id: string | null
          due_on: string
          id: string
          moved: number
          owner_name: string | null
          owner_user_id: string | null
          source: string
        }
        ComputedFields: never
        Insert: {
          account_id: string
          action: string
          cleared_at?: string | null
          created_at?: string
          created_by?: string | null
          done_at?: string | null
          done_touch_id?: string | null
          due_on: string
          id?: string
          moved?: number
          owner_name?: string | null
          owner_user_id?: string | null
          source?: string
        }
        Update: {
          account_id?: string
          action?: string
          cleared_at?: string | null
          created_at?: string
          created_by?: string | null
          done_at?: string | null
          done_touch_id?: string | null
          due_on?: string
          id?: string
          moved?: number
          owner_name?: string | null
          owner_user_id?: string | null
          source?: string
        }
        Relationships: [
          {
            foreignKeyName: "outreach_next_step_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "account"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "outreach_next_step_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_account_coverage"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "outreach_next_step_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_account_research"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "outreach_next_step_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_contact_list"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "outreach_next_step_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_country_resellers"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "outreach_next_step_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_base"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "outreach_next_step_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_live"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "outreach_next_step_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_event_partners"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "outreach_next_step_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_lead_board"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "outreach_next_step_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_lead_standing"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "outreach_next_step_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_ssp_competitors"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "outreach_next_step_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_ssp_competitors"
            referencedColumns: ["competitor_account_id"]
          },
          {
            foreignKeyName: "outreach_next_step_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_waiver_list"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "outreach_next_step_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "app_user"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "outreach_next_step_done_touch_id_fkey"
            columns: ["done_touch_id"]
            isOneToOne: false
            referencedRelation: "outreach_touch"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "outreach_next_step_owner_user_id_fkey"
            columns: ["owner_user_id"]
            isOneToOne: false
            referencedRelation: "app_user"
            referencedColumns: ["id"]
          },
        ]
      }
      outreach_route: {
        Row: {
          added_by: string | null
          added_via: string
          created_at: string
          end_reason: string | null
          ended_at: string | null
          from_account_id: string
          id: string
          route_type: string
          source: string | null
          to_account_id: string
        }
        ComputedFields: never
        Insert: {
          added_by?: string | null
          added_via?: string
          created_at?: string
          end_reason?: string | null
          ended_at?: string | null
          from_account_id: string
          id?: string
          route_type?: string
          source?: string | null
          to_account_id: string
        }
        Update: {
          added_by?: string | null
          added_via?: string
          created_at?: string
          end_reason?: string | null
          ended_at?: string | null
          from_account_id?: string
          id?: string
          route_type?: string
          source?: string | null
          to_account_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "outreach_route_added_by_fkey"
            columns: ["added_by"]
            isOneToOne: false
            referencedRelation: "app_user"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "outreach_route_from_account_id_fkey"
            columns: ["from_account_id"]
            isOneToOne: false
            referencedRelation: "account"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "outreach_route_from_account_id_fkey"
            columns: ["from_account_id"]
            isOneToOne: false
            referencedRelation: "v_account_coverage"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "outreach_route_from_account_id_fkey"
            columns: ["from_account_id"]
            isOneToOne: false
            referencedRelation: "v_account_research"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "outreach_route_from_account_id_fkey"
            columns: ["from_account_id"]
            isOneToOne: false
            referencedRelation: "v_contact_list"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "outreach_route_from_account_id_fkey"
            columns: ["from_account_id"]
            isOneToOne: false
            referencedRelation: "v_country_resellers"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "outreach_route_from_account_id_fkey"
            columns: ["from_account_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_base"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "outreach_route_from_account_id_fkey"
            columns: ["from_account_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_live"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "outreach_route_from_account_id_fkey"
            columns: ["from_account_id"]
            isOneToOne: false
            referencedRelation: "v_event_partners"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "outreach_route_from_account_id_fkey"
            columns: ["from_account_id"]
            isOneToOne: false
            referencedRelation: "v_lead_board"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "outreach_route_from_account_id_fkey"
            columns: ["from_account_id"]
            isOneToOne: false
            referencedRelation: "v_lead_standing"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "outreach_route_from_account_id_fkey"
            columns: ["from_account_id"]
            isOneToOne: false
            referencedRelation: "v_ssp_competitors"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "outreach_route_from_account_id_fkey"
            columns: ["from_account_id"]
            isOneToOne: false
            referencedRelation: "v_ssp_competitors"
            referencedColumns: ["competitor_account_id"]
          },
          {
            foreignKeyName: "outreach_route_from_account_id_fkey"
            columns: ["from_account_id"]
            isOneToOne: false
            referencedRelation: "v_waiver_list"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "outreach_route_to_account_id_fkey"
            columns: ["to_account_id"]
            isOneToOne: false
            referencedRelation: "account"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "outreach_route_to_account_id_fkey"
            columns: ["to_account_id"]
            isOneToOne: false
            referencedRelation: "v_account_coverage"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "outreach_route_to_account_id_fkey"
            columns: ["to_account_id"]
            isOneToOne: false
            referencedRelation: "v_account_research"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "outreach_route_to_account_id_fkey"
            columns: ["to_account_id"]
            isOneToOne: false
            referencedRelation: "v_contact_list"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "outreach_route_to_account_id_fkey"
            columns: ["to_account_id"]
            isOneToOne: false
            referencedRelation: "v_country_resellers"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "outreach_route_to_account_id_fkey"
            columns: ["to_account_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_base"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "outreach_route_to_account_id_fkey"
            columns: ["to_account_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_live"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "outreach_route_to_account_id_fkey"
            columns: ["to_account_id"]
            isOneToOne: false
            referencedRelation: "v_event_partners"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "outreach_route_to_account_id_fkey"
            columns: ["to_account_id"]
            isOneToOne: false
            referencedRelation: "v_lead_board"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "outreach_route_to_account_id_fkey"
            columns: ["to_account_id"]
            isOneToOne: false
            referencedRelation: "v_lead_standing"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "outreach_route_to_account_id_fkey"
            columns: ["to_account_id"]
            isOneToOne: false
            referencedRelation: "v_ssp_competitors"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "outreach_route_to_account_id_fkey"
            columns: ["to_account_id"]
            isOneToOne: false
            referencedRelation: "v_ssp_competitors"
            referencedColumns: ["competitor_account_id"]
          },
          {
            foreignKeyName: "outreach_route_to_account_id_fkey"
            columns: ["to_account_id"]
            isOneToOne: false
            referencedRelation: "v_waiver_list"
            referencedColumns: ["account_id"]
          },
        ]
      }
      outreach_touch: {
        Row: {
          about_account_ids: string[]
          account_id: string
          actioned: boolean
          channel: string
          created_at: string
          direction: string
          done_by_name: string | null
          done_by_user_id: string | null
          edited: boolean
          event_name: string | null
          from_email: string | null
          from_name: string | null
          gmail_message_id: string | null
          gmail_thread_id: string | null
          id: string
          logged_by: string | null
          next_followup: string | null
          notes: string | null
          outcome: string
          person_id: string | null
          source: string
          status: string
          touched_on: string
          via_account_id: string | null
          void_reason: string | null
          voided_at: string | null
        }
        ComputedFields: never
        Insert: {
          about_account_ids?: string[]
          account_id: string
          actioned?: boolean
          channel: string
          created_at?: string
          direction?: string
          done_by_name?: string | null
          done_by_user_id?: string | null
          edited?: boolean
          event_name?: string | null
          from_email?: string | null
          from_name?: string | null
          gmail_message_id?: string | null
          gmail_thread_id?: string | null
          id?: string
          logged_by?: string | null
          next_followup?: string | null
          notes?: string | null
          outcome?: string
          person_id?: string | null
          source?: string
          status?: string
          touched_on: string
          via_account_id?: string | null
          void_reason?: string | null
          voided_at?: string | null
        }
        Update: {
          about_account_ids?: string[]
          account_id?: string
          actioned?: boolean
          channel?: string
          created_at?: string
          direction?: string
          done_by_name?: string | null
          done_by_user_id?: string | null
          edited?: boolean
          event_name?: string | null
          from_email?: string | null
          from_name?: string | null
          gmail_message_id?: string | null
          gmail_thread_id?: string | null
          id?: string
          logged_by?: string | null
          next_followup?: string | null
          notes?: string | null
          outcome?: string
          person_id?: string | null
          source?: string
          status?: string
          touched_on?: string
          via_account_id?: string | null
          void_reason?: string | null
          voided_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "outreach_touch_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "account"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "outreach_touch_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_account_coverage"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "outreach_touch_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_account_research"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "outreach_touch_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_contact_list"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "outreach_touch_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_country_resellers"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "outreach_touch_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_base"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "outreach_touch_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_live"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "outreach_touch_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_event_partners"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "outreach_touch_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_lead_board"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "outreach_touch_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_lead_standing"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "outreach_touch_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_ssp_competitors"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "outreach_touch_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_ssp_competitors"
            referencedColumns: ["competitor_account_id"]
          },
          {
            foreignKeyName: "outreach_touch_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_waiver_list"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "outreach_touch_done_by_user_id_fkey"
            columns: ["done_by_user_id"]
            isOneToOne: false
            referencedRelation: "app_user"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "outreach_touch_logged_by_fkey"
            columns: ["logged_by"]
            isOneToOne: false
            referencedRelation: "app_user"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "outreach_touch_person_id_fkey"
            columns: ["person_id"]
            isOneToOne: false
            referencedRelation: "person"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "outreach_touch_person_id_fkey"
            columns: ["person_id"]
            isOneToOne: false
            referencedRelation: "v_contact_list"
            referencedColumns: ["person_id"]
          },
          {
            foreignKeyName: "outreach_touch_via_account_id_fkey"
            columns: ["via_account_id"]
            isOneToOne: false
            referencedRelation: "account"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "outreach_touch_via_account_id_fkey"
            columns: ["via_account_id"]
            isOneToOne: false
            referencedRelation: "v_account_coverage"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "outreach_touch_via_account_id_fkey"
            columns: ["via_account_id"]
            isOneToOne: false
            referencedRelation: "v_account_research"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "outreach_touch_via_account_id_fkey"
            columns: ["via_account_id"]
            isOneToOne: false
            referencedRelation: "v_contact_list"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "outreach_touch_via_account_id_fkey"
            columns: ["via_account_id"]
            isOneToOne: false
            referencedRelation: "v_country_resellers"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "outreach_touch_via_account_id_fkey"
            columns: ["via_account_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_base"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "outreach_touch_via_account_id_fkey"
            columns: ["via_account_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_live"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "outreach_touch_via_account_id_fkey"
            columns: ["via_account_id"]
            isOneToOne: false
            referencedRelation: "v_event_partners"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "outreach_touch_via_account_id_fkey"
            columns: ["via_account_id"]
            isOneToOne: false
            referencedRelation: "v_lead_board"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "outreach_touch_via_account_id_fkey"
            columns: ["via_account_id"]
            isOneToOne: false
            referencedRelation: "v_lead_standing"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "outreach_touch_via_account_id_fkey"
            columns: ["via_account_id"]
            isOneToOne: false
            referencedRelation: "v_ssp_competitors"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "outreach_touch_via_account_id_fkey"
            columns: ["via_account_id"]
            isOneToOne: false
            referencedRelation: "v_ssp_competitors"
            referencedColumns: ["competitor_account_id"]
          },
          {
            foreignKeyName: "outreach_touch_via_account_id_fkey"
            columns: ["via_account_id"]
            isOneToOne: false
            referencedRelation: "v_waiver_list"
            referencedColumns: ["account_id"]
          },
        ]
      }
      page_media: {
        Row: {
          caption: string | null
          created_at: string
          found_as: string
          id: string
          kind: string
          media_item_id: string | null
          position: number
          reason: string | null
          source_item_id: string
          status: string
          updated_at: string
          url: string
        }
        ComputedFields: never
        Insert: {
          caption?: string | null
          created_at?: string
          found_as: string
          id?: string
          kind: string
          media_item_id?: string | null
          position?: number
          reason?: string | null
          source_item_id: string
          status?: string
          updated_at?: string
          url: string
        }
        Update: {
          caption?: string | null
          created_at?: string
          found_as?: string
          id?: string
          kind?: string
          media_item_id?: string | null
          position?: number
          reason?: string | null
          source_item_id?: string
          status?: string
          updated_at?: string
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "page_media_media_item_id_fkey"
            columns: ["media_item_id"]
            isOneToOne: false
            referencedRelation: "source_item"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "page_media_media_item_id_fkey"
            columns: ["media_item_id"]
            isOneToOne: false
            referencedRelation: "v_ai_reader_queue"
            referencedColumns: ["source_item_id"]
          },
          {
            foreignKeyName: "page_media_media_item_id_fkey"
            columns: ["media_item_id"]
            isOneToOne: false
            referencedRelation: "v_hidden_pages"
            referencedColumns: ["source_item_id"]
          },
          {
            foreignKeyName: "page_media_media_item_id_fkey"
            columns: ["media_item_id"]
            isOneToOne: false
            referencedRelation: "v_saved_pages"
            referencedColumns: ["source_item_id"]
          },
          {
            foreignKeyName: "page_media_media_item_id_fkey"
            columns: ["media_item_id"]
            isOneToOne: false
            referencedRelation: "v_unread_pages"
            referencedColumns: ["source_item_id"]
          },
          {
            foreignKeyName: "page_media_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: false
            referencedRelation: "source_item"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "page_media_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: false
            referencedRelation: "v_ai_reader_queue"
            referencedColumns: ["source_item_id"]
          },
          {
            foreignKeyName: "page_media_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: false
            referencedRelation: "v_hidden_pages"
            referencedColumns: ["source_item_id"]
          },
          {
            foreignKeyName: "page_media_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: false
            referencedRelation: "v_saved_pages"
            referencedColumns: ["source_item_id"]
          },
          {
            foreignKeyName: "page_media_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: false
            referencedRelation: "v_unread_pages"
            referencedColumns: ["source_item_id"]
          },
        ]
      }
      page_triage: {
        Row: {
          decided_at: string | null
          decided_by: string | null
          judge_prompt_version: string | null
          judge_reason: string | null
          judge_score: number | null
          judged_at: string | null
          readable: boolean
          readable_note: string | null
          sort_rule_version: number
          sorted_at: string | null
          source_item_id: string
          status: string
          updated_at: string
          word_sort: string
        }
        ComputedFields: never
        Insert: {
          decided_at?: string | null
          decided_by?: string | null
          judge_prompt_version?: string | null
          judge_reason?: string | null
          judge_score?: number | null
          judged_at?: string | null
          readable?: boolean
          readable_note?: string | null
          sort_rule_version?: number
          sorted_at?: string | null
          source_item_id: string
          status?: string
          updated_at?: string
          word_sort: string
        }
        Update: {
          decided_at?: string | null
          decided_by?: string | null
          judge_prompt_version?: string | null
          judge_reason?: string | null
          judge_score?: number | null
          judged_at?: string | null
          readable?: boolean
          readable_note?: string | null
          sort_rule_version?: number
          sorted_at?: string | null
          source_item_id?: string
          status?: string
          updated_at?: string
          word_sort?: string
        }
        Relationships: [
          {
            foreignKeyName: "page_triage_decided_by_fkey"
            columns: ["decided_by"]
            isOneToOne: false
            referencedRelation: "app_user"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "page_triage_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: true
            referencedRelation: "source_item"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "page_triage_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: true
            referencedRelation: "v_ai_reader_queue"
            referencedColumns: ["source_item_id"]
          },
          {
            foreignKeyName: "page_triage_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: true
            referencedRelation: "v_hidden_pages"
            referencedColumns: ["source_item_id"]
          },
          {
            foreignKeyName: "page_triage_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: true
            referencedRelation: "v_saved_pages"
            referencedColumns: ["source_item_id"]
          },
          {
            foreignKeyName: "page_triage_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: true
            referencedRelation: "v_unread_pages"
            referencedColumns: ["source_item_id"]
          },
        ]
      }
      partner: {
        Row: {
          account_id: string
          created_at: string
          created_by: string | null
          crm_link_id: string | null
          id: string
          is_priority: boolean
          notes: string | null
          partner_type: string
          region: string | null
          updated_at: string
          website_item_id: string | null
        }
        ComputedFields: never
        Insert: {
          account_id: string
          created_at?: string
          created_by?: string | null
          crm_link_id?: string | null
          id?: string
          is_priority?: boolean
          notes?: string | null
          partner_type: string
          region?: string | null
          updated_at?: string
          website_item_id?: string | null
        }
        Update: {
          account_id?: string
          created_at?: string
          created_by?: string | null
          crm_link_id?: string | null
          id?: string
          is_priority?: boolean
          notes?: string | null
          partner_type?: string
          region?: string | null
          updated_at?: string
          website_item_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "partner_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: true
            referencedRelation: "account"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "partner_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: true
            referencedRelation: "v_account_coverage"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "partner_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: true
            referencedRelation: "v_account_research"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "partner_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: true
            referencedRelation: "v_contact_list"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "partner_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: true
            referencedRelation: "v_country_resellers"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "partner_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: true
            referencedRelation: "v_dfr_account_profile_base"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "partner_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: true
            referencedRelation: "v_dfr_account_profile_live"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "partner_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: true
            referencedRelation: "v_event_partners"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "partner_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: true
            referencedRelation: "v_lead_board"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "partner_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: true
            referencedRelation: "v_lead_standing"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "partner_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: true
            referencedRelation: "v_ssp_competitors"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "partner_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: true
            referencedRelation: "v_ssp_competitors"
            referencedColumns: ["competitor_account_id"]
          },
          {
            foreignKeyName: "partner_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: true
            referencedRelation: "v_waiver_list"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "partner_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "app_user"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "partner_crm_link_id_fkey"
            columns: ["crm_link_id"]
            isOneToOne: true
            referencedRelation: "crm_link"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "partner_website_item_id_fkey"
            columns: ["website_item_id"]
            isOneToOne: false
            referencedRelation: "source_item"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "partner_website_item_id_fkey"
            columns: ["website_item_id"]
            isOneToOne: false
            referencedRelation: "v_ai_reader_queue"
            referencedColumns: ["source_item_id"]
          },
          {
            foreignKeyName: "partner_website_item_id_fkey"
            columns: ["website_item_id"]
            isOneToOne: false
            referencedRelation: "v_hidden_pages"
            referencedColumns: ["source_item_id"]
          },
          {
            foreignKeyName: "partner_website_item_id_fkey"
            columns: ["website_item_id"]
            isOneToOne: false
            referencedRelation: "v_saved_pages"
            referencedColumns: ["source_item_id"]
          },
          {
            foreignKeyName: "partner_website_item_id_fkey"
            columns: ["website_item_id"]
            isOneToOne: false
            referencedRelation: "v_unread_pages"
            referencedColumns: ["source_item_id"]
          },
        ]
      }
      person: {
        Row: {
          country_code: string | null
          created_at: string
          created_by: string | null
          full_name: string
          id: string
          linkedin_url: string | null
          merged_into_id: string | null
          native_name: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          country_code?: string | null
          created_at?: string
          created_by?: string | null
          full_name: string
          id?: string
          linkedin_url?: string | null
          merged_into_id?: string | null
          native_name?: string | null
          updated_at?: string
        }
        Update: {
          country_code?: string | null
          created_at?: string
          created_by?: string | null
          full_name?: string
          id?: string
          linkedin_url?: string | null
          merged_into_id?: string | null
          native_name?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "person_merged_into_id_fkey"
            columns: ["merged_into_id"]
            isOneToOne: false
            referencedRelation: "person"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "person_merged_into_id_fkey"
            columns: ["merged_into_id"]
            isOneToOne: false
            referencedRelation: "v_contact_list"
            referencedColumns: ["person_id"]
          },
        ]
      }
      person_email: {
        Row: {
          accept_batch_id: string | null
          created_at: string
          created_by: string | null
          email: string
          id: string
          person_id: string
          status: string
          updated_at: string
          verified_at: string | null
          verified_by: string | null
        }
        ComputedFields: never
        Insert: {
          accept_batch_id?: string | null
          created_at?: string
          created_by?: string | null
          email: string
          id?: string
          person_id: string
          status?: string
          updated_at?: string
          verified_at?: string | null
          verified_by?: string | null
        }
        Update: {
          accept_batch_id?: string | null
          created_at?: string
          created_by?: string | null
          email?: string
          id?: string
          person_id?: string
          status?: string
          updated_at?: string
          verified_at?: string | null
          verified_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "person_email_accept_batch_id_fkey"
            columns: ["accept_batch_id"]
            isOneToOne: false
            referencedRelation: "auto_accept_batch"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "person_email_person_id_fkey"
            columns: ["person_id"]
            isOneToOne: false
            referencedRelation: "person"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "person_email_person_id_fkey"
            columns: ["person_id"]
            isOneToOne: false
            referencedRelation: "v_contact_list"
            referencedColumns: ["person_id"]
          },
          {
            foreignKeyName: "person_email_verified_by_fkey"
            columns: ["verified_by"]
            isOneToOne: false
            referencedRelation: "app_user"
            referencedColumns: ["id"]
          },
        ]
      }
      prompt_version: {
        Row: {
          approved_at: string | null
          approved_by: string | null
          body: string
          created_at: string
          created_by: string | null
          eval_at: string | null
          eval_score: Json | null
          id: string
          label: string | null
          model: string | null
          note: string | null
          owner_reviewed_at: string | null
          owner_reviewed_by: string | null
          status: string
          step: string
          updated_at: string
          version: number
        }
        ComputedFields: never
        Insert: {
          approved_at?: string | null
          approved_by?: string | null
          body: string
          created_at?: string
          created_by?: string | null
          eval_at?: string | null
          eval_score?: Json | null
          id?: string
          label?: never
          model?: string | null
          note?: string | null
          owner_reviewed_at?: string | null
          owner_reviewed_by?: string | null
          status?: string
          step: string
          updated_at?: string
          version: number
        }
        Update: {
          approved_at?: string | null
          approved_by?: string | null
          body?: string
          created_at?: string
          created_by?: string | null
          eval_at?: string | null
          eval_score?: Json | null
          id?: string
          label?: never
          model?: string | null
          note?: string | null
          owner_reviewed_at?: string | null
          owner_reviewed_by?: string | null
          status?: string
          step?: string
          updated_at?: string
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "prompt_version_approved_by_fkey"
            columns: ["approved_by"]
            isOneToOne: false
            referencedRelation: "app_user"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prompt_version_owner_reviewed_by_fkey"
            columns: ["owner_reviewed_by"]
            isOneToOne: false
            referencedRelation: "app_user"
            referencedColumns: ["id"]
          },
        ]
      }
      rank_ladder: {
        Row: {
          agency_type: string | null
          approved_at: string | null
          approved_by: string | null
          country_code: string
          created_at: string
          created_by: string | null
          drafted_via: string
          id: string
          name: string
          notes: string | null
          sources: string[]
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          agency_type?: string | null
          approved_at?: string | null
          approved_by?: string | null
          country_code: string
          created_at?: string
          created_by?: string | null
          drafted_via?: string
          id?: string
          name: string
          notes?: string | null
          sources?: string[]
          status?: string
          updated_at?: string
        }
        Update: {
          agency_type?: string | null
          approved_at?: string | null
          approved_by?: string | null
          country_code?: string
          created_at?: string
          created_by?: string | null
          drafted_via?: string
          id?: string
          name?: string
          notes?: string | null
          sources?: string[]
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "rank_ladder_approved_by_fkey"
            columns: ["approved_by"]
            isOneToOne: false
            referencedRelation: "app_user"
            referencedColumns: ["id"]
          },
        ]
      }
      rank_ladder_step: {
        Row: {
          aliases: string[]
          created_at: string
          id: string
          ladder_id: string
          level: string
          rank_title: string
          rank_title_en: string | null
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          aliases?: string[]
          created_at?: string
          id?: string
          ladder_id: string
          level: string
          rank_title: string
          rank_title_en?: string | null
          sort_order: number
        }
        Update: {
          aliases?: string[]
          created_at?: string
          id?: string
          ladder_id?: string
          level?: string
          rank_title?: string
          rank_title_en?: string | null
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "rank_ladder_step_ladder_id_fkey"
            columns: ["ladder_id"]
            isOneToOne: false
            referencedRelation: "rank_ladder"
            referencedColumns: ["id"]
          },
        ]
      }
      register_record: {
        Row: {
          amount: number | null
          awarded_on: string | null
          contract_end: string | null
          country: string | null
          cpv_codes: string[]
          created_at: string
          currency: string | null
          deadline_at: string | null
          dock_words: NonNullable<Json>
          expires_on: string | null
          feed_id: string | null
          id: string
          issued_on: string | null
          kind: string
          lifecycle: string | null
          notice_type: string | null
          parsed_by: string
          party_name: string
          published_on: string | null
          reference: string | null
          register: string
          source_item_id: string
          supplier_names: string[]
          title: string | null
          waiver_sections: string[]
        }
        ComputedFields: never
        Insert: {
          amount?: number | null
          awarded_on?: string | null
          contract_end?: string | null
          country?: string | null
          cpv_codes?: string[]
          created_at?: string
          currency?: string | null
          deadline_at?: string | null
          dock_words?: NonNullable<Json>
          expires_on?: string | null
          feed_id?: string | null
          id?: string
          issued_on?: string | null
          kind: string
          lifecycle?: string | null
          notice_type?: string | null
          parsed_by?: string
          party_name: string
          published_on?: string | null
          reference?: string | null
          register: string
          source_item_id: string
          supplier_names?: string[]
          title?: string | null
          waiver_sections?: string[]
        }
        Update: {
          amount?: number | null
          awarded_on?: string | null
          contract_end?: string | null
          country?: string | null
          cpv_codes?: string[]
          created_at?: string
          currency?: string | null
          deadline_at?: string | null
          dock_words?: NonNullable<Json>
          expires_on?: string | null
          feed_id?: string | null
          id?: string
          issued_on?: string | null
          kind?: string
          lifecycle?: string | null
          notice_type?: string | null
          parsed_by?: string
          party_name?: string
          published_on?: string | null
          reference?: string | null
          register?: string
          source_item_id?: string
          supplier_names?: string[]
          title?: string | null
          waiver_sections?: string[]
        }
        Relationships: [
          {
            foreignKeyName: "register_record_feed_id_fkey"
            columns: ["feed_id"]
            isOneToOne: false
            referencedRelation: "feed"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "register_record_feed_id_fkey"
            columns: ["feed_id"]
            isOneToOne: false
            referencedRelation: "v_feed_health"
            referencedColumns: ["feed_id"]
          },
          {
            foreignKeyName: "register_record_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: true
            referencedRelation: "source_item"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "register_record_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: true
            referencedRelation: "v_ai_reader_queue"
            referencedColumns: ["source_item_id"]
          },
          {
            foreignKeyName: "register_record_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: true
            referencedRelation: "v_hidden_pages"
            referencedColumns: ["source_item_id"]
          },
          {
            foreignKeyName: "register_record_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: true
            referencedRelation: "v_saved_pages"
            referencedColumns: ["source_item_id"]
          },
          {
            foreignKeyName: "register_record_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: true
            referencedRelation: "v_unread_pages"
            referencedColumns: ["source_item_id"]
          },
        ]
      }
      research_answer: {
        Row: {
          accept_batch_id: string | null
          account_id: string | null
          ai_run_id: string | null
          claim_id: string | null
          created_at: string
          created_by: string | null
          decided_at: string | null
          decided_by: string | null
          field: string
          group_key: string | null
          id: string
          mention_id: string | null
          origin: string
          person_id: string | null
          person_mention_id: string | null
          question: string
          quote_end: number | null
          quote_start: number | null
          reason: string | null
          reason_note: string | null
          source_item_id: string
          status: string
          updated_at: string
          value: NonNullable<Json>
          verifier_note: string | null
          verifier_reason: string | null
          verifier_run_id: string | null
          verifier_verdict: string | null
          words: string
          words_en: string | null
        }
        ComputedFields: never
        Insert: {
          accept_batch_id?: string | null
          account_id?: string | null
          ai_run_id?: string | null
          claim_id?: string | null
          created_at?: string
          created_by?: string | null
          decided_at?: string | null
          decided_by?: string | null
          field: string
          group_key?: string | null
          id?: string
          mention_id?: string | null
          origin: string
          person_id?: string | null
          person_mention_id?: string | null
          question: string
          quote_end?: number | null
          quote_start?: number | null
          reason?: string | null
          reason_note?: string | null
          source_item_id: string
          status?: string
          updated_at?: string
          value?: NonNullable<Json>
          verifier_note?: string | null
          verifier_reason?: string | null
          verifier_run_id?: string | null
          verifier_verdict?: string | null
          words: string
          words_en?: string | null
        }
        Update: {
          accept_batch_id?: string | null
          account_id?: string | null
          ai_run_id?: string | null
          claim_id?: string | null
          created_at?: string
          created_by?: string | null
          decided_at?: string | null
          decided_by?: string | null
          field?: string
          group_key?: string | null
          id?: string
          mention_id?: string | null
          origin?: string
          person_id?: string | null
          person_mention_id?: string | null
          question?: string
          quote_end?: number | null
          quote_start?: number | null
          reason?: string | null
          reason_note?: string | null
          source_item_id?: string
          status?: string
          updated_at?: string
          value?: NonNullable<Json>
          verifier_note?: string | null
          verifier_reason?: string | null
          verifier_run_id?: string | null
          verifier_verdict?: string | null
          words?: string
          words_en?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "research_answer_accept_batch_id_fkey"
            columns: ["accept_batch_id"]
            isOneToOne: false
            referencedRelation: "auto_accept_batch"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "research_answer_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "account"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "research_answer_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_account_coverage"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "research_answer_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_account_research"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "research_answer_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_contact_list"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "research_answer_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_country_resellers"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "research_answer_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_base"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "research_answer_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_live"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "research_answer_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_event_partners"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "research_answer_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_lead_board"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "research_answer_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_lead_standing"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "research_answer_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_ssp_competitors"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "research_answer_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_ssp_competitors"
            referencedColumns: ["competitor_account_id"]
          },
          {
            foreignKeyName: "research_answer_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_waiver_list"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "research_answer_ai_run_fkey"
            columns: ["ai_run_id"]
            isOneToOne: false
            referencedRelation: "ai_run"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "research_answer_claim_id_fkey"
            columns: ["claim_id"]
            isOneToOne: false
            referencedRelation: "claim"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "research_answer_claim_id_fkey"
            columns: ["claim_id"]
            isOneToOne: false
            referencedRelation: "v_claim_dates"
            referencedColumns: ["claim_id"]
          },
          {
            foreignKeyName: "research_answer_claim_id_fkey"
            columns: ["claim_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_base"
            referencedColumns: ["dock_expansion_claim_id"]
          },
          {
            foreignKeyName: "research_answer_claim_id_fkey"
            columns: ["claim_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_base"
            referencedColumns: ["expansion_claim_id"]
          },
          {
            foreignKeyName: "research_answer_claim_id_fkey"
            columns: ["claim_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_live"
            referencedColumns: ["dock_expansion_claim_id"]
          },
          {
            foreignKeyName: "research_answer_claim_id_fkey"
            columns: ["claim_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_live"
            referencedColumns: ["expansion_claim_id"]
          },
          {
            foreignKeyName: "research_answer_claim_id_fkey"
            columns: ["claim_id"]
            isOneToOne: false
            referencedRelation: "v_lead_board"
            referencedColumns: ["dock_claim_id"]
          },
          {
            foreignKeyName: "research_answer_claim_id_fkey"
            columns: ["claim_id"]
            isOneToOne: false
            referencedRelation: "v_lead_standing"
            referencedColumns: ["dock_claim_id"]
          },
          {
            foreignKeyName: "research_answer_claim_id_fkey"
            columns: ["claim_id"]
            isOneToOne: false
            referencedRelation: "v_signal_queue"
            referencedColumns: ["claim_id"]
          },
          {
            foreignKeyName: "research_answer_decided_by_fkey"
            columns: ["decided_by"]
            isOneToOne: false
            referencedRelation: "app_user"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "research_answer_mention_id_fkey"
            columns: ["mention_id"]
            isOneToOne: false
            referencedRelation: "mention"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "research_answer_mention_id_fkey"
            columns: ["mention_id"]
            isOneToOne: false
            referencedRelation: "v_auto_accept_names"
            referencedColumns: ["mention_id"]
          },
          {
            foreignKeyName: "research_answer_mention_id_fkey"
            columns: ["mention_id"]
            isOneToOne: false
            referencedRelation: "v_resolve_queue"
            referencedColumns: ["mention_id"]
          },
          {
            foreignKeyName: "research_answer_mention_id_fkey"
            columns: ["mention_id"]
            isOneToOne: false
            referencedRelation: "v_tender_list"
            referencedColumns: ["mention_id"]
          },
          {
            foreignKeyName: "research_answer_mention_id_fkey"
            columns: ["mention_id"]
            isOneToOne: false
            referencedRelation: "v_waiver_list"
            referencedColumns: ["mention_id"]
          },
          {
            foreignKeyName: "research_answer_person_id_fkey"
            columns: ["person_id"]
            isOneToOne: false
            referencedRelation: "person"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "research_answer_person_id_fkey"
            columns: ["person_id"]
            isOneToOne: false
            referencedRelation: "v_contact_list"
            referencedColumns: ["person_id"]
          },
          {
            foreignKeyName: "research_answer_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: false
            referencedRelation: "source_item"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "research_answer_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: false
            referencedRelation: "v_ai_reader_queue"
            referencedColumns: ["source_item_id"]
          },
          {
            foreignKeyName: "research_answer_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: false
            referencedRelation: "v_hidden_pages"
            referencedColumns: ["source_item_id"]
          },
          {
            foreignKeyName: "research_answer_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: false
            referencedRelation: "v_saved_pages"
            referencedColumns: ["source_item_id"]
          },
          {
            foreignKeyName: "research_answer_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: false
            referencedRelation: "v_unread_pages"
            referencedColumns: ["source_item_id"]
          },
          {
            foreignKeyName: "research_answer_verifier_run_id_fkey"
            columns: ["verifier_run_id"]
            isOneToOne: false
            referencedRelation: "ai_run"
            referencedColumns: ["id"]
          },
        ]
      }
      role_permission: {
        Row: {
          permission: string
          role: string
        }
        ComputedFields: never
        Insert: {
          permission: string
          role: string
        }
        Update: {
          permission?: string
          role?: string
        }
        Relationships: []
      }
      rule_version: {
        Row: {
          changed_by: string | null
          created_at: string
          created_by: string | null
          id: string
          params: NonNullable<Json>
          program: string
          reason: string
          rule: string
          updated_at: string
          valid_from: string
          valid_to: string | null
          version: number
        }
        ComputedFields: never
        Insert: {
          changed_by?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          params?: NonNullable<Json>
          program?: string
          reason: string
          rule: string
          updated_at?: string
          valid_from?: string
          valid_to?: string | null
          version: number
        }
        Update: {
          changed_by?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          params?: NonNullable<Json>
          program?: string
          reason?: string
          rule?: string
          updated_at?: string
          valid_from?: string
          valid_to?: string | null
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "rule_version_changed_by_fkey"
            columns: ["changed_by"]
            isOneToOne: false
            referencedRelation: "app_user"
            referencedColumns: ["id"]
          },
        ]
      }
      saved_view: {
        Row: {
          archived_at: string | null
          archived_by: string | null
          created_at: string
          filters: NonNullable<Json>
          id: string
          name: string
          owner_id: string
          page: string
          shared: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          archived_at?: string | null
          archived_by?: string | null
          created_at?: string
          filters?: NonNullable<Json>
          id?: string
          name: string
          owner_id?: string
          page: string
          shared?: boolean
          updated_at?: string
        }
        Update: {
          archived_at?: string | null
          archived_by?: string | null
          created_at?: string
          filters?: NonNullable<Json>
          id?: string
          name?: string
          owner_id?: string
          page?: string
          shared?: boolean
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "saved_view_archived_by_fkey"
            columns: ["archived_by"]
            isOneToOne: false
            referencedRelation: "app_user"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "saved_view_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "app_user"
            referencedColumns: ["id"]
          },
        ]
      }
      search_chunk: {
        Row: {
          account_id: string | null
          chunk_no: number
          content_hash: string
          country: string | null
          embed_model: string | null
          embedding: string | null
          entity_id: string
          entity_kind: string
          id: string
          indexed_at: string
          language: string | null
          published_on: string | null
          source_item_id: string | null
          status: string | null
          text: string
          title: string | null
          tsv: unknown
        }
        ComputedFields: never
        Insert: {
          account_id?: string | null
          chunk_no?: number
          content_hash: string
          country?: string | null
          embed_model?: string | null
          embedding?: string | null
          entity_id: string
          entity_kind: string
          id?: string
          indexed_at?: string
          language?: string | null
          published_on?: string | null
          source_item_id?: string | null
          status?: string | null
          text: string
          title?: string | null
          tsv?: never
        }
        Update: {
          account_id?: string | null
          chunk_no?: number
          content_hash?: string
          country?: string | null
          embed_model?: string | null
          embedding?: string | null
          entity_id?: string
          entity_kind?: string
          id?: string
          indexed_at?: string
          language?: string | null
          published_on?: string | null
          source_item_id?: string | null
          status?: string | null
          text?: string
          title?: string | null
          tsv?: never
        }
        Relationships: [
          {
            foreignKeyName: "search_chunk_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "account"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "search_chunk_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_account_coverage"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "search_chunk_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_account_research"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "search_chunk_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_contact_list"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "search_chunk_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_country_resellers"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "search_chunk_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_base"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "search_chunk_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_live"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "search_chunk_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_event_partners"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "search_chunk_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_lead_board"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "search_chunk_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_lead_standing"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "search_chunk_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_ssp_competitors"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "search_chunk_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_ssp_competitors"
            referencedColumns: ["competitor_account_id"]
          },
          {
            foreignKeyName: "search_chunk_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_waiver_list"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "search_chunk_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: false
            referencedRelation: "source_item"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "search_chunk_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: false
            referencedRelation: "v_ai_reader_queue"
            referencedColumns: ["source_item_id"]
          },
          {
            foreignKeyName: "search_chunk_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: false
            referencedRelation: "v_hidden_pages"
            referencedColumns: ["source_item_id"]
          },
          {
            foreignKeyName: "search_chunk_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: false
            referencedRelation: "v_saved_pages"
            referencedColumns: ["source_item_id"]
          },
          {
            foreignKeyName: "search_chunk_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: false
            referencedRelation: "v_unread_pages"
            referencedColumns: ["source_item_id"]
          },
        ]
      }
      search_index_state: {
        Row: {
          cursor_at: string | null
          entity_kind: string
          rows_indexed: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cursor_at?: string | null
          entity_kind: string
          rows_indexed?: number
          updated_at?: string
        }
        Update: {
          cursor_at?: string | null
          entity_kind?: string
          rows_indexed?: number
          updated_at?: string
        }
        Relationships: []
      }
      signal_summary: {
        Row: {
          ai_run_id: string | null
          built_at: string
          cited_claim_ids: string[]
          input_hash: string | null
          prompt_version_id: string | null
          signal_key: string
          text: string | null
        }
        ComputedFields: never
        Insert: {
          ai_run_id?: string | null
          built_at?: string
          cited_claim_ids?: string[]
          input_hash?: string | null
          prompt_version_id?: string | null
          signal_key: string
          text?: string | null
        }
        Update: {
          ai_run_id?: string | null
          built_at?: string
          cited_claim_ids?: string[]
          input_hash?: string | null
          prompt_version_id?: string | null
          signal_key?: string
          text?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "signal_summary_ai_run_id_fkey"
            columns: ["ai_run_id"]
            isOneToOne: false
            referencedRelation: "ai_run"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "signal_summary_prompt_version_id_fkey"
            columns: ["prompt_version_id"]
            isOneToOne: false
            referencedRelation: "prompt_version"
            referencedColumns: ["id"]
          },
        ]
      }
      social_pillar: {
        Row: {
          archived_at: string | null
          color: string
          created_at: string
          created_by: string | null
          id: string
          name: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          archived_at?: string | null
          color: string
          created_at?: string
          created_by?: string | null
          id?: string
          name: string
          sort_order?: number
        }
        Update: {
          archived_at?: string | null
          color?: string
          created_at?: string
          created_by?: string | null
          id?: string
          name?: string
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "social_pillar_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "app_user"
            referencedColumns: ["id"]
          },
        ]
      }
      social_post: {
        Row: {
          archived_at: string | null
          buffer_error: string | null
          buffer_post_id: string | null
          buffer_sent_at: string | null
          buffer_sent_by: string | null
          buffer_status: string | null
          buffer_synced_at: string | null
          channels: string[]
          created_at: string
          created_by: string | null
          creative_made_at: string | null
          deleted_at: string | null
          first_comment: string | null
          id: string
          linkedin_url: string | null
          notes: string | null
          owner_id: string | null
          pillar_id: string
          post_date: string | null
          post_text: string | null
          post_time: string | null
          posted_at: string | null
          posted_via: string | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          archived_at?: string | null
          buffer_error?: string | null
          buffer_post_id?: string | null
          buffer_sent_at?: string | null
          buffer_sent_by?: string | null
          buffer_status?: string | null
          buffer_synced_at?: string | null
          channels?: string[]
          created_at?: string
          created_by?: string | null
          creative_made_at?: string | null
          deleted_at?: string | null
          first_comment?: string | null
          id?: string
          linkedin_url?: string | null
          notes?: string | null
          owner_id?: string | null
          pillar_id: string
          post_date?: string | null
          post_text?: string | null
          post_time?: string | null
          posted_at?: string | null
          posted_via?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          archived_at?: string | null
          buffer_error?: string | null
          buffer_post_id?: string | null
          buffer_sent_at?: string | null
          buffer_sent_by?: string | null
          buffer_status?: string | null
          buffer_synced_at?: string | null
          channels?: string[]
          created_at?: string
          created_by?: string | null
          creative_made_at?: string | null
          deleted_at?: string | null
          first_comment?: string | null
          id?: string
          linkedin_url?: string | null
          notes?: string | null
          owner_id?: string | null
          pillar_id?: string
          post_date?: string | null
          post_text?: string | null
          post_time?: string | null
          posted_at?: string | null
          posted_via?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "social_post_buffer_sent_by_fkey"
            columns: ["buffer_sent_by"]
            isOneToOne: false
            referencedRelation: "app_user"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "social_post_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "app_user"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "social_post_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "app_user"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "social_post_pillar_id_fkey"
            columns: ["pillar_id"]
            isOneToOne: false
            referencedRelation: "social_pillar"
            referencedColumns: ["id"]
          },
        ]
      }
      social_post_media: {
        Row: {
          alt_text: string | null
          deleted_at: string | null
          file_name: string
          file_path: string
          file_type: string
          id: string
          post_id: string
          removed_at: string | null
          size_bytes: number
          uploaded_at: string
          uploaded_by: string | null
        }
        ComputedFields: never
        Insert: {
          alt_text?: string | null
          deleted_at?: string | null
          file_name: string
          file_path: string
          file_type: string
          id?: string
          post_id: string
          removed_at?: string | null
          size_bytes: number
          uploaded_at?: string
          uploaded_by?: string | null
        }
        Update: {
          alt_text?: string | null
          deleted_at?: string | null
          file_name?: string
          file_path?: string
          file_type?: string
          id?: string
          post_id?: string
          removed_at?: string | null
          size_bytes?: number
          uploaded_at?: string
          uploaded_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "social_post_media_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "social_post"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "social_post_media_uploaded_by_fkey"
            columns: ["uploaded_by"]
            isOneToOne: false
            referencedRelation: "app_user"
            referencedColumns: ["id"]
          },
        ]
      }
      social_slot: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          pillar_id: string
          removed_at: string | null
          slot_date: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          pillar_id: string
          removed_at?: string | null
          slot_date: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          pillar_id?: string
          removed_at?: string | null
          slot_date?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "social_slot_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "app_user"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "social_slot_pillar_id_fkey"
            columns: ["pillar_id"]
            isOneToOne: false
            referencedRelation: "social_pillar"
            referencedColumns: ["id"]
          },
        ]
      }
      source: {
        Row: {
          cadence: string | null
          created_at: string
          created_by: string | null
          default_tier: string
          id: string
          kill_switch: boolean
          language: string | null
          last_run_at: string | null
          name: string
          owner_user_id: string | null
          region: string | null
          source_type: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cadence?: string | null
          created_at?: string
          created_by?: string | null
          default_tier: string
          id?: string
          kill_switch?: boolean
          language?: string | null
          last_run_at?: string | null
          name: string
          owner_user_id?: string | null
          region?: string | null
          source_type: string
          updated_at?: string
        }
        Update: {
          cadence?: string | null
          created_at?: string
          created_by?: string | null
          default_tier?: string
          id?: string
          kill_switch?: boolean
          language?: string | null
          last_run_at?: string | null
          name?: string
          owner_user_id?: string | null
          region?: string | null
          source_type?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "source_owner_user_id_fkey"
            columns: ["owner_user_id"]
            isOneToOne: false
            referencedRelation: "app_user"
            referencedColumns: ["id"]
          },
        ]
      }
      source_item: {
        Row: {
          capture_kind: string
          captured_from: string | null
          content_hash: string
          created_at: string
          created_by: string | null
          derivation: string | null
          fetched_at: string
          file_path: string | null
          file_type: string | null
          id: string
          is_primary_publisher: boolean
          language: string | null
          normalized_url: string
          origin_item_id: string | null
          parent_item_id: string | null
          publish_date: string | null
          publisher: string | null
          snapshot_path: string | null
          source_id: string | null
          supersedes_item_id: string | null
          tier: string
          title: string | null
          updated_at: string
          url: string
          written_by: string | null
        }
        ComputedFields: never
        Insert: {
          capture_kind?: string
          captured_from?: string | null
          content_hash: string
          created_at?: string
          created_by?: string | null
          derivation?: string | null
          fetched_at?: string
          file_path?: string | null
          file_type?: string | null
          id?: string
          is_primary_publisher?: boolean
          language?: string | null
          normalized_url: string
          origin_item_id?: string | null
          parent_item_id?: string | null
          publish_date?: string | null
          publisher?: string | null
          snapshot_path?: string | null
          source_id?: string | null
          supersedes_item_id?: string | null
          tier: string
          title?: string | null
          updated_at?: string
          url: string
          written_by?: string | null
        }
        Update: {
          capture_kind?: string
          captured_from?: string | null
          content_hash?: string
          created_at?: string
          created_by?: string | null
          derivation?: string | null
          fetched_at?: string
          file_path?: string | null
          file_type?: string | null
          id?: string
          is_primary_publisher?: boolean
          language?: string | null
          normalized_url?: string
          origin_item_id?: string | null
          parent_item_id?: string | null
          publish_date?: string | null
          publisher?: string | null
          snapshot_path?: string | null
          source_id?: string | null
          supersedes_item_id?: string | null
          tier?: string
          title?: string | null
          updated_at?: string
          url?: string
          written_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "source_item_origin_item_id_fkey"
            columns: ["origin_item_id"]
            isOneToOne: false
            referencedRelation: "source_item"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "source_item_origin_item_id_fkey"
            columns: ["origin_item_id"]
            isOneToOne: false
            referencedRelation: "v_ai_reader_queue"
            referencedColumns: ["source_item_id"]
          },
          {
            foreignKeyName: "source_item_origin_item_id_fkey"
            columns: ["origin_item_id"]
            isOneToOne: false
            referencedRelation: "v_hidden_pages"
            referencedColumns: ["source_item_id"]
          },
          {
            foreignKeyName: "source_item_origin_item_id_fkey"
            columns: ["origin_item_id"]
            isOneToOne: false
            referencedRelation: "v_saved_pages"
            referencedColumns: ["source_item_id"]
          },
          {
            foreignKeyName: "source_item_origin_item_id_fkey"
            columns: ["origin_item_id"]
            isOneToOne: false
            referencedRelation: "v_unread_pages"
            referencedColumns: ["source_item_id"]
          },
          {
            foreignKeyName: "source_item_parent_item_id_fkey"
            columns: ["parent_item_id"]
            isOneToOne: false
            referencedRelation: "source_item"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "source_item_parent_item_id_fkey"
            columns: ["parent_item_id"]
            isOneToOne: false
            referencedRelation: "v_ai_reader_queue"
            referencedColumns: ["source_item_id"]
          },
          {
            foreignKeyName: "source_item_parent_item_id_fkey"
            columns: ["parent_item_id"]
            isOneToOne: false
            referencedRelation: "v_hidden_pages"
            referencedColumns: ["source_item_id"]
          },
          {
            foreignKeyName: "source_item_parent_item_id_fkey"
            columns: ["parent_item_id"]
            isOneToOne: false
            referencedRelation: "v_saved_pages"
            referencedColumns: ["source_item_id"]
          },
          {
            foreignKeyName: "source_item_parent_item_id_fkey"
            columns: ["parent_item_id"]
            isOneToOne: false
            referencedRelation: "v_unread_pages"
            referencedColumns: ["source_item_id"]
          },
          {
            foreignKeyName: "source_item_source_id_fkey"
            columns: ["source_id"]
            isOneToOne: false
            referencedRelation: "source"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "source_item_supersedes_item_id_fkey"
            columns: ["supersedes_item_id"]
            isOneToOne: false
            referencedRelation: "source_item"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "source_item_supersedes_item_id_fkey"
            columns: ["supersedes_item_id"]
            isOneToOne: false
            referencedRelation: "v_ai_reader_queue"
            referencedColumns: ["source_item_id"]
          },
          {
            foreignKeyName: "source_item_supersedes_item_id_fkey"
            columns: ["supersedes_item_id"]
            isOneToOne: false
            referencedRelation: "v_hidden_pages"
            referencedColumns: ["source_item_id"]
          },
          {
            foreignKeyName: "source_item_supersedes_item_id_fkey"
            columns: ["supersedes_item_id"]
            isOneToOne: false
            referencedRelation: "v_saved_pages"
            referencedColumns: ["source_item_id"]
          },
          {
            foreignKeyName: "source_item_supersedes_item_id_fkey"
            columns: ["supersedes_item_id"]
            isOneToOne: false
            referencedRelation: "v_unread_pages"
            referencedColumns: ["source_item_id"]
          },
          {
            foreignKeyName: "source_item_written_by_fkey"
            columns: ["written_by"]
            isOneToOne: false
            referencedRelation: "app_user"
            referencedColumns: ["id"]
          },
        ]
      }
      source_item_translation: {
        Row: {
          ai_run_id: string | null
          cost_usd: number | null
          created_at: string
          created_by: string | null
          language: string
          model: string | null
          source_item_id: string
          text: string
        }
        ComputedFields: never
        Insert: {
          ai_run_id?: string | null
          cost_usd?: number | null
          created_at?: string
          created_by?: string | null
          language?: string
          model?: string | null
          source_item_id: string
          text: string
        }
        Update: {
          ai_run_id?: string | null
          cost_usd?: number | null
          created_at?: string
          created_by?: string | null
          language?: string
          model?: string | null
          source_item_id?: string
          text?: string
        }
        Relationships: [
          {
            foreignKeyName: "source_item_translation_ai_run_id_fkey"
            columns: ["ai_run_id"]
            isOneToOne: false
            referencedRelation: "ai_run"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "source_item_translation_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "app_user"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "source_item_translation_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: true
            referencedRelation: "source_item"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "source_item_translation_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: true
            referencedRelation: "v_ai_reader_queue"
            referencedColumns: ["source_item_id"]
          },
          {
            foreignKeyName: "source_item_translation_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: true
            referencedRelation: "v_hidden_pages"
            referencedColumns: ["source_item_id"]
          },
          {
            foreignKeyName: "source_item_translation_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: true
            referencedRelation: "v_saved_pages"
            referencedColumns: ["source_item_id"]
          },
          {
            foreignKeyName: "source_item_translation_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: true
            referencedRelation: "v_unread_pages"
            referencedColumns: ["source_item_id"]
          },
        ]
      }
      suppression: {
        Row: {
          account_id: string | null
          created_at: string
          created_by: string | null
          email: string | null
          email_hash: string | null
          expires_at: string | null
          id: string
          reason: string
          source: string | null
          updated_at: string
          verified_at: string | null
        }
        ComputedFields: never
        Insert: {
          account_id?: string | null
          created_at?: string
          created_by?: string | null
          email?: string | null
          email_hash?: string | null
          expires_at?: string | null
          id?: string
          reason: string
          source?: string | null
          updated_at?: string
          verified_at?: string | null
        }
        Update: {
          account_id?: string | null
          created_at?: string
          created_by?: string | null
          email?: string | null
          email_hash?: string | null
          expires_at?: string | null
          id?: string
          reason?: string
          source?: string | null
          updated_at?: string
          verified_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "suppression_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "account"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "suppression_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_account_coverage"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "suppression_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_account_research"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "suppression_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_contact_list"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "suppression_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_country_resellers"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "suppression_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_base"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "suppression_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_live"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "suppression_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_event_partners"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "suppression_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_lead_board"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "suppression_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_lead_standing"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "suppression_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_ssp_competitors"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "suppression_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_ssp_competitors"
            referencedColumns: ["competitor_account_id"]
          },
          {
            foreignKeyName: "suppression_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_waiver_list"
            referencedColumns: ["account_id"]
          },
        ]
      }
      text_translation: {
        Row: {
          ai_run_id: string | null
          created_at: string
          english: string | null
          is_english: boolean
          model: string | null
          original: string
          text_hash: string
        }
        ComputedFields: never
        Insert: {
          ai_run_id?: string | null
          created_at?: string
          english?: string | null
          is_english?: boolean
          model?: string | null
          original: string
          text_hash: string
        }
        Update: {
          ai_run_id?: string | null
          created_at?: string
          english?: string | null
          is_english?: boolean
          model?: string | null
          original?: string
          text_hash?: string
        }
        Relationships: [
          {
            foreignKeyName: "text_translation_ai_run_id_fkey"
            columns: ["ai_run_id"]
            isOneToOne: false
            referencedRelation: "ai_run"
            referencedColumns: ["id"]
          },
        ]
      }
      warm_path: {
        Row: {
          connector_account_id: string | null
          connector_person_id: string | null
          created_at: string
          decided_at: string | null
          decided_by: string | null
          evidence: NonNullable<Json>
          first_seen_at: string
          id: string
          last_seen_at: string
          link_type: string
          reason: string | null
          rule_version_id: string | null
          status: string
          strength: string
          target_account_id: string
          target_person_id: string | null
          updated_at: string
          words: string
        }
        ComputedFields: never
        Insert: {
          connector_account_id?: string | null
          connector_person_id?: string | null
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          evidence?: NonNullable<Json>
          first_seen_at?: string
          id?: string
          last_seen_at?: string
          link_type: string
          reason?: string | null
          rule_version_id?: string | null
          status?: string
          strength: string
          target_account_id: string
          target_person_id?: string | null
          updated_at?: string
          words: string
        }
        Update: {
          connector_account_id?: string | null
          connector_person_id?: string | null
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          evidence?: NonNullable<Json>
          first_seen_at?: string
          id?: string
          last_seen_at?: string
          link_type?: string
          reason?: string | null
          rule_version_id?: string | null
          status?: string
          strength?: string
          target_account_id?: string
          target_person_id?: string | null
          updated_at?: string
          words?: string
        }
        Relationships: [
          {
            foreignKeyName: "warm_path_connector_account_id_fkey"
            columns: ["connector_account_id"]
            isOneToOne: false
            referencedRelation: "account"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "warm_path_connector_account_id_fkey"
            columns: ["connector_account_id"]
            isOneToOne: false
            referencedRelation: "v_account_coverage"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "warm_path_connector_account_id_fkey"
            columns: ["connector_account_id"]
            isOneToOne: false
            referencedRelation: "v_account_research"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "warm_path_connector_account_id_fkey"
            columns: ["connector_account_id"]
            isOneToOne: false
            referencedRelation: "v_contact_list"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "warm_path_connector_account_id_fkey"
            columns: ["connector_account_id"]
            isOneToOne: false
            referencedRelation: "v_country_resellers"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "warm_path_connector_account_id_fkey"
            columns: ["connector_account_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_base"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "warm_path_connector_account_id_fkey"
            columns: ["connector_account_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_live"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "warm_path_connector_account_id_fkey"
            columns: ["connector_account_id"]
            isOneToOne: false
            referencedRelation: "v_event_partners"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "warm_path_connector_account_id_fkey"
            columns: ["connector_account_id"]
            isOneToOne: false
            referencedRelation: "v_lead_board"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "warm_path_connector_account_id_fkey"
            columns: ["connector_account_id"]
            isOneToOne: false
            referencedRelation: "v_lead_standing"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "warm_path_connector_account_id_fkey"
            columns: ["connector_account_id"]
            isOneToOne: false
            referencedRelation: "v_ssp_competitors"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "warm_path_connector_account_id_fkey"
            columns: ["connector_account_id"]
            isOneToOne: false
            referencedRelation: "v_ssp_competitors"
            referencedColumns: ["competitor_account_id"]
          },
          {
            foreignKeyName: "warm_path_connector_account_id_fkey"
            columns: ["connector_account_id"]
            isOneToOne: false
            referencedRelation: "v_waiver_list"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "warm_path_connector_person_id_fkey"
            columns: ["connector_person_id"]
            isOneToOne: false
            referencedRelation: "person"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "warm_path_connector_person_id_fkey"
            columns: ["connector_person_id"]
            isOneToOne: false
            referencedRelation: "v_contact_list"
            referencedColumns: ["person_id"]
          },
          {
            foreignKeyName: "warm_path_decided_by_fkey"
            columns: ["decided_by"]
            isOneToOne: false
            referencedRelation: "app_user"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "warm_path_rule_version_id_fkey"
            columns: ["rule_version_id"]
            isOneToOne: false
            referencedRelation: "rule_version"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "warm_path_rule_version_id_fkey"
            columns: ["rule_version_id"]
            isOneToOne: false
            referencedRelation: "v_country_market"
            referencedColumns: ["rule_version_id"]
          },
          {
            foreignKeyName: "warm_path_target_account_id_fkey"
            columns: ["target_account_id"]
            isOneToOne: false
            referencedRelation: "account"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "warm_path_target_account_id_fkey"
            columns: ["target_account_id"]
            isOneToOne: false
            referencedRelation: "v_account_coverage"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "warm_path_target_account_id_fkey"
            columns: ["target_account_id"]
            isOneToOne: false
            referencedRelation: "v_account_research"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "warm_path_target_account_id_fkey"
            columns: ["target_account_id"]
            isOneToOne: false
            referencedRelation: "v_contact_list"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "warm_path_target_account_id_fkey"
            columns: ["target_account_id"]
            isOneToOne: false
            referencedRelation: "v_country_resellers"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "warm_path_target_account_id_fkey"
            columns: ["target_account_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_base"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "warm_path_target_account_id_fkey"
            columns: ["target_account_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_live"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "warm_path_target_account_id_fkey"
            columns: ["target_account_id"]
            isOneToOne: false
            referencedRelation: "v_event_partners"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "warm_path_target_account_id_fkey"
            columns: ["target_account_id"]
            isOneToOne: false
            referencedRelation: "v_lead_board"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "warm_path_target_account_id_fkey"
            columns: ["target_account_id"]
            isOneToOne: false
            referencedRelation: "v_lead_standing"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "warm_path_target_account_id_fkey"
            columns: ["target_account_id"]
            isOneToOne: false
            referencedRelation: "v_ssp_competitors"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "warm_path_target_account_id_fkey"
            columns: ["target_account_id"]
            isOneToOne: false
            referencedRelation: "v_ssp_competitors"
            referencedColumns: ["competitor_account_id"]
          },
          {
            foreignKeyName: "warm_path_target_account_id_fkey"
            columns: ["target_account_id"]
            isOneToOne: false
            referencedRelation: "v_waiver_list"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "warm_path_target_person_id_fkey"
            columns: ["target_person_id"]
            isOneToOne: false
            referencedRelation: "person"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "warm_path_target_person_id_fkey"
            columns: ["target_person_id"]
            isOneToOne: false
            referencedRelation: "v_contact_list"
            referencedColumns: ["person_id"]
          },
        ]
      }
    }
    Views: {
      v_account_coverage: {
        Row: {
          account_id: string | null
          canonical_name: string | null
          country_code: string | null
          last_page_at: string | null
          research_status: string | null
          tier: number | null
          watched: boolean | null
        }
        ComputedFields: never
        Relationships: []
      }
      v_account_crm: {
        Row: {
          account_id: string | null
          statuses: Json | null
          systems: string[] | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "crm_link_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "account"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "crm_link_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_account_coverage"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "crm_link_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_account_research"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "crm_link_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_contact_list"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "crm_link_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_country_resellers"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "crm_link_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_base"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "crm_link_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_live"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "crm_link_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_event_partners"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "crm_link_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_lead_board"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "crm_link_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_lead_standing"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "crm_link_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_ssp_competitors"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "crm_link_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_ssp_competitors"
            referencedColumns: ["competitor_account_id"]
          },
          {
            foreignKeyName: "crm_link_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_waiver_list"
            referencedColumns: ["account_id"]
          },
        ]
      }
      v_account_last_contact: {
        Row: {
          account_id: string | null
          last_touched_on: string | null
          touch_count: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      v_account_research: {
        Row: {
          account_id: string | null
          kundli_version: number | null
          last_research_at: string | null
          research_runs: number | null
        }
        ComputedFields: never
        Insert: {
          account_id?: string | null
          kundli_version?: never
          last_research_at?: never
          research_runs?: never
        }
        Update: {
          account_id?: string | null
          kundli_version?: never
          last_research_at?: never
          research_runs?: never
        }
        Relationships: []
      }
      v_account_timeline: {
        Row: {
          account_id: string | null
          detail: Json | null
          kind: string | null
          occurred_at: string | null
          origin: string | null
          ref_id: string | null
          source_item_id: string | null
          status: string | null
          title: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      v_account_timeline_live: {
        Row: {
          account_id: string | null
          detail: Json | null
          kind: string | null
          occurred_at: string | null
          origin: string | null
          ref_id: string | null
          source_item_id: string | null
          status: string | null
          title: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      v_ai_acceptance: {
        Row: {
          accepted: number | null
          decided: number | null
          edited: number | null
          kept: number | null
          prompt_label: string | null
          prompt_version_id: string | null
          question: string | null
          rejected: number | null
          rejected_duplicate: number | null
          rejected_irrelevant: number | null
          rejected_not_in_text: number | null
          rejected_outdated: number | null
          rejected_overstated: number | null
          rejected_wrong_entity: number | null
          source_id: string | null
          source_name: string | null
          step: string | null
          undone: number | null
          week: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "ai_run_prompt_version_id_fkey"
            columns: ["prompt_version_id"]
            isOneToOne: false
            referencedRelation: "prompt_version"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "source_item_source_id_fkey"
            columns: ["source_id"]
            isOneToOne: false
            referencedRelation: "source"
            referencedColumns: ["id"]
          },
        ]
      }
      v_ai_reader_queue: {
        Row: {
          fetched_at: string | null
          language: string | null
          source_id: string | null
          source_item_id: string | null
          tier: string | null
          title: string | null
          url: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "source_item_source_id_fkey"
            columns: ["source_id"]
            isOneToOne: false
            referencedRelation: "source"
            referencedColumns: ["id"]
          },
        ]
      }
      v_auto_accept_account: {
        Row: {
          account_id: string | null
          batches: number | null
          canonical_name: string | null
          country_code: string | null
          items: number | null
          newest_at: string | null
          oldest_at: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "auto_accept_batch_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "account"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "auto_accept_batch_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_account_coverage"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "auto_accept_batch_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_account_research"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "auto_accept_batch_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_contact_list"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "auto_accept_batch_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_country_resellers"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "auto_accept_batch_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_base"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "auto_accept_batch_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_live"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "auto_accept_batch_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_event_partners"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "auto_accept_batch_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_lead_board"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "auto_accept_batch_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_lead_standing"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "auto_accept_batch_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_ssp_competitors"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "auto_accept_batch_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_ssp_competitors"
            referencedColumns: ["competitor_account_id"]
          },
          {
            foreignKeyName: "auto_accept_batch_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_waiver_list"
            referencedColumns: ["account_id"]
          },
        ]
      }
      v_auto_accept_accounts: {
        Row: {
          account_id: string | null
          country_code: string | null
          looked_at: string | null
          newest_open_at: string | null
          newest_seen_at: string | null
          oldest_open_at: string | null
          open_rows: number | null
          outcome: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "research_answer_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "account"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "research_answer_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_account_coverage"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "research_answer_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_account_research"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "research_answer_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_contact_list"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "research_answer_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_country_resellers"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "research_answer_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_base"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "research_answer_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_live"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "research_answer_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_event_partners"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "research_answer_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_lead_board"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "research_answer_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_lead_standing"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "research_answer_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_ssp_competitors"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "research_answer_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_ssp_competitors"
            referencedColumns: ["competitor_account_id"]
          },
          {
            foreignKeyName: "research_answer_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_waiver_list"
            referencedColumns: ["account_id"]
          },
        ]
      }
      v_auto_accept_item: {
        Row: {
          accepted_at: string | null
          account_id: string | null
          answer_ids: string[] | null
          batch_id: string | null
          kind: string | null
          reason: string | null
          ref_id: string | null
          review_state: string | null
          reviewed_at: string | null
          reviewed_by: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "auto_accept_batch_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "account"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "auto_accept_batch_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_account_coverage"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "auto_accept_batch_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_account_research"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "auto_accept_batch_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_contact_list"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "auto_accept_batch_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_country_resellers"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "auto_accept_batch_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_base"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "auto_accept_batch_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_live"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "auto_accept_batch_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_event_partners"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "auto_accept_batch_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_lead_board"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "auto_accept_batch_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_lead_standing"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "auto_accept_batch_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_ssp_competitors"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "auto_accept_batch_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_ssp_competitors"
            referencedColumns: ["competitor_account_id"]
          },
          {
            foreignKeyName: "auto_accept_batch_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_waiver_list"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "auto_accept_item_review_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "app_user"
            referencedColumns: ["id"]
          },
        ]
      }
      v_auto_accept_names: {
        Row: {
          country_code: string | null
          looked_at: string | null
          mention_id: string | null
          newest_open_at: string | null
          newest_seen_at: string | null
          oldest_open_at: string | null
          outcome: string | null
          parked_rows: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      v_bid_board: {
        Row: {
          account_id: string | null
          account_name: string | null
          bid_amount: number | null
          bid_currency: string | null
          bidder: string | null
          buyer_name: string | null
          country: string | null
          created_at: string | null
          created_by: string | null
          document_count: number | null
          id: string | null
          lifecycle: string | null
          note: string | null
          notice_amount: number | null
          notice_currency: string | null
          notice_deadline: string | null
          owner_id: string | null
          partner_name: string | null
          program: string | null
          qa_deadline: string | null
          reason: string | null
          reference: string | null
          register: string | null
          register_record_id: string | null
          result_at: string | null
          source_item_id: string | null
          stage: string | null
          submission_deadline: string | null
          submitted_at: string | null
          supplier_names: string[] | null
          title: string | null
          updated_at: string | null
          url: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "bid_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "app_user"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bid_register_record_id_fkey"
            columns: ["register_record_id"]
            isOneToOne: false
            referencedRelation: "register_record"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bid_register_record_id_fkey"
            columns: ["register_record_id"]
            isOneToOne: false
            referencedRelation: "v_tender_list"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bid_register_record_id_fkey"
            columns: ["register_record_id"]
            isOneToOne: false
            referencedRelation: "v_waiver_list"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "register_record_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: true
            referencedRelation: "source_item"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "register_record_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: true
            referencedRelation: "v_ai_reader_queue"
            referencedColumns: ["source_item_id"]
          },
          {
            foreignKeyName: "register_record_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: true
            referencedRelation: "v_hidden_pages"
            referencedColumns: ["source_item_id"]
          },
          {
            foreignKeyName: "register_record_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: true
            referencedRelation: "v_saved_pages"
            referencedColumns: ["source_item_id"]
          },
          {
            foreignKeyName: "register_record_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: true
            referencedRelation: "v_unread_pages"
            referencedColumns: ["source_item_id"]
          },
        ]
      }
      v_brief_stale: {
        Row: {
          brief_id: string | null
          stale: boolean | null
        }
        ComputedFields: never
        Insert: {
          brief_id?: string | null
          stale?: never
        }
        Update: {
          brief_id?: string | null
          stale?: never
        }
        Relationships: []
      }
      v_came_back: {
        Row: {
          block_id: string | null
          blocked_at: string | null
          blocked_by_name: string | null
          country_code: string | null
          created_at: string | null
          hit_id: string | null
          item_title: string | null
          item_url: string | null
          label: string | null
          mention_id: string | null
          note: string | null
          origin: string | null
          raw_text: string | null
          reason: string | null
          source_item_id: string | null
          strength: string | null
          target_kind: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "block_hit_mention_id_fkey"
            columns: ["mention_id"]
            isOneToOne: false
            referencedRelation: "mention"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "block_hit_mention_id_fkey"
            columns: ["mention_id"]
            isOneToOne: false
            referencedRelation: "v_auto_accept_names"
            referencedColumns: ["mention_id"]
          },
          {
            foreignKeyName: "block_hit_mention_id_fkey"
            columns: ["mention_id"]
            isOneToOne: false
            referencedRelation: "v_resolve_queue"
            referencedColumns: ["mention_id"]
          },
          {
            foreignKeyName: "block_hit_mention_id_fkey"
            columns: ["mention_id"]
            isOneToOne: false
            referencedRelation: "v_tender_list"
            referencedColumns: ["mention_id"]
          },
          {
            foreignKeyName: "block_hit_mention_id_fkey"
            columns: ["mention_id"]
            isOneToOne: false
            referencedRelation: "v_waiver_list"
            referencedColumns: ["mention_id"]
          },
          {
            foreignKeyName: "block_hit_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: false
            referencedRelation: "source_item"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "block_hit_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: false
            referencedRelation: "v_ai_reader_queue"
            referencedColumns: ["source_item_id"]
          },
          {
            foreignKeyName: "block_hit_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: false
            referencedRelation: "v_hidden_pages"
            referencedColumns: ["source_item_id"]
          },
          {
            foreignKeyName: "block_hit_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: false
            referencedRelation: "v_saved_pages"
            referencedColumns: ["source_item_id"]
          },
          {
            foreignKeyName: "block_hit_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: false
            referencedRelation: "v_unread_pages"
            referencedColumns: ["source_item_id"]
          },
        ]
      }
      v_champion_profile: {
        Row: {
          account_id: string | null
          claim_id: string | null
          confidence: string | null
          created_at: string | null
          date_precision: string | null
          event_date: string | null
          item_id: string | null
          item_kind: string | null
          item_type: string | null
          person_id: string | null
          value: Json | null
        }
        ComputedFields: never
        Relationships: []
      }
      v_claim_dates: {
        Row: {
          claim_id: string | null
          date_precision: string | null
          date_quote: string | null
          date_source_item_id: string | null
          date_stated: boolean | null
          event_date: string | null
          known_date: string | null
          seen_date: string | null
          seen_from_publish_date: boolean | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "claim_date_source_item_id_fkey"
            columns: ["date_source_item_id"]
            isOneToOne: false
            referencedRelation: "source_item"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "claim_date_source_item_id_fkey"
            columns: ["date_source_item_id"]
            isOneToOne: false
            referencedRelation: "v_ai_reader_queue"
            referencedColumns: ["source_item_id"]
          },
          {
            foreignKeyName: "claim_date_source_item_id_fkey"
            columns: ["date_source_item_id"]
            isOneToOne: false
            referencedRelation: "v_hidden_pages"
            referencedColumns: ["source_item_id"]
          },
          {
            foreignKeyName: "claim_date_source_item_id_fkey"
            columns: ["date_source_item_id"]
            isOneToOne: false
            referencedRelation: "v_saved_pages"
            referencedColumns: ["source_item_id"]
          },
          {
            foreignKeyName: "claim_date_source_item_id_fkey"
            columns: ["date_source_item_id"]
            isOneToOne: false
            referencedRelation: "v_unread_pages"
            referencedColumns: ["source_item_id"]
          },
        ]
      }
      v_community_reach: {
        Row: {
          champions: number | null
          community_id: string | null
          community_type: string | null
          customers: number | null
          leads: number | null
          name: string | null
          people: number | null
          platform: string | null
          target_accounts: number | null
          tier1_champions: number | null
          url: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      v_contact_list: {
        Row: {
          account_id: string | null
          account_name: string | null
          agency_type: string | null
          ai_answer_id: string | null
          ai_proposed_status: string | null
          champion_id: string | null
          contact_status: string | null
          contact_status_origin: string | null
          contact_status_set_at: string | null
          contact_status_set_by: string | null
          country_code: string | null
          email_state: string | null
          employment_end_date: string | null
          employment_id: string | null
          full_name: string | null
          is_former: boolean | null
          native_name: string | null
          next_edition_id: string | null
          next_event_date: string | null
          next_event_name: string | null
          next_series_id: string | null
          owner_user_id: string | null
          person_id: string | null
          role_last_confirmed: string | null
          segment: string | null
          tier: number | null
          title: string | null
          title_native: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "account_owner_user_id_fkey"
            columns: ["owner_user_id"]
            isOneToOne: false
            referencedRelation: "app_user"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "champion_contact_status_set_by_fkey"
            columns: ["contact_status_set_by"]
            isOneToOne: false
            referencedRelation: "app_user"
            referencedColumns: ["id"]
          },
        ]
      }
      v_country_market: {
        Row: {
          accepted_facts: number | null
          accounts: number | null
          accounts_with_dock: number | null
          binding_rule: boolean | null
          chinese_rule_label: string | null
          chinese_rule_level: string | null
          competitor: number | null
          computed_priority: string | null
          country_code: string | null
          dfr_accounts: number | null
          dfr_accounts_with_dock: number | null
          dfr_competitor: number | null
          dfr_dji_not_verified: number | null
          dfr_dji_verified: number | null
          dfr_maker_not_named: number | null
          dji_not_verified: number | null
          dji_verified: number | null
          dji_verified_by_hand: number | null
          eea: boolean | null
          eu: boolean | null
          languages: string[] | null
          maker_not_named: number | null
          name: string | null
          open_dock_tenders: number | null
          police_fire_ban: boolean | null
          priority_override: string | null
          priority_override_at: string | null
          priority_override_by: string | null
          priority_override_reason: string | null
          proposed_facts: number | null
          region: string | null
          rule_version_id: string | null
          ssp_accounts: number | null
          ssp_accounts_with_dock: number | null
          ssp_competitor: number | null
          ssp_dji_not_verified: number | null
          ssp_dji_verified: number | null
          ssp_maker_not_named: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "country_priority_override_by_fkey"
            columns: ["priority_override_by"]
            isOneToOne: false
            referencedRelation: "app_user"
            referencedColumns: ["id"]
          },
        ]
      }
      v_country_resellers: {
        Row: {
          account_id: string | null
          country_code: string | null
          domain: string | null
          name: string | null
          resells_for: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      v_dfr_account_profile: {
        Row: {
          account_id: string | null
          agency_type: string | null
          alias_count: number | null
          anchor_claim_id: string | null
          block_strength: string | null
          candidate_count: number | null
          canonical_name: string | null
          child_count: number | null
          children_best_tier: number | null
          children_dji: number | null
          children_pending: number | null
          claim_count: number | null
          computed_tier: number | null
          country_code: string | null
          created_at: string | null
          crm_systems: string[] | null
          dji_dock_proven: boolean | null
          dock_expansion_claim_id: string | null
          dock_expansion_stage: string | null
          dock_stage: string | null
          dock_stage_anchor_claim_id: string | null
          dock_stage_event_date: string | null
          domain: string | null
          expansion_claim_id: string | null
          expansion_stage: string | null
          fit_override: number | null
          fit_score: number | null
          has_dock: boolean | null
          intent_score: number | null
          kind: string | null
          last_claim_at: string | null
          native_name: string | null
          next_step: string | null
          open_answers: number | null
          owner_user_id: string | null
          parent_account_id: string | null
          parent_dji_dock_proven: boolean | null
          path_in: string | null
          region: string | null
          research_status: string | null
          researched_at: string | null
          score: number | null
          score_breakdown: Json | null
          scored_at: string | null
          scuba_manual: Json | null
          segment: string | null
          size_band: string | null
          stage: string | null
          stage_date_stated: boolean | null
          stage_event_date: string | null
          stage_held_ended: number | null
          stage_seen_date: string | null
          stage_stale: boolean | null
          tier: number | null
          warm_path_strength: string | null
          way_in: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      v_dfr_account_profile_base: {
        Row: {
          account_id: string | null
          agency_type: string | null
          alias_count: number | null
          anchor_claim_id: string | null
          block_strength: string | null
          candidate_count: number | null
          canonical_name: string | null
          child_count: number | null
          children_best_tier: number | null
          children_dji: number | null
          children_pending: number | null
          claim_count: number | null
          computed_tier: number | null
          country_code: string | null
          created_at: string | null
          crm_systems: string[] | null
          dji_dock_proven: boolean | null
          dock_expansion_claim_id: string | null
          dock_expansion_stage: string | null
          dock_stage: string | null
          dock_stage_anchor_claim_id: string | null
          dock_stage_event_date: string | null
          domain: string | null
          expansion_claim_id: string | null
          expansion_stage: string | null
          fit_override: number | null
          kind: string | null
          last_claim_at: string | null
          native_name: string | null
          next_step: string | null
          open_answers: number | null
          owner_user_id: string | null
          parent_account_id: string | null
          parent_dji_dock_proven: boolean | null
          path_in: string | null
          region: string | null
          research_status: string | null
          researched_at: string | null
          score: number | null
          score_breakdown: Json | null
          scored_at: string | null
          scuba_manual: Json | null
          size_band: string | null
          stage: string | null
          stage_date_stated: boolean | null
          stage_event_date: string | null
          stage_held_ended: number | null
          stage_seen_date: string | null
          stage_stale: boolean | null
          tier: number | null
          warm_path_strength: string | null
          way_in: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "account_owner_user_id_fkey"
            columns: ["owner_user_id"]
            isOneToOne: false
            referencedRelation: "app_user"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "account_parent_account_id_fkey"
            columns: ["parent_account_id"]
            isOneToOne: false
            referencedRelation: "account"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "account_parent_account_id_fkey"
            columns: ["parent_account_id"]
            isOneToOne: false
            referencedRelation: "v_account_coverage"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_parent_account_id_fkey"
            columns: ["parent_account_id"]
            isOneToOne: false
            referencedRelation: "v_account_research"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_parent_account_id_fkey"
            columns: ["parent_account_id"]
            isOneToOne: false
            referencedRelation: "v_contact_list"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_parent_account_id_fkey"
            columns: ["parent_account_id"]
            isOneToOne: false
            referencedRelation: "v_country_resellers"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_parent_account_id_fkey"
            columns: ["parent_account_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_base"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_parent_account_id_fkey"
            columns: ["parent_account_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_live"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_parent_account_id_fkey"
            columns: ["parent_account_id"]
            isOneToOne: false
            referencedRelation: "v_event_partners"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_parent_account_id_fkey"
            columns: ["parent_account_id"]
            isOneToOne: false
            referencedRelation: "v_lead_board"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_parent_account_id_fkey"
            columns: ["parent_account_id"]
            isOneToOne: false
            referencedRelation: "v_lead_standing"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_parent_account_id_fkey"
            columns: ["parent_account_id"]
            isOneToOne: false
            referencedRelation: "v_ssp_competitors"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_parent_account_id_fkey"
            columns: ["parent_account_id"]
            isOneToOne: false
            referencedRelation: "v_ssp_competitors"
            referencedColumns: ["competitor_account_id"]
          },
          {
            foreignKeyName: "account_parent_account_id_fkey"
            columns: ["parent_account_id"]
            isOneToOne: false
            referencedRelation: "v_waiver_list"
            referencedColumns: ["account_id"]
          },
        ]
      }
      v_dfr_account_profile_live: {
        Row: {
          account_id: string | null
          agency_type: string | null
          alias_count: number | null
          anchor_claim_id: string | null
          block_strength: string | null
          candidate_count: number | null
          canonical_name: string | null
          child_count: number | null
          children_best_tier: number | null
          children_dji: number | null
          children_pending: number | null
          claim_count: number | null
          computed_tier: number | null
          country_code: string | null
          created_at: string | null
          crm_systems: string[] | null
          dji_dock_proven: boolean | null
          dock_expansion_claim_id: string | null
          dock_expansion_stage: string | null
          dock_stage: string | null
          dock_stage_anchor_claim_id: string | null
          dock_stage_event_date: string | null
          domain: string | null
          expansion_claim_id: string | null
          expansion_stage: string | null
          fit_override: number | null
          fit_score: number | null
          has_dock: boolean | null
          intent_score: number | null
          kind: string | null
          last_claim_at: string | null
          native_name: string | null
          next_step: string | null
          open_answers: number | null
          owner_user_id: string | null
          parent_account_id: string | null
          parent_dji_dock_proven: boolean | null
          path_in: string | null
          region: string | null
          research_status: string | null
          researched_at: string | null
          score: number | null
          score_breakdown: Json | null
          scored_at: string | null
          scuba_manual: Json | null
          size_band: string | null
          stage: string | null
          stage_date_stated: boolean | null
          stage_event_date: string | null
          stage_held_ended: number | null
          stage_seen_date: string | null
          stage_stale: boolean | null
          tier: number | null
          warm_path_strength: string | null
          way_in: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "account_owner_user_id_fkey"
            columns: ["owner_user_id"]
            isOneToOne: false
            referencedRelation: "app_user"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "account_parent_account_id_fkey"
            columns: ["parent_account_id"]
            isOneToOne: false
            referencedRelation: "account"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "account_parent_account_id_fkey"
            columns: ["parent_account_id"]
            isOneToOne: false
            referencedRelation: "v_account_coverage"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_parent_account_id_fkey"
            columns: ["parent_account_id"]
            isOneToOne: false
            referencedRelation: "v_account_research"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_parent_account_id_fkey"
            columns: ["parent_account_id"]
            isOneToOne: false
            referencedRelation: "v_contact_list"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_parent_account_id_fkey"
            columns: ["parent_account_id"]
            isOneToOne: false
            referencedRelation: "v_country_resellers"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_parent_account_id_fkey"
            columns: ["parent_account_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_base"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_parent_account_id_fkey"
            columns: ["parent_account_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_live"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_parent_account_id_fkey"
            columns: ["parent_account_id"]
            isOneToOne: false
            referencedRelation: "v_event_partners"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_parent_account_id_fkey"
            columns: ["parent_account_id"]
            isOneToOne: false
            referencedRelation: "v_lead_board"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_parent_account_id_fkey"
            columns: ["parent_account_id"]
            isOneToOne: false
            referencedRelation: "v_lead_standing"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_parent_account_id_fkey"
            columns: ["parent_account_id"]
            isOneToOne: false
            referencedRelation: "v_ssp_competitors"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "account_parent_account_id_fkey"
            columns: ["parent_account_id"]
            isOneToOne: false
            referencedRelation: "v_ssp_competitors"
            referencedColumns: ["competitor_account_id"]
          },
          {
            foreignKeyName: "account_parent_account_id_fkey"
            columns: ["parent_account_id"]
            isOneToOne: false
            referencedRelation: "v_waiver_list"
            referencedColumns: ["account_id"]
          },
        ]
      }
      v_edition_details: {
        Row: {
          detail_id: string | null
          edition_id: string | null
          field: string | null
          organiser_account_id: string | null
          pending: boolean | null
          source_item_id: string | null
          source_url: string | null
          value: string | null
          words: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "event_edition_detail_edition_id_fkey"
            columns: ["edition_id"]
            isOneToOne: false
            referencedRelation: "event_edition"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_edition_detail_edition_id_fkey"
            columns: ["edition_id"]
            isOneToOne: false
            referencedRelation: "v_contact_list"
            referencedColumns: ["next_edition_id"]
          },
          {
            foreignKeyName: "event_edition_detail_edition_id_fkey"
            columns: ["edition_id"]
            isOneToOne: false
            referencedRelation: "v_event_outcome"
            referencedColumns: ["edition_id"]
          },
          {
            foreignKeyName: "event_edition_detail_edition_id_fkey"
            columns: ["edition_id"]
            isOneToOne: false
            referencedRelation: "v_event_reach"
            referencedColumns: ["latest_edition_id"]
          },
          {
            foreignKeyName: "event_edition_detail_edition_id_fkey"
            columns: ["edition_id"]
            isOneToOne: false
            referencedRelation: "v_event_reach"
            referencedColumns: ["next_edition_id"]
          },
          {
            foreignKeyName: "event_edition_detail_organiser_account_id_fkey"
            columns: ["organiser_account_id"]
            isOneToOne: false
            referencedRelation: "account"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_edition_detail_organiser_account_id_fkey"
            columns: ["organiser_account_id"]
            isOneToOne: false
            referencedRelation: "v_account_coverage"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "event_edition_detail_organiser_account_id_fkey"
            columns: ["organiser_account_id"]
            isOneToOne: false
            referencedRelation: "v_account_research"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "event_edition_detail_organiser_account_id_fkey"
            columns: ["organiser_account_id"]
            isOneToOne: false
            referencedRelation: "v_contact_list"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "event_edition_detail_organiser_account_id_fkey"
            columns: ["organiser_account_id"]
            isOneToOne: false
            referencedRelation: "v_country_resellers"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "event_edition_detail_organiser_account_id_fkey"
            columns: ["organiser_account_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_base"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "event_edition_detail_organiser_account_id_fkey"
            columns: ["organiser_account_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_live"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "event_edition_detail_organiser_account_id_fkey"
            columns: ["organiser_account_id"]
            isOneToOne: false
            referencedRelation: "v_event_partners"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "event_edition_detail_organiser_account_id_fkey"
            columns: ["organiser_account_id"]
            isOneToOne: false
            referencedRelation: "v_lead_board"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "event_edition_detail_organiser_account_id_fkey"
            columns: ["organiser_account_id"]
            isOneToOne: false
            referencedRelation: "v_lead_standing"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "event_edition_detail_organiser_account_id_fkey"
            columns: ["organiser_account_id"]
            isOneToOne: false
            referencedRelation: "v_ssp_competitors"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "event_edition_detail_organiser_account_id_fkey"
            columns: ["organiser_account_id"]
            isOneToOne: false
            referencedRelation: "v_ssp_competitors"
            referencedColumns: ["competitor_account_id"]
          },
          {
            foreignKeyName: "event_edition_detail_organiser_account_id_fkey"
            columns: ["organiser_account_id"]
            isOneToOne: false
            referencedRelation: "v_waiver_list"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "event_edition_detail_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: false
            referencedRelation: "source_item"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_edition_detail_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: false
            referencedRelation: "v_ai_reader_queue"
            referencedColumns: ["source_item_id"]
          },
          {
            foreignKeyName: "event_edition_detail_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: false
            referencedRelation: "v_hidden_pages"
            referencedColumns: ["source_item_id"]
          },
          {
            foreignKeyName: "event_edition_detail_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: false
            referencedRelation: "v_saved_pages"
            referencedColumns: ["source_item_id"]
          },
          {
            foreignKeyName: "event_edition_detail_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: false
            referencedRelation: "v_unread_pages"
            referencedColumns: ["source_item_id"]
          },
        ]
      }
      v_edition_size: {
        Row: {
          basis: string | null
          bound: string | null
          edition_id: string | null
          figure_id: string | null
          metric: string | null
          pending: boolean | null
          source_item_id: string | null
          source_url: string | null
          unit: string | null
          value: number | null
          words: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "event_edition_figure_edition_id_fkey"
            columns: ["edition_id"]
            isOneToOne: false
            referencedRelation: "event_edition"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_edition_figure_edition_id_fkey"
            columns: ["edition_id"]
            isOneToOne: false
            referencedRelation: "v_contact_list"
            referencedColumns: ["next_edition_id"]
          },
          {
            foreignKeyName: "event_edition_figure_edition_id_fkey"
            columns: ["edition_id"]
            isOneToOne: false
            referencedRelation: "v_event_outcome"
            referencedColumns: ["edition_id"]
          },
          {
            foreignKeyName: "event_edition_figure_edition_id_fkey"
            columns: ["edition_id"]
            isOneToOne: false
            referencedRelation: "v_event_reach"
            referencedColumns: ["latest_edition_id"]
          },
          {
            foreignKeyName: "event_edition_figure_edition_id_fkey"
            columns: ["edition_id"]
            isOneToOne: false
            referencedRelation: "v_event_reach"
            referencedColumns: ["next_edition_id"]
          },
          {
            foreignKeyName: "event_edition_figure_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: false
            referencedRelation: "source_item"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_edition_figure_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: false
            referencedRelation: "v_ai_reader_queue"
            referencedColumns: ["source_item_id"]
          },
          {
            foreignKeyName: "event_edition_figure_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: false
            referencedRelation: "v_hidden_pages"
            referencedColumns: ["source_item_id"]
          },
          {
            foreignKeyName: "event_edition_figure_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: false
            referencedRelation: "v_saved_pages"
            referencedColumns: ["source_item_id"]
          },
          {
            foreignKeyName: "event_edition_figure_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: false
            referencedRelation: "v_unread_pages"
            referencedColumns: ["source_item_id"]
          },
        ]
      }
      v_event_accounts: {
        Row: {
          account_id: string | null
          account_name: string | null
          created_at: string | null
          edition_id: string | null
          edition_label: string | null
          edition_status: string | null
          has_open_deal: boolean | null
          has_open_lead: boolean | null
          is_champion: boolean | null
          is_customer: boolean | null
          is_secura_crm: boolean | null
          pending: boolean | null
          person_id: string | null
          person_name: string | null
          role: string | null
          series_id: string | null
          series_name: string | null
          start_date: string | null
          tier: number | null
          usual_month: number | null
          via: string | null
          year: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "event_edition_series_id_fkey"
            columns: ["series_id"]
            isOneToOne: false
            referencedRelation: "event_series"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_edition_series_id_fkey"
            columns: ["series_id"]
            isOneToOne: false
            referencedRelation: "v_contact_list"
            referencedColumns: ["next_series_id"]
          },
          {
            foreignKeyName: "event_edition_series_id_fkey"
            columns: ["series_id"]
            isOneToOne: false
            referencedRelation: "v_event_reach"
            referencedColumns: ["series_id"]
          },
          {
            foreignKeyName: "event_edition_series_id_fkey"
            columns: ["series_id"]
            isOneToOne: false
            referencedRelation: "v_event_series_segments"
            referencedColumns: ["series_id"]
          },
        ]
      }
      v_event_outcome: {
        Row: {
          accounts_met: number | null
          activity_since: number | null
          attending: boolean | null
          cost: number | null
          currency: string | null
          decision: string | null
          edition_id: string | null
          ended_on: string | null
          event_over: boolean | null
          inbound_requests: number | null
          kind: string | null
          meetings_held: number | null
          series_id: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "event_edition_series_id_fkey"
            columns: ["series_id"]
            isOneToOne: false
            referencedRelation: "event_series"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_edition_series_id_fkey"
            columns: ["series_id"]
            isOneToOne: false
            referencedRelation: "v_contact_list"
            referencedColumns: ["next_series_id"]
          },
          {
            foreignKeyName: "event_edition_series_id_fkey"
            columns: ["series_id"]
            isOneToOne: false
            referencedRelation: "v_event_reach"
            referencedColumns: ["series_id"]
          },
          {
            foreignKeyName: "event_edition_series_id_fkey"
            columns: ["series_id"]
            isOneToOne: false
            referencedRelation: "v_event_series_segments"
            referencedColumns: ["series_id"]
          },
        ]
      }
      v_event_partners: {
        Row: {
          account_id: string | null
          city: string | null
          edition_id: string | null
          edition_label: string | null
          edition_status: string | null
          end_date: string | null
          is_priority: boolean | null
          partner_id: string | null
          partner_name: string | null
          partner_type: string | null
          person_id: string | null
          person_name: string | null
          review_status: string | null
          role: string | null
          row_id: string | null
          series_id: string | null
          series_name: string | null
          source_item_id: string | null
          start_date: string | null
          via: string | null
          words: string | null
          year: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "event_edition_series_id_fkey"
            columns: ["series_id"]
            isOneToOne: false
            referencedRelation: "event_series"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_edition_series_id_fkey"
            columns: ["series_id"]
            isOneToOne: false
            referencedRelation: "v_contact_list"
            referencedColumns: ["next_series_id"]
          },
          {
            foreignKeyName: "event_edition_series_id_fkey"
            columns: ["series_id"]
            isOneToOne: false
            referencedRelation: "v_event_reach"
            referencedColumns: ["series_id"]
          },
          {
            foreignKeyName: "event_edition_series_id_fkey"
            columns: ["series_id"]
            isOneToOne: false
            referencedRelation: "v_event_series_segments"
            referencedColumns: ["series_id"]
          },
        ]
      }
      v_event_reach: {
        Row: {
          accounts: number | null
          cadence: string | null
          champions: number | null
          customers: number | null
          editions: number | null
          latest_edition_id: string | null
          latest_label: string | null
          latest_start: string | null
          latest_year: number | null
          leads: number | null
          name: string | null
          next_edition_id: string | null
          next_label: string | null
          next_start: string | null
          next_status: string | null
          next_year: number | null
          partners: number | null
          pending: number | null
          people: number | null
          series_id: string | null
          target_accounts: number | null
          tier1_champions: number | null
          usual_city: string | null
          usual_country_code: string | null
          usual_month: number | null
          website: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      v_event_series_segments: {
        Row: {
          from_accounts: string[] | null
          segments: string[] | null
          series_id: string | null
          set_by_hand: boolean | null
        }
        ComputedFields: never
        Relationships: []
      }
      v_feed_health: {
        Row: {
          account_id: string | null
          account_name: string | null
          budget_month: number | null
          budget_run: number | null
          cadence_days: number | null
          cooldown_until: string | null
          cost_month_usd: number | null
          country: string | null
          enabled: boolean | null
          failing_since: string | null
          feed_id: string | null
          kind: string | null
          lane: string | null
          language: string | null
          last_reasons: string[] | null
          last_rows_in: number | null
          last_rows_out: number | null
          last_run_at: string | null
          last_run_error: string | null
          last_run_started_at: string | null
          last_run_status: string | null
          last_stop_reason: string | null
          name: string | null
          pages_month: number | null
          pages_noise: number | null
          pages_total: number | null
          pages_unreadable: number | null
          pages_week: number | null
          pages_with_facts: number | null
          runs_month: number | null
          source_url: string | null
          strikes: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "feed_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "account"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "feed_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_account_coverage"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "feed_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_account_research"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "feed_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_contact_list"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "feed_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_country_resellers"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "feed_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_base"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "feed_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_live"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "feed_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_event_partners"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "feed_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_lead_board"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "feed_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_lead_standing"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "feed_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_ssp_competitors"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "feed_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_ssp_competitors"
            referencedColumns: ["competitor_account_id"]
          },
          {
            foreignKeyName: "feed_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_waiver_list"
            referencedColumns: ["account_id"]
          },
        ]
      }
      v_hidden_pages: {
        Row: {
          account_hint_id: string | null
          account_hint_name: string | null
          decided_at: string | null
          feed_id: string | null
          feed_name: string | null
          fetched_at: string | null
          judge_reason: string | null
          judge_score: number | null
          language: string | null
          publish_date: string | null
          publisher: string | null
          readable: boolean | null
          readable_note: string | null
          source_item_id: string | null
          status: string | null
          tier: string | null
          title: string | null
          url: string | null
          word_sort: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "feed_hit_account_hint_id_fkey"
            columns: ["account_hint_id"]
            isOneToOne: false
            referencedRelation: "account"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "feed_hit_account_hint_id_fkey"
            columns: ["account_hint_id"]
            isOneToOne: false
            referencedRelation: "v_account_coverage"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "feed_hit_account_hint_id_fkey"
            columns: ["account_hint_id"]
            isOneToOne: false
            referencedRelation: "v_account_research"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "feed_hit_account_hint_id_fkey"
            columns: ["account_hint_id"]
            isOneToOne: false
            referencedRelation: "v_contact_list"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "feed_hit_account_hint_id_fkey"
            columns: ["account_hint_id"]
            isOneToOne: false
            referencedRelation: "v_country_resellers"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "feed_hit_account_hint_id_fkey"
            columns: ["account_hint_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_base"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "feed_hit_account_hint_id_fkey"
            columns: ["account_hint_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_live"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "feed_hit_account_hint_id_fkey"
            columns: ["account_hint_id"]
            isOneToOne: false
            referencedRelation: "v_event_partners"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "feed_hit_account_hint_id_fkey"
            columns: ["account_hint_id"]
            isOneToOne: false
            referencedRelation: "v_lead_board"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "feed_hit_account_hint_id_fkey"
            columns: ["account_hint_id"]
            isOneToOne: false
            referencedRelation: "v_lead_standing"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "feed_hit_account_hint_id_fkey"
            columns: ["account_hint_id"]
            isOneToOne: false
            referencedRelation: "v_ssp_competitors"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "feed_hit_account_hint_id_fkey"
            columns: ["account_hint_id"]
            isOneToOne: false
            referencedRelation: "v_ssp_competitors"
            referencedColumns: ["competitor_account_id"]
          },
          {
            foreignKeyName: "feed_hit_account_hint_id_fkey"
            columns: ["account_hint_id"]
            isOneToOne: false
            referencedRelation: "v_waiver_list"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "feed_hit_feed_id_fkey"
            columns: ["feed_id"]
            isOneToOne: false
            referencedRelation: "feed"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "feed_hit_feed_id_fkey"
            columns: ["feed_id"]
            isOneToOne: false
            referencedRelation: "v_feed_health"
            referencedColumns: ["feed_id"]
          },
        ]
      }
      v_import_batch: {
        Row: {
          added: number | null
          approved_at: string | null
          approved_by: string | null
          created_at: string | null
          file_name: string | null
          id: string | null
          import_kind: string | null
          invalid: number | null
          linked: number | null
          open_matched: number | null
          open_new: number | null
          open_review: number | null
          row_count: number | null
          skipped: number | null
          status: string | null
          unchecked: number | null
          uploaded_by: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "import_batch_approved_by_fkey"
            columns: ["approved_by"]
            isOneToOne: false
            referencedRelation: "app_user"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "import_batch_uploaded_by_fkey"
            columns: ["uploaded_by"]
            isOneToOne: false
            referencedRelation: "app_user"
            referencedColumns: ["id"]
          },
        ]
      }
      v_import_row: {
        Row: {
          account_id: string | null
          account_name: string | null
          agency_type: string | null
          batch_id: string | null
          block_strength: string | null
          blocked_by_id: string | null
          country_code: string | null
          decided_at: string | null
          decided_by: string | null
          decision_reason: string | null
          error: string | null
          id: string | null
          match_account_id: string | null
          match_kind: string | null
          match_name: string | null
          match_score: number | null
          name: string | null
          parent_account_id: string | null
          parent_account_name: string | null
          parent_name: string | null
          parsed: Json | null
          preview_state: string | null
          raw: Json | null
          row_number: number | null
          status: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "import_row_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "account"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "import_row_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_account_coverage"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "import_row_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_account_research"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "import_row_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_contact_list"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "import_row_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_country_resellers"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "import_row_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_base"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "import_row_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_live"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "import_row_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_event_partners"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "import_row_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_lead_board"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "import_row_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_lead_standing"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "import_row_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_ssp_competitors"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "import_row_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_ssp_competitors"
            referencedColumns: ["competitor_account_id"]
          },
          {
            foreignKeyName: "import_row_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_waiver_list"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "import_row_batch_id_fkey"
            columns: ["batch_id"]
            isOneToOne: false
            referencedRelation: "import_batch"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "import_row_batch_id_fkey"
            columns: ["batch_id"]
            isOneToOne: false
            referencedRelation: "v_import_batch"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "import_row_blocked_by_id_fkey"
            columns: ["blocked_by_id"]
            isOneToOne: false
            referencedRelation: "block_list"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "import_row_blocked_by_id_fkey"
            columns: ["blocked_by_id"]
            isOneToOne: false
            referencedRelation: "v_came_back"
            referencedColumns: ["block_id"]
          },
          {
            foreignKeyName: "import_row_decided_by_fkey"
            columns: ["decided_by"]
            isOneToOne: false
            referencedRelation: "app_user"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "import_row_match_account_id_fkey"
            columns: ["match_account_id"]
            isOneToOne: false
            referencedRelation: "account"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "import_row_match_account_id_fkey"
            columns: ["match_account_id"]
            isOneToOne: false
            referencedRelation: "v_account_coverage"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "import_row_match_account_id_fkey"
            columns: ["match_account_id"]
            isOneToOne: false
            referencedRelation: "v_account_research"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "import_row_match_account_id_fkey"
            columns: ["match_account_id"]
            isOneToOne: false
            referencedRelation: "v_contact_list"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "import_row_match_account_id_fkey"
            columns: ["match_account_id"]
            isOneToOne: false
            referencedRelation: "v_country_resellers"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "import_row_match_account_id_fkey"
            columns: ["match_account_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_base"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "import_row_match_account_id_fkey"
            columns: ["match_account_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_live"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "import_row_match_account_id_fkey"
            columns: ["match_account_id"]
            isOneToOne: false
            referencedRelation: "v_event_partners"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "import_row_match_account_id_fkey"
            columns: ["match_account_id"]
            isOneToOne: false
            referencedRelation: "v_lead_board"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "import_row_match_account_id_fkey"
            columns: ["match_account_id"]
            isOneToOne: false
            referencedRelation: "v_lead_standing"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "import_row_match_account_id_fkey"
            columns: ["match_account_id"]
            isOneToOne: false
            referencedRelation: "v_ssp_competitors"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "import_row_match_account_id_fkey"
            columns: ["match_account_id"]
            isOneToOne: false
            referencedRelation: "v_ssp_competitors"
            referencedColumns: ["competitor_account_id"]
          },
          {
            foreignKeyName: "import_row_match_account_id_fkey"
            columns: ["match_account_id"]
            isOneToOne: false
            referencedRelation: "v_waiver_list"
            referencedColumns: ["account_id"]
          },
        ]
      }
      v_lead_board: {
        Row: {
          account_id: string | null
          account_name: string | null
          agency_type: string | null
          approachable_contacts: number | null
          board_column: string | null
          country_code: string | null
          deal_crm_name: string | null
          deal_crm_status: string | null
          deal_crm_system: string | null
          disqualified_at: string | null
          disqualify_reason: string | null
          dock_claim_id: string | null
          in_campaign: boolean | null
          lead_id: string | null
          lead_state: string | null
          lead_status: string | null
          missing: string[] | null
          owner_user_id: string | null
          qualified_at: string | null
          score: number | null
          segment: string | null
          tier: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "account_owner_user_id_fkey"
            columns: ["owner_user_id"]
            isOneToOne: false
            referencedRelation: "app_user"
            referencedColumns: ["id"]
          },
        ]
      }
      v_lead_standing: {
        Row: {
          account_id: string | null
          account_name: string | null
          agency_type: string | null
          approachable_contacts: number | null
          board_column: string | null
          country_code: string | null
          deal_crm_name: string | null
          deal_crm_status: string | null
          deal_crm_system: string | null
          disqualified_at: string | null
          disqualify_reason: string | null
          dock_claim_id: string | null
          in_campaign: boolean | null
          lead_id: string | null
          lead_state: string | null
          lead_status: string | null
          missing: string[] | null
          owner_user_id: string | null
          qualified_at: string | null
          score: number | null
          segment: string | null
          tier: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "account_owner_user_id_fkey"
            columns: ["owner_user_id"]
            isOneToOne: false
            referencedRelation: "app_user"
            referencedColumns: ["id"]
          },
        ]
      }
      v_pending_names: {
        Row: {
          agency_type: string | null
          best_score: number | null
          country: string | null
          domain: string | null
          first_seen_at: string | null
          has_candidate: boolean | null
          last_seen_at: string | null
          mention_ids: string[] | null
          mentions: number | null
          name_en: string | null
          name_key: string | null
          parked: number | null
          parked_questions: string | null
          raw_text: string | null
          source_item_ids: string[] | null
        }
        ComputedFields: never
        Relationships: []
      }
      v_person_last_contact: {
        Row: {
          last_emailed_on: string | null
          last_touched_on: string | null
          person_id: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "outreach_touch_person_id_fkey"
            columns: ["person_id"]
            isOneToOne: false
            referencedRelation: "person"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "outreach_touch_person_id_fkey"
            columns: ["person_id"]
            isOneToOne: false
            referencedRelation: "v_contact_list"
            referencedColumns: ["person_id"]
          },
        ]
      }
      v_resolve_queue: {
        Row: {
          context: Json | null
          created_at: string | null
          entity_kind: string | null
          import_row_id: string | null
          match_score: number | null
          mention_id: string | null
          raw_text: string | null
          resolution: string | null
          source_item_id: string | null
          source_publisher: string | null
          source_title: string | null
          source_url: string | null
          text_prefix: string | null
          text_suffix: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "mention_import_row_id_fkey"
            columns: ["import_row_id"]
            isOneToOne: false
            referencedRelation: "import_row"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mention_import_row_id_fkey"
            columns: ["import_row_id"]
            isOneToOne: false
            referencedRelation: "v_import_row"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mention_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: false
            referencedRelation: "source_item"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mention_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: false
            referencedRelation: "v_ai_reader_queue"
            referencedColumns: ["source_item_id"]
          },
          {
            foreignKeyName: "mention_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: false
            referencedRelation: "v_hidden_pages"
            referencedColumns: ["source_item_id"]
          },
          {
            foreignKeyName: "mention_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: false
            referencedRelation: "v_saved_pages"
            referencedColumns: ["source_item_id"]
          },
          {
            foreignKeyName: "mention_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: false
            referencedRelation: "v_unread_pages"
            referencedColumns: ["source_item_id"]
          },
        ]
      }
      v_review_queue: {
        Row: {
          account_id: string | null
          canonical_name: string | null
          country_code: string | null
          crm_systems: string[] | null
          flagged_answers: number | null
          lead_answers: number | null
          newest_at: string | null
          oldest_at: string | null
          open_answers: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "research_answer_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "account"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "research_answer_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_account_coverage"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "research_answer_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_account_research"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "research_answer_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_contact_list"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "research_answer_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_country_resellers"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "research_answer_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_base"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "research_answer_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_live"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "research_answer_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_event_partners"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "research_answer_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_lead_board"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "research_answer_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_lead_standing"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "research_answer_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_ssp_competitors"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "research_answer_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_ssp_competitors"
            referencedColumns: ["competitor_account_id"]
          },
          {
            foreignKeyName: "research_answer_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_waiver_list"
            referencedColumns: ["account_id"]
          },
        ]
      }
      v_saved_pages: {
        Row: {
          derivation: string | null
          evidence_count: number | null
          fetched_at: string | null
          is_primary_publisher: boolean | null
          language: string | null
          mention_count: number | null
          origin_item_id: string | null
          publish_date: string | null
          publisher: string | null
          source_item_id: string | null
          tier: string | null
          title: string | null
          url: string | null
        }
        ComputedFields: never
        Insert: {
          derivation?: string | null
          evidence_count?: never
          fetched_at?: string | null
          is_primary_publisher?: boolean | null
          language?: string | null
          mention_count?: never
          origin_item_id?: string | null
          publish_date?: string | null
          publisher?: string | null
          source_item_id?: string | null
          tier?: string | null
          title?: string | null
          url?: string | null
        }
        Update: {
          derivation?: string | null
          evidence_count?: never
          fetched_at?: string | null
          is_primary_publisher?: boolean | null
          language?: string | null
          mention_count?: never
          origin_item_id?: string | null
          publish_date?: string | null
          publisher?: string | null
          source_item_id?: string | null
          tier?: string | null
          title?: string | null
          url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "source_item_origin_item_id_fkey"
            columns: ["origin_item_id"]
            isOneToOne: false
            referencedRelation: "source_item"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "source_item_origin_item_id_fkey"
            columns: ["origin_item_id"]
            isOneToOne: false
            referencedRelation: "v_ai_reader_queue"
            referencedColumns: ["source_item_id"]
          },
          {
            foreignKeyName: "source_item_origin_item_id_fkey"
            columns: ["origin_item_id"]
            isOneToOne: false
            referencedRelation: "v_hidden_pages"
            referencedColumns: ["source_item_id"]
          },
          {
            foreignKeyName: "source_item_origin_item_id_fkey"
            columns: ["origin_item_id"]
            isOneToOne: false
            referencedRelation: "v_saved_pages"
            referencedColumns: ["source_item_id"]
          },
          {
            foreignKeyName: "source_item_origin_item_id_fkey"
            columns: ["origin_item_id"]
            isOneToOne: false
            referencedRelation: "v_unread_pages"
            referencedColumns: ["source_item_id"]
          },
        ]
      }
      v_signal: {
        Row: {
          account_id: string | null
          account_name: string | null
          agency_type: string | null
          bid_id: string | null
          bid_stage: string | null
          claim_id: string | null
          country_code: string | null
          detail: Json | null
          occurred_at: string | null
          party_name: string | null
          priority: boolean | null
          priority_rule: string | null
          quote: string | null
          register_record_id: string | null
          review_state: string | null
          reviewed: boolean | null
          segment: string | null
          signal_key: string | null
          signal_type: string | null
          source_item_id: string | null
          source_kind: string | null
          title: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      v_signal_live: {
        Row: {
          account_id: string | null
          account_name: string | null
          agency_type: string | null
          bid_id: string | null
          bid_stage: string | null
          claim_id: string | null
          country_code: string | null
          detail: Json | null
          occurred_at: string | null
          party_name: string | null
          priority: boolean | null
          priority_rule: string | null
          quote: string | null
          register_record_id: string | null
          review_state: string | null
          reviewed: boolean | null
          signal_key: string | null
          signal_type: string | null
          source_item_id: string | null
          source_kind: string | null
          title: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      v_signal_queue: {
        Row: {
          account_name: string | null
          age_days: number | null
          claim_id: string | null
          claim_type: string | null
          confidence: string | null
          contradicting_count: number | null
          created_at: string | null
          date_precision: string | null
          disputed: boolean | null
          due_date: string | null
          event_date: string | null
          evidence_count: number | null
          has_ai_evidence: boolean | null
          is_manual: boolean | null
          next_action: string | null
          owner_user_id: string | null
          person_name: string | null
          program: string | null
          stage: string | null
          status: string | null
          subject_account_id: string | null
          subject_person_id: string | null
          supporting_origins: number | null
          value: Json | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "claim_owner_user_id_fkey"
            columns: ["owner_user_id"]
            isOneToOne: false
            referencedRelation: "app_user"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "claim_subject_account_id_fkey"
            columns: ["subject_account_id"]
            isOneToOne: false
            referencedRelation: "account"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "claim_subject_account_id_fkey"
            columns: ["subject_account_id"]
            isOneToOne: false
            referencedRelation: "v_account_coverage"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "claim_subject_account_id_fkey"
            columns: ["subject_account_id"]
            isOneToOne: false
            referencedRelation: "v_account_research"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "claim_subject_account_id_fkey"
            columns: ["subject_account_id"]
            isOneToOne: false
            referencedRelation: "v_contact_list"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "claim_subject_account_id_fkey"
            columns: ["subject_account_id"]
            isOneToOne: false
            referencedRelation: "v_country_resellers"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "claim_subject_account_id_fkey"
            columns: ["subject_account_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_base"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "claim_subject_account_id_fkey"
            columns: ["subject_account_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_live"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "claim_subject_account_id_fkey"
            columns: ["subject_account_id"]
            isOneToOne: false
            referencedRelation: "v_event_partners"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "claim_subject_account_id_fkey"
            columns: ["subject_account_id"]
            isOneToOne: false
            referencedRelation: "v_lead_board"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "claim_subject_account_id_fkey"
            columns: ["subject_account_id"]
            isOneToOne: false
            referencedRelation: "v_lead_standing"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "claim_subject_account_id_fkey"
            columns: ["subject_account_id"]
            isOneToOne: false
            referencedRelation: "v_ssp_competitors"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "claim_subject_account_id_fkey"
            columns: ["subject_account_id"]
            isOneToOne: false
            referencedRelation: "v_ssp_competitors"
            referencedColumns: ["competitor_account_id"]
          },
          {
            foreignKeyName: "claim_subject_account_id_fkey"
            columns: ["subject_account_id"]
            isOneToOne: false
            referencedRelation: "v_waiver_list"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "claim_subject_person_id_fkey"
            columns: ["subject_person_id"]
            isOneToOne: false
            referencedRelation: "person"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "claim_subject_person_id_fkey"
            columns: ["subject_person_id"]
            isOneToOne: false
            referencedRelation: "v_contact_list"
            referencedColumns: ["person_id"]
          },
        ]
      }
      v_source_tree: {
        Row: {
          account_id: string | null
          applies_to: Json | null
          cadence_days: number | null
          country: string | null
          enabled: boolean | null
          feed_id: string | null
          kind: string | null
          lane: string | null
          last_run_at: string | null
          level: string | null
          name: string | null
          notify: string | null
          pages_read: number | null
          pages_with_facts: number | null
          row_kind: string | null
          schedule: string | null
          source_url: string | null
          sources: number | null
          status: string | null
          trust: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      v_ssp_competitors: {
        Row: {
          account_id: string | null
          competitor_account_id: string | null
          competitor_name: string | null
          country_code: string | null
          is_dji: boolean | null
          proof_claim_id: string | null
          reason: string | null
          strength: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      v_stale_records: {
        Row: {
          account_id: string | null
          kind: string | null
          label: string | null
          person_id: string | null
          ref_id: string | null
          since: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      v_suppression_effective: {
        Row: {
          account_id: string | null
          email: string | null
          email_hash: string | null
          expires_at: string | null
          reason: string | null
          suppression_id: string | null
        }
        ComputedFields: never
        Insert: {
          account_id?: string | null
          email?: never
          email_hash?: string | null
          expires_at?: string | null
          reason?: string | null
          suppression_id?: string | null
        }
        Update: {
          account_id?: string | null
          email?: never
          email_hash?: string | null
          expires_at?: string | null
          reason?: string | null
          suppression_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "suppression_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "account"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "suppression_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_account_coverage"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "suppression_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_account_research"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "suppression_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_contact_list"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "suppression_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_country_resellers"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "suppression_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_base"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "suppression_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_live"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "suppression_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_event_partners"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "suppression_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_lead_board"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "suppression_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_lead_standing"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "suppression_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_ssp_competitors"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "suppression_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_ssp_competitors"
            referencedColumns: ["competitor_account_id"]
          },
          {
            foreignKeyName: "suppression_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "v_waiver_list"
            referencedColumns: ["account_id"]
          },
        ]
      }
      v_tender_list: {
        Row: {
          account_id: string | null
          account_name: string | null
          amount: number | null
          awarded_on: string | null
          bid_deadline: string | null
          bid_id: string | null
          bid_owner_id: string | null
          bid_stage: string | null
          buyer_name: string | null
          contract_end: string | null
          country: string | null
          cpv_codes: string[] | null
          crm_systems: string[] | null
          currency: string | null
          deadline_at: string | null
          dock_words: Json | null
          feed_id: string | null
          first_seen_at: string | null
          id: string | null
          judge_reason: string | null
          judge_score: number | null
          language: string | null
          lifecycle: string | null
          mention_id: string | null
          name_status: string | null
          notice_type: string | null
          parsed_by: string | null
          published_on: string | null
          reference: string | null
          register: string | null
          source_item_id: string | null
          supplier_names: string[] | null
          tier: number | null
          title: string | null
          title_en: string | null
          triage_status: string | null
          url: string | null
          word_sort: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "bid_owner_id_fkey"
            columns: ["bid_owner_id"]
            isOneToOne: false
            referencedRelation: "app_user"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "register_record_feed_id_fkey"
            columns: ["feed_id"]
            isOneToOne: false
            referencedRelation: "feed"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "register_record_feed_id_fkey"
            columns: ["feed_id"]
            isOneToOne: false
            referencedRelation: "v_feed_health"
            referencedColumns: ["feed_id"]
          },
          {
            foreignKeyName: "register_record_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: true
            referencedRelation: "source_item"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "register_record_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: true
            referencedRelation: "v_ai_reader_queue"
            referencedColumns: ["source_item_id"]
          },
          {
            foreignKeyName: "register_record_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: true
            referencedRelation: "v_hidden_pages"
            referencedColumns: ["source_item_id"]
          },
          {
            foreignKeyName: "register_record_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: true
            referencedRelation: "v_saved_pages"
            referencedColumns: ["source_item_id"]
          },
          {
            foreignKeyName: "register_record_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: true
            referencedRelation: "v_unread_pages"
            referencedColumns: ["source_item_id"]
          },
        ]
      }
      v_unread_pages: {
        Row: {
          account_hint_id: string | null
          account_hint_name: string | null
          feed_id: string | null
          feed_name: string | null
          fetched_at: string | null
          judge_reason: string | null
          judge_score: number | null
          language: string | null
          publish_date: string | null
          publisher: string | null
          readable: boolean | null
          readable_note: string | null
          source_item_id: string | null
          tier: string | null
          title: string | null
          url: string | null
          word_sort: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "feed_hit_account_hint_id_fkey"
            columns: ["account_hint_id"]
            isOneToOne: false
            referencedRelation: "account"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "feed_hit_account_hint_id_fkey"
            columns: ["account_hint_id"]
            isOneToOne: false
            referencedRelation: "v_account_coverage"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "feed_hit_account_hint_id_fkey"
            columns: ["account_hint_id"]
            isOneToOne: false
            referencedRelation: "v_account_research"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "feed_hit_account_hint_id_fkey"
            columns: ["account_hint_id"]
            isOneToOne: false
            referencedRelation: "v_contact_list"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "feed_hit_account_hint_id_fkey"
            columns: ["account_hint_id"]
            isOneToOne: false
            referencedRelation: "v_country_resellers"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "feed_hit_account_hint_id_fkey"
            columns: ["account_hint_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_base"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "feed_hit_account_hint_id_fkey"
            columns: ["account_hint_id"]
            isOneToOne: false
            referencedRelation: "v_dfr_account_profile_live"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "feed_hit_account_hint_id_fkey"
            columns: ["account_hint_id"]
            isOneToOne: false
            referencedRelation: "v_event_partners"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "feed_hit_account_hint_id_fkey"
            columns: ["account_hint_id"]
            isOneToOne: false
            referencedRelation: "v_lead_board"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "feed_hit_account_hint_id_fkey"
            columns: ["account_hint_id"]
            isOneToOne: false
            referencedRelation: "v_lead_standing"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "feed_hit_account_hint_id_fkey"
            columns: ["account_hint_id"]
            isOneToOne: false
            referencedRelation: "v_ssp_competitors"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "feed_hit_account_hint_id_fkey"
            columns: ["account_hint_id"]
            isOneToOne: false
            referencedRelation: "v_ssp_competitors"
            referencedColumns: ["competitor_account_id"]
          },
          {
            foreignKeyName: "feed_hit_account_hint_id_fkey"
            columns: ["account_hint_id"]
            isOneToOne: false
            referencedRelation: "v_waiver_list"
            referencedColumns: ["account_id"]
          },
          {
            foreignKeyName: "feed_hit_feed_id_fkey"
            columns: ["feed_id"]
            isOneToOne: false
            referencedRelation: "feed"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "feed_hit_feed_id_fkey"
            columns: ["feed_id"]
            isOneToOne: false
            referencedRelation: "v_feed_health"
            referencedColumns: ["feed_id"]
          },
        ]
      }
      v_unreadable_page: {
        Row: {
          country: string | null
          feed_id: string | null
          feed_name: string | null
          readable_note: string | null
          source_item_id: string | null
          title: string | null
          updated_at: string | null
          url: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "feed_hit_feed_id_fkey"
            columns: ["feed_id"]
            isOneToOne: false
            referencedRelation: "feed"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "feed_hit_feed_id_fkey"
            columns: ["feed_id"]
            isOneToOne: false
            referencedRelation: "v_feed_health"
            referencedColumns: ["feed_id"]
          },
          {
            foreignKeyName: "page_triage_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: true
            referencedRelation: "source_item"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "page_triage_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: true
            referencedRelation: "v_ai_reader_queue"
            referencedColumns: ["source_item_id"]
          },
          {
            foreignKeyName: "page_triage_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: true
            referencedRelation: "v_hidden_pages"
            referencedColumns: ["source_item_id"]
          },
          {
            foreignKeyName: "page_triage_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: true
            referencedRelation: "v_saved_pages"
            referencedColumns: ["source_item_id"]
          },
          {
            foreignKeyName: "page_triage_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: true
            referencedRelation: "v_unread_pages"
            referencedColumns: ["source_item_id"]
          },
        ]
      }
      v_waiver_list: {
        Row: {
          account_id: string | null
          account_name: string | null
          country: string | null
          crm_systems: string[] | null
          dock_words: Json | null
          expires_on: string | null
          feed_id: string | null
          first_seen_at: string | null
          id: string | null
          issued_on: string | null
          mention_id: string | null
          name_status: string | null
          operator_name: string | null
          parsed_by: string | null
          reference: string | null
          register: string | null
          source_item_id: string | null
          tier: number | null
          title: string | null
          triage_status: string | null
          url: string | null
          waiver_sections: string[] | null
          way_in: string | null
          word_sort: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "register_record_feed_id_fkey"
            columns: ["feed_id"]
            isOneToOne: false
            referencedRelation: "feed"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "register_record_feed_id_fkey"
            columns: ["feed_id"]
            isOneToOne: false
            referencedRelation: "v_feed_health"
            referencedColumns: ["feed_id"]
          },
          {
            foreignKeyName: "register_record_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: true
            referencedRelation: "source_item"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "register_record_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: true
            referencedRelation: "v_ai_reader_queue"
            referencedColumns: ["source_item_id"]
          },
          {
            foreignKeyName: "register_record_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: true
            referencedRelation: "v_hidden_pages"
            referencedColumns: ["source_item_id"]
          },
          {
            foreignKeyName: "register_record_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: true
            referencedRelation: "v_saved_pages"
            referencedColumns: ["source_item_id"]
          },
          {
            foreignKeyName: "register_record_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: true
            referencedRelation: "v_unread_pages"
            referencedColumns: ["source_item_id"]
          },
        ]
      }
    }
    Functions: {
      aa_settle_batch: { Args: { p_batch_id: string }; Returns: undefined }
      aa_undo_item: {
        Args: {
          p_batch_id: string
          p_kind: string
          p_reason: string
          p_ref_id: string
          p_strict: boolean
        }
        Returns: string
      }
      account_countries: { Args: Record<PropertyKey, never>; Returns: string[] }
      account_overview: {
        Args: { p_show_blocked?: boolean; p_show_crm?: boolean }
        Returns: Json
      }
      account_view_counts: {
        Args: {
          p_country?: string
          p_exclude_kinds?: string[]
          p_hidden_crm?: string[]
          p_segment?: string
        }
        Returns: {
          all_accounts: number
          dock: number
          flytforce: number
          tier1: number
          tier2: number
        }[]
      }
      accounts_by_ids: {
        Args: { p_ids: string[] }
        Returns: {
          account_id: string | null
          agency_type: string | null
          alias_count: number | null
          anchor_claim_id: string | null
          block_strength: string | null
          candidate_count: number | null
          canonical_name: string | null
          child_count: number | null
          children_best_tier: number | null
          children_dji: number | null
          children_pending: number | null
          claim_count: number | null
          computed_tier: number | null
          country_code: string | null
          created_at: string | null
          crm_systems: string[] | null
          dji_dock_proven: boolean | null
          dock_expansion_claim_id: string | null
          dock_expansion_stage: string | null
          dock_stage: string | null
          dock_stage_anchor_claim_id: string | null
          dock_stage_event_date: string | null
          domain: string | null
          expansion_claim_id: string | null
          expansion_stage: string | null
          fit_override: number | null
          kind: string | null
          last_claim_at: string | null
          native_name: string | null
          next_step: string | null
          open_answers: number | null
          owner_user_id: string | null
          parent_account_id: string | null
          parent_dji_dock_proven: boolean | null
          path_in: string | null
          region: string | null
          research_status: string | null
          researched_at: string | null
          score: number | null
          score_breakdown: Json | null
          scored_at: string | null
          scuba_manual: Json | null
          size_band: string | null
          stage: string | null
          stage_date_stated: boolean | null
          stage_event_date: string | null
          stage_held_ended: number | null
          stage_seen_date: string | null
          stage_stale: boolean | null
          tier: number | null
          warm_path_strength: string | null
          way_in: string | null
        }[]
        SetofOptions: {
          from: "*"
          to: "v_dfr_account_profile_base"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      add_appearance: {
        Args: {
          p_edition_id: string
          p_evidence_claim_id?: string
          p_person_id: string
          p_review_status?: string
          p_role: string
          p_source_item_id?: string
          p_topic?: string
          p_words?: string
        }
        Returns: string
      }
      add_contact: {
        Args: {
          p_account_id: string
          p_basis_claim_id?: string
          p_person_id: string
          p_reason?: string
          p_research_answer_id?: string
          p_status: string
        }
        Returns: string
      }
      add_edition_detail: {
        Args: {
          p_edition_id: string
          p_field: string
          p_organiser_account_id?: string
          p_review_status?: string
          p_source_item_id: string
          p_value: string
          p_words: string
        }
        Returns: string
      }
      add_edition_figure: {
        Args: {
          p_basis: string
          p_bound: string
          p_edition_id: string
          p_metric: string
          p_review_status?: string
          p_source_item_id: string
          p_unit?: string
          p_value: number
          p_words: string
        }
        Returns: string
      }
      add_employment: {
        Args: {
          p_account_id: string
          p_last_verified_at?: string
          p_person_id: string
          p_start_date?: string
          p_title?: string
          p_title_native?: string
          p_unit?: string
          p_verified_by_claim_id?: string
        }
        Returns: string
      }
      add_event_meeting: {
        Args: {
          p_account_id?: string
          p_edition_id: string
          p_goal?: string
          p_meet_at?: string
          p_owner_user_id?: string
          p_person_id: string
        }
        Returns: string
      }
      add_event_presence: {
        Args: {
          p_account_id: string
          p_edition_id: string
          p_review_status?: string
          p_role: string
          p_source_item_id: string
          p_words: string
        }
        Returns: string
      }
      add_event_session: {
        Args: {
          p_edition_id: string
          p_session_date?: string
          p_source_item_id: string
          p_title: string
          p_topics: string[]
          p_track?: string
          p_words: string
        }
        Returns: string
      }
      add_evidence: {
        Args: {
          p_captured_via?: string
          p_claim_id: string
          p_quote: string
          p_quote_prefix?: string
          p_quote_suffix?: string
          p_quote_translation?: string
          p_source_item_id: string
          p_stance?: string
        }
        Returns: string
      }
      add_framework: {
        Args: {
          p_captured_via?: string
          p_country: string
          p_holder_account_id: string
          p_holders: string
          p_name: string
          p_quote: string
          p_source_item_id: string
          p_term: string
          p_value: string
          p_who_can_buy: string
        }
        Returns: string
      }
      add_import_rows: {
        Args: { p_batch_id: string; p_rows: Json }
        Returns: number
      }
      add_membership: {
        Args: {
          p_community_id: string
          p_evidence_claim_id?: string
          p_person_id: string
          p_role?: string
          p_since?: string
        }
        Returns: string
      }
      add_mention: {
        Args: {
          p_context?: Json
          p_entity_kind: string
          p_import_row_id?: string
          p_raw_text: string
          p_source_item_id?: string
          p_text_prefix?: string
          p_text_suffix?: string
        }
        Returns: {
          match_score: number
          mention_id: string
          resolution: string
          resolved_id: string
        }[]
      }
      add_partner: {
        Args: {
          p_account_id: string
          p_crm_link_id?: string
          p_notes?: string
          p_partner_type: string
          p_region?: string
          p_website_item_id?: string
        }
        Returns: string
      }
      add_person_email: {
        Args: { p_email: string; p_person_id: string; p_status?: string }
        Returns: string
      }
      add_program_member: {
        Args: {
          p_claim_id: string
          p_member: string
          p_program_account: string
          p_reason?: string
        }
        Returns: string
      }
      add_session_speaker: {
        Args: {
          p_account_id?: string
          p_full_name: string
          p_organisation?: string
          p_person_id?: string
          p_role: string
          p_session_id: string
          p_source_item_id: string
          p_title?: string
          p_words: string
        }
        Returns: string
      }
      add_source_item: {
        Args: {
          p_capture_kind?: string
          p_captured_from?: string
          p_content_hash: string
          p_file_path?: string
          p_file_type?: string
          p_is_primary_publisher?: boolean
          p_language?: string
          p_normalized_url: string
          p_parent_item_id?: string
          p_publish_date?: string
          p_publisher?: string
          p_snapshot_path?: string
          p_source_id?: string
          p_tier: string
          p_title?: string
          p_url: string
        }
        Returns: {
          created: boolean
          item_id: string
        }[]
      }
      add_suppression: {
        Args: {
          p_account_id?: string
          p_email?: string
          p_expiry_days?: number
          p_note?: string
          p_reason?: string
          p_source?: string
          p_verified_at?: string
        }
        Returns: string
      }
      adopt_pending_mentions: {
        Args: { p_account_id: string; p_country?: string; p_raw_text: string }
        Returns: number
      }
      advance_bid: {
        Args: {
          p_bid_id: string
          p_note?: string
          p_reason?: string
          p_stage: string
        }
        Returns: undefined
      }
      agency_type_counts: {
        Args: { p_country: string }
        Returns: {
          accounts: number
          agency_type: string
        }[]
      }
      ai_enabled: {
        Args: { p_source_id?: string; p_step: string }
        Returns: boolean
      }
      ai_run_add_step: {
        Args: {
          p_cost_usd?: number
          p_input: string
          p_result_count: number
          p_run_id: string
          p_saved_item_ids?: string[]
          p_skipped?: Json
          p_step_no: number
          p_tool: string
          p_why_next?: string
        }
        Returns: string
      }
      ai_run_begin: {
        Args: {
          p_account_id?: string
          p_goal?: string
          p_model: string
          p_params?: Json
          p_prompt_version_id: string
          p_source_item_id?: string
          p_step: string
          p_trigger?: string
        }
        Returns: string
      }
      ai_run_finish: {
        Args: {
          p_cost_usd?: number
          p_dropped?: Json
          p_error?: string
          p_proposals_created?: number
          p_run_id: string
          p_status: string
          p_tokens_in?: number
          p_tokens_out?: number
        }
        Returns: undefined
      }
      ai_usage: { Args: Record<PropertyKey, never>; Returns: Json }
      allowed_email_domain: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      approve_import_rows: {
        Args: { p_batch_id: string; p_limit?: number; p_row_ids?: string[] }
        Returns: {
          added: number
          matched: number
          remaining: number
          to_review: number
        }[]
      }
      approve_rank_ladder: { Args: { p_ladder_id: string }; Returns: undefined }
      archive_social_post: {
        Args: { p_archived?: boolean; p_id: string }
        Returns: undefined
      }
      attach_bid_document: {
        Args: {
          p_bid_id: string
          p_file_name: string
          p_file_path: string
          p_file_type: string
          p_size_bytes: number
        }
        Returns: string
      }
      attach_social_media: {
        Args: {
          p_file_name: string
          p_file_path: string
          p_file_type: string
          p_post_id: string
          p_size_bytes: number
        }
        Returns: string
      }
      authorize: { Args: { requested_permission: string }; Returns: boolean }
      auto_accept_email: { Args: Record<PropertyKey, never>; Returns: string }
      begin_accept_batch: {
        Args: { p_account_id: string; p_run_ref?: string }
        Returns: string
      }
      bid_can_move: { Args: { p_from: string; p_to: string }; Returns: boolean }
      block_hit_count: { Args: { p_block_id: string }; Returns: undefined }
      block_thing: {
        Args: {
          p_account_id?: string
          p_country?: string
          p_entity_kind?: string
          p_note?: string
          p_person_id?: string
          p_reason: string
          p_strength: string
          p_target_kind: string
          p_text?: string
        }
        Returns: string
      }
      cancel_invite: { Args: { p_invite_id: string }; Returns: undefined }
      chat_save: {
        Args: {
          p_context: Json
          p_cost_usd?: number
          p_messages: Json
          p_thread_id: string
          p_title: string
          p_tool_calls?: number
        }
        Returns: undefined
      }
      check_import_rows: {
        Args: { p_batch_id: string; p_limit?: number }
        Returns: number
      }
      cleanup_archive_claim: {
        Args: { p_claim_id: string; p_dry?: boolean; p_reason?: string }
        Returns: Json
      }
      cleanup_archive_evidence: {
        Args: {
          p_dry?: boolean
          p_evidence_id: string
          p_reason?: string
          p_rule: string
        }
        Returns: Json
      }
      cleanup_gate: {
        Args: { p_dry: boolean; p_reason: string }
        Returns: undefined
      }
      cleanup_held: {
        Args: { p_claim_id: string; p_fields: string[] }
        Returns: string
      }
      cleanup_live_claim: {
        Args: { p_claim_id: string }
        Returns: {
          accept_batch_id: string | null
          claim_key: string | null
          claim_type: string
          confidence: string
          confidence_override: string | null
          confidence_rule_version: string | null
          created_at: string
          created_by: string | null
          date_precision: string | null
          date_quote: string | null
          date_source_item_id: string | null
          disputed: boolean
          due_date: string | null
          event_date: string | null
          id: string
          locked_fields: string[]
          next_action: string | null
          owner_user_id: string | null
          program: string
          stage: string | null
          status: string
          subject_account_id: string | null
          subject_person_id: string | null
          updated_at: string
          value: NonNullable<Json>
        }
        SetofOptions: {
          from: "*"
          to: "claim"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      cleanup_merge_claims: {
        Args: {
          p_dry?: boolean
          p_loser: string
          p_reason?: string
          p_winner: string
        }
        Returns: Json
      }
      cleanup_recompute_labels: {
        Args: { p_dry?: boolean; p_reason?: string }
        Returns: Json
      }
      cleanup_refuse_held: {
        Args: { p_claim_id: string; p_fields: string[] }
        Returns: undefined
      }
      cleanup_set_claim_date: {
        Args: {
          p_claim_id: string
          p_date_precision: string
          p_date_quote: string
          p_dry?: boolean
          p_event_date: string
          p_reason?: string
          p_source_item_id: string
        }
        Returns: Json
      }
      cleanup_set_dock_vendor: {
        Args: {
          p_claim_id: string
          p_dry?: boolean
          p_reason?: string
          p_vendor: string
        }
        Returns: Json
      }
      cleanup_split_claim: {
        Args: {
          p_claim_id: string
          p_date_precision?: string
          p_date_quote?: string
          p_date_source_item_id?: string
          p_dry?: boolean
          p_event_date?: string
          p_evidence_ids: string[]
          p_reason?: string
          p_stage?: string
          p_value?: Json
        }
        Returns: Json
      }
      confidence_label_of: {
        Args: {
          p_best_con: number
          p_best_sup: number
          p_strong_needed: number
          p_sup_primary: number
          p_sup_strong: number
        }
        Returns: string
      }
      confirm_crm_link: {
        Args: { p_account_id: string; p_link_id: string }
        Returns: undefined
      }
      confirm_register_terms: {
        Args: { p_feed_id: string; p_note: string }
        Returns: undefined
      }
      contact_has_proof: {
        Args: { p_account_id: string; p_person_id: string }
        Returns: string
      }
      contact_list_summary: {
        Args: { p_country?: string; p_segment?: string }
        Returns: Json
      }
      correct_crm_record_tiers: {
        Args: { p_dry?: boolean; p_reason?: string }
        Returns: Json
      }
      correct_source_items: {
        Args: { p_dry?: boolean; p_examples?: number; p_reason?: string }
        Returns: Json
      }
      correct_source_items_run: {
        Args: { p_dry: boolean; p_examples?: number; p_reason: string }
        Returns: Json
      }
      count_refused_website: { Args: { p_url: string }; Returns: undefined }
      create_account: {
        Args: {
          p_canonical_name: string
          p_country_code?: string
          p_domain?: string
          p_import_row_id?: string
          p_kind: string
          p_mention_id?: string
          p_native_name?: string
          p_parent_account_id?: string
          p_reason?: string
          p_region?: string
        }
        Returns: string
      }
      create_accounts_from_mentions: {
        Args: { p_reason?: string; p_rows: Json }
        Returns: {
          account_id: string
          detail: string
          mention_id: string
          outcome: string
        }[]
      }
      create_bid: {
        Args: { p_note?: string; p_register_record_id: string }
        Returns: string
      }
      create_brief: {
        Args: {
          p_answers?: Json
          p_due_date?: string
          p_lead_id: string
          p_next_action?: string
          p_owner_user_id?: string
          p_path_type?: string
          p_trigger_claim_id?: string
        }
        Returns: string
      }
      create_champion: {
        Args: {
          p_agency_account_id: string
          p_buying_role?: string
          p_champion_role?: string
          p_evidence_claim_id: string
          p_person_id: string
        }
        Returns: string
      }
      create_claim: {
        Args: {
          p_claim_type: string
          p_date_precision?: string
          p_due_date?: string
          p_event_date?: string
          p_next_action?: string
          p_owner_user_id?: string
          p_program?: string
          p_stage?: string
          p_subject_account_id?: string
          p_subject_person_id?: string
          p_value?: Json
        }
        Returns: string
      }
      create_community: {
        Args: {
          p_name: string
          p_platform?: string
          p_type?: string
          p_url?: string
        }
        Returns: string
      }
      create_edition: {
        Args: {
          p_city?: string
          p_country_code?: string
          p_edition_label: string
          p_end_date?: string
          p_mention_id?: string
          p_series_id: string
          p_start_date?: string
          p_status?: string
          p_url?: string
          p_year?: number
        }
        Returns: string
      }
      create_event_series: {
        Args: {
          p_aliases?: string[]
          p_cadence?: string
          p_event_type?: string
          p_name: string
          p_usual_city?: string
          p_usual_country_code?: string
          p_usual_month?: number
          p_website?: string
        }
        Returns: string
      }
      create_feed: {
        Args: {
          p_account_id?: string
          p_applies_to?: Json
          p_budget_month?: number
          p_budget_run?: number
          p_cadence_days?: number
          p_country?: string
          p_enabled?: boolean
          p_kind: string
          p_lane: string
          p_language?: string
          p_level?: string
          p_name: string
          p_note?: string
          p_notify?: string
          p_schedule?: string
          p_source_url?: string
          p_trust?: string
        }
        Returns: string
      }
      create_import_batch: {
        Args: {
          p_column_map?: Json
          p_file_name: string
          p_import_kind?: string
        }
        Returns: string
      }
      create_mcp_api_key: {
        Args: {
          p_expires_at?: string
          p_key_hash: string
          p_key_prefix: string
          p_name: string
        }
        Returns: string
      }
      create_person: {
        Args: {
          p_country_code?: string
          p_full_name: string
          p_import_row_id?: string
          p_linkedin_url?: string
          p_mention_id?: string
          p_native_name?: string
          p_reason?: string
        }
        Returns: string
      }
      create_prompt_version: {
        Args: {
          p_body: string
          p_model?: string
          p_note?: string
          p_step: string
        }
        Returns: string
      }
      create_social_pillar: {
        Args: { p_color: string; p_name: string }
        Returns: string
      }
      create_social_post: {
        Args: { p_pillar_id: string; p_title: string }
        Returns: string
      }
      create_social_slots: { Args: { p_slots: Json }; Returns: number }
      crm_match_params: { Args: Record<PropertyKey, never>; Returns: Json }
      crm_name_key: {
        Args: { p_name: string; p_params: Json }
        Returns: string
      }
      current_accept_batch: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      custom_access_token_hook: { Args: { event: Json }; Returns: Json }
      data_check_params: {
        Args: Record<PropertyKey, never>
        Returns: {
          params: Json
          rule_version_id: string
        }[]
      }
      data_check_sql: { Args: { p_key: string }; Returns: string }
      data_check_store: {
        Args: {
          p_count: number
          p_error: string
          p_key: string
          p_rule: string
          p_sample: Json
        }
        Returns: undefined
      }
      decide_answer: {
        Args: {
          p_answer_id: string
          p_claim_id?: string
          p_reason?: string
          p_reason_note?: string
          p_status: string
        }
        Returns: undefined
      }
      decide_block_hit: {
        Args: { p_decision: string; p_hit_id: string }
        Returns: undefined
      }
      decide_country_fact: {
        Args: {
          p_covers_police_fire?: boolean
          p_decision: string
          p_id: string
          p_note?: string
          p_reason?: string
        }
        Returns: undefined
      }
      decide_framework: {
        Args: { p_decision: string; p_id: string; p_reason?: string }
        Returns: undefined
      }
      decide_import_row: {
        Args: {
          p_account_id?: string
          p_decision: string
          p_reason?: string
          p_row_id: string
        }
        Returns: string
      }
      delete_social_media: { Args: { p_id: string }; Returns: string }
      delete_social_post: { Args: { p_id: string }; Returns: Json }
      delete_view: { Args: { p_id: string }; Returns: undefined }
      detect_account_changes: {
        Args: { p_priority?: Json; p_run_id: string }
        Returns: number
      }
      discard_import_batch: {
        Args: { p_batch_id: string; p_reason?: string }
        Returns: undefined
      }
      dismiss_mention: {
        Args: { p_mention_id: string; p_reason?: string }
        Returns: undefined
      }
      dismiss_warm_path: {
        Args: { p_path_id: string; p_reason: string }
        Returns: undefined
      }
      disqualify_account: {
        Args: { p_account_id: string; p_note?: string; p_reason: string }
        Returns: string
      }
      disqualify_lead: {
        Args: { p_lead_id: string; p_note?: string; p_reason: string }
        Returns: undefined
      }
      enable_account_watches: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      end_employment: {
        Args: { p_employment_id: string; p_end_date: string; p_reason?: string }
        Returns: undefined
      }
      end_program_member: {
        Args: { p_id: string; p_reason: string; p_until: string }
        Returns: undefined
      }
      end_suppression: {
        Args: { p_id: string; p_reason: string }
        Returns: undefined
      }
      event_row_decided: {
        Args: { p_id: string; p_table: string }
        Returns: boolean
      }
      f_block_domain: { Args: { p_text: string }; Returns: string }
      f_block_norm: { Args: { p_text: string }; Returns: string }
      f_unaccent: { Args: { "": string }; Returns: string }
      feed_run_begin: {
        Args: { p_feed_id: string; p_stale_minutes?: number }
        Returns: {
          outcome: string
          run_id: string
        }[]
      }
      feed_run_finish: {
        Args: {
          p_cooldown_until?: string
          p_cost_usd?: number
          p_error?: string
          p_failing_since?: string
          p_keep_due?: boolean
          p_last_alert_at?: string
          p_last_reasons?: string[]
          p_read_from?: string
          p_rows_in?: number
          p_rows_out?: number
          p_run_id: string
          p_status: string
          p_stop_reason?: string
          p_strikes?: number
        }
        Returns: undefined
      }
      feed_schedule_cadence: {
        Args: { p_current: number; p_schedule: string }
        Returns: number
      }
      find_mention_block: {
        Args: {
          p_country?: string
          p_entity_kind: string
          p_raw_text: string
          p_target: string
        }
        Returns: {
          block_id: string
          strength: string
        }[]
      }
      find_website_block: {
        Args: { p_url: string }
        Returns: {
          block_id: string
          strength: string
        }[]
      }
      finish_accept_batch: { Args: { p_batch_id: string }; Returns: number }
      follow_person_mention: {
        Args: { p_mention_id: string; p_person_id: string }
        Returns: number
      }
      future_intent_parity: {
        Args: { p_limit?: number; p_offset?: number }
        Returns: {
          evidence_id: string
          new_answer: boolean
          old_answer: boolean
        }[]
      }
      future_intent_pattern: { Args: { p_phrases: string[] }; Returns: string }
      future_intent_text: { Args: { p_text: string }; Returns: string }
      gmail_auto_link_thread: {
        Args: {
          p_account_id: string
          p_gmail_thread_id: string
          p_person_id: string
          p_subject: string
          p_user_id: string
        }
        Returns: string
      }
      gmail_disconnect: { Args: { p_user_id: string }; Returns: undefined }
      gmail_link_thread: {
        Args: { p_fields: Json; p_gmail_thread_id: string; p_source?: string }
        Returns: string
      }
      gmail_record_sync: {
        Args: { p_error?: string; p_last_pickup?: string; p_user_id: string }
        Returns: undefined
      }
      gmail_save_connection: {
        Args: {
          p_email: string
          p_refresh_token_enc: string
          p_user_id: string
        }
        Returns: undefined
      }
      gmail_set_auto_pickup: { Args: { p_on: boolean }; Returns: undefined }
      gmail_sync_thread: {
        Args: { p_messages: Json; p_subject?: string; p_thread_id: string }
        Returns: number
      }
      gmail_unlink_thread: {
        Args: { p_id: string; p_reason?: string; p_source?: string }
        Returns: number
      }
      has_future_intent_words: {
        Args: { p_phrases: string[]; p_text: string }
        Returns: boolean
      }
      has_future_intent_words_v1: {
        Args: { p_phrases: string[]; p_text: string }
        Returns: boolean
      }
      host_suffixes: { Args: { p_host: string }; Returns: string[] }
      import_find_parent: {
        Args: { p_country: string; p_name: string }
        Returns: string
      }
      import_finish_batch: { Args: { p_batch_id: string }; Returns: undefined }
      import_match_row: { Args: { p_row_id: string }; Returns: string }
      invite_member: {
        Args: { p_email: string; p_role: string }
        Returns: string
      }
      is_auto_accept_user: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      is_eu_eea: { Args: { p_country: string }; Returns: boolean }
      is_service_role: { Args: Record<PropertyKey, never>; Returns: boolean }
      job_begin: {
        Args: {
          p_dead_minutes?: number
          p_job: string
          p_stale_minutes?: number
        }
        Returns: {
          outcome: string
          run_id: string
        }[]
      }
      job_check_date: { Args: { p_claim_id: string }; Returns: string }
      job_finish: {
        Args: {
          p_error?: string
          p_rows_in?: number
          p_rows_out?: number
          p_run_id: string
          p_status: string
        }
        Returns: undefined
      }
      job_heartbeat: { Args: { p_run_id: string }; Returns: boolean }
      keep_accept_batch: { Args: { p_batch_id: string }; Returns: number }
      keep_accept_item: {
        Args: { p_batch_id: string; p_kind: string; p_ref_id: string }
        Returns: undefined
      }
      keep_all_for_account: { Args: { p_account_id: string }; Returns: number }
      keep_edition_details: { Args: { p_ids: string[] }; Returns: number }
      keep_edition_figures: { Args: { p_ids: string[] }; Returns: number }
      keep_event_rows: {
        Args: { p_appearance_ids?: string[]; p_presence_ids?: string[] }
        Returns: number
      }
      lead_dock_problem: { Args: { p_claim_id: string }; Returns: string }
      lead_gate: {
        Args: {
          p_account_id: string
          p_champion_id: string
          p_dock_claim_id: string
        }
        Returns: undefined
      }
      lead_state_counts: {
        Args: { p_country?: string; p_exclude?: string[]; p_segment?: string }
        Returns: {
          lead_state: string
          n: number
        }[]
      }
      link_appearance_proof: {
        Args: { p_appearance_id: string; p_claim_id: string }
        Returns: undefined
      }
      link_crm_from_mentions: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      link_mention: {
        Args: {
          p_add_alias?: boolean
          p_mention_id: string
          p_target_id: string
        }
        Returns: undefined
      }
      log_mcp_request: {
        Args: {
          p_input: string
          p_key_id: string
          p_ms: number
          p_ok: boolean
          p_rows: number
          p_tool: string
          p_user_id: string
        }
        Returns: undefined
      }
      mark_champion_lost: {
        Args: { p_champion_id: string; p_reason: string }
        Returns: undefined
      }
      mark_crm_links_gone: {
        Args: { p_crm_system: string; p_started: string }
        Returns: number
      }
      mark_notifications_read: { Args: { p_ids?: string[] }; Returns: number }
      mark_prompt_reviewed: {
        Args: { p_id: string; p_note?: string }
        Returns: undefined
      }
      mark_social_post_posted: {
        Args: { p_id: string; p_linkedin_url?: string; p_posted_on?: string }
        Returns: undefined
      }
      match_crm_links: {
        Args: {
          p_all?: boolean
          p_before?: string
          p_crm_system: string
          p_max?: number
        }
        Returns: Json
      }
      merge_account: {
        Args: { p_loser: string; p_reason: string; p_winner: string }
        Returns: undefined
      }
      merge_claim: {
        Args: { p_loser: string; p_reason?: string; p_winner: string }
        Returns: undefined
      }
      merge_coverage: {
        Args: Record<PropertyKey, never>
        Returns: {
          col: string
          handled: boolean
          handler: string
          kind: string
          ref: string
          tbl: string
        }[]
      }
      merge_note: {
        Args: {
          p_id: string
          p_loser: string
          p_reason: string
          p_table: string
          p_winner: string
        }
        Returns: undefined
      }
      merge_person: {
        Args: { p_loser: string; p_reason: string; p_winner: string }
        Returns: undefined
      }
      move_person: {
        Args: {
          p_end_date: string
          p_from_employment_id: string
          p_new_account_id: string
          p_start_date?: string
          p_title?: string
          p_title_native?: string
          p_unit?: string
        }
        Returns: string
      }
      nav_counts: { Args: Record<PropertyKey, never>; Returns: Json }
      nav_counts_live: { Args: Record<PropertyKey, never>; Returns: Json }
      outreach_add_accounts: {
        Args: {
          p_account_ids: string[]
          p_qualified_on?: string
          p_source?: string
        }
        Returns: number
      }
      outreach_clean_about: {
        Args: { p_account_id: string; p_ids: string[] }
        Returns: string[]
      }
      outreach_close_account: {
        Args: {
          p_account_id: string
          p_note?: string
          p_reason: string
          p_source?: string
        }
        Returns: undefined
      }
      outreach_end_route: {
        Args: { p_id: string; p_reason: string; p_source?: string }
        Returns: undefined
      }
      outreach_finish_next_step: {
        Args: {
          p_account_id: string
          p_mode: string
          p_source?: string
          p_touch_id?: string
        }
        Returns: undefined
      }
      outreach_guard: { Args: { p_source: string }; Returns: undefined }
      outreach_has_outbound: {
        Args: { p_account_id: string }
        Returns: boolean
      }
      outreach_live_account: { Args: { p_account_id: string }; Returns: string }
      outreach_live_person: { Args: { p_person_id: string }; Returns: string }
      outreach_mark_handled: {
        Args: { p_account_id: string; p_source?: string }
        Returns: number
      }
      outreach_mark_sent: {
        Args: { p_account_ids: string[]; p_source: string }
        Returns: undefined
      }
      outreach_remove_account: {
        Args: { p_account_id: string; p_reason: string; p_source?: string }
        Returns: undefined
      }
      outreach_reopen_account: {
        Args: { p_account_id: string; p_source?: string }
        Returns: undefined
      }
      outreach_save_contact_details: {
        Args: {
          p_notes: string
          p_person_id: string
          p_source?: string
          p_work_phone: string
        }
        Returns: undefined
      }
      outreach_save_next_step: {
        Args: {
          p_account_id: string
          p_action: string
          p_due_on: string
          p_owner_name?: string
          p_owner_user_id?: string
          p_source?: string
        }
        Returns: string
      }
      outreach_save_route: {
        Args: {
          p_from_account_id: string
          p_note?: string
          p_route_type?: string
          p_source?: string
          p_to_account_id: string
        }
        Returns: string
      }
      outreach_save_touch: {
        Args: { p_fields: Json; p_id: string; p_source?: string }
        Returns: string
      }
      outreach_set_stage: {
        Args: {
          p_account_id: string
          p_meeting_on?: string
          p_reason?: string
          p_source?: string
          p_stage: string
        }
        Returns: undefined
      }
      outreach_track_account: {
        Args: { p_account_id: string; p_qualified_on: string; p_source: string }
        Returns: boolean
      }
      outreach_update_account: {
        Args: { p_account_id: string; p_fields: Json; p_source?: string }
        Returns: undefined
      }
      outreach_void_touch: {
        Args: { p_id: string; p_reason: string; p_source?: string }
        Returns: undefined
      }
      pick_up_social_post: { Args: { p_id: string }; Returns: undefined }
      promote_champion: {
        Args: { p_champion_id: string; p_reason: string }
        Returns: undefined
      }
      propose_answer: {
        Args: {
          p_account_id: string
          p_ai_run_id?: string
          p_field: string
          p_group_key?: string
          p_mention_id?: string
          p_origin: string
          p_person_id?: string
          p_person_mention_id?: string
          p_question: string
          p_quote_end: number
          p_quote_start: number
          p_source_item_id: string
          p_value: Json
          p_verifier_note?: string
          p_verifier_verdict?: string
          p_words: string
          p_words_en?: string
        }
        Returns: string
      }
      propose_country_fact: {
        Args: {
          p_captured_via?: string
          p_country: string
          p_covers_police_fire?: boolean
          p_fact: string
          p_label: string
          p_means_for_us: string
          p_quote: string
          p_rule_level?: string
          p_section: string
          p_source_item_id: string
          p_who_decides?: string
        }
        Returns: string
      }
      qualify_lead: {
        Args: {
          p_account_id: string
          p_champion_id: string
          p_dock_claim_id: string
          p_note?: string
        }
        Returns: string
      }
      raise_ai_alert: {
        Args: {
          p_detail: Json
          p_job_run_id?: string
          p_key: string
          p_kind: string
          p_scope: string
        }
        Returns: string
      }
      recompute_confidence: { Args: { p_claim_id: string }; Returns: undefined }
      record_auto_accept_looks: {
        Args: { p_job_run_id?: string; p_kind: string; p_looks: Json }
        Returns: number
      }
      record_compliance_signoff: {
        Args: {
          p_document: string
          p_region: string
          p_signed_by: string
          p_signed_on: string
        }
        Returns: string
      }
      record_data_check: {
        Args: {
          p_error?: string
          p_key: string
          p_row_count: number
          p_sample: Json
        }
        Returns: undefined
      }
      record_feed_hit: {
        Args: {
          p_account_hint_id?: string
          p_feed_id: string
          p_job_run_id?: string
          p_readable?: boolean
          p_readable_note?: string
          p_source_item_id: string
          p_word_sort?: string
        }
        Returns: boolean
      }
      record_judge_score: {
        Args: {
          p_prompt_version: string
          p_reason: string
          p_score: number
          p_source_item_id: string
        }
        Returns: undefined
      }
      record_market_report: {
        Args: {
          p_changes_md?: string
          p_covers: string
          p_name: string
          p_status: string
          p_storage_path?: string
        }
        Returns: string
      }
      record_page_media: {
        Args: { p_media: Json; p_source_item_id: string }
        Returns: number
      }
      record_prompt_eval: {
        Args: { p_id: string; p_score: Json }
        Returns: undefined
      }
      record_register_item: {
        Args: {
          p_feed_id: string
          p_fields: Json
          p_kind: string
          p_parsed_by?: string
          p_register: string
          p_source_item_id: string
        }
        Returns: string
      }
      record_social_buffer_draft: {
        Args: { p_buffer_post_id: string; p_id: string }
        Returns: undefined
      }
      record_social_buffer_status: {
        Args: {
          p_error?: string
          p_id: string
          p_linkedin_url?: string
          p_status: string
        }
        Returns: undefined
      }
      refresh_account_profile: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      refresh_read_model: { Args: { p_force?: boolean }; Returns: string }
      refresh_warm_paths: {
        Args: {
          p_paths: Json
          p_rule_version_id?: string
          p_target_account_id: string
        }
        Returns: Json
      }
      reject_crm_link: {
        Args: { p_account_id: string; p_link_id: string }
        Returns: undefined
      }
      rekey_ai_answer_groups: { Args: { p_dry?: boolean }; Returns: Json }
      rekey_ai_answer_groups_run: { Args: { p_dry: boolean }; Returns: Json }
      remove_evidence: {
        Args: { p_evidence_id: string; p_reason: string }
        Returns: undefined
      }
      remove_social_media: { Args: { p_id: string }; Returns: undefined }
      remove_social_slot: { Args: { p_id: string }; Returns: undefined }
      rename_event_series: {
        Args: {
          p_name: string
          p_reason: string
          p_series_id: string
          p_source_item_id?: string
        }
        Returns: undefined
      }
      repoint_parked_answers: {
        Args: { p_account_id: string; p_mention_id: string }
        Returns: number
      }
      require_permission: { Args: { p_permission: string }; Returns: undefined }
      reset_series_segments: {
        Args: { p_series_id: string }
        Returns: undefined
      }
      resolve_ai_alert: {
        Args: { p_id: string; p_note?: string }
        Returns: undefined
      }
      resolve_mcp_api_key: {
        Args: { p_key_hash: string }
        Returns: {
          email: string
          key_id: string
          role: string
          user_id: string
        }[]
      }
      resort_page_triage: {
        Args: { p_items: Json; p_reason: string; p_rule_version: number }
        Returns: number
      }
      retire_prompt_version: {
        Args: { p_id: string; p_reason?: string }
        Returns: undefined
      }
      retire_rank_ladder: {
        Args: { p_ladder_id: string; p_reason?: string }
        Returns: undefined
      }
      review_counts: { Args: { p_country?: string }; Returns: Json }
      revoke_mcp_api_key: {
        Args: { p_id: string; p_reason?: string }
        Returns: undefined
      }
      rls_report: {
        Args: Record<PropertyKey, never>
        Returns: {
          anon_privileges: string[]
          policy_roles: string[]
          relkind: string
          relname: string
          rls_enabled: boolean
        }[]
      }
      rule_param_int: {
        Args: { p_default: number; p_key: string; p_rule: string }
        Returns: number
      }
      run_data_check: {
        Args: { p_key: string; p_params?: Json }
        Returns: number
      }
      save_account_score: {
        Args: {
          p_account_id: string
          p_breakdown: Json
          p_fit: number
          p_intent: number
          p_rule_version_id: string
        }
        Returns: Json
      }
      save_agent_skill: {
        Args: {
          p_body_md: string
          p_description: string
          p_live?: boolean
          p_name: string
          p_origin: string
          p_reason?: string
          p_source_url?: string
        }
        Returns: string
      }
      save_ai_text: {
        Args: {
          p_ai_run_id: string
          p_cited: string[]
          p_fields: Json
          p_input_hash: string
          p_key: string
          p_kind: string
          p_prompt_version_id?: string
        }
        Returns: undefined
      }
      save_crm_record: {
        Args: {
          p_account_id: string
          p_captured_from?: string
          p_content_hash: string
          p_crm_company_id: string
          p_crm_deal_id: string
          p_crm_record_id: string
          p_crm_system: string
          p_language?: string
          p_record_kind: string
          p_record_type: string
          p_recorded_at: string
          p_snapshot_path: string
          p_title: string
        }
        Returns: {
          created: boolean
          item_id: string
        }[]
      }
      save_kundli_doc: {
        Args: {
          p_account_id: string
          p_ai_run_id?: string
          p_body_md: string
          p_model?: string
          p_playbook?: string
          p_prompt_version?: string
          p_source_item_ids?: string[]
        }
        Returns: string
      }
      save_page_translation: {
        Args: {
          p_ai_run_id?: string
          p_cost_usd?: number
          p_model?: string
          p_source_item_id: string
          p_text: string
        }
        Returns: undefined
      }
      save_rank_ladder: {
        Args: {
          p_agency_type: string
          p_country_code: string
          p_ladder_id: string
          p_name: string
          p_notes?: string
          p_sources?: string[]
          p_steps: Json
        }
        Returns: string
      }
      save_text_translations: {
        Args: { p_ai_run_id?: string; p_model?: string; p_rows: Json }
        Returns: number
      }
      save_view: {
        Args: {
          p_filters: Json
          p_name: string
          p_page: string
          p_shared?: boolean
        }
        Returns: string
      }
      search_chunk_replace: {
        Args: { p_chunks: Json; p_entity_id: string; p_entity_kind: string }
        Returns: number
      }
      search_chunk_replace_many: { Args: { p_items: Json }; Returns: number }
      search_chunk_set_embeddings: {
        Args: { p_embed_model: string; p_rows: Json }
        Returns: number
      }
      search_chunks: {
        Args: {
          p_embedding?: string
          p_filters?: Json
          p_full_text_weight?: number
          p_k?: number
          p_query: string
          p_rrf_k?: number
          p_semantic_weight?: number
        }
        Returns: {
          account_id: string
          chunk_no: number
          country: string
          entity_id: string
          entity_kind: string
          id: string
          language: string
          published_on: string
          score: number
          source_item_id: string
          status: string
          text: string
          title: string
        }[]
      }
      search_index_set_cursor: {
        Args: { p_cursor_at: string; p_entity_kind: string; p_rows: number }
        Returns: undefined
      }
      seed_prompt_version: {
        Args: { p_body: string; p_model?: string; p_step: string }
        Returns: string
      }
      set_account_owner: {
        Args: {
          p_account_ids: string[]
          p_owner_user_id: string
          p_reason?: string
        }
        Returns: number
      }
      set_account_parent: {
        Args: { p_account_id: string; p_parent_id: string; p_reason?: string }
        Returns: undefined
      }
      set_account_review_status: {
        Args: {
          p_account_id: string
          p_notes: string
          p_reason: string
          p_status: string
        }
        Returns: Json
      }
      set_account_segment: {
        Args: { p_account_id: string; p_reason: string; p_segment: string }
        Returns: Json
      }
      set_account_tier: {
        Args: { p_account_id: string; p_reason: string; p_tier: number }
        Returns: Json
      }
      set_agenda_check: {
        Args: {
          p_drone_sessions?: number
          p_edition_id: string
          p_note?: string
          p_published: boolean
          p_source_item_id?: string
        }
        Returns: string
      }
      set_agent_skill_status: {
        Args: { p_id: string; p_reason?: string; p_status: string }
        Returns: undefined
      }
      set_ai_switch: {
        Args: {
          p_enabled: boolean
          p_key: string
          p_reason?: string
          p_scope: string
        }
        Returns: undefined
      }
      set_answer_verdict: {
        Args: {
          p_answer_id: string
          p_note?: string
          p_reason?: string
          p_run_id?: string
          p_verdict: string
        }
        Returns: undefined
      }
      set_bid_details: {
        Args: {
          p_bid_amount?: number
          p_bid_currency?: string
          p_bid_id: string
          p_bidder?: string
          p_note?: string
          p_owner_id?: string
          p_partner_name?: string
          p_qa_deadline?: string
          p_submission_deadline?: string
        }
        Returns: undefined
      }
      set_brief_ready: {
        Args: {
          p_brief_id: string
          p_cited_claim_ids?: string[]
          p_months?: number
        }
        Returns: undefined
      }
      set_brief_status: {
        Args: { p_brief_id: string; p_reason?: string; p_status: string }
        Returns: undefined
      }
      set_champion_roles: {
        Args: {
          p_buying_role: string
          p_champion_id: string
          p_champion_role: string
        }
        Returns: undefined
      }
      set_claim_date: {
        Args: {
          p_claim_id: string
          p_date_precision: string
          p_date_quote: string
          p_event_date: string
          p_origin?: string
          p_reason?: string
          p_source_item_id: string
        }
        Returns: boolean
      }
      set_confidence_override: {
        Args: { p_claim_id: string; p_override: string; p_reason?: string }
        Returns: undefined
      }
      set_contact_status: {
        Args: {
          p_basis_claim_id?: string
          p_champion_id: string
          p_reason?: string
          p_research_answer_id?: string
          p_status: string
        }
        Returns: undefined
      }
      set_country_priority: {
        Args: { p_country: string; p_priority: string; p_reason: string }
        Returns: undefined
      }
      set_crm_link_mention: {
        Args: { p_link_id: string; p_mention_id: string }
        Returns: undefined
      }
      set_crm_policy: {
        Args: {
          p_hide_by_default: boolean
          p_policy: string
          p_reason?: string
          p_system: string
        }
        Returns: undefined
      }
      set_dfr_profile: {
        Args: {
          p_account_id: string
          p_agency_type: string
          p_size_band?: string
        }
        Returns: undefined
      }
      set_edition_booth_rates: {
        Args: { p_booth_rates: string; p_edition_id: string }
        Returns: undefined
      }
      set_edition_dates: {
        Args: {
          p_city?: string
          p_edition_id: string
          p_end?: string
          p_source_item_id?: string
          p_start: string
          p_url?: string
        }
        Returns: undefined
      }
      set_edition_details: {
        Args: {
          p_cfs_deadline?: string
          p_cfs_url?: string
          p_edition_id: string
          p_organiser_email?: string
          p_venue?: string
        }
        Returns: undefined
      }
      set_edition_info: {
        Args: {
          p_city?: string
          p_country_code?: string
          p_edition_id: string
          p_end?: string
          p_start?: string
          p_url?: string
        }
        Returns: undefined
      }
      set_email_status: {
        Args: { p_email_id: string; p_status: string }
        Returns: undefined
      }
      set_employment_level: {
        Args: {
          p_employment_id: string
          p_ladder_step_id?: string
          p_level: string
          p_source: string
        }
        Returns: boolean
      }
      set_event_attendance: {
        Args: { p_edition_id: string; p_value: string }
        Returns: string
      }
      set_event_attending: {
        Args: { p_decision: string; p_edition_id: string }
        Returns: string
      }
      set_event_meeting_status: {
        Args: { p_meeting_id: string; p_status: string }
        Returns: undefined
      }
      set_event_notes: {
        Args: { p_edition_id: string; p_notes: string }
        Returns: string
      }
      set_event_participation: {
        Args: {
          p_budget?: number
          p_currency?: string
          p_decision: string
          p_edition_id: string
          p_kind?: string
          p_note?: string
          p_owner_user_id?: string
        }
        Returns: string
      }
      set_feed_enabled: {
        Args: { p_enabled: boolean; p_feed_id: string; p_reason?: string }
        Returns: undefined
      }
      set_feed_queries: {
        Args: { p_feed_id: string; p_origin?: string; p_queries: Json }
        Returns: number
      }
      set_feed_settings: {
        Args: {
          p_applies_to?: Json
          p_budget_month?: number
          p_budget_run?: number
          p_cadence_days?: number
          p_feed_id: string
          p_notify?: string
          p_reason?: string
          p_schedule?: string
          p_trust?: string
        }
        Returns: undefined
      }
      set_item_origin: {
        Args: {
          p_derivation: string
          p_item_id: string
          p_origin_item_id: string
        }
        Returns: undefined
      }
      set_job_switch: {
        Args: { p_enabled: boolean; p_job: string; p_reason?: string }
        Returns: undefined
      }
      set_page_date: {
        Args: {
          p_date: string
          p_item_id: string
          p_reason: string
          p_words: string
        }
        Returns: string
      }
      set_page_media_status: {
        Args: {
          p_id: string
          p_media_item_id?: string
          p_reason?: string
          p_status: string
        }
        Returns: undefined
      }
      set_page_triage: {
        Args: { p_reason?: string; p_source_item_id: string; p_status: string }
        Returns: undefined
      }
      set_partner_priority: {
        Args: { p_partner_id: string; p_priority: boolean }
        Returns: undefined
      }
      set_prompt_live: {
        Args: { p_id: string; p_reason?: string }
        Returns: undefined
      }
      set_reference_ok: {
        Args: { p_account_id: string; p_ok: boolean; p_reason?: string }
        Returns: undefined
      }
      set_register_feed: {
        Args: {
          p_adapter: string
          p_authority: string
          p_cadence_days?: number
          p_config?: Json
          p_country: string
          p_feed_id: string
          p_name: string
          p_reason?: string
          p_register_kind: string
          p_source_url: string
        }
        Returns: string
      }
      set_research_status: {
        Args: { p_account_id: string; p_status: string }
        Returns: undefined
      }
      set_series_cadence: {
        Args: {
          p_basis: string
          p_cadence: string
          p_reason?: string
          p_series_id: string
          p_source_item_id: string
          p_words: string
        }
        Returns: undefined
      }
      set_series_closed: {
        Args: {
          p_closed: boolean
          p_series_id: string
          p_source_item_id?: string
          p_words?: string
        }
        Returns: undefined
      }
      set_series_removed: {
        Args: { p_removed: boolean; p_series_id: string }
        Returns: undefined
      }
      set_series_segments: {
        Args: { p_segments: string[]; p_series_id: string }
        Returns: undefined
      }
      set_social_media_alt: {
        Args: { p_alt_text: string; p_id: string }
        Returns: undefined
      }
      set_social_post_copy: {
        Args: { p_first_comment: string; p_id: string; p_post_text: string }
        Returns: undefined
      }
      set_social_post_stage: {
        Args: { p_id: string; p_stage: string }
        Returns: undefined
      }
      set_stage_scope: {
        Args: {
          p_by_hand: boolean
          p_claim_id: string
          p_reason: string
          p_scope: string
        }
        Returns: boolean
      }
      set_thread_auto_approve: {
        Args: { p_on: boolean; p_thread_id: string }
        Returns: undefined
      }
      set_user_role: {
        Args: { p_reason?: string; p_role: string; p_user_id: string }
        Returns: undefined
      }
      set_way_in: {
        Args: { p_account_id: string; p_next_step: string; p_path_in: string }
        Returns: undefined
      }
      signals_by_day: {
        Args: {
          p_country?: string
          p_hidden_crm?: string[]
          p_segment?: string
          p_since?: string
        }
        Returns: {
          day: string
          n: number
        }[]
      }
      source_copy_root: {
        Args: {
          p_content_hash: string
          p_normalized_url: string
          p_params?: Json
          p_snapshot_path: string
        }
        Returns: string
      }
      source_document_key: {
        Args: { p_normalized_url: string }
        Returns: string
      }
      source_publication_root: {
        Args: {
          p_content_hash: string
          p_normalized_url: string
          p_params?: Json
          p_previous?: string
          p_snapshot_path: string
        }
        Returns: {
          root: string
          why: string
        }[]
      }
      source_tier_decide_many: {
        Args: {
          p_kinds: string[]
          p_params?: Json
          p_requested: string[]
          p_urls: string[]
        }
        Returns: {
          ord: number
          reason: string
          tier: string
        }[]
      }
      source_tier_decision: {
        Args: {
          p_kind: string
          p_params?: Json
          p_requested: string
          p_url: string
        }
        Returns: {
          reason: string
          tier: string
        }[]
      }
      source_url_host: { Args: { p_url: string }; Returns: string }
      stage_rank: { Args: { p_stage: string }; Returns: number }
      stamp_job_check: {
        Args: {
          p_claim_id: string
          p_employment_id: string
          p_reason: string
          p_source: string
          p_strict: boolean
        }
        Returns: string
      }
      sync_crm_suppression: {
        Args: { p_expiry_days?: number; p_rows: Json; p_source: string }
        Returns: Json
      }
      tier_set_by_hand: {
        Args: { p_account_id: string }
        Returns: {
          at: string
          by_name: string
          reason: string
          tier: number
        }[]
      }
      top_account_matches: {
        Args: { p_country_code?: string; p_limit?: number; p_name: string }
        Returns: {
          account_id: string
          canonical_name: string
          matched_alias: string
          score: number
        }[]
      }
      top_event_matches: {
        Args: { p_limit?: number; p_name: string; p_year?: number }
        Returns: {
          edition_id: string
          edition_label: string
          score: number
          series_id: string
          series_name: string
        }[]
      }
      top_person_matches: {
        Args: { p_account_id?: string; p_limit?: number; p_name: string }
        Returns: {
          current_account: string
          current_title: string
          full_name: string
          person_id: string
          score: number
        }[]
      }
      unblock: {
        Args: { p_block_id: string; p_note?: string }
        Returns: undefined
      }
      undo_accept_batch: {
        Args: { p_batch_id: string; p_reason: string }
        Returns: number
      }
      undo_accept_item: {
        Args: {
          p_batch_id: string
          p_kind: string
          p_reason: string
          p_ref_id: string
        }
        Returns: undefined
      }
      undo_disqualify: {
        Args: { p_lead_id: string; p_note?: string }
        Returns: undefined
      }
      undo_edition_details: {
        Args: { p_ids: string[]; p_reason: string }
        Returns: number
      }
      undo_edition_figures: {
        Args: { p_ids: string[]; p_reason: string }
        Returns: number
      }
      undo_event_rows: {
        Args: {
          p_appearance_ids?: string[]
          p_presence_ids?: string[]
          p_reason?: string
        }
        Returns: number
      }
      undo_event_sessions: {
        Args: { p_reason: string; p_session_ids: string[] }
        Returns: number
      }
      undo_page_triage: {
        Args: { p_reason?: string; p_source_item_id: string }
        Returns: undefined
      }
      unwatch_account: { Args: { p_account_id: string }; Returns: undefined }
      update_account_fields: {
        Args: {
          p_account_id: string
          p_canonical_name?: string
          p_clear_domain?: boolean
          p_domain?: string
          p_native_name?: string
          p_reason?: string
          p_region?: string
        }
        Returns: undefined
      }
      update_brief: {
        Args: {
          p_answers: Json
          p_brief_id: string
          p_due_date?: string
          p_next_action?: string
          p_owner_user_id?: string
          p_path_type?: string
          p_trigger_claim_id?: string
        }
        Returns: undefined
      }
      update_claim_fields: {
        Args: {
          p_claim_id: string
          p_reason?: string
          p_stage?: string
          p_value?: Json
        }
        Returns: undefined
      }
      update_claim_triage: {
        Args: {
          p_claim_id: string
          p_due_date?: string
          p_next_action?: string
          p_owner_user_id?: string
          p_reason?: string
          p_status?: string
        }
        Returns: undefined
      }
      update_partner: {
        Args: {
          p_notes?: string
          p_partner_id: string
          p_partner_type?: string
          p_reason?: string
          p_region?: string
        }
        Returns: undefined
      }
      update_social_pillar: {
        Args: {
          p_archived?: boolean
          p_color?: string
          p_id: string
          p_name?: string
        }
        Returns: undefined
      }
      update_social_post: {
        Args: {
          p_channels: string[]
          p_id: string
          p_notes: string
          p_owner_id: string
          p_pillar_id: string
          p_post_date: string
          p_post_time: string
          p_title: string
        }
        Returns: undefined
      }
      update_social_slot: {
        Args: { p_id: string; p_pillar_id: string; p_slot_date: string }
        Returns: undefined
      }
      upsert_account_research: {
        Args: { p_account_id: string; p_data: Json }
        Returns: Json
      }
      upsert_country: {
        Args: {
          p_eea: boolean
          p_eu: boolean
          p_iso2: string
          p_languages: string[]
          p_name: string
          p_region: string
        }
        Returns: undefined
      }
      upsert_crm_links: { Args: { p_rows: Json }; Returns: number }
      use_warm_path: {
        Args: { p_path_id: string; p_path_in?: string }
        Returns: undefined
      }
      verify_employment: {
        Args: {
          p_claim_id?: string
          p_employment_id: string
          p_reason?: string
        }
        Returns: string
      }
      verify_job_from_proof: {
        Args: { p_champion_id: string; p_reason?: string }
        Returns: string
      }
      watch_account: { Args: { p_account_id: string }; Returns: string }
      write_audit: {
        Args: {
          p_actor_source?: string
          p_entity_id: string
          p_entity_table: string
          p_field: string
          p_new: Json
          p_old: Json
          p_reason?: string
          p_source_item_id?: string
        }
        Returns: undefined
      }
      write_notifications: { Args: { p_since: string }; Returns: number }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
