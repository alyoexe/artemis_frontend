export const ROLES = {
  SYSTEM_ADMINISTRATOR: 'SYSTEM_ADMINISTRATOR',
  DATA_STEWARD: 'DATA_STEWARD',
  FIELD_TECHNICIAN: 'FIELD_TECHNICIAN',
};

export const ROLE_LABELS = {
  [ROLES.SYSTEM_ADMINISTRATOR]: 'System Administrator',
  [ROLES.DATA_STEWARD]: 'Data Steward',
  [ROLES.FIELD_TECHNICIAN]: 'Field Technician',
};

export const getRoleLabel = (role) => ROLE_LABELS[role] || role || 'Unknown';
