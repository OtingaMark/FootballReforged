import type { Career } from "../career/model";
import type { Attempt } from "../game/study";
import type { Result } from "../game/progress";
// Client-facing contract only. Server-only score tables and RPCs stay out.
type Table<Row, Insert = Row, Update = Partial<Insert>> = {
  Row: Row;
  Insert: Insert;
  Update: Update;
  Relationships: [];
};
type Match = {
  season: string;
  round_start: string;
  id: string;
  league: string;
  home_team: string;
  away_team: string;
  kickoff_at: string;
  status: string;
  home_score: number | null;
  away_score: number | null;
};
type PickScore = {
  user_id: string;
  fixture_id: string;
  home_score: number;
  away_score: number;
};
export type RecordRow = { member: string; challenge: string; best: number };
export type Database = {
  public: {
    Tables: {
      follows: Table<{ member: string; entity: string }>;
      profiles: Table<
        { id: string; display_name: string; preferred_timezone: string | null },
        never,
        { preferred_timezone: string | null }
      >;
      fixtures: Table<Match, never, never>;
      predictions: Table<
        PickScore & { points: number; submitted_at: string },
        PickScore
      >;
      // Practice reads project the result, writes always require an owner.
      press_practice: Table<
        { member: string; challenge: string; result: Result },
        { member: string; challenge: string; result: Result }
      >;
      press_learning: Table<
        { member: string; id: string; entry: Attempt; created_at: string },
        { member: string; id: string; entry: Attempt },
        never
      >;
      career_saves: Table<{ owner: string; id: string; data: Career }>;
      pattern_records: Table<RecordRow & { updated_at: string }, RecordRow>;
    };
    Views: Record<never, never>;
    Functions: {
      second_half: { Args: Record<never, never>; Returns: unknown };
      my_rewards: { Args: Record<never, never>; Returns: unknown };
      my_referrals: { Args: Record<never, never>; Returns: unknown };
      create_referral: { Args: Record<never, never>; Returns: string };
      circle: {
        Args: { op: string; fan?: string; detail?: string };
        Returns: unknown;
      };
      pool_action: {
        Args: {
          op: string;
          pid?: string;
          value_text?: string;
          details?: string;
        };
        Returns: unknown;
      };
      invite_info: { Args: Record<never, never>; Returns: unknown };
      invite_opt: { Args: { consent: boolean }; Returns: undefined };
      honours: {
        Args: { y: number; span: number };
        Returns: {
          fan: string;
          place: number;
          score: number;
          breakdown: number[];
          mine: boolean;
        }[];
      };
      community_pick: {
        Args: { game: string };
        Returns: { n: number; votes: number; scores: string[] } | null;
      };
      save_checked_pick: {
        Args: {
          game: string;
          h: number;
          a: number;
          expected_kickoff: string;
          competitive: boolean;
        };
        Returns: undefined;
      };
      predictor_table: {
        Args: { year_label: string; week: string | null };
        Returns: {
          place: number;
          alias: string;
          total: number;
          mine: boolean;
        }[];
      };
    };
  };
};
