export interface AuthAccess {
  id: string;
  name: string;
  username: string;
  profileId: string | null;
  profileName: string | null;
  permissions: string[];
}

export interface AuthResponse {
  accessToken: string;
  expiresAtUtc: string;
  access: AuthAccess;
}

export interface LoginRequest {
  username: string;
  password: string;
}
