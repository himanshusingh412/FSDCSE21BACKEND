// Assignment 3: GraphQL API with the addStudent mutation extension
const express = require('express');
const { graphqlHTTP } = require('express-graphql');
const { buildSchema } = require('graphql');

const PORT = process.env.PORT || 4000;
const app = express();

const students = [
  { id: '1', name: 'Aarav', course: 'CSE' },
  { id: '2', name: 'Diya', course: 'IT' },
];

const schema = buildSchema(`
  type Student {
    id: ID
    name: String
    course: String
  }

  type Query {
    hello: String
    students: [Student]
    student(id: ID!): Student
  }

  type Mutation {
    addStudent(name: String!, course: String!): Student
  }
`);

const rootValue = {
  hello: () => 'Welcome to GraphQL API',
  students: () => students,
  student: ({ id }) => students.find((s) => s.id === id),
  addStudent: ({ name, course }) => {
    const student = { id: String(students.length + 1), name, course };
    students.push(student);
    return student;
  },
};

app.use('/graphql', graphqlHTTP({ schema, rootValue, graphiql: true }));

app.listen(PORT, () => console.log(`GraphQL at http://localhost:${PORT}/graphql`));
