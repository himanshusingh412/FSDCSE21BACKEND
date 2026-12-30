// Experiment 2: CRUD operations on a file using the fs module
const fs = require('fs/promises');
const path = require('path');

const filePath = path.join(__dirname, 'student.txt');

async function main() {
  // CREATE
  await fs.writeFile(filePath, 'Name: Himanshu\nRoll No: 101\n');
  console.log('Created student.txt');

  // READ
  console.log('\nContent:\n' + (await fs.readFile(filePath, 'utf8')));

  // UPDATE
  await fs.appendFile(filePath, 'Course: B.Tech CSE\n');
  console.log('After update:\n' + (await fs.readFile(filePath, 'utf8')));

  // DELETE
  await fs.unlink(filePath);
  console.log('Deleted student.txt');

  // Reading a deleted file fails with ENOENT
  try {
    await fs.readFile(filePath, 'utf8');
  } catch (err) {
    console.log('Reading it again gives:', err.code);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
