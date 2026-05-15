let userName: string = "John";

let age: number = 30;

let isMarried: boolean = false;

let hobbies: string[] = ["Reading", "Sports"];

let tuple: [string, number] = ["John", 30];

console.log(tuple[0]); // John
console.log(tuple[1]); // 30

console.log(hobbies[0]); // Reading
console.log(hobbies[1]); // Sports  

hobbies.push("Music", "Dance");

console.log(hobbies); // ["Reading", "Sports", "Music", "Dance"]

for (let i = 0; i < hobbies.length; i++){
    console.log(hobbies[i]);
}   

function sum(a:number, b:number):number {
    return a + b;
}


let a: number = 55;
let b: number = 55;
let c: string = "mohit";



let marks: number = sum(a, b);







export{}