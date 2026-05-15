export {};
/**
 * LESSON 01: Access Modifiers
 * 
 * Concept: Using public, private, and protected to hide data from the outside world.
 * This is the first step of Encapsulation.
 */

class User {
    public username: string;
    private secretKey: string;
    protected role: string;

    constructor(username: string, secretKey: string, role: string) {
        this.username = username;
        this.secretKey = secretKey;
        this.role = role;
    }

    public getSecret() {
        return `My secret key is: ${this.secretKey}`;
    }
}

// --- TESTING ---
const myUser = new User("alice_codes", "shhh-123", "USER");
console.log("Public Username:", myUser.username); 
// console.log(myUser.secretKey); // ❌ ERROR: 'secretKey' is private.
console.log("Accessing Private via Method:", myUser.getSecret());
