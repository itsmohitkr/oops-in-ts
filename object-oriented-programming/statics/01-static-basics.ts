export {};
/**
 * LESSON 01: The 'static' Keyword (Theory & Practice)
 * 
 * --- THE THEORY ---
 * In OOP, properties and methods usually belong to an 'instance' (the object).
 * However, 'static' members belong to the CLASS blueprint itself.
 * 
 * --- THE PROBLEM: Why do we need it? ---
 * Imagine you have a 'Student' class and 1,000,000 students.
 * 
 * 1. Memory Waste: If every student has a property 'schoolName = "Hogwarts"', 
 *    you are storing that same string 1 million times in memory!
 * 
 * 2. The Impossible Counter: If you want to know "How many students exist?", 
 *    an individual student object cannot answer that. It only knows about itself.
 *    Without 'static', you'd have to use a messy global variable outside the class.
 * 
 * --- THE SOLUTION: The 'static' Keyword ---
 * Static allows us to store data in ONE place (the Class) that all objects can see.
 */

class Student {
    name: string;
    
    // ✅ SOLUTION 1: Memory Efficiency
    // Instead of 1 million copies, there is only ONE 'schoolName' in memory.
    static schoolName: string = "Hogwarts School";

    // ✅ SOLUTION 2: Global State Tracking
    // The Class tracks the total, not the individual student.
    static totalStudents: number = 0;

    constructor(name: string) {
        this.name = name;
        // Accessing the class-level counter
        Student.totalStudents++;
    }

    // A static method doesn't need an object to run.
    static getNotification() {
        return "Welcome to the new semester!";
    }
}

// --- TESTING THE STORY ---

console.log("--- Statics: The Solution ---");

// 1. We can access data WITHOUT creating any objects
console.log(`School Name: ${Student.schoolName}`);
console.log(`Announcement: ${Student.getNotification()}`);

// 2. Creating multiple objects
const s1 = new Student("Harry");
const s2 = new Student("Ron");
const s3 = new Student("Hermione");

// 3. Proving the "Counter" works
// Every student was born, but the CLASS kept the tally.
console.log(`Total Students in Database: ${Student.totalStudents}`); // 3

// 4. Memory Proof
// s1 and s2 don't have their 'own' schoolName. They share the Class one.
// @ts-ignore
console.log(`Does s1 have its own schoolName? ${s1.schoolName === undefined ? "No, it's on the Class!" : "Yes"}`);

console.log("--- Lesson Complete ---");

/**
 * RUN COMMAND:
 * npx tsx oops/statics/01-static-basics.ts
 */
