export enum UserRole {
  JobSeeker = 'JobSeeker',
  Employer = 'Employer',
  ThirdPartyPortal = 'ThirdPartyPortal',
  MoLAdministrator = 'MoLAdministrator',
}

export enum AccountStatus {
  PendingActivation = 'PendingActivation',
  Active = 'Active',
  Suspended = 'Suspended',
  Deactivated = 'Deactivated',
}

export enum OtpPurpose {
  Activation = 'Activation',
  Mfa = 'Mfa',
  PasswordReset = 'PasswordReset',
}

export enum OtpStatus {
  Issued = 'Issued',
  Verified = 'Verified',
  Expired = 'Expired',
  Locked = 'Locked',
}

export enum AdminActionType {
  ApprovedEmployer = 'ApprovedEmployer',
  RejectedEmployer = 'RejectedEmployer',
  Suspended = 'Suspended',
  Reinstated = 'Reinstated',
  Deactivated = 'Deactivated',
  Unlocked = 'Unlocked',
  PasswordResetIssued = 'PasswordResetIssued',
  RoleAssigned = 'RoleAssigned',
  Viewed = 'Viewed',
}
