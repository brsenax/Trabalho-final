export interface PasswordResetRepository {
  criar(tokenHash: string, userId: number): Promise<void>;
  consumir(tokenHash: string, senhaHash: string): Promise<boolean>;
}
