-- Access log (audit_log) is append-only: rows can be added, never edited.
-- created_at always comes from the database clock, so the app cannot back-date an entry.
-- Rows can be deleted only by the retention job (which sets dentapp.audit_purge for its
-- transaction) or together with their clinic (ON DELETE CASCADE, clinic row already gone).
-- The one allowed update is ON DELETE SET NULL when a user account is deleted.
CREATE FUNCTION audit_log_guard() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    NEW.created_at := now();
    RETURN NEW;
  END IF;
  IF TG_OP = 'UPDATE' THEN
    IF OLD.user_id IS NOT NULL AND NEW.user_id IS NULL
       AND (to_jsonb(NEW) - 'user_id') = (to_jsonb(OLD) - 'user_id') THEN
      RETURN NEW;
    END IF;
    RAISE EXCEPTION 'audit_log is append-only: rows cannot be changed' USING ERRCODE = 'insufficient_privilege';
  END IF;
  -- DELETE
  IF current_setting('dentapp.audit_purge', true) = 'on'
     OR NOT EXISTS (SELECT 1 FROM organization WHERE id = OLD.clinic_id) THEN
    RETURN OLD;
  END IF;
  RAISE EXCEPTION 'audit_log is append-only: rows are deleted only by the retention job' USING ERRCODE = 'insufficient_privilege';
END;
$$;
--> statement-breakpoint
CREATE TRIGGER audit_log_guard BEFORE INSERT OR UPDATE OR DELETE ON audit_log FOR EACH ROW EXECUTE FUNCTION audit_log_guard();
--> statement-breakpoint
CREATE FUNCTION audit_log_no_truncate() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'audit_log is append-only: TRUNCATE is not allowed' USING ERRCODE = 'insufficient_privilege';
END;
$$;
--> statement-breakpoint
CREATE TRIGGER audit_log_no_truncate BEFORE TRUNCATE ON audit_log FOR EACH STATEMENT EXECUTE FUNCTION audit_log_no_truncate();
