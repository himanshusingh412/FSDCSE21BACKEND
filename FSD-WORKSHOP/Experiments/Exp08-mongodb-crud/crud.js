// Experiment 8: CRUD on studentDB.students
// Run with: mongosh --file crud.js
db = db.getSiblingDB('studentDB');

// Only clear this experiment's own records, so it can be run again
const rollNos = [1, 2, 3, 4, 5];
db.students.deleteMany({ rollNo: { $in: rollNos } });

print('1. Insert 5 students');
const inserted = db.students.insertMany([
  { rollNo: 1, name: 'Himanshu', age: 20, branch: 'CSE' },
  { rollNo: 2, name: 'Rahul', age: 22, branch: 'CSE' },
  { rollNo: 3, name: 'Priya', age: 21, branch: 'IT' },
  { rollNo: 4, name: 'Aman', age: 19, branch: 'ECE' },
  { rollNo: 5, name: 'Neha', age: 23, branch: 'CSE' },
]);
print('Inserted: ' + Object.keys(inserted.insertedIds).length);

print('2. Students older than 20');
printjson(db.students.find({ age: { $gt: 20 } }, { _id: 0 }).toArray());

print("3. Update Rahul's age with $set");
printjson(db.students.updateOne({ rollNo: 2 }, { $set: { age: 24 } }));

print('4. Delete Aman');
printjson(db.students.deleteOne({ rollNo: 4 }));

print('5. Final records');
printjson(db.students.find({}, { _id: 0 }).toArray());
