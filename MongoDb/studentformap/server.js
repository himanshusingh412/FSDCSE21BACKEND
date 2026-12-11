const express = require('express');
const mongoose = require('mongoose');
const app = express();
//read html form data
app.use(express.urlencoded({ extended: true }));
//connect to MongoDB
mongoose.connect('mongodb://localhost:27017/mydatabase')
.then(() => {
    console.log('Connected to MongoDB');
})
.catch((err) => {
    console.error('Error connecting to MongoDB:', err);
});
//create student schema
const studentSchema = new mongoose.Schema({
    rollNo: Number,
    name: String,
    age: Number,
    branch: String,
    marks: Number
});