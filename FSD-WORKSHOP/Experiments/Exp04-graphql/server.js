// Experiment 4: basic GraphQL API using express-graphql
const express = require('express');
const { graphqlHTTP } = require('express-graphql');
const { buildSchema } = require('graphql');

const PORT = process.env.PORT || 4000;
const app = express();

const books = [
  { id: '1', title: 'Learning Web Design', author: 'Jennifer Robbins' },
  { id: '2', title: 'Web Development with Node and Express', author: 'Ethan Brown' },
];

const schema = buildSchema(`
  type Book {
    id: ID!
    title: String!
    author: String!
  }

  type Query {
    hello: String
    books: [Book!]!
    book(id: ID!): Book
  }
`);

const rootValue = {
  hello: () => 'Welcome to GraphQL API',
  books: () => books,
  book: ({ id }) => books.find((b) => b.id === id),
};

app.use('/graphql', graphqlHTTP({ schema, rootValue, graphiql: true }));

app.listen(PORT, () => console.log(`GraphQL at http://localhost:${PORT}/graphql`));
