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
    PostgrestVersion: "14.4"
  }
  public: {
    Tables: {
      active_sessions: {
        Row: {
          device_info: string | null
          id: string
          ip_address: string | null
          last_active: string
          session_token: string
          started_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          device_info?: string | null
          id?: string
          ip_address?: string | null
          last_active?: string
          session_token: string
          started_at?: string
          user_id: string
        }
        Update: {
          device_info?: string | null
          id?: string
          ip_address?: string | null
          last_active?: string
          session_token?: string
          started_at?: string
          user_id?: string
        }
        Relationships: []
      }
      answer_request_windows: {
        Row: {
          request_count: number
          updated_at: string
          user_id: string
          window_started_at: string
        }
        ComputedFields: never
        Insert: {
          request_count?: number
          updated_at?: string
          user_id: string
          window_started_at?: string
        }
        Update: {
          request_count?: number
          updated_at?: string
          user_id?: string
          window_started_at?: string
        }
        Relationships: []
      }
      app_config: {
        Row: {
          created_at: string
          key: string
          value: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          key: string
          value: string
        }
        Update: {
          created_at?: string
          key?: string
          value?: string
        }
        Relationships: []
      }
      assignment_answers: {
        Row: {
          answered_at: string
          attempt_id: string
          correct: boolean
          id: string
          points_earned: number
          question_id: string
          submission_id: string
          submitted_answer: string
          time_taken_seconds: number | null
        }
        ComputedFields: never
        Insert: {
          answered_at?: string
          attempt_id: string
          correct: boolean
          id?: string
          points_earned?: number
          question_id: string
          submission_id: string
          submitted_answer: string
          time_taken_seconds?: number | null
        }
        Update: {
          answered_at?: string
          attempt_id?: string
          correct?: boolean
          id?: string
          points_earned?: number
          question_id?: string
          submission_id?: string
          submitted_answer?: string
          time_taken_seconds?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "assignment_answers_attempt_id_fkey"
            columns: ["attempt_id"]
            isOneToOne: false
            referencedRelation: "attempts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "assignment_answers_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: false
            referencedRelation: "questions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "assignment_answers_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: false
            referencedRelation: "questions_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "assignment_answers_submission_id_fkey"
            columns: ["submission_id"]
            isOneToOne: false
            referencedRelation: "assignment_submissions"
            referencedColumns: ["id"]
          },
        ]
      }
      assignment_questions: {
        Row: {
          assignment_id: string
          created_at: string
          position: number
          question_id: string
        }
        ComputedFields: never
        Insert: {
          assignment_id: string
          created_at?: string
          position: number
          question_id: string
        }
        Update: {
          assignment_id?: string
          created_at?: string
          position?: number
          question_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "assignment_questions_assignment_id_fkey"
            columns: ["assignment_id"]
            isOneToOne: false
            referencedRelation: "assignments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "assignment_questions_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: false
            referencedRelation: "questions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "assignment_questions_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: false
            referencedRelation: "questions_safe"
            referencedColumns: ["id"]
          },
        ]
      }
      assignment_submissions: {
        Row: {
          assignment_id: string
          completed_at: string | null
          id: string
          score: number | null
          started_at: string
          student_id: string
          total: number | null
        }
        ComputedFields: never
        Insert: {
          assignment_id: string
          completed_at?: string | null
          id?: string
          score?: number | null
          started_at?: string
          student_id: string
          total?: number | null
        }
        Update: {
          assignment_id?: string
          completed_at?: string | null
          id?: string
          score?: number | null
          started_at?: string
          student_id?: string
          total?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "assignment_submissions_assignment_id_fkey"
            columns: ["assignment_id"]
            isOneToOne: false
            referencedRelation: "assignments"
            referencedColumns: ["id"]
          },
        ]
      }
      assignments: {
        Row: {
          class_id: string
          created_at: string
          curriculum: string
          description: string | null
          difficulty_max: number
          difficulty_min: number
          due_date: string | null
          id: string
          question_count: number
          subject: string
          teacher_id: string
          title: string
          topics: string[]
        }
        ComputedFields: never
        Insert: {
          class_id: string
          created_at?: string
          curriculum: string
          description?: string | null
          difficulty_max?: number
          difficulty_min?: number
          due_date?: string | null
          id?: string
          question_count?: number
          subject: string
          teacher_id: string
          title: string
          topics?: string[]
        }
        Update: {
          class_id?: string
          created_at?: string
          curriculum?: string
          description?: string | null
          difficulty_max?: number
          difficulty_min?: number
          due_date?: string | null
          id?: string
          question_count?: number
          subject?: string
          teacher_id?: string
          title?: string
          topics?: string[]
        }
        Relationships: [
          {
            foreignKeyName: "assignments_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["id"]
          },
        ]
      }
      attempts: {
        Row: {
          ai_feedback: string | null
          ai_score: number | null
          answer: string
          correct: boolean
          created_at: string
          id: string
          question_id: string
          time_taken_seconds: number | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          ai_feedback?: string | null
          ai_score?: number | null
          answer: string
          correct: boolean
          created_at?: string
          id?: string
          question_id: string
          time_taken_seconds?: number | null
          user_id: string
        }
        Update: {
          ai_feedback?: string | null
          ai_score?: number | null
          answer?: string
          correct?: boolean
          created_at?: string
          id?: string
          question_id?: string
          time_taken_seconds?: number | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "attempts_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: false
            referencedRelation: "questions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attempts_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: false
            referencedRelation: "questions_safe"
            referencedColumns: ["id"]
          },
        ]
      }
      badges: {
        Row: {
          category: string
          created_at: string
          description: string
          icon: string
          id: string
          name: string
          requirement_subject: string | null
          requirement_type: string
          requirement_value: number
          xp_reward: number
        }
        ComputedFields: never
        Insert: {
          category?: string
          created_at?: string
          description: string
          icon?: string
          id?: string
          name: string
          requirement_subject?: string | null
          requirement_type: string
          requirement_value?: number
          xp_reward?: number
        }
        Update: {
          category?: string
          created_at?: string
          description?: string
          icon?: string
          id?: string
          name?: string
          requirement_subject?: string | null
          requirement_type?: string
          requirement_value?: number
          xp_reward?: number
        }
        Relationships: []
      }
      blog_posts: {
        Row: {
          author_name: string
          category: string
          content: string
          cover_image: string | null
          created_at: string
          excerpt: string
          id: string
          published: boolean
          published_at: string | null
          slug: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          author_name?: string
          category?: string
          content?: string
          cover_image?: string | null
          created_at?: string
          excerpt?: string
          id?: string
          published?: boolean
          published_at?: string | null
          slug: string
          title: string
          updated_at?: string
        }
        Update: {
          author_name?: string
          category?: string
          content?: string
          cover_image?: string | null
          created_at?: string
          excerpt?: string
          id?: string
          published?: boolean
          published_at?: string | null
          slug?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      certificates: {
        Row: {
          achievement_type: string
          id: string
          issued_at: string
          score_percent: number | null
          subject: string | null
          title: string
          user_id: string
          verification_code: string
        }
        ComputedFields: never
        Insert: {
          achievement_type: string
          id?: string
          issued_at?: string
          score_percent?: number | null
          subject?: string | null
          title: string
          user_id: string
          verification_code?: string
        }
        Update: {
          achievement_type?: string
          id?: string
          issued_at?: string
          score_percent?: number | null
          subject?: string | null
          title?: string
          user_id?: string
          verification_code?: string
        }
        Relationships: []
      }
      class_join_attempts: {
        Row: {
          attempted_at: string
          id: number
          succeeded: boolean
          user_id: string
        }
        ComputedFields: never
        Insert: {
          attempted_at?: string
          id?: number
          succeeded?: boolean
          user_id: string
        }
        Update: {
          attempted_at?: string
          id?: number
          succeeded?: boolean
          user_id?: string
        }
        Relationships: []
      }
      class_learning_path_items: {
        Row: {
          created_at: string
          id: string
          path_id: string
          position: number
          tutorial_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          path_id: string
          position: number
          tutorial_id: string
        }
        Update: {
          created_at?: string
          id?: string
          path_id?: string
          position?: number
          tutorial_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "class_learning_path_items_path_id_fkey"
            columns: ["path_id"]
            isOneToOne: false
            referencedRelation: "class_learning_paths"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "class_learning_path_items_tutorial_id_fkey"
            columns: ["tutorial_id"]
            isOneToOne: false
            referencedRelation: "tutorial_catalog"
            referencedColumns: ["id"]
          },
        ]
      }
      class_learning_paths: {
        Row: {
          class_id: string
          created_at: string
          description: string | null
          due_date: string | null
          id: string
          teacher_id: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          class_id: string
          created_at?: string
          description?: string | null
          due_date?: string | null
          id?: string
          teacher_id: string
          title: string
          updated_at?: string
        }
        Update: {
          class_id?: string
          created_at?: string
          description?: string | null
          due_date?: string | null
          id?: string
          teacher_id?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "class_learning_paths_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["id"]
          },
        ]
      }
      class_members: {
        Row: {
          class_id: string
          id: string
          joined_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          class_id: string
          id?: string
          joined_at?: string
          user_id: string
        }
        Update: {
          class_id?: string
          id?: string
          joined_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "fk_class_members_class"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["id"]
          },
        ]
      }
      classes: {
        Row: {
          created_at: string
          curriculum: string
          id: string
          join_code: string | null
          name: string
          subject: string
          teacher_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          curriculum: string
          id?: string
          join_code?: string | null
          name: string
          subject: string
          teacher_id: string
        }
        Update: {
          created_at?: string
          curriculum?: string
          id?: string
          join_code?: string | null
          name?: string
          subject?: string
          teacher_id?: string
        }
        Relationships: []
      }
      classroom_messages: {
        Row: {
          created_at: string
          display_name: string
          id: string
          message: string
          room_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_name?: string
          id?: string
          message: string
          room_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          display_name?: string
          id?: string
          message?: string
          room_id?: string
          user_id?: string
        }
        Relationships: []
      }
      coach_conversations: {
        Row: {
          created_at: string
          id: string
          messages: NonNullable<Json>
          subject: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          messages?: NonNullable<Json>
          subject: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          messages?: NonNullable<Json>
          subject?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      coach_request_windows: {
        Row: {
          request_count: number
          updated_at: string
          user_id: string
          window_started_at: string
        }
        ComputedFields: never
        Insert: {
          request_count?: number
          updated_at?: string
          user_id: string
          window_started_at?: string
        }
        Update: {
          request_count?: number
          updated_at?: string
          user_id?: string
          window_started_at?: string
        }
        Relationships: []
      }
      coaching_cache: {
        Row: {
          action: string
          cache_key: string | null
          created_at: string
          hit_count: number
          id: string
          question_id: string | null
          response_text: string
        }
        ComputedFields: never
        Insert: {
          action?: string
          cache_key?: string | null
          created_at?: string
          hit_count?: number
          id?: string
          question_id?: string | null
          response_text: string
        }
        Update: {
          action?: string
          cache_key?: string | null
          created_at?: string
          hit_count?: number
          id?: string
          question_id?: string | null
          response_text?: string
        }
        Relationships: []
      }
      daily_challenge_attempts: {
        Row: {
          challenge_id: string
          completed_at: string
          id: string
          score: number
          time_taken_seconds: number | null
          total: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          challenge_id: string
          completed_at?: string
          id?: string
          score?: number
          time_taken_seconds?: number | null
          total?: number
          user_id: string
        }
        Update: {
          challenge_id?: string
          completed_at?: string
          id?: string
          score?: number
          time_taken_seconds?: number | null
          total?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "daily_challenge_attempts_challenge_id_fkey"
            columns: ["challenge_id"]
            isOneToOne: false
            referencedRelation: "daily_challenges"
            referencedColumns: ["id"]
          },
        ]
      }
      daily_challenges: {
        Row: {
          created_at: string
          curriculum: string
          date: string
          id: string
          question_count: number
          subject: string
          time_limit_seconds: number
          xp_reward: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          curriculum?: string
          date?: string
          id?: string
          question_count?: number
          subject: string
          time_limit_seconds?: number
          xp_reward?: number
        }
        Update: {
          created_at?: string
          curriculum?: string
          date?: string
          id?: string
          question_count?: number
          subject?: string
          time_limit_seconds?: number
          xp_reward?: number
        }
        Relationships: []
      }
      flashcards: {
        Row: {
          back: string
          created_at: string
          ease_factor: number
          front: string
          id: string
          interval_days: number
          next_review: string
          question_id: string | null
          repetitions: number
          subject: string | null
          topic: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          back: string
          created_at?: string
          ease_factor?: number
          front: string
          id?: string
          interval_days?: number
          next_review?: string
          question_id?: string | null
          repetitions?: number
          subject?: string | null
          topic?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          back?: string
          created_at?: string
          ease_factor?: number
          front?: string
          id?: string
          interval_days?: number
          next_review?: string
          question_id?: string | null
          repetitions?: number
          subject?: string | null
          topic?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "flashcards_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: false
            referencedRelation: "questions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "flashcards_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: false
            referencedRelation: "questions_safe"
            referencedColumns: ["id"]
          },
        ]
      }
      generation_campaigns: {
        Row: {
          created_at: string
          created_by: string | null
          generated_questions: number
          id: string
          name: string
          planned_questions: number
          planning_complete: boolean
          planning_cursor: number
          published_questions: number
          questions_per_job: number
          queue_jobs: number
          reviewed_questions: number
          status: string
          target_questions: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          generated_questions?: number
          id?: string
          name: string
          planned_questions?: number
          planning_complete?: boolean
          planning_cursor?: number
          published_questions?: number
          questions_per_job?: number
          queue_jobs?: number
          reviewed_questions?: number
          status?: string
          target_questions: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          generated_questions?: number
          id?: string
          name?: string
          planned_questions?: number
          planning_complete?: boolean
          planning_cursor?: number
          published_questions?: number
          questions_per_job?: number
          queue_jobs?: number
          reviewed_questions?: number
          status?: string
          target_questions?: number
          updated_at?: string
        }
        Relationships: []
      }
      generation_queue: {
        Row: {
          attempts: number
          boards: string[]
          campaign_id: string | null
          claimed_at: string | null
          completed_at: string | null
          count: number
          created_at: string
          curriculum: string
          difficulty: number
          generated_count: number
          id: string
          last_error: string | null
          question_type: string
          status: string
          subject: string
          subtopic: string
          topic: string
          variant: number
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          boards?: string[]
          campaign_id?: string | null
          claimed_at?: string | null
          completed_at?: string | null
          count?: number
          created_at?: string
          curriculum: string
          difficulty: number
          generated_count?: number
          id?: string
          last_error?: string | null
          question_type: string
          status?: string
          subject: string
          subtopic: string
          topic: string
          variant?: number
        }
        Update: {
          attempts?: number
          boards?: string[]
          campaign_id?: string | null
          claimed_at?: string | null
          completed_at?: string | null
          count?: number
          created_at?: string
          curriculum?: string
          difficulty?: number
          generated_count?: number
          id?: string
          last_error?: string | null
          question_type?: string
          status?: string
          subject?: string
          subtopic?: string
          topic?: string
          variant?: number
        }
        Relationships: [
          {
            foreignKeyName: "generation_queue_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "generation_campaigns"
            referencedColumns: ["id"]
          },
        ]
      }
      learner_topic_mastery: {
        Row: {
          attempts: number
          confidence_score: number
          correct_attempts: number
          correct_streak: number
          created_at: string
          curriculum: string
          id: string
          last_practised_at: string | null
          last_question_id: string | null
          mastery_score: number
          next_review_at: string
          subject: string
          topic: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          confidence_score?: number
          correct_attempts?: number
          correct_streak?: number
          created_at?: string
          curriculum: string
          id?: string
          last_practised_at?: string | null
          last_question_id?: string | null
          mastery_score?: number
          next_review_at?: string
          subject: string
          topic: string
          updated_at?: string
          user_id: string
        }
        Update: {
          attempts?: number
          confidence_score?: number
          correct_attempts?: number
          correct_streak?: number
          created_at?: string
          curriculum?: string
          id?: string
          last_practised_at?: string | null
          last_question_id?: string | null
          mastery_score?: number
          next_review_at?: string
          subject?: string
          topic?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "learner_topic_mastery_last_question_id_fkey"
            columns: ["last_question_id"]
            isOneToOne: false
            referencedRelation: "questions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "learner_topic_mastery_last_question_id_fkey"
            columns: ["last_question_id"]
            isOneToOne: false
            referencedRelation: "questions_safe"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          created_at: string
          id: string
          message: string
          metadata: Json | null
          read: boolean
          title: string
          type: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          message: string
          metadata?: Json | null
          read?: boolean
          title: string
          type?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          message?: string
          metadata?: Json | null
          read?: boolean
          title?: string
          type?: string
          user_id?: string
        }
        Relationships: []
      }
      parent_links: {
        Row: {
          child_id: string
          created_at: string
          id: string
          link_code: string
          parent_id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          child_id: string
          created_at?: string
          id?: string
          link_code?: string
          parent_id: string
          status?: string
        }
        Update: {
          child_id?: string
          created_at?: string
          id?: string
          link_code?: string
          parent_id?: string
          status?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          display_name: string | null
          id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          created_at?: string
          display_name?: string | null
          id?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          display_name?: string | null
          id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      purchases: {
        Row: {
          amount_paid: number
          created_at: string
          currency: string
          id: string
          pack_type: string
          questions_granted: number
          region: string
          stripe_session_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount_paid?: number
          created_at?: string
          currency?: string
          id?: string
          pack_type?: string
          questions_granted?: number
          region?: string
          stripe_session_id?: string | null
          user_id: string
        }
        Update: {
          amount_paid?: number
          created_at?: string
          currency?: string
          id?: string
          pack_type?: string
          questions_granted?: number
          region?: string
          stripe_session_id?: string | null
          user_id?: string
        }
        Relationships: []
      }
      question_review_events: {
        Row: {
          action: string
          created_at: string
          flags_snapshot: NonNullable<Json>
          id: string
          notes: string | null
          question_id: string
          question_snapshot: NonNullable<Json>
          reviewer_id: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          created_at?: string
          flags_snapshot?: NonNullable<Json>
          id?: string
          notes?: string | null
          question_id: string
          question_snapshot?: NonNullable<Json>
          reviewer_id?: string | null
        }
        Update: {
          action?: string
          created_at?: string
          flags_snapshot?: NonNullable<Json>
          id?: string
          notes?: string | null
          question_id?: string
          question_snapshot?: NonNullable<Json>
          reviewer_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "question_review_events_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: false
            referencedRelation: "questions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "question_review_events_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: false
            referencedRelation: "questions_safe"
            referencedColumns: ["id"]
          },
        ]
      }
      questions: {
        Row: {
          academic_verified_at: string | null
          academic_verified_by: string | null
          allow_multiple_answers: boolean
          boards: string[]
          command_word: string | null
          content_hash: string
          content_origin: string
          correct_answer: string
          correct_answers: string[] | null
          created_at: string
          curriculum: string
          difficulty: number
          exam_tip: string
          explanation: string
          formula: string | null
          generation_campaign_id: string | null
          id: string
          mark_scheme: string | null
          max_marks: number | null
          model_answer: string | null
          options: Json | null
          points: number
          quality_flags: NonNullable<Json>
          question_text: string
          question_type: string
          review_claimed_at: string | null
          review_claimed_by: string | null
          review_notes: string | null
          review_revision: number
          review_status: string
          reviewed_at: string | null
          reviewed_by: string | null
          source_url: string | null
          specification_version: string | null
          subject: string
          subtopic: string
          topic: string
          tuition_tips: string[]
          worked_solution: string
        }
        ComputedFields: never
        Insert: {
          academic_verified_at?: string | null
          academic_verified_by?: string | null
          allow_multiple_answers?: boolean
          boards?: string[]
          command_word?: string | null
          content_hash: string
          content_origin?: string
          correct_answer?: string
          correct_answers?: string[] | null
          created_at?: string
          curriculum: string
          difficulty: number
          exam_tip?: string
          explanation?: string
          formula?: string | null
          generation_campaign_id?: string | null
          id?: string
          mark_scheme?: string | null
          max_marks?: number | null
          model_answer?: string | null
          options?: Json | null
          points?: number
          quality_flags?: NonNullable<Json>
          question_text: string
          question_type?: string
          review_claimed_at?: string | null
          review_claimed_by?: string | null
          review_notes?: string | null
          review_revision?: number
          review_status?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          source_url?: string | null
          specification_version?: string | null
          subject: string
          subtopic: string
          topic: string
          tuition_tips?: string[]
          worked_solution?: string
        }
        Update: {
          academic_verified_at?: string | null
          academic_verified_by?: string | null
          allow_multiple_answers?: boolean
          boards?: string[]
          command_word?: string | null
          content_hash?: string
          content_origin?: string
          correct_answer?: string
          correct_answers?: string[] | null
          created_at?: string
          curriculum?: string
          difficulty?: number
          exam_tip?: string
          explanation?: string
          formula?: string | null
          generation_campaign_id?: string | null
          id?: string
          mark_scheme?: string | null
          max_marks?: number | null
          model_answer?: string | null
          options?: Json | null
          points?: number
          quality_flags?: NonNullable<Json>
          question_text?: string
          question_type?: string
          review_claimed_at?: string | null
          review_claimed_by?: string | null
          review_notes?: string | null
          review_revision?: number
          review_status?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          source_url?: string | null
          specification_version?: string | null
          subject?: string
          subtopic?: string
          topic?: string
          tuition_tips?: string[]
          worked_solution?: string
        }
        Relationships: [
          {
            foreignKeyName: "questions_generation_campaign_id_fkey"
            columns: ["generation_campaign_id"]
            isOneToOne: false
            referencedRelation: "generation_campaigns"
            referencedColumns: ["id"]
          },
        ]
      }
      reviewer_profiles: {
        Row: {
          active: boolean
          created_at: string
          created_by: string | null
          curricula: string[]
          daily_review_limit: number
          question_types: string[]
          subjects: string[]
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          created_by?: string | null
          curricula?: string[]
          daily_review_limit?: number
          question_types?: string[]
          subjects?: string[]
          updated_at?: string
          user_id: string
        }
        Update: {
          active?: boolean
          created_at?: string
          created_by?: string | null
          curricula?: string[]
          daily_review_limit?: number
          question_types?: string[]
          subjects?: string[]
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      study_goals: {
        Row: {
          completed_minutes: number
          completed_questions: number
          created_at: string
          date: string
          id: string
          subjects: string[]
          target_minutes: number
          target_questions: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          completed_minutes?: number
          completed_questions?: number
          created_at?: string
          date?: string
          id?: string
          subjects?: string[]
          target_minutes?: number
          target_questions?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          completed_minutes?: number
          completed_questions?: number
          created_at?: string
          date?: string
          id?: string
          subjects?: string[]
          target_minutes?: number
          target_questions?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      study_group_members: {
        Row: {
          group_id: string
          id: string
          joined_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          group_id: string
          id?: string
          joined_at?: string
          user_id: string
        }
        Update: {
          group_id?: string
          id?: string
          joined_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "study_group_members_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "study_groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "study_group_members_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "study_groups_public"
            referencedColumns: ["id"]
          },
        ]
      }
      study_groups: {
        Row: {
          created_at: string
          created_by: string
          description: string | null
          id: string
          join_code: string
          max_members: number
          name: string
          subject: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by: string
          description?: string | null
          id?: string
          join_code?: string
          max_members?: number
          name: string
          subject: string
        }
        Update: {
          created_at?: string
          created_by?: string
          description?: string | null
          id?: string
          join_code?: string
          max_members?: number
          name?: string
          subject?: string
        }
        Relationships: []
      }
      support_tickets: {
        Row: {
          category: string
          created_at: string
          email: string
          id: string
          message: string
          name: string
          status: string
          subject: string
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          category?: string
          created_at?: string
          email: string
          id?: string
          message: string
          name: string
          status?: string
          subject: string
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          category?: string
          created_at?: string
          email?: string
          id?: string
          message?: string
          name?: string
          status?: string
          subject?: string
          updated_at?: string
          user_id?: string | null
        }
        Relationships: []
      }
      tenant_members: {
        Row: {
          approved_at: string | null
          approved_by: string | null
          id: string
          joined_at: string
          role: string
          status: string
          tenant_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          approved_at?: string | null
          approved_by?: string | null
          id?: string
          joined_at?: string
          role?: string
          status?: string
          tenant_id: string
          user_id: string
        }
        Update: {
          approved_at?: string | null
          approved_by?: string | null
          id?: string
          joined_at?: string
          role?: string
          status?: string
          tenant_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tenant_members_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      tenants: {
        Row: {
          created_at: string
          custom_domain: string | null
          id: string
          logo_url: string | null
          max_students: number | null
          name: string
          plan: string
          primary_color: string | null
          secondary_color: string | null
          slug: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          custom_domain?: string | null
          id?: string
          logo_url?: string | null
          max_students?: number | null
          name: string
          plan?: string
          primary_color?: string | null
          secondary_color?: string | null
          slug: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          custom_domain?: string | null
          id?: string
          logo_url?: string | null
          max_students?: number | null
          name?: string
          plan?: string
          primary_color?: string | null
          secondary_color?: string | null
          slug?: string
          updated_at?: string
        }
        Relationships: []
      }
      tutorial_catalog: {
        Row: {
          id: string
          level: string
          minutes: number
          subject: string
          title: string
        }
        ComputedFields: never
        Insert: {
          id: string
          level: string
          minutes: number
          subject: string
          title: string
        }
        Update: {
          id?: string
          level?: string
          minutes?: number
          subject?: string
          title?: string
        }
        Relationships: []
      }
      user_badges: {
        Row: {
          badge_id: string
          earned_at: string
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          badge_id: string
          earned_at?: string
          id?: string
          user_id: string
        }
        Update: {
          badge_id?: string
          earned_at?: string
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_badges_badge_id_fkey"
            columns: ["badge_id"]
            isOneToOne: false
            referencedRelation: "badges"
            referencedColumns: ["id"]
          },
        ]
      }
      user_preferences: {
        Row: {
          created_at: string
          curriculum: string | null
          id: string
          notification_prefs: NonNullable<Json>
          onboarding_complete: boolean
          preferred_language: string | null
          preferred_mascot: string
          subjects: string[]
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          curriculum?: string | null
          id?: string
          notification_prefs?: NonNullable<Json>
          onboarding_complete?: boolean
          preferred_language?: string | null
          preferred_mascot?: string
          subjects?: string[]
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          curriculum?: string | null
          id?: string
          notification_prefs?: NonNullable<Json>
          onboarding_complete?: boolean
          preferred_language?: string | null
          preferred_mascot?: string
          subjects?: string[]
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_quotas: {
        Row: {
          created_at: string
          id: string
          levels: string[]
          mock_exams_total: number
          mock_exams_used: number
          subjects: string[]
          total_questions: number
          updated_at: string
          used_questions: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          levels?: string[]
          mock_exams_total?: number
          mock_exams_used?: number
          subjects?: string[]
          total_questions?: number
          updated_at?: string
          used_questions?: number
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          levels?: string[]
          mock_exams_total?: number
          mock_exams_used?: number
          subjects?: string[]
          total_questions?: number
          updated_at?: string
          used_questions?: number
          user_id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      user_stats: {
        Row: {
          correct_answers: number
          id: string
          last_active_date: string | null
          level: number
          longest_streak: number
          perfect_scores: number
          streak: number
          total_questions: number
          updated_at: string
          user_id: string
          xp: number
        }
        ComputedFields: never
        Insert: {
          correct_answers?: number
          id?: string
          last_active_date?: string | null
          level?: number
          longest_streak?: number
          perfect_scores?: number
          streak?: number
          total_questions?: number
          updated_at?: string
          user_id: string
          xp?: number
        }
        Update: {
          correct_answers?: number
          id?: string
          last_active_date?: string | null
          level?: number
          longest_streak?: number
          perfect_scores?: number
          streak?: number
          total_questions?: number
          updated_at?: string
          user_id?: string
          xp?: number
        }
        Relationships: []
      }
      user_tutorial_progress: {
        Row: {
          completed_at: string | null
          last_opened_at: string
          tutorial_id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          last_opened_at?: string
          tutorial_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          completed_at?: string | null
          last_opened_at?: string
          tutorial_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      challenge_leaderboard: {
        Row: {
          challenge_id: string | null
          score: number | null
          time_taken_seconds: number | null
          total: number | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          challenge_id?: string | null
          score?: number | null
          time_taken_seconds?: number | null
          total?: number | null
          user_id?: string | null
        }
        Update: {
          challenge_id?: string | null
          score?: number | null
          time_taken_seconds?: number | null
          total?: number | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "daily_challenge_attempts_challenge_id_fkey"
            columns: ["challenge_id"]
            isOneToOne: false
            referencedRelation: "daily_challenges"
            referencedColumns: ["id"]
          },
        ]
      }
      leaderboard_stats: {
        Row: {
          level: number | null
          longest_streak: number | null
          streak: number | null
          user_id: string | null
          xp: number | null
        }
        ComputedFields: never
        Insert: {
          level?: number | null
          longest_streak?: number | null
          streak?: number | null
          user_id?: string | null
          xp?: number | null
        }
        Update: {
          level?: number | null
          longest_streak?: number | null
          streak?: number | null
          user_id?: string | null
          xp?: number | null
        }
        Relationships: []
      }
      questions_safe: {
        Row: {
          allow_multiple_answers: boolean | null
          boards: string[] | null
          command_word: string | null
          created_at: string | null
          curriculum: string | null
          difficulty: number | null
          formula: string | null
          id: string | null
          max_marks: number | null
          options: Json | null
          points: number | null
          question_text: string | null
          question_type: string | null
          subject: string | null
          subtopic: string | null
          topic: string | null
        }
        ComputedFields: never
        Insert: {
          allow_multiple_answers?: boolean | null
          boards?: string[] | null
          command_word?: string | null
          created_at?: string | null
          curriculum?: string | null
          difficulty?: number | null
          formula?: string | null
          id?: string | null
          max_marks?: number | null
          options?: Json | null
          points?: number | null
          question_text?: string | null
          question_type?: string | null
          subject?: string | null
          subtopic?: string | null
          topic?: string | null
        }
        Update: {
          allow_multiple_answers?: boolean | null
          boards?: string[] | null
          command_word?: string | null
          created_at?: string | null
          curriculum?: string | null
          difficulty?: number | null
          formula?: string | null
          id?: string | null
          max_marks?: number | null
          options?: Json | null
          points?: number | null
          question_text?: string | null
          question_type?: string | null
          subject?: string | null
          subtopic?: string | null
          topic?: string | null
        }
        Relationships: []
      }
      study_groups_public: {
        Row: {
          created_at: string | null
          created_by: string | null
          description: string | null
          id: string | null
          max_members: number | null
          name: string | null
          subject: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          id?: string | null
          max_members?: number | null
          name?: string | null
          subject?: string | null
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          id?: string | null
          max_members?: number | null
          name?: string | null
          subject?: string | null
        }
        Relationships: []
      }
    }
    Functions: {
      archive_question: {
        Args: { _notes?: string; _question_id: string }
        Returns: boolean
      }
      assert_self: { Args: { _user_id: string }; Returns: undefined }
      award_badge: {
        Args: { _badge_id: string; _user_id: string }
        Returns: boolean
      }
      can_review_questions: { Args: { _user_id?: string }; Returns: boolean }
      claim_generation_queue: {
        Args: { _limit?: number }
        Returns: {
          attempts: number
          boards: string[]
          campaign_id: string | null
          claimed_at: string | null
          completed_at: string | null
          count: number
          created_at: string
          curriculum: string
          difficulty: number
          generated_count: number
          id: string
          last_error: string | null
          question_type: string
          status: string
          subject: string
          subtopic: string
          topic: string
          variant: number
        }[]
        SetofOptions: {
          from: "*"
          to: "generation_queue"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      claim_question_review: {
        Args: { _question_id: string }
        Returns: boolean
      }
      claim_question_review_batch: {
        Args: { _curriculum?: string; _limit?: number; _subject?: string }
        Returns: {
          academic_verified_at: string | null
          academic_verified_by: string | null
          allow_multiple_answers: boolean
          boards: string[]
          command_word: string | null
          content_hash: string
          content_origin: string
          correct_answer: string
          correct_answers: string[] | null
          created_at: string
          curriculum: string
          difficulty: number
          exam_tip: string
          explanation: string
          formula: string | null
          generation_campaign_id: string | null
          id: string
          mark_scheme: string | null
          max_marks: number | null
          model_answer: string | null
          options: Json | null
          points: number
          quality_flags: NonNullable<Json>
          question_text: string
          question_type: string
          review_claimed_at: string | null
          review_claimed_by: string | null
          review_notes: string | null
          review_revision: number
          review_status: string
          reviewed_at: string | null
          reviewed_by: string | null
          source_url: string | null
          specification_version: string | null
          subject: string
          subtopic: string
          topic: string
          tuition_tips: string[]
          worked_solution: string
        }[]
        SetofOptions: {
          from: "*"
          to: "questions"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      configure_content_reviewer: {
        Args: {
          _active?: boolean
          _curricula?: string[]
          _daily_review_limit?: number
          _email: string
          _question_types?: string[]
          _subjects?: string[]
        }
        Returns: Json
      }
      confirm_subject_selection: {
        Args: { _levels: string[]; _subjects: string[]; _user_id: string }
        Returns: Json
      }
      consume_answer_rate_limit: {
        Args: {
          _max_requests?: number
          _user_id: string
          _window_seconds?: number
        }
        Returns: boolean
      }
      consume_coach_rate_limit: {
        Args: {
          _max_requests?: number
          _user_id: string
          _window_seconds?: number
        }
        Returns: boolean
      }
      create_class_learning_path: {
        Args: {
          _class_id: string
          _description?: string
          _due_date?: string
          _title: string
          _tutorial_ids?: string[]
        }
        Returns: string
      }
      create_flashcards_from_mistakes: {
        Args: { _limit?: number }
        Returns: number
      }
      create_quiz_assignment: {
        Args: {
          _class_id: string
          _description?: string
          _difficulty_max?: number
          _difficulty_min?: number
          _due_date?: string
          _question_count?: number
          _title: string
          _topics?: string[]
        }
        Returns: string
      }
      get_adaptive_practice_questions: {
        Args: {
          _count?: number
          _curriculum?: string
          _mode?: string
          _subject: string
        }
        Returns: {
          allow_multiple_answers: boolean
          boards: string[]
          command_word: string
          curriculum: string
          difficulty: number
          formula: string
          id: string
          mastery_score: number
          max_marks: number
          next_review_at: string
          options: Json
          points: number
          question_text: string
          question_type: string
          subject: string
          subtopic: string
          topic: string
        }[]
      }
      get_assignment_session: {
        Args: { _assignment_id: string }
        Returns: Json
      }
      get_content_quality_matrix: {
        Args: Record<PropertyKey, never>
        Returns: {
          awaiting_first_review: number
          awaiting_second_review: number
          curriculum: string
          flagged_questions: number
          missing_source: number
          missing_specification: number
          publication_pct: number
          published_questions: number
          rejected_questions: number
          subject: string
          total_questions: number
        }[]
      }
      get_content_release_readiness: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      get_curriculum_subject_question_counts: {
        Args: {
          _boards?: string[]
          _curricula?: string[]
          _difficulty?: number
        }
        Returns: {
          question_count: number
          subject: string
        }[]
      }
      get_daily_challenge_leaderboard: {
        Args: { _challenge_id: string }
        Returns: {
          display_name: string
          score: number
          time_taken_seconds: number
          total: number
          user_id: string
        }[]
      }
      get_display_names: {
        Args: { _user_ids: string[] }
        Returns: {
          avatar_url: string
          display_name: string
          user_id: string
        }[]
      }
      get_free_usage: {
        Args: { _user_id: string }
        Returns: {
          attempt_count: number
          subject: string
        }[]
      }
      get_generation_campaign_status: {
        Args: { _campaign_id?: string }
        Returns: Json
      }
      get_learner_mastery_dashboard: {
        Args: { _curriculum?: string }
        Returns: {
          attempts: number
          confidence_score: number
          correct_attempts: number
          correct_streak: number
          curriculum: string
          last_practised_at: string
          mastery_level: string
          mastery_score: number
          next_review_at: string
          subject: string
          topic: string
        }[]
      }
      get_mock_exam_questions: {
        Args: {
          _board?: string
          _count: number
          _curriculum: string
          _subject: string
        }
        Returns: {
          difficulty: number
          id: string
          options: Json
          points: number
          question_text: string
          subject: string
          topic: string
        }[]
      }
      get_my_challenge_summary: {
        Args: Record<PropertyKey, never>
        Returns: {
          best_score: number
          completed: number
          total_xp: number
        }[]
      }
      get_or_create_daily_challenge: {
        Args: { _curriculum?: string; _subject: string }
        Returns: {
          curriculum: string
          date: string
          id: string
          question_count: number
          subject: string
          time_limit_seconds: number
          xp_reward: number
        }[]
      }
      get_question_bank_metrics: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      get_question_bank_subject_counts: {
        Args: Record<PropertyKey, never>
        Returns: {
          question_count: number
          subject: string
        }[]
      }
      get_review_queue_metrics: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      get_reviewer_workload: {
        Args: Record<PropertyKey, never>
        Returns: {
          active: boolean
          active_claims: number
          curricula: string[]
          daily_review_limit: number
          display_name: string
          published_today: number
          rejected_today: number
          subjects: string[]
          user_id: string
          verified_today: number
        }[]
      }
      get_subject_question_counts: {
        Args: Record<PropertyKey, never>
        Returns: {
          question_count: number
          subject: string
        }[]
      }
      get_teacher_assignment_results: {
        Args: Record<PropertyKey, never>
        Returns: {
          answered_count: number
          assignment_id: string
          class_id: string
          completed_at: string
          score: number
          started_at: string
          student_id: string
          student_name: string
          total: number
        }[]
      }
      get_teacher_learning_path_progress: {
        Args: Record<PropertyKey, never>
        Returns: {
          class_id: string
          completed_count: number
          last_activity_at: string
          path_completed: boolean
          path_id: string
          student_id: string
          student_name: string
          tutorial_count: number
        }[]
      }
      grant_dev_quota: { Args: { _user_id: string }; Returns: undefined }
      grant_verified_purchase: {
        Args: {
          _amount_paid: number
          _currency: string
          _mock_exams_granted: number
          _pack_type: string
          _questions_granted: number
          _region: string
          _stripe_session_id: string
          _user_id: string
        }
        Returns: boolean
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      increment_mock_exams_used: {
        Args: { _user_id: string }
        Returns: undefined
      }
      increment_used_questions: {
        Args: { _user_id: string }
        Returns: undefined
      }
      is_class_participant: { Args: { _class_id: string }; Returns: boolean }
      is_class_teacher: { Args: { _class_id: string }; Returns: boolean }
      is_tenant_admin: {
        Args: { _tenant_id: string; _user_id: string }
        Returns: boolean
      }
      is_tenant_teacher: {
        Args: { _tenant_id: string; _user_id: string }
        Returns: boolean
      }
      issue_certificate: {
        Args: {
          _achievement_type: string
          _score_percent: number
          _subject: string
          _title: string
          _user_id: string
        }
        Returns: string
      }
      join_class_by_code: { Args: { _join_code: string }; Returns: string }
      lookup_tenant_by_slug: {
        Args: { _slug: string }
        Returns: {
          id: string
          logo_url: string
          name: string
        }[]
      }
      manage_generation_campaign: {
        Args: { _action: string; _campaign_id: string }
        Returns: Json
      }
      oq_stage_v1: { Args: { p_event: Json }; Returns: Json }
      publish_question: { Args: { _question_id: string }; Returns: Json }
      question_quality_flags: { Args: { _question_id: string }; Returns: Json }
      record_answer_stats: {
        Args: { _correct: boolean; _user_id: string; _xp_gain: number }
        Returns: Json
      }
      record_assignment_answer: {
        Args: {
          _assignment_id: string
          _correct: boolean
          _question_id: string
          _submitted_answer: string
          _time_taken_seconds?: number
          _user_id: string
        }
        Returns: Json
      }
      record_daily_challenge_attempt: {
        Args: {
          _challenge_id: string
          _score: number
          _time_taken_seconds: number
          _total: number
        }
        Returns: Json
      }
      record_perfect_score: { Args: { _user_id: string }; Returns: undefined }
      register_session: {
        Args: {
          _device_info?: string
          _session_token: string
          _user_id: string
        }
        Returns: Json
      }
      release_question_review: {
        Args: { _notes?: string; _question_id: string }
        Returns: boolean
      }
      renew_question_review: {
        Args: { _question_id: string }
        Returns: boolean
      }
      review_question_decision: {
        Args: {
          _attested?: boolean
          _decision: string
          _notes?: string
          _question_id: string
        }
        Returns: Json
      }
      reviewer_can_claim_question: {
        Args: { _question_id: string }
        Returns: boolean
      }
      save_tutorial_progress: {
        Args: { _completed?: boolean; _tutorial_id: string }
        Returns: {
          completed_at: string | null
          last_opened_at: string
          tutorial_id: string
          updated_at: string
          user_id: string
        }
        SetofOptions: {
          from: "*"
          to: "user_tutorial_progress"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      send_classroom_message: {
        Args: { _message: string; _room_id: string }
        Returns: {
          created_at: string
          display_name: string
          id: string
          message: string
          room_id: string
          user_id: string
        }
        SetofOptions: {
          from: "*"
          to: "classroom_messages"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      sync_tutorial_completions: {
        Args: { _tutorial_ids: string[] }
        Returns: number
      }
      update_learner_topic_mastery: {
        Args: {
          _correct: boolean
          _question_id: string
          _time_taken_seconds?: number
          _user_id: string
        }
        Returns: Json
      }
      validate_session: {
        Args: { _session_token: string; _user_id: string }
        Returns: boolean
      }
      verify_certificate: {
        Args: { _code: string }
        Returns: {
          achievement_type: string
          issued_at: string
          score_percent: number
          subject: string
          title: string
          verification_code: string
        }[]
      }
    }
    Enums: {
      app_role: "admin" | "teacher" | "student" | "parent" | "reviewer"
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
    Enums: {
      app_role: ["admin", "teacher", "student", "parent", "reviewer"],
    },
  },
} as const
