import path from 'path';
import express from 'express';
import mongoose from 'mongoose';
const app=express();
//read html form data
app.use(express.urlencoded({extended:true}));
//connect to mongodb
mongoose.connect("mongodb://127.0.0.1:27017/StudentData")
    .then(() => console.log("MongoDB Connected"))
    .catch(err => console.log(err));
//create student schema
const studentSchema=new mongoose.Schema({
    name:String,
    email:String,
    rollno:Number,
    branch:String
});
//create student model
const Student=mongoose.model("Student", studentSchema);
//display html form
app.get('/',(req,res)=>{
    res.sendFile(path.join(import.meta.dirname,'public','index.html'));
});
//store student data in mongodb
app.post('/addstudent',async(req,res)=>{
    const student=new Student({
        name:req.body.name,
        email:req.body.email,
        rollno:req.body.rollno,
        branch:req.body.branch
    });await student.save();
    res.send("Student data added successfully");    
});
//start server
app.listen(3000,()=>{
    console.log("Server started on port 3000");
});