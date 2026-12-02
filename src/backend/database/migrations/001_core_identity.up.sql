CREATE TABLE hospital (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name TEXT NOT NULL CHECK (length(btrim(name)) > 0),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE role (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  code TEXT NOT NULL,
  scope_type TEXT NOT NULL CHECK (scope_type IN ('platform', 'hospital')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT role_code_scope_unique UNIQUE (code, scope_type),
  CONSTRAINT role_id_scope_unique UNIQUE (id, scope_type),
  CONSTRAINT role_code_scope_check CHECK (
    (code = 'super_admin' AND scope_type = 'platform') OR
    (code IN ('hospital_admin', 'doctor', 'staff', 'patient') AND scope_type = 'hospital')
  )
);

INSERT INTO role (code, scope_type) VALUES
  ('super_admin', 'platform'),
  ('hospital_admin', 'hospital'),
  ('doctor', 'hospital'),
  ('staff', 'hospital'),
  ('patient', 'hospital');

CREATE TABLE user_account (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  scope_type TEXT NOT NULL CHECK (scope_type IN ('platform', 'hospital')),
  hospital_id BIGINT REFERENCES hospital (id) ON DELETE RESTRICT,
  email_normalized TEXT NOT NULL CHECK (
    email_normalized = lower(btrim(email_normalized)) AND length(email_normalized) > 0
  ),
  password_hash TEXT NOT NULL CHECK (length(password_hash) > 0),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'disabled')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT user_account_scope_check CHECK (
    (scope_type = 'platform' AND hospital_id IS NULL) OR
    (scope_type = 'hospital' AND hospital_id IS NOT NULL)
  ),
  CONSTRAINT user_account_id_hospital_unique UNIQUE (id, hospital_id),
  CONSTRAINT user_account_id_scope_unique UNIQUE (id, scope_type)
);

CREATE UNIQUE INDEX user_account_hospital_email_unique
  ON user_account (hospital_id, email_normalized)
  WHERE scope_type = 'hospital';

CREATE UNIQUE INDEX user_account_platform_email_unique
  ON user_account (email_normalized)
  WHERE scope_type = 'platform';

CREATE INDEX user_account_hospital_id_idx ON user_account (hospital_id);

CREATE TABLE user_role (
  user_account_id BIGINT NOT NULL,
  role_id BIGINT NOT NULL,
  scope_type TEXT NOT NULL CHECK (scope_type IN ('platform', 'hospital')),
  assigned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_account_id, role_id),
  CONSTRAINT user_role_account_scope_fk
    FOREIGN KEY (user_account_id, scope_type)
    REFERENCES user_account (id, scope_type) ON DELETE CASCADE,
  CONSTRAINT user_role_role_scope_fk
    FOREIGN KEY (role_id, scope_type)
    REFERENCES role (id, scope_type) ON DELETE RESTRICT
);

CREATE INDEX user_role_role_id_idx ON user_role (role_id);

CREATE TABLE patient (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  hospital_id BIGINT NOT NULL REFERENCES hospital (id) ON DELETE RESTRICT,
  user_account_id BIGINT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT patient_account_unique UNIQUE (user_account_id),
  CONSTRAINT patient_account_hospital_fk
    FOREIGN KEY (user_account_id, hospital_id)
    REFERENCES user_account (id, hospital_id) ON DELETE RESTRICT
);

CREATE INDEX patient_hospital_id_idx ON patient (hospital_id);

CREATE FUNCTION require_patient_role_for_profile() RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  PERFORM 1
  FROM user_account
  WHERE id = NEW.user_account_id AND hospital_id = NEW.hospital_id
  FOR UPDATE;

  IF NOT EXISTS (
    SELECT 1
    FROM user_role AS ur
    JOIN role AS r ON r.id = ur.role_id AND r.scope_type = ur.scope_type
    WHERE ur.user_account_id = NEW.user_account_id
      AND ur.scope_type = 'hospital'
      AND r.code = 'patient'
  ) THEN
    RAISE EXCEPTION 'patient profile requires a patient role assignment'
      USING ERRCODE = '23514';
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER patient_requires_patient_role
  BEFORE INSERT OR UPDATE OF user_account_id, hospital_id ON patient
  FOR EACH ROW EXECUTE FUNCTION require_patient_role_for_profile();

CREATE FUNCTION preserve_patient_role_for_profile() RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF TG_OP = 'UPDATE'
     AND NEW.user_account_id = OLD.user_account_id
     AND NEW.role_id = OLD.role_id
     AND NEW.scope_type = OLD.scope_type THEN
    RETURN NEW;
  END IF;

  PERFORM 1
  FROM user_account
  WHERE id = OLD.user_account_id
  FOR UPDATE;

  IF OLD.scope_type = 'hospital'
     AND EXISTS (SELECT 1 FROM role WHERE id = OLD.role_id AND code = 'patient')
     AND EXISTS (SELECT 1 FROM patient WHERE user_account_id = OLD.user_account_id) THEN
    RAISE EXCEPTION 'patient role assignment is required while a patient profile exists'
      USING ERRCODE = '23514';
  END IF;

  IF TG_OP = 'DELETE' THEN
    RETURN OLD;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER user_role_preserves_patient_profile_role
  BEFORE DELETE OR UPDATE ON user_role
  FOR EACH ROW EXECUTE FUNCTION preserve_patient_role_for_profile();
