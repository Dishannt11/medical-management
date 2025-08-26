import { User } from '../types';

// This file simulates a backend API. In a real application, these functions
// would make HTTP requests to a server. Here, we use localStorage as our "database".

const AUTH_USERS_STORAGE_KEY = 'medisync-users';
const SIMULATED_DELAY = 500; // ms

// StoredUser includes the password hash, which is never sent to the client.
interface StoredUser extends User {
    passwordHash: string;
    securityAnswerHash: string;
}

// --- Utility Functions ---

// Hashes a password using the Web Crypto API
async function hashPassword(password: string): Promise<string> {
    const encoder = new TextEncoder();
    const data = encoder.encode(password);
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

// Verifies a password against a stored hash
async function verifyPassword(password: string, hash: string): Promise<boolean> {
    const passwordHash = await hashPassword(password);
    return passwordHash === hash;
}

// Gets all users from our "database"
function getUsersFromStorage(): StoredUser[] {
    try {
        const users = localStorage.getItem(AUTH_USERS_STORAGE_KEY);
        return users ? JSON.parse(users) : [];
    } catch (error) {
        console.error("Failed to get users from localStorage", error);
        return [];
    }
}

// Saves all users to our "database"
function saveUsersToStorage(users: StoredUser[]) {
    try {
        localStorage.setItem(AUTH_USERS_STORAGE_KEY, JSON.stringify(users));
    } catch (error) {
        console.error("Failed to save users to localStorage", error);
    }
}

// --- Exported API Functions ---

/**
 * Creates a new user account.
 * @throws Will throw an error if the username already exists.
 */
export const signUp = (username: string, password: string, role: 'admin' | 'worker', securityAnswer: string): Promise<{ user: User }> => {
    return new Promise(async (resolve, reject) => {
        setTimeout(async () => {
             if (!securityAnswer || securityAnswer.trim().length < 3) {
                return reject(new Error('Security answer must be at least 3 characters long.'));
            }

            const users = getUsersFromStorage();
            if (users.find(u => u.username.toLowerCase() === username.toLowerCase())) {
                return reject(new Error('Username already exists.'));
            }

            const passwordHash = await hashPassword(password);
            const securityAnswerHash = await hashPassword(securityAnswer);
            const newUser: StoredUser = {
                id: `user_${new Date().getTime()}`,
                username,
                passwordHash,
                securityAnswerHash,
                role,
            };

            const updatedUsers = [...users, newUser];
            saveUsersToStorage(updatedUsers);

            const { passwordHash: _, securityAnswerHash: __, ...userToReturn } = newUser;
            resolve({ user: userToReturn });

        }, SIMULATED_DELAY);
    });
};

/**
 * Logs a user in.
 * @throws Will throw an error for invalid credentials.
 */
export const login = (username: string, password: string): Promise<{ user: User }> => {
    return new Promise(async (resolve, reject) => {
        setTimeout(async () => {
            const users = getUsersFromStorage();
            const user = users.find(u => u.username.toLowerCase() === username.toLowerCase());

            if (user) {
                const isPasswordCorrect = await verifyPassword(password, user.passwordHash);
                if (isPasswordCorrect) {
                    const { passwordHash, securityAnswerHash, ...userToReturn } = user;
                    return resolve({ user: userToReturn });
                }
            }
            
            return reject(new Error('Invalid username or password.'));
        }, SIMULATED_DELAY);
    });
};

/**
 * Gets a list of all users, without their sensitive information.
 */
export const getUsers = (): Promise<User[]> => {
    return new Promise((resolve) => {
        setTimeout(() => {
            const users = getUsersFromStorage();
            const safeUsers = users.map(({ passwordHash, securityAnswerHash, ...user }) => user);
            resolve(safeUsers);
        }, SIMULATED_DELAY);
    });
};

/**
 * Verifies the security answer for a given user.
 * @throws Will throw a generic error for invalid user or answer for privacy.
 */
export const verifySecurityAnswer = (username: string, securityAnswer: string): Promise<{ success: true }> => {
    return new Promise(async (resolve, reject) => {
        setTimeout(async () => {
            const users = getUsersFromStorage();
            const user = users.find(u => u.username.toLowerCase() === username.toLowerCase());

            if (user) {
                const isAnswerCorrect = await verifyPassword(securityAnswer, user.securityAnswerHash);
                if (isAnswerCorrect) {
                    return resolve({ success: true });
                }
            }
            
            return reject(new Error('Invalid username or security answer.'));
        }, SIMULATED_DELAY);
    });
};

/**
 * Resets the password for a user after successful security verification.
 * @throws Will throw an error if user is not found.
 */
export const resetPassword = (username: string, newPassword: string): Promise<{ success: true }> => {
     return new Promise(async (resolve, reject) => {
        setTimeout(async () => {
            const users = getUsersFromStorage();
            const userIndex = users.findIndex(u => u.username.toLowerCase() === username.toLowerCase());
            
            if (userIndex === -1) {
                return reject(new Error('User not found. Could not reset password.'));
            }

            const newPasswordHash = await hashPassword(newPassword);
            users[userIndex].passwordHash = newPasswordHash;
            saveUsersToStorage(users);
            
            resolve({ success: true });
        }, SIMULATED_DELAY);
    });
};