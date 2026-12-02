DROP TRIGGER user_role_preserves_patient_profile_role ON user_role;
DROP TRIGGER patient_requires_patient_role ON patient;
DROP FUNCTION preserve_patient_role_for_profile();
DROP FUNCTION require_patient_role_for_profile();
DROP TABLE patient;
DROP TABLE user_role;
DROP TABLE user_account;
DROP TABLE role;
DROP TABLE hospital;
