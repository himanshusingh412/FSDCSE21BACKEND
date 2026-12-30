// Experiment 7: create the studentDB database with a students collection
// Run with: mongosh --file setup.js
db = db.getSiblingDB('studentDB');

if (!db.getCollectionNames().includes('students')) {
  db.createCollection('students');
}

print('Database: ' + db.getName());
print('Collections: ' + db.getCollectionNames().join(', '));
