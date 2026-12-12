export const USER_DIRECTORY = 'USER_DIRECTORY';

export interface UserContact {
  id: string;
  email: string;
}

export interface UserDirectory {
  findContact(userId: string): Promise<UserContact | null>;
}
